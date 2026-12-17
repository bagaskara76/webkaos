import { CheckCircle2, AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/supabase/auth";
import {
  BRAND_NAME,
  WHATSAPP_DEFAULT_MESSAGE,
  WHATSAPP_NUMBER,
} from "@/lib/constants/brand";
import { formatIndonesianDate } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const admin = await requireAdmin();

  const envChecks = [
    {
      label: "NEXT_PUBLIC_SUPABASE_URL",
      ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()),
    },
    {
      label: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      ok: Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()),
    },
    {
      label: "SUPABASE_SERVICE_ROLE_KEY (Server-Only Check Order)",
      ok: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()),
    },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-zinc-800 pb-6">
        <p className="font-mono text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
          Configuration
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white uppercase sm:text-3xl">
          Settings & System Status
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="border border-zinc-800 bg-zinc-950 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white uppercase">
            Profil Brand & Admin
          </h2>
          <dl className="space-y-3 text-xs">
            <div className="flex justify-between gap-4 border-b border-zinc-900 pb-2.5">
              <dt className="text-zinc-500">Brand Name</dt>
              <dd className="font-mono font-semibold text-white">
                {BRAND_NAME}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-zinc-900 pb-2.5">
              <dt className="text-zinc-500">Admin Email</dt>
              <dd className="font-mono text-white">{admin.email}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-zinc-900 pb-2.5">
              <dt className="text-zinc-500">Terdaftar Sejak</dt>
              <dd className="font-mono text-zinc-300">
                {formatIndonesianDate(admin.created_at)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-zinc-900 pb-2.5">
              <dt className="text-zinc-500">WhatsApp Admin</dt>
              <dd className="font-mono text-white">+{WHATSAPP_NUMBER}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Pesan Otomatis WhatsApp</dt>
              <dd className="mt-1 border border-zinc-900 bg-zinc-900/40 p-2.5 text-zinc-300">
                {WHATSAPP_DEFAULT_MESSAGE}
              </dd>
            </div>
          </dl>
        </div>

        <div className="border border-zinc-800 bg-zinc-950 p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-white uppercase">
            Environment & Supabase Readiness
          </h2>
          <ul className="space-y-3 text-xs">
            {envChecks.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between border border-zinc-900 bg-zinc-900/30 px-4 py-3"
              >
                <span className="font-mono text-zinc-300">{item.label}</span>
                {item.ok ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    OK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 font-mono text-amber-400">
                    <AlertTriangle className="h-4 w-4" />
                    Missing
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-zinc-500">
            Pastikan bucket Storage <code className="text-zinc-300">product-images</code>{" "}
            dan <code className="text-zinc-300">production-docs</code> sudah
            terbuat melalui migrasi SQL di{" "}
            <code className="text-zinc-300">
              supabase/migrations/001_initial_schema.sql
            </code>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
