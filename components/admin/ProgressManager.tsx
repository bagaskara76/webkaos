"use client";

import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { Factory, Plus, Upload, X, Calendar } from "lucide-react";
import type {
  Product,
  ProductionBatch,
  ProductionStage,
  ProductionUpdate,
  StageStatus,
} from "@/types/database";
import { PRODUCTION_STAGES } from "@/lib/constants/brand";
import { formatIndonesianDate } from "@/lib/utils/format";
import { Badge, getStageStatusVariant } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/Toast";

export interface BatchWithRelations extends ProductionBatch {
  products?: { id: string; name: string; slug: string; status: string } | null;
  production_updates?: ProductionUpdate[];
}

interface ProgressManagerProps {
  initialBatches: BatchWithRelations[];
  products: Product[];
}

export function ProgressManager({
  initialBatches,
  products,
}: ProgressManagerProps) {
  const { showToast } = useToast();
  const [batches, setBatches] = useState<BatchWithRelations[]>(initialBatches);
  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    initialBatches[0]?.id || ""
  );

  // Progress Update Form
  const activeBatch = useMemo(
    () => batches.find((b) => b.id === selectedBatchId) || batches[0] || null,
    [batches, selectedBatchId]
  );

  const [stage, setStage] = useState<ProductionStage>(
    activeBatch?.current_stage || "PO OPEN"
  );
  const [status, setStatus] = useState<StageStatus>(
    activeBatch?.status || "In Progress"
  );
  const [description, setDescription] = useState("");
  const [docImage, setDocImage] = useState<string | null>(null);
  const [updateDate, setUpdateDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // New Batch Modal
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [newBatchProductId, setNewBatchProductId] = useState(
    products[0]?.id || ""
  );
  const [newBatchName, setNewBatchName] = useState("Batch 2");
  const [creatingBatch, setCreatingBatch] = useState(false);

  function handleSelectBatch(id: string) {
    setSelectedBatchId(id);
    const found = batches.find((b) => b.id === id);
    if (found) {
      setStage(found.current_stage);
      setStatus(found.status);
    }
  }

  async function handleDocUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showToast("Format file wajib JPG, PNG, atau WEBP.", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Ukuran foto dokumentasi maksimal 5 MB.", "error");
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("bucket", "production-docs");

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Gagal upload dokumentasi.", "error");
        return;
      }
      setDocImage(data.url);
      showToast("Foto dokumentasi berhasil diunggah.", "success");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmitUpdate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeBatch) return;

    setSaving(true);
    try {
      const res = await fetch("/api/admin/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batch_id: activeBatch.id,
          stage,
          status,
          description: description.trim() || null,
          documentation_image: docImage,
          updated_at: updateDate
            ? new Date(`${updateDate}T12:00:00`).toISOString()
            : new Date().toISOString(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.message || "Gagal memperbarui progress.", "error");
        return;
      }

      setBatches((prev) =>
        prev.map((b) => {
          if (b.id !== activeBatch.id) return b;
          const prevUpdates = b.production_updates || [];
          return {
            ...b,
            current_stage: stage,
            status,
            updated_at: data.update.updated_at,
            production_updates: [data.update, ...prevUpdates],
          };
        })
      );

      setDescription("");
      setDocImage(null);
      showToast("Progress produksi & riwayat berhasil disimpan.", "success");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateBatch(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!newBatchProductId || !newBatchName.trim()) return;

    setCreatingBatch(true);
    try {
      const res = await fetch("/api/admin/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: newBatchProductId,
          batch_name: newBatchName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Gagal membuat batch baru.", "error");
        return;
      }
      setBatches((prev) => [data.batch, ...prev]);
      setSelectedBatchId(data.batch.id);
      setStage(data.batch.current_stage);
      setStatus(data.batch.status);
      setBatchModalOpen(false);
      showToast("Batch produksi baru berhasil ditambahkan.", "success");
    } finally {
      setCreatingBatch(false);
    }
  }

  const sortedHistory = useMemo(() => {
    const list = activeBatch?.production_updates || [];
    return [...list].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }, [activeBatch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
            Batch Tracking & Documentation
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
            Production Progress
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setBatchModalOpen(true)}
          disabled={products.length === 0}
          className="inline-flex items-center gap-2 border border-zinc-700 px-4 py-2.5 font-mono text-xs text-white uppercase transition hover:border-white disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          Buat Batch Baru
        </button>
      </div>

      {batches.length > 0 && activeBatch ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Batch Selector List */}
          <div className="space-y-3 lg:col-span-4">
            <p className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase">
              Pilih Batch PO ({batches.length})
            </p>
            <div className="space-y-2">
              {batches.map((b) => {
                const isSelected = b.id === activeBatch.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => handleSelectBatch(b.id)}
                    className={`w-full border p-4 text-left transition ${
                      isSelected
                        ? "border-white bg-zinc-900/80"
                        : "border-zinc-800 bg-zinc-950 hover:border-zinc-600"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {b.products?.name || "Produk"}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-zinc-400">
                          {b.batch_name}
                        </p>
                      </div>
                      <Badge variant={getStageStatusVariant(b.status)}>
                        {b.status}
                      </Badge>
                    </div>
                    <p className="mt-2.5 font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
                      Tahap Saat Ini: {b.current_stage}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Update Form + History */}
          <div className="space-y-6 lg:col-span-8">
            <form
              onSubmit={handleSubmitUpdate}
              className="border border-zinc-800 bg-zinc-950 p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                    Update Batch Terpilih
                  </p>
                  <h2 className="mt-1 font-display text-lg font-bold text-white">
                    {activeBatch.products?.name} — {activeBatch.batch_name}
                  </h2>
                </div>
                <Badge variant={getStageStatusVariant(activeBatch.status)}>
                  {activeBatch.current_stage}
                </Badge>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Tahap Produksi
                  </label>
                  <select
                    value={stage}
                    onChange={(e) =>
                      setStage(e.target.value as ProductionStage)
                    }
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-white"
                  >
                    {PRODUCTION_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Status Tahap
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as StageStatus)}
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-xs text-white"
                  >
                    <option value="Pending">Pending</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                    Tanggal Update
                  </label>
                  <input
                    type="date"
                    value={updateDate}
                    onChange={(e) => setUpdateDate(e.target.value)}
                    className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 font-mono text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Catatan / Keterangan Admin
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Proses sablon plastisol selesai, masuk tahap jahit & QC."
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Foto Dokumentasi Produksi (Opsional)
                </label>
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 border border-dashed border-zinc-700 bg-zinc-900/50 px-4 py-2.5 font-mono text-xs text-zinc-200 hover:border-white">
                    <Upload className="h-4 w-4" />
                    {uploading ? "Mengunggah..." : "Upload Foto Dokumentasi"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploading}
                      onChange={handleDocUpload}
                      className="hidden"
                    />
                  </label>

                  {docImage ? (
                    <div className="relative h-16 w-16 border border-zinc-700">
                      <Image
                        src={docImage}
                        alt="Preview dokumentasi"
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setDocImage(null)}
                        className="absolute -top-2 -right-2 bg-rose-600 p-0.5 text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex justify-end border-t border-zinc-800 pt-4">
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="bg-white px-6 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase transition hover:bg-zinc-200 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Update Progress"}
                </button>
              </div>
            </form>

            {/* History Log */}
            <div className="border border-zinc-800 bg-zinc-950 p-6">
              <h3 className="font-display text-base font-semibold text-white uppercase">
                Riwayat Progress ({sortedHistory.length})
              </h3>
              <div className="mt-4 space-y-4">
                {sortedHistory.length > 0 ? (
                  sortedHistory.map((item) => {
                    const currentStageIdx = PRODUCTION_STAGES.indexOf(
                      activeBatch.current_stage
                    );
                    const itemStageIdx = PRODUCTION_STAGES.indexOf(item.stage);
                    const effectiveStatus: StageStatus =
                      itemStageIdx < currentStageIdx ||
                      item.stage === "PRE-ORDER COMPLETED"
                        ? "Completed"
                        : item.status;

                    return (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 border border-zinc-800/80 bg-zinc-900/30 p-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-semibold text-white">
                              {item.stage}
                            </span>
                            <Badge variant={getStageStatusVariant(effectiveStatus)}>
                              {effectiveStatus}
                            </Badge>
                          </div>
                        {item.description ? (
                          <p className="text-xs text-zinc-300">
                            {item.description}
                          </p>
                        ) : null}
                        <p className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                          <Calendar className="h-3 w-3" />
                          {formatIndonesianDate(item.updated_at)}
                        </p>
                      </div>

                      {item.documentation_image ? (
                        <a
                          href={item.documentation_image}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="relative h-16 w-20 shrink-0 overflow-hidden border border-zinc-700"
                        >
                          <Image
                            src={item.documentation_image}
                            alt={item.stage}
                            fill
                            sizes="80px"
                            className="object-cover"
                          />
                        </a>
                      ) : null}
                      </div>
                    );
                  })
                ) : (
                  <p className="text-xs text-zinc-500">
                    Belum ada riwayat update pada batch ini.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<Factory className="h-5 w-5" />}
          title="Belum Ada Batch Produksi"
          description="Batch produksi dibuat otomatis saat Anda menambahkan produk baru di halaman Products."
        />
      )}

      {/* Create Batch Modal */}
      {batchModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md border border-zinc-800 bg-zinc-950 p-6">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h2 className="font-display text-base font-bold text-white uppercase">
                Buat Batch Produksi Baru
              </h2>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBatch} className="mt-5 space-y-4">
              <div>
                <label className="block font-mono text-[11px] text-zinc-400 uppercase">
                  Produk
                </label>
                <select
                  value={newBatchProductId}
                  onChange={(e) => setNewBatchProductId(e.target.value)}
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3 py-2.5 text-sm text-white"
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
                  Nama Batch
                </label>
                <input
                  type="text"
                  required
                  value={newBatchName}
                  onChange={(e) => setNewBatchName(e.target.value)}
                  placeholder="Batch 2"
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setBatchModalOpen(false)}
                  className="border border-zinc-800 px-4 py-2 font-mono text-xs text-zinc-300 uppercase"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creatingBatch}
                  className="bg-white px-5 py-2 font-mono text-xs font-bold text-zinc-950 uppercase"
                >
                  {creatingBatch ? "Membuat..." : "Buat Batch"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
