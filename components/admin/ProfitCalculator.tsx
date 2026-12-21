"use client";

import { useEffect, useMemo, useState } from "react";
import {
  TrendingUp,
  Calculator,
  Wallet,
  Percent,
  Plus,
  Trash2,
  Save,
} from "lucide-react";
import type { Product } from "@/types/database";
import { formatIDR } from "@/lib/utils/format";
import { useToast } from "@/components/ui/Toast";

export interface ProfitCustomerItem {
  id: string;
  product_id: string;
  total_price: number;
  dp_amount: number;
  remaining_payment: number;
  payment_status: string;
}

interface ExpenseItem {
  id: string;
  label: string;
  amount: string;
  perOrder?: boolean;
}

function isPerOrderItem(item: ExpenseItem): boolean {
  return Boolean(item.perOrder || item.id === "exp-vendor");
}

function calcItemTotal(item: ExpenseItem, orderCount: number): number {
  const unitAmount = Math.max(0, Number(item.amount) || 0);
  return isPerOrderItem(item) ? unitAmount * orderCount : unitAmount;
}

interface ProfitCalculatorProps {
  products: Pick<Product, "id" | "name" | "price">[];
  customers: ProfitCustomerItem[];
}

const DEFAULT_EXPENSES: ExpenseItem[] = [
  { id: "exp-vendor", label: "Harga Kaos pada Vendor", amount: "0", perOrder: true },
  { id: "exp-sticker", label: "Cetak Stiker", amount: "0" },
  { id: "exp-design", label: "Jasa Membuat Desain", amount: "0" },
  { id: "exp-other", label: "Pritilan Lainnya (Plastik, Hangtag, dll.)", amount: "0" },
];

