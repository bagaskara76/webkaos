import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";
import { ProductsManager } from "@/components/admin/ProductsManager";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  return <ProductsManager initialProducts={(data ?? []) as Product[]} />;
}
