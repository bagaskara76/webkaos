"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  X,
  Star,
  ExternalLink,
} from "lucide-react";
import type {
  Product,
  ProductStatus,
  SizeChartRow,
  TShirtSize,
} from "@/types/database";
import {
  DEFAULT_SIZE_CHART,
  PRODUCT_CATEGORIES,
  PRODUCT_STATUSES,
  T_SHIRT_SIZES,
} from "@/lib/constants/brand";
import { formatIDR, formatIndonesianDate } from "@/lib/utils/format";
import { Badge, getProductStatusVariant } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";

interface ProductsManagerProps {
  initialProducts: Product[];
}

interface ProductFormState {
  name: string;
  category: string;
  description: string;
  price: string;
  images: string[];
  colorsText: string;
  sizes: TShirtSize[];
  size_chart: SizeChartRow[];
  po_start_date: string;
  po_end_date: string;
  estimated_production: string;
  status: ProductStatus;
  is_featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: "",
  category: PRODUCT_CATEGORIES[0],
  description: "",
  price: "185000",
  images: [],
  colorsText: "Hitam, Putih",
  sizes: ["S", "M", "L", "XL", "XXL"],
  size_chart: DEFAULT_SIZE_CHART,
  po_start_date: "",
  po_end_date: "",
  estimated_production: "2–3 Minggu setelah PO ditutup",
  status: "OPEN",
  is_featured: false,
};