export function ProfitCalculator({
  products,
  customers,
}: ProfitCalculatorProps) {
  const { showToast } = useToast();
  const [selectedProductId, setSelectedProductId] = useState<string>("ALL");
  const [expenses, setExpenses] = useState<ExpenseItem[]>(DEFAULT_EXPENSES);

  const isAllProducts = selectedProductId === "ALL";
  const storageKey = `idiots-circle-expenses-${selectedProductId}`;

  const [allExpensesSum, setAllExpensesSum] = useState<number>(0);

  useEffect(() => {
    if (isAllProducts) {
      let total = 0;
      for (const p of products) {
        try {
          const saved = window.localStorage.getItem(
            `idiots-circle-expenses-${p.id}`
          );
          if (saved) {
            const parsed = JSON.parse(saved) as ExpenseItem[];
            if (Array.isArray(parsed)) {
              const prodOrderCount = customers.filter(
                (c) => c.product_id === p.id
              ).length;
              total += parsed.reduce(
                (s, item) => s + calcItemTotal(item, prodOrderCount),
                0
              );
            }
          }
        } catch {
          // Ignore parse errors
        }
      }
      setAllExpensesSum(total);
      return;
    }

    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ExpenseItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setExpenses(parsed);
          return;
        }
      }
      setExpenses(DEFAULT_EXPENSES);
    } catch {
      setExpenses(DEFAULT_EXPENSES);
    }
  }, [storageKey, isAllProducts, products, customers]);

  function updateExpenses(next: ExpenseItem[]) {
    setExpenses(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function addExpenseRow() {
    updateExpenses([
      ...expenses,
      {
        id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label: "",
        amount: "0",
      },
    ]);
  }

  function updateExpenseRow(
    id: string,
    field: "label" | "amount",
    value: string
  ) {
    updateExpenses(
      expenses.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
  }

  function removeExpenseRow(id: string) {
    if (expenses.length <= 1) {
      updateExpenses([{ id: `exp-${Date.now()}`, label: "", amount: "0" }]);
      return;
    }
    updateExpenses(expenses.filter((item) => item.id !== id));
  }

  function handleSaveExpenses() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(expenses));
      const productLabel =
        selectedProductId === "ALL"
          ? "Semua Produk"
          : products.find((p) => p.id === selectedProductId)?.name || "Produk";
      showToast(`Pengeluaran untuk ${productLabel} berhasil disimpan.`, "success");
    } catch {
      showToast("Gagal menyimpan pengeluaran ke browser.", "error");
    }
  }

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

    const totalModal = isAllProducts
      ? allExpensesSum
      : expenses.reduce((sum, item) => sum + calcItemTotal(item, qty), 0);
    const profitBersih = omset - totalModal;
    const marginPct = omset > 0 ? (profitBersih / omset) * 100 : 0;

    return {
      qty,
      omset,
      danaMasuk,
      sisaTagihan,
      totalModal,
      profitBersih,
      marginPct,
    };
  }, [filteredCustomers, expenses, isAllProducts, allExpensesSum]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
            Financial Analytics
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
            Hitung Profit, Omset & Pengeluaran
          </h1>
          <p className="mt-2 text-xs text-zinc-400">
            Omset dihitung otomatis dari data pesanan customer. Catat semua
            biaya (kaos vendor, stiker, jasa desain, pritilan, dll.) di bawah
            ini untuk menghitung profit bersih.
          </p>
        </div>

        <div className="w-full sm:w-64">
          <label className="block font-mono text-[10px] text-zinc-400 uppercase">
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
              Total Pengeluaran / Modal
            </span>
            <Calculator className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-amber-300">
            {formatIDR(metrics.totalModal)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            {isAllProducts
              ? `Akumulasi dari ${products.length} ART`
              : `Dari ${expenses.length} item pengeluaran`}
          </p>
        </div>

        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Profit / Laba Bersih
            </span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <p
            className={`mt-3 font-mono text-2xl font-bold ${
              metrics.profitBersih >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {formatIDR(metrics.profitBersih)}
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            Sisa Piutang: {formatIDR(metrics.sisaTagihan)}
          </p>
        </div>

        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between text-zinc-500">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              Margin Profit
            </span>
            <Percent className="h-4 w-4 text-emerald-400" />
          </div>
          <p
            className={`mt-3 font-mono text-2xl font-bold ${
              metrics.marginPct >= 0 ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {metrics.marginPct.toFixed(1)}%
          </p>
          <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
            Omset − Total Pengeluaran
          </p>
        </div>
      </div>

      {/* Itemized Expenses List (Only shown when a specific ART is selected) */}
      {isAllProducts ? (
        <div className="border border-zinc-800 bg-zinc-950 p-6 text-center">
          <p className="font-mono text-xs font-semibold text-white uppercase">
            Ringkasan Semua Produk (Akumulasi Otomatis)
          </p>
          <p className="mt-2 text-xs text-zinc-400">
            Total pengeluaran di atas dihitung otomatis dari masing-masing ART
            t-shirt. Pilih salah satu produk pada{" "}
            <strong className="text-white">Filter Produk</strong> di kanan atas
            untuk mengisi atau mengubah rincian pengeluaran per ART.
          </p>
        </div>
      ) : (
        <div className="border border-zinc-800 bg-zinc-950 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h2 className="font-display text-base font-semibold text-white uppercase">
              Daftar Pengeluaran & Modal Produksi
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Tulis nama pengeluaran dan nominalnya. Anda bisa menambah atau
              menghapus item sesuai kebutuhan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addExpenseRow}
              className="inline-flex items-center gap-1.5 border border-zinc-700 bg-zinc-950 px-4 py-2 font-mono text-xs font-semibold text-white uppercase transition hover:border-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Item
            </button>
            <button
              type="button"
              onClick={handleSaveExpenses}
              className="inline-flex items-center gap-1.5 bg-white px-4 py-2 font-mono text-xs font-bold text-zinc-950 uppercase transition hover:bg-zinc-200"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan
            </button>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {expenses.map((item, idx) => (
            <div
              key={item.id}
              className="grid gap-3 border border-zinc-900 bg-zinc-900/30 p-3 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-7">
                <label className="block font-mono text-[10px] text-zinc-500 uppercase sm:hidden">
                  Nama Pengeluaran #{idx + 1}
                </label>
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) =>
                    updateExpenseRow(item.id, "label", e.target.value)
                  }
                  placeholder={`Contoh: Harga Kaos Vendor / Stiker / Desain`}
                  className="w-full border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block font-mono text-[10px] text-zinc-500 uppercase sm:hidden">
                  Harga / Nominal (IDR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={item.amount}
                  onChange={(e) =>
                    updateExpenseRow(item.id, "amount", e.target.value)
                  }
                  placeholder="0"
                  className="w-full border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                />
                {isPerOrderItem(item) ? (
                  <p className="mt-1 font-mono text-[11px] text-amber-300">
                    × {metrics.qty} pesanan ={" "}
                    {formatIDR(calcItemTotal(item, metrics.qty))}
                  </p>
                ) : null}
              </div>

              <div className="flex justify-end sm:col-span-1">
                <button
                  type="button"
                  onClick={() => removeExpenseRow(item.id)}
                  className="inline-flex items-center justify-center border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-300 transition hover:bg-rose-500/20"
                  aria-label="Hapus item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4 font-mono text-sm">
          <span className="text-zinc-400 uppercase">Total Pengeluaran:</span>
          <span className="text-lg font-bold text-amber-300">
            {formatIDR(metrics.totalModal)}
          </span>
        </div>
      </div>
      )}
    </div>
  );
}
