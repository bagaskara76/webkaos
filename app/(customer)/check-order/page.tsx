import type { Metadata } from "next";
import { CheckOrderClient } from "@/components/customer/CheckOrderClient";

export const metadata: Metadata = {
  title: "Check Your Order",
  description:
    "Cek status pendaftaran Pre-Order, pembayaran (DP / Lunas), serta progress produksi kaos IDIOTS.CIRCLE dengan nama lengkap dan kode pos.",
};

export default function CheckOrderPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="font-mono text-[11px] tracking-[0.35em] text-zinc-500 uppercase">
          Pre-Order Verification & Tracking
        </p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white uppercase sm:text-5xl">
          CHECK YOUR ORDER
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-zinc-400">
          Masukkan <strong className="text-white">Nama Lengkap</strong> dan{" "}
          <strong className="text-white">Kode Pos</strong> alamat pengiriman
          Anda untuk mengecek daftar pesanan, status pembayaran, serta timeline
          dan dokumentasi produksi.
        </p>
      </div>

      <div className="mt-10">
        <CheckOrderClient />
      </div>
    </div>
  );
}
