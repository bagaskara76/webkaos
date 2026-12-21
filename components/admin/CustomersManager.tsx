"use client";

import { useMemo, useState, type FormEvent } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  Plus,
  Search,
  Download,
  FileSpreadsheet,
  FileText,
  Eye,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import type {
  Customer,
  PaymentStatus,
  Product,
  ProductionBatch,
  TShirtSize,
} from "@/types/database";
import { PAYMENT_STATUSES, T_SHIRT_SIZES } from "@/lib/constants/brand";
import {
  calculateRemainingPayment,
  formatIDR,
  formatIndonesianDate,
} from "@/lib/utils/format";
import { buildCsvContent } from "@/lib/utils/csv";
import { Badge, getPaymentStatusVariant } from "@/components/ui/Badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";
import { CustomerExcelImportModal } from "@/components/admin/CustomerExcelImportModal";

export interface CustomerRow extends Customer {
  products?: { id: string; name: string; slug: string } | null;
  production_batches?: { id: string; batch_name: string } | null;
}

interface CustomersManagerProps {
  initialCustomers: CustomerRow[];
  products: Product[];
  batches: ProductionBatch[];
}

interface CustomerFormState {
  full_name: string;
  address: string;
  postal_code: string;
  whatsapp_number: string;
  product_id: string;
  batch_id: string;
  color: string;
  size: TShirtSize;
  total_price: string;
  dp_amount: string;
  payment_status: PaymentStatus;
  order_date: string;
}

