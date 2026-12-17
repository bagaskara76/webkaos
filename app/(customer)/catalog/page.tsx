import type { Metadata } from "next";
import { getPublicProducts } from "@/lib/data/public-catalog";
import { CatalogBrowser } from "@/components/customer/CatalogBrowser";

export const metadata: Metadata = {
  title: "Catalog Pre-Order",
  description:
    "Jelajahi seluruh koleksi kaos pre-order IDIOTS.CIRCLE beserta status PO, pilihan warna, harga, dan jadwal produksi.",
};

export const dynamic = "force-dynamic";

export default async function CatalogPage() {
  const products = await getPublicProducts();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="border-b border-zinc-800 pb-8">
        <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
          Collection & Archive
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-white uppercase sm:text-5xl">
          Pre-Order Catalog
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-zinc-400">
          Lihat seluruh produk kaos, cek jadwal pembukaan dan penutupan PO,
          pilihan warna, serta detail spesifikasi sebelum memesan.
        </p>
      </div>

      <div className="mt-8">
        <CatalogBrowser products={products} />
      </div>
    </div>
  );
}
