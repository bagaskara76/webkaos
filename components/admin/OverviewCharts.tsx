"use client";

import { formatIDR } from "@/lib/utils/format";

interface OrdersChartItem {
  name: string;
  count: number;
}

interface OverviewChartsProps {
  ordersByProduct: OrdersChartItem[];
  paymentSummary: {
    lunasCount: number;
    dpCount: number;
    belumBayarCount: number;
    collectedAmount: number;
    pendingAmount: number;
  };
}

export function OverviewCharts({
  ordersByProduct,
  paymentSummary,
}: OverviewChartsProps) {
  const maxOrders = Math.max(1, ...ordersByProduct.map((i) => i.count));
  const totalPayments =
    paymentSummary.lunasCount +
    paymentSummary.dpCount +
    paymentSummary.belumBayarCount;

  const pct = (val: number) =>
    totalPayments > 0 ? Math.round((val / totalPayments) * 100) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Orders Chart */}
      <div className="border border-zinc-800 bg-zinc-950 p-6 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-zinc-900 pb-4">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-zinc-500 uppercase">
              Analytics
            </p>
            <h2 className="mt-1 font-display text-base font-semibold text-white uppercase">
              Grafik Pesanan per Produk
            </h2>
          </div>
          <span className="font-mono text-xs text-zinc-500">
            Top {ordersByProduct.length} Produk
          </span>
        </div>

        <div className="mt-6 space-y-4">
          {ordersByProduct.length > 0 ? (
            ordersByProduct.map((item) => {
              const widthPct = Math.max(6, Math.round((item.count / maxOrders) * 100));
              return (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-zinc-200">
                      {item.name}
                    </span>
                    <span className="font-mono text-zinc-400">
                      {item.count} pesanan
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-zinc-900">
                    <div
                      className="h-full bg-white transition-all duration-500"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="py-10 text-center text-xs text-zinc-500">
              Belum ada data pesanan untuk ditampilkan.
            </p>
          )}
        </div>
      </div>

      {/* Payment Distribution Chart */}
      <div className="border border-zinc-800 bg-zinc-950 p-6 lg:col-span-5">
        <div className="border-b border-zinc-900 pb-4">
          <p className="font-mono text-[10px] tracking-[0.25em] text-zinc-500 uppercase">
            Cashflow
          </p>
          <h2 className="mt-1 font-display text-base font-semibold text-white uppercase">
            Grafik Status Pembayaran
          </h2>
        </div>

        {/* Stacked Progress Bar */}
        <div className="mt-6">
          <div className="flex h-4 w-full overflow-hidden border border-zinc-800 bg-zinc-900">
            {totalPayments > 0 ? (
              <>
                <div
                  className="bg-emerald-400 transition-all"
                  style={{ width: `${pct(paymentSummary.lunasCount)}%` }}
                  title={`LUNAS: ${paymentSummary.lunasCount}`}
                />
                <div
                  className="bg-amber-400 transition-all"
                  style={{ width: `${pct(paymentSummary.dpCount)}%` }}
                  title={`DP: ${paymentSummary.dpCount}`}
                />
                <div
                  className="bg-rose-500 transition-all"
                  style={{ width: `${pct(paymentSummary.belumBayarCount)}%` }}
                  title={`BELUM BAYAR: ${paymentSummary.belumBayarCount}`}
                />
              </>
            ) : null}
          </div>

          <div className="mt-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-zinc-300">
                <span className="h-2.5 w-2.5 bg-emerald-400" />
                LUNAS
              </span>
              <span className="font-mono text-white">
                {paymentSummary.lunasCount} ({pct(paymentSummary.lunasCount)}%)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-zinc-300">
                <span className="h-2.5 w-2.5 bg-amber-400" />
                DP
              </span>
              <span className="font-mono text-white">
                {paymentSummary.dpCount} ({pct(paymentSummary.dpCount)}%)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-zinc-300">
                <span className="h-2.5 w-2.5 bg-rose-500" />
                BELUM BAYAR
              </span>
              <span className="font-mono text-white">
                {paymentSummary.belumBayarCount} (
                {pct(paymentSummary.belumBayarCount)}%)
              </span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-zinc-900 pt-4">
            <div>
              <p className="font-mono text-[10px] text-zinc-500 uppercase">
                Dana Masuk
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">
                {formatIDR(paymentSummary.collectedAmount)}
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] text-zinc-500 uppercase">
                Sisa Tagihan
              </p>
              <p className="mt-1 font-mono text-sm font-semibold text-amber-300">
                {formatIDR(paymentSummary.pendingAmount)}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
