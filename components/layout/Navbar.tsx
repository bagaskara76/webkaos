"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { BRAND_NAME } from "@/lib/constants/brand";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/catalog", label: "Catalog" },
  { href: "/check-order", label: "Check Order" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-3 group"
          onClick={() => setMobileOpen(false)}
        >
          <div className="relative h-9 w-20 shrink-0 transition-transform duration-300 group-hover:scale-105">
            <Image
              src="/images/logo-idiots-circle.png"
              alt={BRAND_NAME}
              fill
              sizes="80px"
              className="object-contain"
              priority
            />
          </div>
          <span className="hidden font-display text-sm font-bold tracking-[0.2em] text-white uppercase sm:inline-block">
            {BRAND_NAME}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 font-mono text-xs tracking-[0.2em] uppercase transition ${
                  isActive ? "text-white" : "text-zinc-400 hover:text-white"
                }`}
              >
                {item.label}
                {isActive ? (
                  <span className="absolute right-0 -bottom-0.5 left-0 h-px bg-white" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <ThemeToggle />
          <div className="hidden md:block">
            <WhatsAppButton label="WhatsApp" size="sm" variant="primary" />
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center border border-zinc-800 text-zinc-300 transition hover:border-zinc-600 hover:text-white md:hidden"
            aria-label={mobileOpen ? "Tutup menu" : "Buka menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-6 md:hidden">
          <nav className="flex flex-col gap-4">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`border-b border-zinc-900 pb-3 font-mono text-sm tracking-[0.2em] uppercase transition ${
                    isActive ? "text-white font-semibold" : "text-zinc-400"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-5">
            <WhatsAppButton
              label="Hubungi Admin via WhatsApp"
              variant="primary"
              size="md"
              className="w-full"
            />
          </div>
        </div>
      ) : null}
    </header>
  );
}
