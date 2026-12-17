"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const redirectTo = searchParams.get("redirect") || "/admin/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError === "unauthorized"
      ? "Akun ini tidak terdaftar sebagai admin."
      : null
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg("Email atau password salah.");
        setLoading(false);
        return;
      }

      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMsg(
        "Konfigurasi Supabase belum lengkap atau terjadi gangguan koneksi."
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {errorMsg ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="email"
          className="block font-mono text-[11px] tracking-[0.2em] text-zinc-400 uppercase"
        >
          Email Admin
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@idiotscircle.com"
          className="mt-2 w-full border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block font-mono text-[11px] tracking-[0.2em] text-zinc-400 uppercase"
        >
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="mt-2 w-full border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 bg-white px-5 py-3.5 font-mono text-xs font-bold tracking-[0.2em] text-zinc-950 uppercase transition hover:bg-zinc-200 disabled:opacity-50"
      >
        <Lock className="h-3.5 w-3.5" />
        {loading ? "Memverifikasi..." : "Masuk ke Dashboard"}
      </button>
    </form>
  );
}
