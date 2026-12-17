import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Ruler, Shirt } from "lucide-react";
import { getPublicProductBySlug } from "@/lib/data/public-catalog";
import { formatIDR, formatIndonesianDate } from "@/lib/utils/format";
import { Badge, getProductStatusVariant } from "@/components/ui/Badge";
import { ProductGallery } from "@/components/customer/ProductGallery";
import { SizeChartTable } from "@/components/customer/SizeChartTable";
import { SizeMatcher } from "@/components/customer/SizeMatcher";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

export const dynamic = "force-dynamic";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);

  if (!product) {
    return { title: "Produk Tidak Ditemukan" };
  }

  return {
    title: product.name,
    description: product.description.slice(0, 155),
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;
  const product = await getPublicProductBySlug(slug);

  if (!product) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <Link
        href="/catalog"
        className="inline-flex items-center gap-2 font-mono text-xs tracking-wider text-zinc-400 uppercase transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Katalog
      </Link>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        {/* Left: Gallery */}
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        {/* Right: Info */}
        <div className="space-y-8 lg:col-span-6">
          <div className="border-b border-zinc-800 pb-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant={getProductStatusVariant(product.status)}>
                PO {product.status}
              </Badge>
              <span className="font-mono text-xs tracking-widest text-zinc-500 uppercase">
                {product.category}
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-white uppercase sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-4 font-mono text-2xl font-bold text-white">
              {formatIDR(product.price)}
            </p>
          </div>

          {/* Description */}
          <div>
            <h2 className="font-mono text-[11px] tracking-[0.25em] text-zinc-500 uppercase">
              Deskripsi Produk
            </h2>
            <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
              {product.description}
            </p>
          </div>

          {/* Colors & Sizes */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.25em] text-zinc-500 uppercase">
                <Shirt className="h-3.5 w-3.5" />
                Pilihan Warna
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.colors.map((color) => (
                  <span
                    key={color}
                    className="border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-xs text-zinc-200"
                  >
                    {color}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.25em] text-zinc-500 uppercase">
                <Ruler className="h-3.5 w-3.5" />
                Pilihan Ukuran
              </h2>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <span
                    key={size}
                    className="border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 font-mono text-xs text-zinc-200"
                  >
                    {size}
                  </span>
                ))}
              </div>
              <div className="mt-4">
                <SizeMatcher
                  availableSizes={product.sizes}
                  sizeChart={product.size_chart}
                />
              </div>
            </div>
          </div>

          {/* PO Timeline Metadata */}
          <div className="grid gap-4 border border-zinc-800 bg-zinc-900/20 p-5 sm:grid-cols-3">
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
                <Calendar className="h-3 w-3" />
                PO Dibuka
              </p>
              <p className="mt-1 font-mono text-xs font-medium text-white">
                {formatIndonesianDate(product.po_start_date)}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
                <Calendar className="h-3 w-3" />
                PO Ditutup
              </p>
              <p className="mt-1 font-mono text-xs font-medium text-white">
                {formatIndonesianDate(product.po_end_date)}
              </p>
            </div>
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
                <Clock className="h-3 w-3" />
                Estimasi Produksi
              </p>
              <p className="mt-1 font-mono text-xs font-medium text-white">
                {product.estimated_production || "-"}
              </p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <WhatsAppButton
              label="Pesan / Tanya via WhatsApp"
              message={`Halo Admin, saya ingin bertanya mengenai Pre-Order kaos "${product.name}".`}
              variant="primary"
              size="lg"
              className="flex-1"
            />
            <Link
              href="/check-order"
              className="inline-flex items-center justify-center border border-zinc-700 px-6 py-3.5 font-mono text-xs font-semibold tracking-[0.2em] text-white uppercase transition hover:border-white hover:bg-zinc-900"
            >
              Cek Pesanan
            </Link>
          </div>

          {/* Size Chart */}
          <div className="space-y-3 pt-2">
            <h2 className="font-mono text-[11px] tracking-[0.25em] text-zinc-500 uppercase">
              Size Chart (Panduan Ukuran)
            </h2>
            <SizeChartTable rows={product.size_chart} />
          </div>
        </div>
      </div>
    </div>
  );
}
