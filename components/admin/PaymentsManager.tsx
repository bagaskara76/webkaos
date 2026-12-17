"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Search, Pencil, X } from "lucide-react";
import type { PaymentStatus } from "@/types/database";
import { PAYMENT_STATUSES } from "@/lib/constants/brand";
import { calculateRemainingPayment, formatIDR } from "@/lib/utils/format";
import { Badge, getPaymentStatusVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import type { CustomerRow } from "@/components/admin/CustomersManager";

interface PaymentsManagerProps {
  initialRows: CustomerRow[];
}

export function PaymentsManager({ initialRows }: PaymentsManagerProps) {
  const { showToast } = useToast();
  const [rows, setRows] = useState<CustomerRow[]>(initialRows);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>("ALL");

  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [totalPrice, setTotalPrice] = useState("0");
  const [dpAmount, setDpAmount] = useState("0");
  const [paymentStatus, setPaymentStatus] =
    useState<PaymentStatus>("BELUM BAYAR");
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const matchesSearch =
        !q ||
        r.full_name.toLowerCase().includes(q) ||
        r.order_id.toLowerCase().includes(q) ||
        (r.products?.name || "").toLowerCase().includes(q);
      const matchesStatus =
        statusFilter === "ALL" || r.payment_status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  const summary = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.totalValue += r.total_price;
        acc.collected += r.dp_amount;
        acc.remaining += r.remaining_payment;
        return acc;
      },
      { totalValue: 0, collected: 0, remaining: 0 }
    );
  }, [rows]);

  const liveCalc = useMemo(
    () =>
      calculateRemainingPayment(
        Number(totalPrice) || 0,
        Number(dpAmount) || 0,
        paymentStatus
      ),
    [totalPrice, dpAmount, paymentStatus]
  );

  function openEdit(row: CustomerRow) {
    setEditing(row);
    setTotalPrice(String(row.total_price));
    setDpAmount(String(row.dp_amount));
    setPaymentStatus(row.payment_status);
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/payments/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          total_price: Number(totalPrice),
          dp_amount: liveCalc.dpAmount,
          payment_status: paymentStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Gagal memperbarui pembayaran.", "error");
        return;
      }

      setRows((prev) =>
        prev.map((r) => (r.id === editing.id ? data.customer : r))
      );
      showToast(
        `Pembayaran ${editing.order_id} diperbarui ke ${paymentStatus}.`,
        "success"
      );
      setEditing(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-zinc-800 pb-6">
        <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
          Payment Verification
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
          Manajemen Pembayaran
        </h1>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
            Total Nilai Pesanan
          </p>
          <p className="mt-2 font-mono text-xl font-bold text-white">
            {formatIDR(summary.totalValue)}
          </p>
        </div>
        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
            Dana Masuk (DP + Lunas)
          </p>
          <p className="mt-2 font-mono text-xl font-bold text-emerald-400">
            {formatIDR(summary.collected)}
          </p>
        </div>
        <div className="border border-zinc-800 bg-zinc-950 p-5">
          <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
            Sisa Pembayaran Belum Lunas
          </p>
          <p className="mt-2 font-mono text-xl font-bold text-amber-300">
            {formatIDR(summary.remaining)}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-8">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Order ID, nama customer, atau nama produk..."
            className="w-full border border-zinc-800 bg-zinc-900/60 py-2 pr-3 pl-9 text-xs text-white focus:border-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "ALL" | PaymentStatus)
            }
            className="w-full border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-white"
          >
            <option value="ALL">Semua Status Pembayaran</option>
            {PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {filtered.length > 0 ? (
        <div className="overflow-x-auto border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/70 font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Nama Customer</th>
                <th className="px-4 py-3">Produk</th>
                <th className="px-4 py-3">Total Harga</th>
                <th className="px-4 py-3">Nominal DP</th>
                <th className="px-4 py-3">Sisa Bayar</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 bg-zinc-950">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono font-semibold text-white whitespace-nowrap">
                    {row.order_id}
                  </td>
                  <td className="px-4 py-3 font-medium text-white">
                    {row.full_name}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">
                    {row.products?.name || "-"}
                  </td>
                  <td className="px-4 py-3 font-mono text-white whitespace-nowrap">
                    {formatIDR(row.total_price)}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-300 whitespace-nowrap">
                    {formatIDR(row.dp_amount)}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-amber-300 whitespace-nowrap">
                    {formatIDR(row.remaining_payment)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={getPaymentStatusVariant(row.payment_status)}>
                      {row.payment_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEdit(row)}
                      className="inline-flex items-center gap-1 border border-zinc-800 px-3 py-1.5 font-mono text-[11px] text-zinc-200 uppercase hover:border-white"
                    >
                      <Pencil className="h-3 w-3" />
                      Ubah
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="Belum Ada Data Pembayaran"
          description="Data pembayaran muncul otomatis setelah pesanan customer ditambahkan."
        />
      )}

      {/* Edit Modal */}
      {editing ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md border border-zinc-800 bg-zinc-950 p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <p className="font-mono text-xs text-zinc-400">
                  {editing.order_id}
                </p>
                <h2 className="font-display text-base font-bold text-white">
                  Update Pembayaran — {editing.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Status Pembayaran
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) =>
                    setPaymentStatus(e.target.value as PaymentStatus)
                  }
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
                >
                  {PAYMENT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Total Harga (IDR)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={totalPrice}
                  onChange={(e) => setTotalPrice(e.target.value)}
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Nominal DP (IDR)
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={paymentStatus !== "DP"}
                  value={
                    paymentStatus === "DP"
                      ? dpAmount
                      : String(liveCalc.dpAmount)
                  }
                  onChange={(e) => setDpAmount(e.target.value)}
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white disabled:opacity-50"
                />
              </div>

              <div className="border border-zinc-800 bg-zinc-900/40 p-3 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Sisa Pembayaran:</span>
                  <span className="font-bold text-amber-300">
                    {formatIDR(liveCalc.remainingPayment)}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="border border-zinc-800 px-4 py-2 font-mono text-xs text-zinc-300 uppercase"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-white px-5 py-2 font-mono text-xs font-bold text-zinc-950 uppercase hover:bg-zinc-200 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Pembayaran"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
