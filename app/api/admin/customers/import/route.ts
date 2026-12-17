import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { customerSchema } from "@/lib/validations/schemas";
import { calculateRemainingPayment } from "@/lib/utils/format";

const importRequestSchema = z.object({
  rows: z.array(customerSchema).min(1, "Minimal 1 baris data customer").max(500),
});

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = importRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ||
          "Format data import tidak valid.",
      },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();

  const productIds = Array.from(
    new Set(parsed.data.rows.map((r) => r.product_id))
  );

  const { data: batches } = await supabase
    .from("production_batches")
    .select("id, product_id, created_at")
    .in("product_id", productIds)
    .order("created_at", { ascending: false });

  const defaultBatchByProduct = new Map<string, string>();
  for (const b of batches ?? []) {
    if (!defaultBatchByProduct.has(b.product_id)) {
      defaultBatchByProduct.set(b.product_id, b.id);
    }
  }

  const insertPayloads = parsed.data.rows.map((input) => {
    const paymentCalc = calculateRemainingPayment(
      input.total_price,
      input.dp_amount,
      input.payment_status as "BELUM BAYAR" | "DP" | "LUNAS"
    );

    return {
      order_id: "",
      full_name: input.full_name,
      address: input.address,
      postal_code: input.postal_code,
      whatsapp_number: input.whatsapp_number,
      product_id: input.product_id,
      batch_id:
        input.batch_id || defaultBatchByProduct.get(input.product_id) || null,
      color: input.color,
      size: input.size,
      total_price: input.total_price,
      dp_amount: paymentCalc.dpAmount,
      remaining_payment: paymentCalc.remainingPayment,
      payment_status: input.payment_status,
      order_date: input.order_date || new Date().toISOString(),
    };
  });

  const { data: inserted, error } = await supabase
    .from("customers")
    .insert(insertPayloads)
    .select("*, products(id, name, slug), production_batches(id, batch_name)");

  if (error) {
    return NextResponse.json(
      { message: `Gagal import data: ${error.message}` },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { customers: inserted ?? [], count: inserted?.length ?? 0 },
    { status: 201 }
  );
}
