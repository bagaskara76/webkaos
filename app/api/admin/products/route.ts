import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/validations/schemas";
import { slugify } from "@/lib/utils/format";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data ?? [] });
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

  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: parsed.error.issues[0]?.message || "Data produk tidak valid.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const baseSlug = slugify(input.slug || input.name) || `product-${Date.now()}`;

  const supabase = await createServerSupabaseClient();

  // Ensure slug uniqueness
  const { data: existingSlug } = await supabase
    .from("products")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();

  const finalSlug = existingSlug
    ? `${baseSlug}-${Date.now().toString().slice(-4)}`
    : baseSlug;

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      name: input.name,
      slug: finalSlug,
      category: input.category,
      description: input.description,
      price: input.price,
      images: input.images,
      colors: input.colors,
      sizes: input.sizes,
      size_chart: input.size_chart,
      po_start_date: input.po_start_date || null,
      po_end_date: input.po_end_date || null,
      estimated_production: input.estimated_production || null,
      status: input.status,
      is_featured: input.is_featured,
    })
    .select("*")
    .single();

  if (error || !product) {
    return NextResponse.json(
      { message: error?.message || "Gagal menyimpan produk." },
      { status: 500 }
    );
  }

  // Auto-create initial production batch for this product
  const initialStage = input.status === "OPEN" ? "PO OPEN" : "PO CLOSED";
  const { data: batch } = await supabase
    .from("production_batches")
    .insert({
      product_id: product.id,
      batch_name: "Batch 1",
      current_stage: initialStage,
      status: "In Progress",
    })
    .select("*")
    .single();

  if (batch) {
    await supabase.from("production_updates").insert({
      batch_id: batch.id,
      stage: initialStage,
      status: "In Progress",
      description: `Batch 1 dibuat untuk produk ${product.name}.`,
    });
  }

  return NextResponse.json({ product }, { status: 201 });
}
