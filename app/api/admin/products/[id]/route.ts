import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/supabase/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { productSchema } from "@/lib/validations/schemas";
import { slugify } from "@/lib/utils/format";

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
  const supabase = await createServerSupabaseClient();

  const updatePayload: Record<string, unknown> = {
    name: input.name,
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
  };

  if (input.slug) {
    updatePayload.slug = slugify(input.slug);
  }

  const { data: product, error } = await supabase
    .from("products")
    .update(updatePayload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ product });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminApi();
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await context.params;
  const supabase = await createServerSupabaseClient();

  const { count } = await supabase
    .from("customers")
    .select("id", { count: "exact", head: true })
    .eq("product_id", id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        message:
          "Produk tidak dapat dihapus karena sudah terhubung dengan data pesanan customer.",
      },
      { status: 409 }
    );
  }

  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
