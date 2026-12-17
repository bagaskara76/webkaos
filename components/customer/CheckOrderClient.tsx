"use client";

import { useState, type FormEvent } from "react";
import { Search, ShieldCheck, AlertCircle } from "lucide-react";
import type { PublicOrderResult } from "@/types/database";
import { OrderCardSkeleton } from "@/components/ui/Skeleton";
import { OrderResultCard } from "@/components/customer/OrderResultCard";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export function CheckOrderClient() {
  const [fullName, setFullName] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orders, setOrders] = useState<PublicOrderResult[] | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = fullName.trim();
    const trimmedPostal = postalCode.trim();

    if (trimmedName.length < 2) {
      setErrorMsg("Masukkan nama lengkap minimal 2 karakter.");
      return;
    }

    if (!/^\d{5}$/.test(trimmedPostal)) {
      setErrorMsg("Kode pos harus berupa 5 digit angka.");
      return;
    }

    setLoading(true);
    setOrders(null);

    try {
      const response = await fetch("/api/check-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: trimmedName,
          postal_code: trimmedPostal,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMsg(
          data.message ||
            "Order not found. Please check your full name and postal code."
        );
        return;
      }

      if (!data.orders || data.orders.length === 0) {
        setErrorMsg(
          "Order not found. Please check your full name and postal code."
        );
        return;
      }

      setOrders(data.orders as PublicOrderResult[]);
    } catch {
      setErrorMsg(
        "Terjadi gangguan saat memeriksa pesanan. Silakan coba lagi beberapa saat."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-10">
      {/* Lookup Form */}
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="full_name"
              className="block font-mono text-[11px] tracking-[0.2em] text-zinc-400 uppercase"
            >
              Nama Lengkap
            </label>
            <input
              id="full_name"
              name="full_name"
              type="text"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Masukkan nama lengkap"
              className="mt-2 w-full border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="postal_code"
              className="block font-mono text-[11px] tracking-[0.2em] text-zinc-400 uppercase"
            >
              Kode Pos
            </label>
            <input
              id="postal_code"
              name="postal_code"
              type="text"
              inputMode="numeric"
              maxLength={5}
              required
              autoComplete="postal-code"
              value={postalCode}
              onChange={(e) =>
                setPostalCode(e.target.value.replace(/\D/g, "").slice(0, 5))
              }
              placeholder="Masukkan kode pos (5 digit)"
              className="mt-2 w-full border border-zinc-800 bg-zinc-900/60 px-4 py-3 font-mono text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-zinc-400" />
            Data alamat lengkap & nomor WhatsApp dirahasiakan demi privasi.
          </p>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 bg-white px-7 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-zinc-950 uppercase transition hover:bg-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Search className="h-3.5 w-3.5" />
            {loading ? "Memeriksa..." : "CHECK MY ORDER"}
          </button>
        </div>

        {errorMsg ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-3 border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="space-y-2">
              <p>{errorMsg}</p>
              <WhatsAppButton
                label="Butuh Bantuan? Hubungi Admin"
                size="sm"
                variant="outline"
              />
            </div>
          </div>
        ) : null}
      </form>

      {/* Loading State */}
      {loading ? (
        <div className="space-y-6">
          <OrderCardSkeleton />
        </div>
      ) : null}

      {/* Search Results */}
      {orders && orders.length > 0 ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
            <p className="font-mono text-xs tracking-wider text-zinc-400 uppercase">
              Ditemukan {orders.length} pesanan terdaftar
            </p>
            <WhatsAppButton label="Hubungi Admin" size="sm" variant="ghost" />
          </div>

          {orders.map((order) => (
            <OrderResultCard key={order.order_id} order={order} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
