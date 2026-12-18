import Link from "next/link";
import Image from "next/image";
import { Instagram } from "lucide-react";
import { BRAND_DESCRIPTION, BRAND_NAME } from "@/lib/constants/brand";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export function Footer() {
  return (
    <footer className="border-t border-zinc-800/80 bg-zinc-950 text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          {/* Brand */}
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <div className="relative h-10 w-24">
                <Image
                  src="/images/logo-idiots-circle.png"
                  alt={BRAND_NAME}
                  fill
                  sizes="96px"
                  className="object-contain object-left"
                />
              </div>
              <span className="font-display text-sm font-bold tracking-[0.25em] text-white uppercase">
                {BRAND_NAME}
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">
              {BRAND_DESCRIPTION}
            </p>
            <div className="mt-6 flex flex-col items-start gap-2.5">
              <WhatsAppButton
                label="Chat Admin (+62 895-3331-56694)"
                variant="outline"
                size="sm"
              />
              <a
                href="https://www.instagram.com/idiots.circle/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 border border-zinc-700 bg-zinc-950 px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-white uppercase transition hover:border-white hover:bg-zinc-900"
              >
                <Instagram className="h-3.5 w-3.5" />
                <span>@idiots.circle</span>
              </a>
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3">
            <p className="font-mono text-[11px] tracking-[0.25em] text-zinc-500 uppercase">
              Navigasi
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/" className="transition hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/catalog" className="transition hover:text-white">
                  Catalog Pre-Order
                </Link>
              </li>
              <li>
                <Link
                  href="/check-order"
                  className="transition hover:text-white"
                >
                  Check Your Order
                </Link>
              </li>
            </ul>
          </div>

          {/* Pre-Order Info */}
          <div className="md:col-span-4">
            <p className="font-mono text-[11px] tracking-[0.25em] text-zinc-500 uppercase">
              Sistem Pre-Order
            </p>
            <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-zinc-400">
              <li>• Katalog produk & jadwal batch PO transparan.</li>
              <li>• Cek status pesanan cukup dengan Nama Lengkap & Kode Pos.</li>
              <li>• Update progress produksi 7 tahap dengan dokumentasi foto.</li>
              <li>• Pembayaran fleksibel (DP atau Lunas) terpantau langsung.</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-zinc-900 pt-8 text-xs text-zinc-500 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <p className="font-mono tracking-wider uppercase">
              Streetwear Pre-Order & Production Tracking
            </p>
            <Link
              href="/admin/login"
              className="border-l border-zinc-800 pl-4 font-mono text-[11px] tracking-wider text-zinc-500 uppercase transition hover:text-white"
            >
              Admin Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
