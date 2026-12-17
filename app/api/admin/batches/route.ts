import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const createBatchSchema = z.object({
  product_id: z.string().uuid(),
  batch_name: z.string().trim().min(2).max(60),
});

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("production_batches")
    .select(
      "*, products(id, name, slug, status), production_updates(id, batch_id, stage, status, description, documentation_image, updated_at)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ batches: data ?? [] });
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

  const parsed = createBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Nama batch dan produk wajib diisi." },
      { status: 400 }
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: batch, error } = await supabase
    .from("production_batches")
    .insert({
      product_id: parsed.data.product_id,
      batch_name: parsed.data.batch_name,
      current_stage: "PO OPEN",
      status: "In Progress",
    })
    .select(
      "*, products(id, name, slug, status), production_updates(id, batch_id, stage, status, description, documentation_image, updated_at)"
    )
    .single();

  if (error || !batch) {
    return NextResponse.json(
      { message: error?.message || "Gagal membuat batch baru." },
      { status: 500 }
    );
  }

  await supabase.from("production_updates").insert({
    batch_id: batch.id,
    stage: "PO OPEN",
    status: "In Progress",
    description: `${batch.batch_name} dibuka.`,
  });

  return NextResponse.json({ batch }, { status: 201 });
}