export function ProductsManager({ initialProducts }: ProductsManagerProps) {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openCreateModal() {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditingProduct(product);
    setForm({
      name: product.name,
      category: product.category || PRODUCT_CATEGORIES[0],
      description: product.description,
      price: String(product.price),
      images: product.images || [],
      colorsText: (product.colors || []).join(", "),
      sizes: product.sizes?.length ? product.sizes : ["S", "M", "L", "XL"],
      size_chart: product.size_chart?.length
        ? product.size_chart
        : DEFAULT_SIZE_CHART,
      po_start_date: product.po_start_date || "",
      po_end_date: product.po_end_date || "",
      estimated_production: product.estimated_production || "",
      status: product.status,
      is_featured: product.is_featured,
    });
    setModalOpen(true);
  }

  function toggleSize(size: TShirtSize) {
    setForm((prev) => {
      const exists = prev.sizes.includes(size);
      const next = exists
        ? prev.sizes.filter((s) => s !== size)
        : [...prev.sizes, size];
      return { ...prev, sizes: next };
    });
  }

  function updateSizeChartRow(
    index: number,
    field: "chest_cm" | "length_cm" | "sleeve_cm",
    value: string
  ) {
    const num = Number(value) || 0;
    setForm((prev) => {
      const next = [...prev.size_chart];
      const current = next[index];
      if (!current) return prev;
      next[index] = { ...current, [field]: num };
      return { ...prev, size_chart: next };
    });
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls: string[] = [];

      for (const file of Array.from(files)) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          showToast(
            `${file.name}: Format wajib JPG, PNG, atau WEBP.`,
            "error"
          );
          continue;
        }
        if (file.size > 5 * 1024 * 1024) {
          showToast(`${file.name}: Ukuran maksimal 5 MB.`, "error");
          continue;
        }

        const fd = new FormData();
        fd.append("file", file);
        fd.append("bucket", "product-images");

        const res = await fetch("/api/admin/upload", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          showToast(data.message || "Gagal mengunggah foto.", "error");
          continue;
        }
        uploadedUrls.push(data.url);
      }

      if (uploadedUrls.length > 0) {
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, ...uploadedUrls].slice(0, 10),
        }));
        showToast(`${uploadedUrls.length} foto berhasil diunggah.`, "success");
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const colors = form.colorsText
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);

    if (colors.length === 0) {
      showToast("Minimal isi 1 pilihan warna.", "error");
      return;
    }

    if (form.sizes.length === 0) {
      showToast("Minimal pilih 1 ukuran kaos.", "error");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        category: form.category,
        description: form.description,
        price: Number(form.price),
        images: form.images,
        colors,
        sizes: form.sizes,
        size_chart: form.size_chart,
        po_start_date: form.po_start_date || null,
        po_end_date: form.po_end_date || null,
        estimated_production: form.estimated_production || null,
        status: form.status,
        is_featured: form.is_featured,
      };

      const url = editingProduct
        ? `/api/admin/products/${editingProduct.id}`
        : "/api/admin/products";
      const method = editingProduct ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.message || "Gagal menyimpan produk.", "error");
        return;
      }

      if (editingProduct) {
        setProducts((prev) =>
          prev.map((p) => (p.id === editingProduct.id ? data.product : p))
        );
        showToast("Produk berhasil diperbarui.", "success");
      } else {
        setProducts((prev) => [data.product, ...prev]);
        showToast(
          "Produk baru & Batch 1 produksi berhasil dibuat.",
          "success"
        );
      }

      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Gagal menghapus produk.", "error");
        return;
      }
      setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      showToast("Produk berhasil dihapus.", "success");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
            Catalog Management
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
            Manajemen Produk PO
          </h1>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 bg-white px-5 py-2.5 font-mono text-xs font-bold tracking-wider text-zinc-950 uppercase transition hover:bg-zinc-200"
        >
          <Plus className="h-4 w-4" />
          Tambah Produk
        </button>
      </div>

      {products.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-col justify-between border border-zinc-800 bg-zinc-950"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-zinc-800 bg-zinc-900">
                  {product.images?.[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-mono text-xs text-zinc-600">
                      NO IMAGE
                    </div>
                  )}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <Badge variant={getProductStatusVariant(product.status)}>
                      {product.status}
                    </Badge>
                    {product.is_featured ? (
                      <span className="inline-flex items-center gap-1 border border-amber-400/40 bg-black/80 px-2 py-0.5 font-mono text-[10px] text-amber-300 uppercase">
                        <Star className="h-2.5 w-2.5 fill-amber-300" />
                        Featured
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="p-5">
                  <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                    {product.category}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-white">
                    {product.name}
                  </h3>
                  <p className="mt-1 font-mono text-sm font-bold text-white">
                    {formatIDR(product.price)}
                  </p>
                  <p className="mt-2 text-xs text-zinc-400 line-clamp-2">
                    {product.description}
                  </p>

                  <div className="mt-4 space-y-1 border-t border-zinc-900 pt-3 font-mono text-[11px] text-zinc-500">
                    <p>Warna: {product.colors.join(", ")}</p>
                    <p>
                      PO: {formatIndonesianDate(product.po_start_date)} –{" "}
                      {formatIndonesianDate(product.po_end_date)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-800 px-5 py-3">
                <a
                  href={`/products/${product.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-400 uppercase hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Preview
                </a>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(product)}
                    className="inline-flex items-center gap-1 border border-zinc-800 px-3 py-1.5 font-mono text-[11px] text-zinc-200 uppercase hover:border-white"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    className="inline-flex items-center gap-1 border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-mono text-[11px] text-rose-300 uppercase hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3 w-3" />
                    Hapus
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          title="Belum Ada Produk PO"
          description="Tambahkan produk kaos pre-order pertama Anda untuk menampilkannya di katalog publik dan mulai mencatat pesanan."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-white px-5 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase"
            >
              + Tambah Produk Pertama
            </button>
          }
        />
      )}

      {/* Create / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/85 p-4 py-10"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h2 className="font-display text-lg font-bold text-white uppercase">
                {editingProduct ? "Edit Produk PO" : "Tambah Produk PO Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Nama Produk *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="IDIOTS.CIRCLE Heavyweight Boxy Tee"
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Kategori *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Harga (IDR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Status PO *
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        status: e.target.value as ProductStatus,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  >
                    {PRODUCT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-zinc-200">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          is_featured: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-white"
                    />
                    Tampilkan di Featured PO
                  </label>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Deskripsi Lengkap *
                </label>
                <textarea
                  rows={4}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Detail bahan (e.g. Cotton Combed 20s 240gsm), jenis sablon, cutting..."
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                />
              </div>

              {/* Upload Photos */}
              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Foto Produk (JPG/PNG/WEBP, Maks 5MB)
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 border border-dashed border-zinc-700 bg-zinc-900/50 px-4 py-2.5 font-mono text-xs text-zinc-200 hover:border-white">
                    <Upload className="h-4 w-4" />
                    {uploading ? "Mengunggah..." : "Pilih & Upload Foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      disabled={uploading}
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <span className="text-xs text-zinc-500">
                    {form.images.length} / 10 foto terunggah
                  </span>
                </div>

                {form.images.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {form.images.map((url, idx) => (
                      <div
                        key={url}
                        className="relative h-20 w-20 border border-zinc-800 bg-zinc-900"
                      >
                        <Image
                          src={url}
                          alt={`Foto ${idx + 1}`}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-2 -right-2 bg-rose-600 p-0.5 text-white"
                          aria-label="Hapus foto"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              {/* Colors & Sizes */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Pilihan Warna (pisahkan dengan koma) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.colorsText}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        colorsText: e.target.value,
                      }))
                    }
                    placeholder="Hitam, Putih, Washed Charcoal"
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Pilihan Ukuran *
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {T_SHIRT_SIZES.map((sz) => {
                      const active = form.sizes.includes(sz);
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => toggleSize(sz)}
                          className={`border px-3 py-1.5 font-mono text-xs transition ${
                            active
                              ? "border-white bg-white font-bold text-zinc-950"
                              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {sz}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* PO Dates */}
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    PO Dibuka
                  </label>
                  <input
                    type="date"
                    value={form.po_start_date}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        po_start_date: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    PO Ditutup
                  </label>
                  <input
                    type="date"
                    value={form.po_end_date}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        po_end_date: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-xs text-white focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Estimasi Produksi
                  </label>
                  <input
                    type="text"
                    value={form.estimated_production}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        estimated_production: e.target.value,
                      }))
                    }
                    placeholder="2–3 Minggu"
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Editable Size Chart */}
              <div>
                <p className="font-mono text-[11px] text-zinc-400 uppercase">
                  Size Chart (cm)
                </p>
                <div className="mt-2 overflow-x-auto border border-zinc-800">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="border-b border-zinc-800 bg-zinc-900 text-zinc-400">
                      <tr>
                        <th className="px-3 py-2">Size</th>
                        <th className="px-3 py-2">Lebar Dada</th>
                        <th className="px-3 py-2">Panjang</th>
                        <th className="px-3 py-2">Lengan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900">
                      {form.size_chart.map((row, idx) => (
                        <tr key={row.size}>
                          <td className="px-3 py-1.5 font-bold text-white">
                            {row.size}
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              value={row.chest_cm}
                              onChange={(e) =>
                                updateSizeChartRow(
                                  idx,
                                  "chest_cm",
                                  e.target.value
                                )
                              }
                              className="w-20 border border-zinc-800 bg-zinc-900 px-2 py-1 text-white"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              value={row.length_cm}
                              onChange={(e) =>
                                updateSizeChartRow(
                                  idx,
                                  "length_cm",
                                  e.target.value
                                )
                              }
                              className="w-20 border border-zinc-800 bg-zinc-900 px-2 py-1 text-white"
                            />
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              value={row.sleeve_cm ?? 22}
                              onChange={(e) =>
                                updateSizeChartRow(
                                  idx,
                                  "sleeve_cm",
                                  e.target.value
                                )
                              }
                              className="w-20 border border-zinc-800 bg-zinc-900 px-2 py-1 text-white"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-zinc-800 px-5 py-2.5 font-mono text-xs text-zinc-300 uppercase hover:border-zinc-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="bg-white px-6 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase hover:bg-zinc-200 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Produk"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Produk?"
        description={`Produk "${deleteTarget?.name || ""}" akan dihapus permanen. Produk yang sudah memiliki data customer tidak dapat dihapus.`}
        confirmLabel="Ya, Hapus"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
