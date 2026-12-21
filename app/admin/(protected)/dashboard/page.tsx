import Link from "next/link";
import {
  Shirt,
  Users,
  ShoppingBag,
  Flame,
  Wallet,
  CheckCircle2,
  Clock,
  Factory,
  PackageCheck,
} from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PRODUCTION_STAGES } from "@/lib/constants/brand";
import type { ProductionStage, StageStatus } from "@/types/database";
import { formatIDR, formatIndonesianDate } from "@/lib/utils/format";
import { Badge, getPaymentStatusVariant, getStageStatusVariant } from "@/components/ui/Badge";
import { OverviewCharts } from "@/components/admin/OverviewCharts";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const supabase = await createServerSupabaseClient();

  const [
    { data: products },
    { data: customers },
    { data: batches },
    { data: updates },
  ] = await Promise.all([
    supabase.from("products").select("id, name, status, created_at"),
    supabase
      .from("customers")
      .select(
        "id, order_id, full_name, product_id, total_price, dp_amount, remaining_payment, payment_status, created_at, products(name)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("production_batches")
      .select("id, product_id, batch_name, current_stage, status, updated_at, products(name)")
      .order("updated_at", { ascending: false }),
    supabase
      .from("production_updates")
      .select("id, batch_id, stage, status, description, updated_at, production_batches(batch_name, current_stage, products(name))")
      .order("updated_at", { ascending: false })
      .limit(6),
  ]);

  const productList = products ?? [];
  const customerList = customers ?? [];
  const batchList = batches ?? [];
  const recentUpdates = updates ?? [];

  const totalProducts = productList.length;
  const totalOrders = customerList.length;
  const uniqueCustomerCount = new Set(
    customerList.map((c) => c.full_name.trim().toLowerCase())
  ).size;
  const activePoCount = productList.filter((p) => p.status === "OPEN").length;

  const dpCount = customerList.filter((c) => c.payment_status === "DP").length;
  const lunasCount = customerList.filter(
    (c) => c.payment_status === "LUNAS"
  ).length;
  const belumBayarCount = customerList.filter(
    (c) => c.payment_status === "BELUM BAYAR"
  ).length;

  const collectedAmount = customerList.reduce(
    (sum, c) => sum + (c.dp_amount || 0),
    0
  );
  const pendingAmount = customerList.reduce(
    (sum, c) => sum + (c.remaining_payment || 0),
    0
  );

  const runningProductionCount = batchList.filter(
    (b) =>
      b.current_stage !== "PRODUCTION COMPLETED" &&
      b.current_stage !== "SHIPPING / READY TO PICK UP"
  ).length;

  const completedProductionCount = batchList.filter(
    (b) =>
      b.current_stage === "PRODUCTION COMPLETED" ||
      b.current_stage === "SHIPPING / READY TO PICK UP"
  ).length;

  // Orders per product for bar chart
  const ordersPerProductMap = new Map<string, { name: string; count: number }>();
  for (const c of customerList) {
    const prodRelation = c.products as unknown as { name?: string } | null;
    const prodName = prodRelation?.name || "Produk";
    const entry = ordersPerProductMap.get(c.product_id) ?? {
      name: prodName,
      count: 0,
    };
    entry.count += 1;
    ordersPerProductMap.set(c.product_id, entry);
  }
  const ordersByProduct = Array.from(ordersPerProductMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const statCards = [
    { label: "Total Produk", value: totalProducts, icon: Shirt },
    { label: "Total Customer", value: uniqueCustomerCount, icon: Users },
    { label: "Total Pesanan", value: totalOrders, icon: ShoppingBag },
    { label: "Total PO Aktif", value: activePoCount, icon: Flame },
    { label: "Customer DP", value: dpCount, icon: Wallet },
    { label: "Customer Lunas", value: lunasCount, icon: CheckCircle2 },
    { label: "Belum Bayar", value: belumBayarCount, icon: Clock },
    { label: "Produksi Berjalan", value: runningProductionCount, icon: Factory },
    { label: "Produksi Selesai", value: completedProductionCount, icon: PackageCheck },
  ];

  const activeBatches = batchList.filter(
    (b) =>
      b.current_stage !== "SHIPPING / READY TO PICK UP" ||
      b.status !== "Completed"
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
            Dashboard Overview
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
            Ringkasan Operasional PO
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/products"
            className="border border-zinc-700 px-4 py-2 font-mono text-xs uppercase text-white transition hover:border-white"
          >
            + Kelola Produk
          </Link>
          <Link
            href="/admin/customers"
            className="bg-white px-4 py-2 font-mono text-xs font-semibold uppercase text-zinc-950 transition hover:bg-zinc-200"
          >
            + Tambah Customer
          </Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="border border-zinc-800 bg-zinc-950 p-4 transition hover:border-zinc-700"
            >
              <div className="flex items-center justify-between text-zinc-500">
                <span className="font-mono text-[10px] tracking-wider uppercase">
                  {card.label}
                </span>
                <Icon className="h-4 w-4 text-zinc-400" />
              </div>
              <p className="mt-3 font-display text-2xl font-bold text-white">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <OverviewCharts
        ordersByProduct={ordersByProduct}
        paymentSummary={{
          lunasCount,
          dpCount,
          belumBayarCount,
          collectedAmount,
          pendingAmount,
        }}
      />

      {/* Active Batches & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Active Production Batches */}
        <div className="border border-zinc-800 bg-zinc-950 p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
            <h2 className="font-display text-base font-semibold text-white uppercase">
              Produk Sedang Diproduksi
            </h2>
            <Link
              href="/admin/progress"
              className="font-mono text-[11px] text-zinc-400 uppercase hover:text-white"
            >
              Kelola →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-zinc-900">
            {activeBatches.length > 0 ? (
              activeBatches.slice(0, 6).map((batch) => {
                const prod = batch.products as unknown as { name?: string } | null;
                return (
                  <div
                    key={batch.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-white">
                        {prod?.name || "Produk"} —{" "}
                        <span className="font-mono text-xs text-zinc-400">
                          {batch.batch_name}
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                        Tahap: {batch.current_stage}
                      </p>
                    </div>
                    <Badge variant={getStageStatusVariant(batch.status)}>
                      {batch.status}
                    </Badge>
                  </div>
                );
              })
            ) : (
              <p className="py-8 text-center text-xs text-zinc-500">
                Belum ada batch produksi aktif.
              </p>
            )}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="border border-zinc-800 bg-zinc-950 p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
            <h2 className="font-display text-base font-semibold text-white uppercase">
              Aktivitas Terbaru
            </h2>
            <Link
              href="/admin/customers"
              className="font-mono text-[11px] text-zinc-400 uppercase hover:text-white"
            >
              Semua Pesanan →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-zinc-900">
            {customerList.slice(0, 4).reverse().map((c) => {
              const prod = c.products as unknown as { name?: string } | null;
              return (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="text-xs font-medium text-white">
                      <span className="font-mono text-zinc-400">{c.order_id}</span>{" "}
                      • {c.full_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {prod?.name || "Produk"} • {formatIDR(c.total_price)}
                    </p>
                  </div>
                  <Badge variant={getPaymentStatusVariant(c.payment_status)}>
                    {c.payment_status}
                  </Badge>
                </div>
              );
            })}

            {recentUpdates.slice(0, 3).reverse().map((u) => {
              const batch = u.production_batches as unknown as {
                batch_name?: string;
                current_stage?: ProductionStage;
                products?: { name?: string } | null;
              } | null;
              const currentIdx = batch?.current_stage
                ? PRODUCTION_STAGES.indexOf(batch.current_stage)
                : -1;
              const itemIdx = PRODUCTION_STAGES.indexOf(
                u.stage as ProductionStage
              );
              const effectiveStatus: StageStatus =
                (currentIdx >= 0 && itemIdx < currentIdx) ||
                u.stage === "PRE-ORDER COMPLETED"
                  ? "Completed"
                  : (u.status as StageStatus);

              return (
                <div
                  key={u.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="text-xs font-medium text-zinc-200">
                      Update Produksi: {u.stage}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {batch?.products?.name || "Produk"} ({batch?.batch_name}) •{" "}
                      {formatIndonesianDate(u.updated_at)}
                    </p>
                  </div>
                  <Badge variant={getStageStatusVariant(effectiveStatus)}>
                    {effectiveStatus}
                  </Badge>
                </div>
              );
            })}

            {customerList.length === 0 && recentUpdates.length === 0 ? (
              <p className="py-8 text-center text-xs text-zinc-500">
                Belum ada aktivitas terbaru.
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
