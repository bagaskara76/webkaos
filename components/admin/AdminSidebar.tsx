"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Shirt,
  Users,
  Factory,
  CreditCard,
  TrendingUp,
  Settings,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";
import { BRAND_NAME } from "@/lib/constants/brand";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const MENU_ITEMS = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Shirt },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/progress", label: "Production Progress", icon: Factory },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/profit", label: "Profit & Omset", icon: TrendingUp },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

interface AdminSidebarProps {
  adminEmail: string;
}

export function AdminSidebar({ adminEmail }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore fallback errors
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-zinc-950 p-5">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-zinc-800 pb-5">
          <Link
            href="/admin/dashboard"
            className="flex items-center gap-3"
            onClick={() => setMobileOpen(false)}
          >
            <div className="relative h-8 w-16 shrink-0">
              <Image
                src="/images/logo-idiots-circle.png"
                alt={BRAND_NAME}
                fill
                sizes="64px"
                className="object-contain"
              />
            </div>
            <div>
              <p className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
                {BRAND_NAME}
              </p>
              <p className="font-mono text-[10px] tracking-widest text-zinc-500 uppercase">
                Admin Panel
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="text-zinc-400 hover:text-white lg:hidden"
            aria-label="Tutup sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="mt-6 space-y-1">
          {MENU_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium tracking-wider uppercase transition ${
                  isActive
                    ? "bg-white text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom */}
      <div className="space-y-3 border-t border-zinc-800 pt-5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
              Signed in as
            </p>
            <p className="mt-0.5 truncate text-xs text-zinc-200">{adminEmail}</p>
          </div>
          <ThemeToggle compact />
        </div>

        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between border border-zinc-800 px-3.5 py-2.5 font-mono text-[11px] tracking-wider text-zinc-300 uppercase transition hover:border-zinc-600 hover:text-white"
        >
          <span>Lihat Website</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2.5 border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 font-mono text-[11px] font-semibold tracking-wider text-rose-300 uppercase transition hover:bg-rose-500/20 disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? "Keluar..." : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="relative h-7 w-14">
            <Image
              src="/images/logo-idiots-circle.png"
              alt={BRAND_NAME}
              fill
              sizes="56px"
              className="object-contain"
            />
          </div>
          <span className="font-display text-xs font-bold tracking-[0.2em] text-white uppercase">
            ADMIN
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="border border-zinc-800 p-2 text-zinc-300 hover:text-white"
            aria-label="Buka menu admin"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-zinc-800 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/80"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 border-r border-zinc-800 bg-zinc-950">
            {navContent}
          </div>
        </div>
      ) : null}
    </>
  );
}
