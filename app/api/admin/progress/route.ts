import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { productionUpdateSchema } from "@/lib/validations/schemas";

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "JSON tidak valid." }, { status: 400 });
  }

  const parsed = productionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ||
          "Data update progress tidak valid.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const updateTimestamp = input.updated_at
    ? new Date(input.updated_at).toISOString()
    : new Date().toISOString();

  const supabase = await createServerSupabaseClient();

  // 1. Insert immutable history log into production_updates
  const { data: updateRow, error: updateError } = await supabase
    .from("production_updates")
    .insert({
      batch_id: input.batch_id,
      stage: input.stage,
      status: input.status,
      description: input.description || null,
      documentation_image: input.documentation_image || null,
      updated_at: updateTimestamp,
    })
    .select("*")
    .single();

  if (updateError || !updateRow) {
    return NextResponse.json(
      { message: updateError?.message || "Gagal menyimpan riwayat progress." },
      { status: 500 }
    );
  }

  // 2. Sync current stage & status on production_batches
  const { error: batchError } = await supabase
    .from("production_batches")
    .update({
      current_stage: input.stage,
      status: input.status,
    })
    .eq("id", input.batch_id);

  if (batchError) {
    return NextResponse.json(
      { message: batchError.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ update: updateRow }, { status: 201 });
}
