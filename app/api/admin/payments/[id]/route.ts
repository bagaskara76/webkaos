import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { paymentUpdateSchema } from "@/lib/validations/schemas";
import { calculateRemainingPayment } from "@/lib/utils/format";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = paymentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message || "Data pembayaran tidak valid.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const calc = calculateRemainingPayment(
    input.total_price,
    input.dp_amount,
    input.payment_status as "BELUM BAYAR" | "DP" | "LUNAS"
  );

  const supabase = await createServerSupabaseClient();
  const { data: customer, error } = await supabase
    .from("customers")
    .update({
      total_price: input.total_price,
      dp_amount: calc.dpAmount,
      remaining_payment: calc.remainingPayment,
      payment_status: input.payment_status,
    })
    .eq("id", id)
    .select("*, products(id, name, slug), production_batches(id, batch_name)")
    .single();

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ customer });
}
