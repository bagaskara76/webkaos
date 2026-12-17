# IDIOTS.CIRCLE — Clothing Pre-Order Management Platform

Platform manajemen Pre-Order (PO) kaos streetwear **IDIOTS.CIRCLE** berbasis **Next.js App Router**, **TypeScript**, **Tailwind CSS**, dan **Supabase** (Database, Auth, Storage), siap di-deploy ke **Vercel**.

## Fitur Utama

### Customer Website (Publik)
- **Homepage Editorial**: Hero section, Featured Pre-Order, Latest Collection, alur proses PO, dan CTA.
- **Katalog Produk (`/catalog`)**: Pencarian, filter kategori, filter status (`OPEN`, `CLOSED`, `SOLD OUT`), sorting, dan load more.
- **Detail Produk (`/products/[slug]`)**: Galeri multi-foto, deskripsi lengkap, pilihan warna, pilihan ukuran, size chart, jadwal PO, estimasi produksi, dan tombol WhatsApp langsung.
- **Check Your Order (`/check-order`)**: Cek pesanan **server-side** hanya dengan **Nama Lengkap + Kode Pos** (dilindungi rate limiting, tanpa membocorkan alamat lengkap, nomor WhatsApp, atau data customer lain). Menampilkan status pembayaran (`BELUM BAYAR`, `DP`, `LUNAS`) dan timeline 7 tahap produksi beserta foto dokumentasi.
- **Integrasi WhatsApp**: Terpasang di Navbar, Homepage, Detail Produk, Check Order, dan Footer (`+62895333156694`).

### Admin Dashboard (`/admin`)
- **Proteksi Auth & RLS**: Login Email + Password via Supabase Auth + verifikasi tabel `public.admins` + Next.js Middleware (tanpa registrasi publik).
- **Overview (`/admin/dashboard`)**: Statistik real-time, grafik pesanan per produk, grafik status pembayaran, batch produksi aktif, dan aktivitas terbaru.
- **Manajemen Produk (`/admin/products`)**: CRUD produk, multi-upload foto ke Supabase Storage (`product-images`), size chart editor, otomatis membuat `Batch 1` produksi.
- **Manajemen Customer (`/admin/customers`)**: Input manual & CRUD 12 field wajib, auto-generate Order ID (`PO-YYYY-XXXX`), kalkulasi otomatis sisa pembayaran, filter lengkap, dan Export CSV.
- **Production Progress (`/admin/progress`)**: Kelola batch PO per produk, update 7 tahapan produksi + catatan + upload foto dokumentasi (`production-docs`), riwayat update tersimpan permanen.
- **Manajemen Pembayaran (`/admin/payments`)**: Monitoring dan pembaruan status `BELUM BAYAR` / `DP` / `LUNAS` dengan validasi server-side.

---

## Panduan Setup Supabase

1. **Buat Project Supabase Baru**:
   - Buka [https://supabase.com/dashboard](https://supabase.com/dashboard) dan buat project baru.
2. **Jalankan SQL Migration**:
   - Buka **SQL Editor** di Supabase Dashboard.
   - Salin dan jalankan seluruh isi file [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql).
   - Ini akan membuat seluruh tabel (`admins`, `products`, `production_batches`, `production_updates`, `customers`), indeks, trigger auto Order ID, RLS policies, serta bucket Storage (`product-images` dan `production-docs`).
3. **Buat Akun Admin Pertama**:
   - Buka **Authentication → Users → Add User**, lalu buat user admin (Email + Password).
   - Jalankan query di [`supabase/migrations/002_create_first_admin.sql`](supabase/migrations/002_create_first_admin.sql) dengan mengganti email sesuai email admin yang baru dibuat.
4. **Salin API Keys ke `.env.local`**:
   - Buka **Project Settings → API** di Supabase Dashboard:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
     NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
     SUPABASE_SERVICE_ROLE_KEY=eyJ...
     NEXT_PUBLIC_SITE_URL=http://localhost:3000
     ```
   - **PENTING**: Jangan pernah membagikan atau menaruh `SUPABASE_SERVICE_ROLE_KEY` ke client-side / browser atau GitHub.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000` untuk website customer dan `http://localhost:3000/admin/login` untuk dashboard admin.

---

## Panduan Deployment ke Vercel

1. Push repository ke GitHub (pastikan `.env.local` **tidak** ter-commit — sudah tercantum di `.gitignore`).
2. Buka [https://vercel.com/new](https://vercel.com/new) dan import repository GitHub Anda.
3. Pada bagian **Environment Variables** di Vercel, tambahkan:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (isi dengan URL domain Vercel Anda, misalnya `https://idiots-circle.vercel.app`)
4. Klik **Deploy**.
5. Setelah deploy, tambahkan URL produksi Vercel Anda ke **Authentication → URL Configuration → Site URL & Redirect URLs** di Supabase Dashboard.
