"use client";

import { useState, type ChangeEvent } from "react";
import * as XLSX from "xlsx";
import { Download, FileSpreadsheet, Upload, X, AlertCircle, CheckCircle2 } from "lucide-react";
import type {
  PaymentStatus,
  Product,
  ProductionBatch,
  TShirtSize,
} from "@/types/database";
import { PAYMENT_STATUSES, T_SHIRT_SIZES } from "@/lib/constants/brand";
import { formatIDR } from "@/lib/utils/format";
import { useToast } from "@/components/ui/Toast";
import type { CustomerRow } from "@/components/admin/CustomersManager";

interface CustomerExcelImportModalProps {
  open: boolean;
  products: Product[];
  batches: ProductionBatch[];
  onClose: () => void;
  onImported: (newCustomers: CustomerRow[]) => void;
}

interface ParsedImportRow {
  rowNumber: number;
  full_name: string;
  whatsapp_number: string;
  address: string;
  postal_code: string;
  product_id: string;
  product_name: string;
  batch_id: string | null;
  color: string;
  size: TShirtSize;
  order_date: string;
  payment_status: PaymentStatus;
  total_price: number;
  dp_amount: number;
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseExcelDate(val: unknown): string {
  if (typeof val === "number") {
    const parsed = XLSX.SSF.parse_date_code(val);
    if (parsed) {
      const y = String(parsed.y).padStart(4, "0");
      const m = String(parsed.m).padStart(2, "0");
      const d = String(parsed.d).padStart(2, "0");
      return new Date(`${y}-${m}-${d}T12:00:00`).toISOString();
    }
  }
  const str = String(val ?? "").trim();
  if (str) {
    const d = new Date(str);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString();
    }
  }
  return new Date().toISOString();
}

