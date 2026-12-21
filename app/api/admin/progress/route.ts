import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { productionUpdateSchema } from "@/lib/validations/schemas";
import { PRODUCTION_STAGES } from "@/lib/constants/brand";
import type { ProductionStage } from "@/types/database";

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

  const stageIdx = PRODUCTION_STAGES.indexOf(input.stage as ProductionStage);
  const effectiveBatchStatus =
    input.stage === "PRE-ORDER COMPLETED" ? "Completed" : input.status;

  // 1. Insert immutable history log into production_updates
  const { data: updateRow, error: updateError } = await supabase
    .from("production_updates")
    .insert({
      batch_id: input.batch_id,
      stage: input.stage,
      status: effectiveBatchStatus,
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

  // 2. Mark any earlier stages in production_updates as Completed
  if (stageIdx > 0) {
    const previousStages = PRODUCTION_STAGES.slice(0, stageIdx);
    await supabase
      .from("production_updates")
      .update({ status: "Completed" })
      .eq("batch_id", input.batch_id)
      .in("stage", previousStages);
  }

  // 3. Sync current stage & status on production_batches
  const { error: batchError } = await supabase
    .from("production_batches")
    .update({
      current_stage: input.stage,
      status: effectiveBatchStatus,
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
