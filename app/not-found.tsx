import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-zinc-950 px-6 text-center">
      <p className="font-mono text-xs tracking-[0.3em] text-zinc-500 uppercase">
        Error 404
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
        HALAMAN TIDAK DITEMUKAN
      </h1>
      <p className="mt-4 max-w-md text-sm text-zinc-400">
        Halaman atau produk yang Anda cari tidak tersedia atau sudah dipindahkan.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 border border-zinc-800 bg-white px-5 py-2.5 text-xs font-semibold tracking-wider text-zinc-950 uppercase transition hover:bg-zinc-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Home
        </Link>
        <Link
          href="/catalog"
          className="inline-flex items-center border border-zinc-800 px-5 py-2.5 text-xs font-semibold tracking-wider text-white uppercase transition hover:border-zinc-600 hover:bg-zinc-900"
        >
          Lihat Katalog
        </Link>
      </div>
    </main>
  );
}
