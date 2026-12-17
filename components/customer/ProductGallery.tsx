"use client";

import { useState } from "react";
import Image from "next/image";

interface ProductGalleryProps {
  images: string[];
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const validImages = images.filter(Boolean);
  const [activeIndex, setActiveIndex] = useState(0);

  if (validImages.length === 0) {
    return (
      <div className="flex aspect-[4/5] w-full flex-col items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-500">
        <span className="font-mono text-xs tracking-[0.25em] uppercase">
          IDIOTS.CIRCLE
        </span>
        <span className="mt-2 text-xs">Foto produk belum tersedia</span>
      </div>
    );
  }

  const currentImage = validImages[activeIndex] || validImages[0];

  return (
    <div className="space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden border border-zinc-800 bg-zinc-900">
        <Image
          src={currentImage}
          alt={`${productName} - Foto ${activeIndex + 1}`}
          fill
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-cover"
          priority
        />
      </div>

      {validImages.length > 1 ? (
        <div className="grid grid-cols-5 gap-2.5">
          {validImages.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`relative aspect-square overflow-hidden border transition ${
                idx === activeIndex
                  ? "border-white ring-1 ring-white"
                  : "border-zinc-800 opacity-60 hover:opacity-100"
              }`}
              aria-label={`Lihat foto ${idx + 1}`}
            >
              <Image
                src={img}
                alt={`${productName} thumbnail ${idx + 1}`}
                fill
                sizes="100px"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
