import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { customerSchema } from "@/lib/validations/schemas";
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
  const paymentCalc = calculateRemainingPayment(
    input.total_price,
    input.dp_amount,
    input.payment_status as "BELUM BAYAR" | "DP" | "LUNAS"
  );

  const supabase = await createServerSupabaseClient();
  const { data: customer, error } = await supabase
    .from("customers")
    .update({
      full_name: input.full_name,
      address: input.address,
      postal_code: input.postal_code,
      whatsapp_number: input.whatsapp_number,
      product_id: input.product_id,
      batch_id: input.batch_id || null,
      color: input.color,
      size: input.size,
      total_price: input.total_price,
      dp_amount: paymentCalc.dpAmount,
      remaining_payment: paymentCalc.remainingPayment,
      payment_status: input.payment_status,
      order_date: input.order_date || undefined,
    })
    .eq("id", id)
    .select("*, products(id, name, slug), production_batches(id, batch_name)")
    .single();

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ customer });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.from("customers").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