export function CustomersManager({
  initialCustomers,
  products,
  batches,
}: CustomersManagerProps) {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>(initialCustomers);

  // Search & Filters
  const [search, setSearch] = useState("");
  const [filterProduct, setFilterProduct] = useState("ALL");
  const [filterColor, setFilterColor] = useState("ALL");
  const [filterSize, setFilterSize] = useState("ALL");
  const [filterPayment, setFilterPayment] = useState("ALL");

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [viewing, setViewing] = useState<CustomerRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const defaultProduct = products[0];
  const [form, setForm] = useState<CustomerFormState>(() => {
    const prodId = defaultProduct?.id || "";
    const firstBatch = batches.find((b) => b.product_id === prodId);
    return {
      full_name: "",
      address: "",
      postal_code: "",
      whatsapp_number: "",
      product_id: prodId,
      batch_id: firstBatch?.id || "",
      color: defaultProduct?.colors?.[0] || "Hitam",
      size: "L",
      total_price: String(defaultProduct?.price || 185000),
      dp_amount: "0",
      payment_status: "BELUM BAYAR",
      order_date: new Date().toISOString().slice(0, 10),
    };
  });

  const availableColors = useMemo(() => {
    const set = new Set(customers.map((c) => c.color).filter(Boolean));
    return ["ALL", ...Array.from(set)];
  }, [customers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const matchesSearch =
        !q ||
        c.full_name.toLowerCase().includes(q) ||
        c.order_id.toLowerCase().includes(q);
      const matchesProduct =
        filterProduct === "ALL" || c.product_id === filterProduct;
      const matchesColor = filterColor === "ALL" || c.color === filterColor;
      const matchesSize = filterSize === "ALL" || c.size === filterSize;
      const matchesPayment =
        filterPayment === "ALL" || c.payment_status === filterPayment;
      return (
        matchesSearch &&
        matchesProduct &&
        matchesColor &&
        matchesSize &&
        matchesPayment
      );
    });
  }, [
    customers,
    search,
    filterProduct,
    filterColor,
    filterSize,
    filterPayment,
  ]);

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === form.product_id),
    [products, form.product_id]
  );

  const productBatches = useMemo(
    () => batches.filter((b) => b.product_id === form.product_id),
    [batches, form.product_id]
  );

  const liveCalc = useMemo(
    () =>
      calculateRemainingPayment(
        Number(form.total_price) || 0,
        Number(form.dp_amount) || 0,
        form.payment_status
      ),
    [form.total_price, form.dp_amount, form.payment_status]
  );

  function openCreateModal() {
    if (products.length === 0) {
      showToast("Tambahkan produk terlebih dahulu sebelum input customer.", "error");
      return;
    }
    const p = products[0];
    const b = batches.find((item) => item.product_id === p.id);
    setEditing(null);
    setForm({
      full_name: "",
      address: "",
      postal_code: "",
      whatsapp_number: "",
      product_id: p.id,
      batch_id: b?.id || "",
      color: p.colors?.[0] || "Hitam",
      size: (p.sizes?.[0] as TShirtSize) || "L",
      total_price: String(p.price),
      dp_amount: "0",
      payment_status: "BELUM BAYAR",
      order_date: new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  }

  function openEditModal(customer: CustomerRow) {
    setEditing(customer);
    setForm({
      full_name: customer.full_name,
      address: customer.address,
      postal_code: customer.postal_code,
      whatsapp_number: customer.whatsapp_number,
      product_id: customer.product_id,
      batch_id: customer.batch_id || "",
      color: customer.color,
      size: customer.size,
      total_price: String(customer.total_price),
      dp_amount: String(customer.dp_amount),
      payment_status: customer.payment_status,
      order_date: customer.order_date
        ? customer.order_date.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    });
    setModalOpen(true);
  }

  function handleProductChange(productId: string) {
    const prod = products.find((p) => p.id === productId);
    const firstBatch = batches.find((b) => b.product_id === productId);
    setForm((prev) => ({
      ...prev,
      product_id: productId,
      batch_id: firstBatch?.id || "",
      color: prod?.colors?.[0] || prev.color,
      total_price: prod ? String(prod.price) : prev.total_price,
    }));
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name,
        address: form.address,
        postal_code: form.postal_code,
        whatsapp_number: form.whatsapp_number,
        product_id: form.product_id,
        batch_id: form.batch_id || null,
        color: form.color,
        size: form.size,
        total_price: Number(form.total_price),
        dp_amount: liveCalc.dpAmount,
        payment_status: form.payment_status,
        order_date: form.order_date
          ? new Date(form.order_date).toISOString()
          : new Date().toISOString(),
      };

      const url = editing
        ? `/api/admin/customers/${editing.id}`
        : "/api/admin/customers";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.message || "Gagal menyimpan data customer.", "error");
        return;
      }

      if (editing) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === editing.id ? data.customer : c))
        );
        showToast("Data customer berhasil diperbarui.", "success");
      } else {
        setCustomers((prev) => [data.customer, ...prev]);
        showToast(
          `Pesanan ${data.customer.order_id} berhasil ditambahkan.`,
          "success"
        );
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/customers/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Gagal menghapus customer.", "error");
        return;
      }
      setCustomers((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      showToast("Data customer berhasil dihapus.", "success");
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  function handleExportCsv() {
    const csv = buildCsvContent(
      [
        "Order ID",
        "Nama Lengkap",
        "Alamat",
        "Kode Pos",
        "WhatsApp",
        "Produk",
        "Batch",
        "Warna",
        "Size",
        "Total Harga",
        "Nominal DP",
        "Sisa Pembayaran",
        "Status Pembayaran",
        "Tanggal Pemesanan",
      ],
      filteredCustomers.map((c) => [
        c.order_id,
        c.full_name,
        c.address,
        c.postal_code,
        c.whatsapp_number,
        c.products?.name || "-",
        c.production_batches?.batch_name || "-",
        c.color,
        c.size,
        c.total_price,
        c.dp_amount,
        c.remaining_payment,
        c.payment_status,
        formatIndonesianDate(c.order_date),
      ])
    );

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `idiots-circle-customers-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast("Data customer berhasil diexport ke CSV.", "success");
  }

  function handleExportPdf() {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const today = new Date().toISOString().slice(0, 10);

    doc.setFontSize(14);
    doc.text("IDIOTS.CIRCLE — Daftar Customer Pre-Order", 14, 15);
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.text(
      `Tanggal Export: ${formatIndonesianDate(new Date())} | Total: ${filteredCustomers.length} pesanan`,
      14,
      21
    );

    autoTable(doc, {
      startY: 26,
      head: [
        [
          "Order ID",
          "Nama Lengkap",
          "Alamat",
          "Kode Pos",
          "WhatsApp",
          "Produk",
          "Varian",
          "Total",
          "DP",
          "Sisa",
          "Status",
        ],
      ],
      body: filteredCustomers.map((c) => [
        c.order_id,
        c.full_name,
        c.address,
        c.postal_code,
        c.whatsapp_number,
        c.products?.name || "-",
        `${c.color} / ${c.size}`,
        formatIDR(c.total_price),
        formatIDR(c.dp_amount),
        formatIDR(c.remaining_payment),
        c.payment_status,
      ]),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
    });

    doc.save(`idiots-circle-customers-${today}.pdf`);
    showToast("Data customer berhasil diexport ke PDF.", "success");
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
            Order & Customer Registry
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
            Manajemen Customer
          </h1>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-2 border border-zinc-700 px-4 py-2.5 font-mono text-xs text-zinc-200 uppercase transition hover:border-white"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={filteredCustomers.length === 0}
            className="inline-flex items-center gap-2 border border-zinc-700 px-4 py-2.5 font-mono text-xs text-zinc-200 uppercase transition hover:border-white disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredCustomers.length === 0}
            className="inline-flex items-center gap-2 border border-zinc-700 px-4 py-2.5 font-mono text-xs text-zinc-200 uppercase transition hover:border-white disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-white px-5 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase transition hover:bg-zinc-200"
          >
            <Plus className="h-4 w-4" />
            Tambah Customer
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 border border-zinc-800 bg-zinc-950 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama atau Order ID..."
            className="w-full border border-zinc-800 bg-zinc-900/60 py-2 pr-3 pl-9 text-xs text-white placeholder:text-zinc-500 focus:border-white focus:outline-none"
          />
        </div>

        <select
          value={filterProduct}
          onChange={(e) => setFilterProduct(e.target.value)}
          className="border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-white"
        >
          <option value="ALL">Semua Produk</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={filterColor}
          onChange={(e) => setFilterColor(e.target.value)}
          className="border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-white"
        >
          {availableColors.map((c) => (
            <option key={c} value={c}>
              {c === "ALL" ? "Semua Warna" : c}
            </option>
          ))}
        </select>

        <select
          value={filterSize}
          onChange={(e) => setFilterSize(e.target.value)}
          className="border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-white"
        >
          <option value="ALL">Semua Size</option>
          {T_SHIRT_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filterPayment}
          onChange={(e) => setFilterPayment(e.target.value)}
          className="border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-white"
        >
          <option value="ALL">Semua Pembayaran</option>
          {PAYMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filteredCustomers.length > 0 ? (
        <div className="overflow-x-auto border border-zinc-800">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/70 font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
              <tr>
                <th className="px-4 py-3">Order ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Produk & Varian</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">DP / Sisa</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900 bg-zinc-950">
              {filteredCustomers.map((c) => (
                <tr key={c.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-3 font-mono font-semibold text-white whitespace-nowrap">
                    {c.order_id}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{c.full_name}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      Kode Pos: {c.postal_code} • {c.whatsapp_number}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-zinc-200">{c.products?.name || "-"}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {c.color} • {c.size}
                      {c.production_batches?.batch_name
                        ? ` • ${c.production_batches.batch_name}`
                        : ""}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-white whitespace-nowrap">
                    {formatIDR(c.total_price)}
                  </td>
                  <td className="px-4 py-3 font-mono whitespace-nowrap">
                    <p className="text-zinc-300">DP: {formatIDR(c.dp_amount)}</p>
                    <p className="text-[11px] text-zinc-500">
                      Sisa: {formatIDR(c.remaining_payment)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={getPaymentStatusVariant(c.payment_status)}>
                      {c.payment_status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewing(c)}
                        className="border border-zinc-800 p-1.5 text-zinc-400 hover:border-white hover:text-white"
                        title="Lihat Detail"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        className="border border-zinc-800 p-1.5 text-zinc-400 hover:border-white hover:text-white"
                        title="Edit"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title="Belum Ada Data Customer"
          description="Masukkan data pesanan customer secara manual agar customer dapat memeriksa status pesanannya melalui halaman Check Your Order."
          action={
            <button
              type="button"
              onClick={openCreateModal}
              className="bg-white px-5 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase"
            >
              + Tambah Customer Pertama
            </button>
          }
        />
      )}

      {/* Detail Modal */}
      {viewing ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg border border-zinc-800 bg-zinc-950 p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <p className="font-mono text-xs text-zinc-400">
                  {viewing.order_id}
                </p>
                <h2 className="font-display text-lg font-bold text-white">
                  {viewing.full_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Nomor WhatsApp</dt>
                <dd className="font-mono text-white">
                  {viewing.whatsapp_number}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Kode Pos</dt>
                <dd className="font-mono text-white">{viewing.postal_code}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Alamat Lengkap</dt>
                <dd className="mt-1 border border-zinc-900 bg-zinc-900/40 p-2.5 text-zinc-200">
                  {viewing.address}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Produk</dt>
                <dd className="text-white">
                  {viewing.products?.name || "-"} ({viewing.color} /{" "}
                  {viewing.size})
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Batch Produksi</dt>
                <dd className="font-mono text-white">
                  {viewing.production_batches?.batch_name || "-"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Tanggal Pemesanan</dt>
                <dd className="font-mono text-white">
                  {formatIndonesianDate(viewing.order_date)}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-zinc-900 pt-3">
                <dt className="text-zinc-500">Total Harga</dt>
                <dd className="font-mono font-bold text-white">
                  {formatIDR(viewing.total_price)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Nominal DP</dt>
                <dd className="font-mono text-zinc-200">
                  {formatIDR(viewing.dp_amount)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Sisa Pembayaran</dt>
                <dd className="font-mono font-bold text-amber-300">
                  {formatIDR(viewing.remaining_payment)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      ) : null}

      {/* Create / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/85 p-4 py-10"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <h2 className="font-display text-lg font-bold text-white uppercase">
                {editing
                  ? `Edit Customer (${editing.order_id})`
                  : "Input Data Customer Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Nama Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        full_name: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Nomor WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.whatsapp_number}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        whatsapp_number: e.target.value,
                      }))
                    }
                    placeholder="081234567890"
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Alamat Lengkap *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, address: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Kode Pos (5 Digit) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={5}
                    value={form.postal_code}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        postal_code: e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 5),
                      }))
                    }
                    placeholder="40123"
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-sm text-white focus:border-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Produk yang Dipesan *
                  </label>
                  <select
                    value={form.product_id}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Batch Produksi
                  </label>
                  <select
                    value={form.batch_id}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, batch_id: e.target.value }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                  >
                    {productBatches.length > 0 ? (
                      productBatches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.batch_name} ({b.current_stage})
                        </option>
                      ))
                    ) : (
                      <option value="">Batch Default</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Warna Kaos *
                  </label>
                  {selectedProduct?.colors?.length ? (
                    <select
                      value={form.color}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, color: e.target.value }))
                      }
                      className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    >
                      {selectedProduct.colors.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={form.color}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, color: e.target.value }))
                      }
                      className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                    />
                  )}
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Size Kaos *
                  </label>
                  <select
                    value={form.size}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        size: e.target.value as TShirtSize,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                  >
                    {T_SHIRT_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Tanggal Pemesanan *
                  </label>
                  <input
                    type="date"
                    required
                    value={form.order_date}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        order_date: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid gap-4 border-t border-zinc-800 pt-4 sm:grid-cols-4">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Status Bayar *
                  </label>
                  <select
                    value={form.payment_status}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        payment_status: e.target.value as PaymentStatus,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-white"
                  >
                    {PAYMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Harga Total (IDR)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.total_price}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        total_price: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 font-mono text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Nominal DP (IDR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={form.payment_status !== "DP"}
                    value={
                      form.payment_status === "DP"
                        ? form.dp_amount
                        : String(liveCalc.dpAmount)
                    }
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        dp_amount: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 font-mono text-xs text-white disabled:opacity-50"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Sisa Pembayaran
                  </label>
                  <div className="mt-1.5 border border-zinc-800 bg-zinc-900/40 px-3 py-2.5 font-mono text-xs font-bold text-amber-300">
                    {formatIDR(liveCalc.remainingPayment)}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-zinc-800 pt-5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="border border-zinc-800 px-5 py-2.5 font-mono text-xs text-zinc-300 uppercase"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-white px-6 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase hover:bg-zinc-200 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Data Customer?"
        description={`Pesanan ${deleteTarget?.order_id || ""} atas nama "${
          deleteTarget?.full_name || ""
        }" akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <CustomerExcelImportModal
        open={importModalOpen}
        products={products}
        batches={batches}
        onClose={() => setImportModalOpen(false)}
        onImported={(newRows) => setCustomers((prev) => [...newRows, ...prev])}
      />
    </div>
  );
}
