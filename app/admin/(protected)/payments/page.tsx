import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PaymentsManager } from "@/components/admin/PaymentsManager";
import type { CustomerRow } from "@/components/admin/CustomersManager";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("customers")
    .select("*, products(id, name, slug), production_batches(id, batch_name)")
    .order("created_at", { ascending: false });

  return <PaymentsManager initialRows={(data ?? []) as CustomerRow[]} />;
}
