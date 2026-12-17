"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, AlertCircle, Eye, EyeOff, AlertTriangle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface AdminLoginFormProps {
  supabaseConfigured?: boolean;
}

export function AdminLoginForm({
  supabaseConfigured = true,
}: AdminLoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error");
  const redirectTo = searchParams.get("redirect") || "/admin/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    urlError === "unauthorized"
      ? "Akun ini tidak terdaftar sebagai admin."
      : null
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (!supabaseConfigured) {
      setErrorMsg(
        "Supabase belum dihubungkan. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY di .env.local terlebih dahulu."
      );
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !authData.user) {
        if (error?.message?.toLowerCase().includes("email not confirmed")) {
          setErrorMsg(
            "Email belum dikonfirmasi. Aktifkan 'Auto Confirm User' di Supabase Authentication → Users."
          );
        } else {
          setErrorMsg("Email atau password salah.");
        }
        setLoading(false);
        return;
      }

      const { data: adminRecord } = await supabase
        .from("admins")
        .select("id")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (!adminRecord) {
        await supabase.auth.signOut();
        setErrorMsg(
          "Login berhasil, tetapi akun ini belum didaftarkan di tabel public.admins."
        );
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
      {!supabaseConfigured ? (
        <div
          role="status"
          className="flex items-start gap-2.5 border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-200"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>
            Supabase belum tersambung. Lengkapi variabel{" "}
            <code className="font-mono text-amber-100">.env.local</code>{" "}
            (atau Environment Variables di Vercel) agar autentikasi admin
            aktif.
          </span>
        </div>
      ) : null}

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
        <div className="relative mt-2">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full border border-zinc-800 bg-zinc-900/60 py-3 pr-11 pl-4 text-sm text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500 transition hover:text-white"
            aria-label={
              showPassword ? "Sembunyikan password" : "Lihat password"
            }
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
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
