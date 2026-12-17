export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIndonesianDate(
  dateInput: string | Date | null | undefined,
  options?: { withTime?: boolean }
): string {
  if (!dateInput) return "-";
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(options?.withTime
      ? {
          hour: "2-digit",
          minute: "2-digit",
        }
      : {}),
  }).format(date);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function calculateRemainingPayment(
  totalPrice: number,
  dpAmount: number,
  paymentStatus: "BELUM BAYAR" | "DP" | "LUNAS"
): { dpAmount: number; remainingPayment: number } {
  const safeTotal = Math.max(0, Math.round(totalPrice));
  if (paymentStatus === "LUNAS") {
    return { dpAmount: safeTotal, remainingPayment: 0 };
  }
  if (paymentStatus === "BELUM BAYAR") {
    return { dpAmount: 0, remainingPayment: safeTotal };
  }
  const safeDp = Math.min(safeTotal, Math.max(0, Math.round(dpAmount)));
  return {
    dpAmount: safeDp,
    remainingPayment: Math.max(0, safeTotal - safeDp),
  };
}
