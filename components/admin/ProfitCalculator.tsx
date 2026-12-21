"use client";

import { useMemo, useState } from "react";
import { TrendingUp, Calculator, Wallet, Percent } from "lucide-react";
import type { Product } from "@/types/database";
import { formatIDR } from "@/lib/utils/format";

export interface ProfitCustomerItem {
  id: string;
  product_id: string;
  total_price: number;
  dp_amount: number;
  remaining_payment: number;
  payment_status: string;
}

interface ProfitCalculatorProps {
  products: Pick<Product, "id" | "name" | "price">[];
  customers: ProfitCustomerItem[];
}

export function ProfitCalculator({
  products,
  customers,
}: ProfitCalculatorProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>("ALL");
  const [hppPerPcs, setHppPerPcs] = useState<string>("65000");
  const [operationalCost, setOperationalCost] = useState<string>("0");

  const filteredCustomers = useMemo(() => {
    if (selectedProductId === "ALL") return customers;
    return customers.filter((c) => c.product_id === selectedProductId);
  }, [customers, selectedProductId]);

  const metrics = useMemo(() => {
    const qty = filteredCustomers.length;
    const omset = filteredCustomers.reduce((sum, c) => sum + c.total_price, 0);
    const danaMasuk = filteredCustomers.reduce((sum, c) => sum + c.dp_amount, 0);
    const sisaTagihan = filteredCustomers.reduce(
      (sum, c) => sum + c.remaining_payment,
      0
    );

    const hppUnit = Math.max(0, Number(hppPerPcs) || 0);
    const opsCost = Math.max(0, Number(operationalCost) || 0);

    const totalHpp = qty * hppUnit;
    const labaKotor = omset - totalHpp;
    const profitBersih = labaKotor - opsCost;
    const marginPct = omset > 0 ? (profitBersih / omset) * 100 : 0;

    return {
      qty,
      omset,
      danaMasuk,
      sisaTagihan,
      totalHpp,
      opsCost,
      labaKotor,
      profitBersih,
      marginPct,
    };
  }, [filteredCustomers, hppPerPcs, operationalCost]);

  const perProductBreakdown = useMemo(() => {
    const hppUnit = Math.max(0, Number(hppPerPcs) || 0);
    return products.map((p) => {
      const orders = customers.filter((c) => c.product_id === p.id);
      const qty = orders.length;
      const omset = orders.reduce((s, c) => s + c.total_price, 0);
      const totalHpp = qty * hppUnit;
      const labaKotor = omset - totalHpp;
      return {
        id: p.id,
        name: p.name,
        qty,
        omset,
        totalHpp,
        labaKotor,
      };
    });
  }, [products, customers, hppPerPcs]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-zinc-800 pb-6">
        <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
          Financial Analytics
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
          Hitung Profit, Omset & Laba Kotor
        </h1>
        <p className="mt-2 text-xs text-zinc-400">
          Kalkulasi otomatis dari data pesanan customer aktual di database.
          Masukkan modal produksi (HPP) per pcs dan biaya operasional untuk
          menghitung laba kotor dan profit bersih.
        </p>
      </div>

      {/* Controls */}
      <div className="grid gap-4 border border-zinc-800 bg-zinc-950 p-5 sm:grid-cols-3">
        <div>
          <label className="block font-mono text-[11px] text-zinc-400 uppercase">
            Filter Produk
          </label>
          <select
            value={selectedProductId}
            onChange={(e) => setSelectedProductId(e.target.value)}
            className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
          >
            <option value="ALL">Semua Produk ({customers.length} pcs)</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-mono text-[11px] text-zinc-400 uppercase">
            Modal / HPP per Pcs (IDR)
          </label>
          <input
            type="number"
            min={0}
            value={hppPerPcs}
            onChange={(e) => setHppPerPcs(e.target.value)}
            placeholder="65000"
            className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white focus:border-white focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[11px] text-zinc-400 uppercase">
            Biaya Operasional Lainnya (IDR)
          </label>
          <input
            type="number"
            min={0}
            value={operationalCost}
            onChange={(e) => setOperationalCost(e.target.value)}
            placeholder="0"
            className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white focus:border-white focus:outline-none"
          />
        </div>
      </div>

      {/* Main Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Total Omset ({metrics.qty} pcs)
            </span>
            <Wallet className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-white">
            {formatIDR(metrics.omset)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            Dana Masuk: {formatIDR(metrics.danaMasuk)}
          </p>
        </div>

        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Total Modal Produksi (HPP)
            </span>
            <Calculator className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-zinc-200">
            {formatIDR(metrics.totalHpp)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            {metrics.qty} pcs × {formatIDR(Number(hppPerPcs) || 0)}
          </p>
        </div>

        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Laba Kotor (Omset - HPP)
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p
            className={`mt-3 font-mono text-2xl font-bold ${
              metrics.labaKotor >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatIDR(metrics.labaKotor)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            Sisa Piutang: {formatIDR(metrics.sisaTagihan)}
          </p>
        </div>

        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Profit Bersih
            </span>
            <Percent className="h-4 w-4 text-emerald-400" />
          </div>
          <p
            className={`mt-3 font-mono text-2xl font-bold ${
              metrics.profitBersih >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatIDR(metrics.profitBersih)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-400">
            Margin: {metrics.marginPct.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Per-Product Breakdown Table */}
      <div className="border border-zinc-800 bg-zinc-950">
        <div className="border-b border-zinc-800 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-white uppercase">
            Rincian Omset & Laba Kotor per Produk
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/70 font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Qty Terjual</th>
                <th className="px-4 py-3">Omset</th>
                <th className="px-4 py-3">Total HPP</th>
                <th className="px-4 py-3">Laba Kotor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {perProductBreakdown.map((item) => (
                <tr key={item.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-medium text-white">
                    {item.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-300">
                    {item.qty} pcs
                  </td>
                  <td className="px-4 py-3 font-mono text-white">
                    {formatIDR(item.omset)}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-400">
                    {formatIDR(item.totalHpp)}
                  </td>
                  <td
                    className={`px-4 py-3 font-mono font-semibold ${
                      item.labaKotor >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {formatIDR(item.labaKotor)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
