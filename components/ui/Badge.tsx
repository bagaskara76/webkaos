import type { ReactNode } from "react";

type BadgeVariant =
  | "open"
  | "closed"
  | "soldout"
  | "unpaid"
  | "dp"
  | "paid"
  | "pending"
  | "inprogress"
  | "completed"
  | "neutral";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  open: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  closed: "border-zinc-700 bg-zinc-800/80 text-zinc-300",
  soldout: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  unpaid: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  dp: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  paid: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  pending: "border-zinc-700 bg-zinc-900 text-zinc-400",
  inprogress: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  completed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  neutral: "border-zinc-800 bg-zinc-900 text-zinc-300",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({
  children,
  variant = "neutral",
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-widest uppercase ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function getProductStatusVariant(status: string): BadgeVariant {
  if (status === "OPEN") return "open";
  if (status === "SOLD OUT") return "soldout";
  return "closed";
}

export function getPaymentStatusVariant(status: string): BadgeVariant {
  if (status === "LUNAS") return "paid";
  if (status === "DP") return "dp";
  return "unpaid";
}

export function getStageStatusVariant(status: string): BadgeVariant {
  if (status === "Completed") return "completed";
  if (status === "In Progress") return "inprogress";
  return "pending";
}
