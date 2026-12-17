import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Product } from "@/types/database";
import {
  ProgressManager,
  type BatchWithRelations,
} from "@/components/admin/ProgressManager";

export const dynamic = "force-dynamic";

export default async function AdminProgressPage() {
  const supabase = await createServerSupabaseClient();

  const [{ data: batches }, { data: products }] = await Promise.all([
    supabase
      .from("production_batches")
      .select(
        "*, products(id, name, slug, status), production_updates(id, batch_id, stage, status, description, documentation_image, updated_at)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <ProgressManager
      initialBatches={(batches ?? []) as BatchWithRelations[]}
      products={(products ?? []) as Product[]}
    />
  );
}