export function CustomerExcelImportModal({
  open,
  products,
  batches,
  onClose,
  onImported,
}: CustomerExcelImportModalProps) {
  const { showToast } = useToast();
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);
  const [rowErrors, setRowErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  function handleDownloadTemplate() {
    const firstProd = products[0];
    const firstBatch = firstProd
      ? batches.find((b) => b.product_id === firstProd.id)
      : undefined;

    const templateData = [
      {
        "Nama Lengkap": "Budi Santoso",
        "Nomor WhatsApp": "081234567890",
        "Alamat Lengkap": "Jl. Merdeka No. 10, Bandung",
        "Kode Pos": "40123",
        Produk: firstProd?.name || "ART 1",
        Batch: firstBatch?.batch_name || "Batch 1",
        Warna: firstProd?.colors?.[0] || "Hitam",
        Size: "L",
        "Tanggal Pemesanan": new Date().toISOString().slice(0, 10),
        "Status Bayar": "DP",
        "Harga Total": firstProd?.price || 120000,
        "Nominal DP": 50000,
      },
    ];

    const guideData = products.map((p) => ({
      "Nama Produk": p.name,
      "Harga (IDR)": p.price,
      "Pilihan Warna": p.colors.join(", "),
      "Pilihan Size": p.sizes.join(", "),
      "Status Bayar Valid": PAYMENT_STATUSES.join(" / "),
    }));

    const wb = XLSX.utils.book_new();
    const wsTemplate = XLSX.utils.json_to_sheet(templateData);
    wsTemplate["!cols"] = [
      { wch: 22 },
      { wch: 16 },
      { wch: 30 },
      { wch: 10 },
      { wch: 20 },
      { wch: 12 },
      { wch: 14 },
      { wch: 8 },
      { wch: 18 },
      { wch: 14 },
      { wch: 14 },
      { wch: 14 },
    ];
    XLSX.utils.book_append_sheet(wb, wsTemplate, "Template Customer");

    const wsGuide = XLSX.utils.json_to_sheet(
      guideData.length > 0
        ? guideData
        : [{ Info: "Tambahkan produk terlebih dahulu di menu Products." }]
    );
    XLSX.utils.book_append_sheet(wb, wsGuide, "Daftar Produk");

    XLSX.writeFile(wb, "template-import-customer-idiots-circle.xlsx");
    showToast("Template Excel berhasil diunduh.", "success");
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsedRows([]);
    setRowErrors([]);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setRowErrors(["File Excel kosong atau tidak memiliki sheet."]);
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
      });

      if (rawRows.length === 0) {
        setRowErrors(["Tidak ada baris data pada sheet pertama."]);
        return;
      }

      const valid: ParsedImportRow[] = [];
      const errors: string[] = [];

      rawRows.forEach((raw, idx) => {
        const rowNum = idx + 2; // Excel row number (1 = header)
        const normalizedMap = new Map<string, unknown>();
        for (const [k, v] of Object.entries(raw)) {
          normalizedMap.set(normalizeHeader(k), v);
        }

        const getVal = (...keys: string[]) => {
          for (const k of keys) {
            const v = normalizedMap.get(k);
            if (v !== undefined && String(v).trim() !== "") return v;
          }
          return "";
        };

        const fullName = String(getVal("namalengkap", "nama", "fullname")).trim();
        const wa = String(
          getVal("nomorwhatsapp", "whatsapp", "nowa", "wa")
        ).trim();
        const address = String(
          getVal("alamatlengkap", "alamat", "address")
        ).trim();
        const postalRaw = String(getVal("kodepos", "postalcode")).replace(
          /\D/g,
          ""
        );
        const productName = String(
          getVal("produk", "produkyangdipesan", "namaproduk", "product")
        ).trim();
        const batchName = String(getVal("batch", "batchproduksi")).trim();
        const color = String(getVal("warna", "warnakaos", "color")).trim();
        const sizeRaw = String(getVal("size", "sizekaos", "ukuran"))
          .trim()
          .toUpperCase() as TShirtSize;
        const statusRaw = String(
          getVal("statusbayar", "statuspembayaran", "status")
        )
          .trim()
          .toUpperCase() as PaymentStatus;
        const totalPrice = Number(
          String(getVal("hargatotal", "totalharga", "total")).replace(
            /[^\d]/g,
            ""
          )
        );
        const dpAmount = Number(
          String(getVal("nominaldp", "dp", "dpamount") || "0").replace(
            /[^\d]/g,
            ""
          )
        );
        const orderDate = parseExcelDate(
          getVal("tanggalpemesanan", "tanggal", "orderdate")
        );

        if (!fullName || fullName.length < 2) {
          errors.push(`Baris ${rowNum}: Nama Lengkap wajib diisi.`);
          return;
        }
        if (!/^\d{5}$/.test(postalRaw)) {
          errors.push(`Baris ${rowNum} (${fullName}): Kode Pos harus 5 digit angka.`);
          return;
        }
        if (!address || address.length < 5) {
          errors.push(`Baris ${rowNum} (${fullName}): Alamat Lengkap wajib diisi.`);
          return;
        }
        if (!wa || wa.length < 9) {
          errors.push(`Baris ${rowNum} (${fullName}): Nomor WhatsApp tidak valid.`);
          return;
        }

        const matchedProduct =
          products.find(
            (p) => p.name.trim().toLowerCase() === productName.toLowerCase()
          ) || (products.length === 1 ? products[0] : undefined);

        if (!matchedProduct) {
          errors.push(
            `Baris ${rowNum} (${fullName}): Produk "${productName}" tidak ditemukan.`
          );
          return;
        }

        const matchedBatch = batchName
          ? batches.find(
              (b) =>
                b.product_id === matchedProduct.id &&
                b.batch_name.trim().toLowerCase() === batchName.toLowerCase()
            )
          : batches.find((b) => b.product_id === matchedProduct.id);

        if (!T_SHIRT_SIZES.includes(sizeRaw)) {
          errors.push(
            `Baris ${rowNum} (${fullName}): Size "${sizeRaw}" harus salah satu dari ${T_SHIRT_SIZES.join(", ")}.`
          );
          return;
        }

        const finalStatus: PaymentStatus = PAYMENT_STATUSES.includes(statusRaw)
          ? statusRaw
          : "BELUM BAYAR";

        valid.push({
          rowNumber: rowNum,
          full_name: fullName,
          whatsapp_number: wa,
          address,
          postal_code: postalRaw,
          product_id: matchedProduct.id,
          product_name: matchedProduct.name,
          batch_id: matchedBatch?.id || null,
          color: color || matchedProduct.colors?.[0] || "Hitam",
          size: sizeRaw,
          order_date: orderDate,
          payment_status: finalStatus,
          total_price:
            !Number.isNaN(totalPrice) && totalPrice > 0
              ? totalPrice
              : matchedProduct.price,
          dp_amount: !Number.isNaN(dpAmount) && dpAmount >= 0 ? dpAmount : 0,
        });
      });

      setParsedRows(valid);
      setRowErrors(errors);
    } catch {
      setRowErrors([
        "Gagal membaca file Excel. Pastikan format file adalah .xlsx, .xls, atau .csv.",
      ]);
    } finally {
      e.target.value = "";
    }
  }

  async function handleConfirmImport() {
    if (parsedRows.length === 0) return;

    setImporting(true);
    try {
      const res = await fetch("/api/admin/customers/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: parsedRows.map((r) => ({
            full_name: r.full_name,
            address: r.address,
            postal_code: r.postal_code,
            whatsapp_number: r.whatsapp_number,
            product_id: r.product_id,
            batch_id: r.batch_id,
            color: r.color,
            size: r.size,
            total_price: r.total_price,
            dp_amount: r.dp_amount,
            payment_status: r.payment_status,
            order_date: r.order_date,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.message || "Gagal mengimport data customer.", "error");
        return;
      }

      onImported((data.customers || []) as CustomerRow[]);
      showToast(
        `${data.count || parsedRows.length} data customer berhasil diimport.`,
        "success"
      );
      setParsedRows([]);
      setRowErrors([]);
      onClose();
    } finally {
      setImporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/85 p-4 py-10"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-3xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-emerald-400" />
            <h2 className="font-display text-lg font-bold text-white uppercase">
              Import Customer dari Excel
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 space-y-5">
          {/* Step 1: Download Template */}
          <div className="flex flex-col justify-between gap-4 border border-zinc-800 bg-zinc-900/30 p-4 sm:flex-row sm:items-center">
            <div>
              <p className="font-mono text-xs font-semibold text-white uppercase">
                1. Download Template Excel (.xlsx)
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Isi data customer sesuai kolom pada template (Nama, WA, Alamat,
                Kode Pos, Produk, Warna, Size, Status Bayar, Harga, DP).
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex shrink-0 items-center gap-2 border border-zinc-700 bg-zinc-950 px-4 py-2.5 font-mono text-xs font-semibold text-white uppercase transition hover:border-white"
            >
              <Download className="h-3.5 w-3.5" />
              Download Template
            </button>
          </div>

          {/* Step 2: Upload Filled File */}
          <div className="border border-dashed border-zinc-700 bg-zinc-900/20 p-6 text-center">
            <p className="font-mono text-xs font-semibold text-white uppercase">
              2. Upload File Excel yang Sudah Diisi
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Mendukung format .xlsx, .xls, atau .csv (maksimal 500 baris per
              upload).
            </p>
            <label className="mt-4 inline-flex cursor-pointer items-center gap-2 bg-white px-5 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase transition hover:bg-zinc-200">
              <Upload className="h-3.5 w-3.5" />
              Pilih File Excel
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Errors */}
          {rowErrors.length > 0 ? (
            <div className="border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
              <div className="flex items-center gap-2 font-mono font-semibold text-rose-300 uppercase">
                <AlertCircle className="h-4 w-4" />
                {rowErrors.length} Baris Bermasalah (Dilewati)
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {rowErrors.slice(0, 8).map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
                {rowErrors.length > 8 ? (
                  <li>...dan {rowErrors.length - 8} baris lainnya.</li>
                ) : null}
              </ul>
            </div>
          ) : null}

          {/* Preview Valid Rows */}
          {parsedRows.length > 0 ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs text-emerald-300 uppercase">
                <CheckCircle2 className="h-4 w-4" />
                {parsedRows.length} Data Siap Diimport
              </div>

              <div className="max-h-60 overflow-auto border border-zinc-800">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-800 bg-zinc-900 font-mono text-[10px] text-zinc-400 uppercase">
                    <tr>
                      <th className="px-3 py-2">Nama</th>
                      <th className="px-3 py-2">Kode Pos</th>
                      <th className="px-3 py-2">Produk</th>
                      <th className="px-3 py-2">Varian</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900 bg-zinc-950">
                    {parsedRows.slice(0, 20).map((r) => (
                      <tr key={r.rowNumber}>
                        <td className="px-3 py-2 text-white">{r.full_name}</td>
                        <td className="px-3 py-2 font-mono text-zinc-300">
                          {r.postal_code}
                        </td>
                        <td className="px-3 py-2 text-zinc-300">
                          {r.product_name}
                        </td>
                        <td className="px-3 py-2 font-mono text-zinc-400">
                          {r.color} / {r.size}
                        </td>
                        <td className="px-3 py-2 font-mono text-zinc-300">
                          {r.payment_status}
                        </td>
                        <td className="px-3 py-2 font-mono text-white">
                          {formatIDR(r.total_price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}

          <div className="flex justify-end gap-3 border-t border-zinc-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="border border-zinc-800 px-5 py-2.5 font-mono text-xs text-zinc-300 uppercase"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={parsedRows.length === 0 || importing}
              onClick={handleConfirmImport}
              className="bg-white px-6 py-2.5 font-mono text-xs font-bold text-zinc-950 uppercase transition hover:bg-zinc-200 disabled:opacity-40"
            >
              {importing
                ? "Mengimport..."
                : `Import ${parsedRows.length} Customer`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
