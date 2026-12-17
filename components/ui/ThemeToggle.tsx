"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/ui/ThemeProvider";

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isLight ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
      title={isLight ? "Mode Gelap" : "Mode Terang"}
      className="inline-flex h-9 items-center justify-center gap-1.5 border border-zinc-800 bg-zinc-950 px-2.5 font-mono text-[11px] font-medium tracking-wider text-zinc-300 uppercase transition hover:border-zinc-500 hover:text-white"
    >
      {isLight ? (
        <Moon className="h-3.5 w-3.5 shrink-0" />
      ) : (
        <Sun className="h-3.5 w-3.5 shrink-0" />
      )}
      {!compact ? (
        <span className="hidden sm:inline">
          {isLight ? "Dark" : "Light"}
        </span>
      ) : null}
    </button>
  );
}
