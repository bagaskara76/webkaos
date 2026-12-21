import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  ProfitCalculator,
  type ProfitCustomerItem,
} from "@/components/admin/ProfitCalculator";
import type { Product } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminProfitPage() {
  const supabase = await createServerSupabaseClient();

  const [{ data: products }, { data: customers }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, price")
      .order("created_at", { ascending: false }),
    supabase
      .from("customers")
      .select(
        "id, product_id, total_price, dp_amount, remaining_payment, payment_status"
      ),
  ]);

  return (
    <ProfitCalculator
      products={(products ?? []) as Pick<Product, "id" | "name" | "price">[]}
      customers={(customers ?? []) as ProfitCustomerItem[]}
    />
  );
}
