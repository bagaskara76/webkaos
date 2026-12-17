import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2, Layers, PackageCheck, Search } from "lucide-react";
import {
  BRAND_DESCRIPTION,
  BRAND_NAME,
  BRAND_TAGLINE,
} from "@/lib/constants/brand";
import { getPublicProducts } from "@/lib/data/public-catalog";
import { ProductCard } from "@/components/customer/ProductCard";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { EmptyState } from "@/components/ui/EmptyState";

export const dynamic = "force-dynamic";

const PO_STEPS = [
  {
    step: "01",
    title: "Pilih Produk PO",
    description:
      "Jelajahi katalog kaos edisi terbatas, cek detail bahan, pilihan warna, dan size chart sebelum masa PO ditutup.",
    icon: Layers,
  },
  {
    step: "02",
    title: "Pesan & Pembayaran",
    description:
      "Hubungi admin via WhatsApp untuk konfirmasi pesanan. Tersedia skema pembayaran DP maupun langsung Lunas.",
    icon: CheckCircle2,
  },
  {
    step: "03",
    title: "Pantau Produksi",
    description:
      "Cek pesananmu di halaman Check Order cukup dengan Nama Lengkap & Kode Pos untuk memantau 7 tahap produksi.",
    icon: Search,
  },
  {
    step: "04",
    title: "Selesai & Dikirim",
    description:
      "Setelah finishing dan QC selesai, dokumentasi foto diunggah dan paket siap dikirim atau diambil.",
    icon: PackageCheck,
  },
];

export default async function HomePage() {
  const products = await getPublicProducts();
  const featuredProducts = products.filter((p) => p.is_featured).slice(0, 4);
  const latestProducts = products.slice(0, 8);

  return (
    <div className="bg-zinc-950">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 50% 0%, rgba(255,255,255,0.18), transparent 60%)",
          }}
        />
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="font-mono text-xs tracking-[0.35em] text-zinc-400 uppercase">
                {BRAND_NAME} — Official Pre-Order Platform
              </p>
              <h1 className="mt-5 font-display text-4xl leading-[1.05] font-bold tracking-tight text-white sm:text-6xl lg:text-7xl">
                {BRAND_TAGLINE}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
                {BRAND_DESCRIPTION}
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-2 bg-white px-7 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-zinc-950 uppercase transition hover:bg-zinc-200"
                >
                  Explore Collection
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/check-order"
                  className="inline-flex items-center gap-2 border border-zinc-700 bg-zinc-950 px-7 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase transition hover:border-white hover:bg-zinc-900"
                >
                  Track Your Order
                </Link>
                <WhatsAppButton
                  label="Tanya Admin"
                  variant="ghost"
                  size="lg"
                />
              </div>
            </div>

            {/* Editorial Brand Emblem Card */}
            <div className="lg:col-span-4">
              <div className="border border-zinc-800 bg-zinc-900/30 p-8 sm:p-10">
                <div className="relative mx-auto aspect-[4/3] w-full max-w-[260px]">
                  <Image
                    src="/images/logo-idiots-circle.png"
                    alt={`${BRAND_NAME} Emblem`}
                    fill
                    sizes="260px"
                    className="object-contain"
                    priority
                  />
                </div>
                <div className="mt-6 border-t border-zinc-800 pt-5 text-center">
                  <p className="font-mono text-[11px] tracking-[0.25em] text-zinc-400 uppercase">
                    Batch Production System
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Transparan dari pembukaan PO hingga pengiriman.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PRE-ORDER */}
      <section className="border-b border-zinc-800/80 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
                Selected Drops
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
                Featured Pre-Order
              </h2>
            </div>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 font-mono text-xs tracking-widest text-zinc-300 uppercase transition hover:text-white"
            >
              Semua Produk
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10">
            {featuredProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Belum Ada Featured Pre-Order"
                description="Produk PO unggulan yang ditandai oleh admin akan tampil secara otomatis di bagian ini."
                action={
                  <Link
                    href="/catalog"
                    className="inline-flex items-center gap-2 border border-zinc-700 px-5 py-2.5 font-mono text-xs tracking-wider text-white uppercase hover:border-white"
                  >
                    Buka Katalog
                  </Link>
                }
              />
            )}
          </div>
        </div>
      </section>

      {/* LATEST COLLECTION */}
      <section className="border-b border-zinc-800/80 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
                Catalog Archive
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
                Latest Collection
              </h2>
            </div>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 font-mono text-xs tracking-widest text-zinc-300 uppercase transition hover:text-white"
            >
              Lihat Katalog Lengkap
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-10">
            {latestProducts.length > 0 ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {latestProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="Koleksi Terbaru Segera Hadir"
                description="Katalog produk kaos pre-order akan muncul di sini setelah admin mengunggah produk."
              />
            )}
          </div>
        </div>
      </section>

      {/* PRE-ORDER PROCESS */}
      <section className="border-b border-zinc-800/80 bg-zinc-900/20 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
              How It Works
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
              Informasi Proses Pre-Order
            </h2>
            <p className="mt-3 text-sm text-zinc-400">
              Setiap batch produksi tercatat rapi agar kamu selalu tahu status
              pesanan dan progres pengerjaan kaosmu.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PO_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="border border-zinc-800 bg-zinc-950 p-6 transition hover:border-zinc-600"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold tracking-widest text-zinc-500">
                      STEP {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-zinc-300" />
                  </div>
                  <h3 className="mt-5 font-display text-base font-semibold text-white uppercase">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 border border-zinc-800 bg-zinc-900/30 p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-400 uppercase">
                Order Verification & Support
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
                Sudah Ikut Pre-Order? Cek Status Pesananmu Sekarang.
              </h2>
              <p className="mt-3 text-sm text-zinc-400">
                Masukkan nama lengkap dan kode pos untuk memastikan namamu
                terdaftar, melihat status pembayaran (DP / Lunas), dan memantau
                foto dokumentasi produksi.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/check-order"
                className="bg-white px-6 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-zinc-950 uppercase transition hover:bg-zinc-200"
              >
                Check Your Order
              </Link>
              <WhatsAppButton
                label="Chat WhatsApp"
                variant="outline"
                size="lg"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
