import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { customerSchema } from "@/lib/validations/schemas";
import { calculateRemainingPayment } from "@/lib/utils/format";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("customers")
    .select("*, products(id, name, slug), production_batches(id, batch_name)")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ customers: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = customerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message || "Data customer tidak valid.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const supabase = await createServerSupabaseClient();

  // Resolve batch_id: use provided batch_id or pick latest batch of that product
  let resolvedBatchId = input.batch_id || null;
  if (!resolvedBatchId) {
    const { data: batch } = await supabase
      .from("production_batches")
      .select("id")
      .eq("product_id", input.product_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    resolvedBatchId = batch?.id ?? null;
  }

  const paymentCalc = calculateRemainingPayment(
    input.total_price,
    input.dp_amount,
    input.payment_status as "BELUM BAYAR" | "DP" | "LUNAS"
  );

  const { data: customer, error } = await supabase
    .from("customers")
    .insert({
      order_id: "", // Triggered on DB to auto-generate PO-YYYY-XXXX
      full_name: input.full_name,
      address: input.address,
      postal_code: input.postal_code,
      whatsapp_number: input.whatsapp_number,
      product_id: input.product_id,
      batch_id: resolvedBatchId,
      color: input.color,
      size: input.size,
      total_price: input.total_price,
      dp_amount: paymentCalc.dpAmount,
      remaining_payment: paymentCalc.remainingPayment,
      payment_status: input.payment_status,
      order_date: input.order_date || new Date().toISOString(),
    })
    .select("*, products(id, name, slug), production_batches(id, batch_name)")
    .single();

  if (error || !customer) {
    return NextResponse.json(
      { message: error?.message || "Gagal menambahkan customer." },
      { status: 500 }
    );
  }

  return NextResponse.json({ customer }, { status: 201 });
}
