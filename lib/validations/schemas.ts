import { z } from "zod";
import {
  PAYMENT_STATUSES,
  PRODUCT_STATUSES,
  PRODUCTION_STAGES,
  T_SHIRT_SIZES,
} from "@/lib/constants/brand";

export const sizeChartRowSchema = z.object({
  size: z.enum(["S", "M", "L", "XL", "XXL", "XXXL"]),
  chest_cm: z.coerce.number().min(30).max(120),
  length_cm: z.coerce.number().min(40).max(140),
  sleeve_cm: z.coerce.number().min(10).max(100).optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Nama produk minimal 2 karakter").max(120),
  slug: z.string().trim().min(2).max(140).optional(),
  category: z.string().trim().max(60).optional().default("Heavyweight Tee"),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter").max(5000),
  price: z.coerce.number().int().min(1000, "Harga minimal Rp 1.000"),
  images: z.array(z.string().url()).max(10).default([]),
  colors: z.array(z.string().trim().min(1).max(40)).min(1, "Minimal 1 pilihan warna"),
  sizes: z.array(z.enum(T_SHIRT_SIZES as [string, ...string[]])).min(1, "Minimal 1 pilihan ukuran"),
  size_chart: z.array(sizeChartRowSchema).default([]),
  po_start_date: z.string().nullable().optional(),
  po_end_date: z.string().nullable().optional(),
  estimated_production: z.string().trim().max(120).nullable().optional(),
  status: z.enum(PRODUCT_STATUSES as [string, ...string[]]).default("OPEN"),
  is_featured: z.boolean().default(false),
});

export const customerSchema = z.object({
  full_name: z.string().trim().min(2, "Nama lengkap wajib diisi").max(120),
  address: z.string().trim().min(5, "Alamat lengkap wajib diisi").max(500),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Kode pos harus 5 digit angka"),
  whatsapp_number: z
    .string()
    .trim()
    .min(9, "Nomor WhatsApp tidak valid")
    .max(20),
  product_id: z.string().uuid("Produk tidak valid"),
  batch_id: z.string().uuid("Batch produksi tidak valid").nullable().optional(),
  color: z.string().trim().min(1, "Warna wajib dipilih").max(40),
  size: z.enum(T_SHIRT_SIZES as [string, ...string[]]),
  total_price: z.coerce.number().int().min(0),
  dp_amount: z.coerce.number().int().min(0).default(0),
  payment_status: z.enum(PAYMENT_STATUSES as [string, ...string[]]),
  order_date: z.string().optional(),
});

export const paymentUpdateSchema = z.object({
  total_price: z.coerce.number().int().min(0),
  dp_amount: z.coerce.number().int().min(0),
  payment_status: z.enum(PAYMENT_STATUSES as [string, ...string[]]),
});

export const productionUpdateSchema = z.object({
  batch_id: z.string().uuid(),
  stage: z.enum(PRODUCTION_STAGES as [string, ...string[]]),
  status: z.enum(["Pending", "In Progress", "Completed"]),
  description: z.string().trim().max(1000).nullable().optional(),
  documentation_image: z.string().url().nullable().optional(),
  updated_at: z.string().optional(),
});

export const checkOrderSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Masukkan nama lengkap minimal 2 karakter")
    .max(120),
  postal_code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Kode pos harus berupa 5 digit angka"),
});

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
