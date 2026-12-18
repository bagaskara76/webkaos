"use client";

import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import type { Product, ProductStatus } from "@/types/database";
import { PRODUCT_STATUSES } from "@/lib/constants/brand";
import { ProductCard } from "@/components/customer/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";

interface CatalogBrowserProps {
  products: Product[];
}

const ITEMS_PER_PAGE = 8;

export function CatalogBrowser({ products }: CatalogBrowserProps) {
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"ALL" | ProductStatus>(
    "ALL"
  );
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">(
    "newest"
  );
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = products.filter((product) => {
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q);

      const matchesStatus =
        selectedStatus === "ALL" || product.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    return [...filtered].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [products, search, selectedStatus, sortBy]);

  const paginated = filteredProducts.slice(0, visibleCount);
  const hasMore = visibleCount < filteredProducts.length;

  return (
    <div className="space-y-8">
      {/* Filter & Search Bar */}
      <div className="grid gap-3 border border-zinc-800 bg-zinc-950 p-4 md:grid-cols-12">
        <div className="relative md:col-span-6">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            placeholder="Cari nama kaos atau deskripsi..."
            className="w-full border border-zinc-800 bg-zinc-900/60 py-2.5 pr-3 pl-9 text-sm text-white placeholder:text-zinc-500 focus:border-white focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value as "ALL" | ProductStatus);
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            aria-label="Filter status PO"
            className="w-full border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none"
          >
            <option value="ALL" className="bg-zinc-950">
              Semua Status
            </option>
            {PRODUCT_STATUSES.map((status) => (
              <option key={status} value={status} className="bg-zinc-950">
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "newest" | "price-asc" | "price-desc")
            }
            aria-label="Urutkan produk"
            className="w-full border border-zinc-800 bg-zinc-900/60 px-3 py-2.5 text-sm text-white focus:border-white focus:outline-none"
          >
            <option value="newest" className="bg-zinc-950">
              Terbaru
            </option>
            <option value="price-asc" className="bg-zinc-950">
              Harga Terendah
            </option>
            <option value="price-desc" className="bg-zinc-950">
              Harga Tertinggi
            </option>
          </select>
        </div>
      </div>

      {/* Count Info */}
      <div className="flex items-center justify-between text-xs text-zinc-500">
        <p className="inline-flex items-center gap-2 font-mono uppercase">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Menampilkan {paginated.length} dari {filteredProducts.length} produk
        </p>
        {search || selectedStatus !== "ALL" ? (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedStatus("ALL");
              setVisibleCount(ITEMS_PER_PAGE);
            }}
            className="font-mono text-zinc-300 underline underline-offset-4 hover:text-white"
          >
            Reset Filter
          </button>
        ) : null}
      </div>

      {/* Product Grid */}
      {paginated.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {paginated.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {hasMore ? (
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
                className="border border-zinc-700 bg-zinc-950 px-8 py-3 font-mono text-xs font-semibold tracking-[0.2em] text-white uppercase transition hover:border-white hover:bg-zinc-900"
              >
                Load More Products
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <EmptyState
          title="Belum Ada Produk yang Cocok"
          description={
            products.length === 0
              ? "Katalog produk pre-order akan tampil di sini setelah admin menambahkan produk melalui dashboard."
              : "Coba ubah kata kunci pencarian atau reset filter kategori dan status PO."
          }
        />
      )}
    </div>
  );
}
