import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BRAND_NAME } from "@/lib/constants/brand";
import { isSupabaseConfigured } from "@/lib/data/public-catalog";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  const supabaseConfigured = isSupabaseConfigured();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-4 py-12">
      <div className="w-full max-w-md border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <div className="relative h-14 w-32">
            <Image
              src="/images/logo-idiots-circle.png"
              alt={BRAND_NAME}
              fill
              sizes="128px"
              className="object-contain"
              priority
            />
          </div>
          <p className="mt-4 font-mono text-[10px] tracking-[0.3em] text-zinc-500 uppercase">
            {BRAND_NAME} • Admin Portal
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase">
            Sign In
          </h1>
          <p className="mt-1 text-xs text-zinc-500">
            Akses khusus pengelola Pre-Order & Produksi.
          </p>
        </div>

        <div className="mt-8">
          <Suspense fallback={null}>
            <AdminLoginForm supabaseConfigured={supabaseConfigured} />
          </Suspense>
        </div>

        <div className="mt-6 border-t border-zinc-900 pt-5 text-center">
          <Link
            href="/"
            className="font-mono text-[11px] tracking-wider text-zinc-500 uppercase transition hover:text-white"
          >
            ← Kembali ke Website Customer
          </Link>
        </div>
      </div>
    </main>
  );
}
