import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Calendar } from "lucide-react";
import type { Product } from "@/types/database";
import { formatIDR, formatIndonesianDate } from "@/lib/utils/format";
import { Badge, getProductStatusVariant } from "@/components/ui/Badge";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const coverImage = product.images?.[0] || null;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col border border-zinc-800/90 bg-zinc-950 transition duration-300 hover:border-zinc-500"
    >
      {/* Image */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-900">
        {coverImage ? (
          <Image
            src={coverImage}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-zinc-900 text-zinc-600">
            <span className="font-mono text-[10px] tracking-[0.25em] uppercase">
              IDIOTS.CIRCLE
            </span>
            <span className="mt-1 text-xs">No Product Image</span>
          </div>
        )}

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <Badge variant={getProductStatusVariant(product.status)}>
            {product.status}
          </Badge>
          {product.is_featured ? (
            <span className="border border-white/30 bg-black/75 px-2 py-0.5 font-mono text-[10px] tracking-widest text-white uppercase backdrop-blur-xs">
              Featured
            </span>
          ) : null}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
              {product.category}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
          </div>

          <h3 className="mt-1.5 font-display text-base font-semibold tracking-tight text-white line-clamp-1">
            {product.name}
          </h3>

          <p className="mt-1 text-xs leading-relaxed text-zinc-400 line-clamp-2">
            {product.description}
          </p>
        </div>

        <div className="mt-4 space-y-2.5 border-t border-zinc-900 pt-3">
          {/* Colors */}
          {product.colors?.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {product.colors.slice(0, 4).map((color) => (
                <span
                  key={color}
                  className="border border-zinc-800 bg-zinc-900/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
                >
                  {color}
                </span>
              ))}
              {product.colors.length > 4 ? (
                <span className="px-1 py-0.5 font-mono text-[10px] text-zinc-500">
                  +{product.colors.length - 4}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="flex items-end justify-between gap-2">
            <p className="font-mono text-sm font-semibold text-white">
              {formatIDR(product.price)}
            </p>
            {product.po_end_date ? (
              <p className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                <Calendar className="h-3 w-3" />
                Tutup {formatIndonesianDate(product.po_end_date)}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
