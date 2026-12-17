import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Product, ProductionBatch } from "@/types/database";
import {
  CustomersManager,
  type CustomerRow,
} from "@/components/admin/CustomersManager";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const supabase = await createServerSupabaseClient();

  const [{ data: customers }, { data: products }, { data: batches }] =
    await Promise.all([
      supabase
        .from("customers")
        .select("*, products(id, name, slug), production_batches(id, batch_name)")
        .order("created_at", { ascending: false }),
      supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("production_batches")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

  return (
    <CustomersManager
      initialCustomers={(customers ?? []) as CustomerRow[]}
      products={(products ?? []) as Product[]}
      batches={(batches ?? []) as ProductionBatch[]}
    />
  );
}
