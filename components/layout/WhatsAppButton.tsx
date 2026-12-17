import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/utils/whatsapp";

interface WhatsAppButtonProps {
  label?: string;
  message?: string;
  variant?: "primary" | "outline" | "ghost";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function WhatsAppButton({
  label = "WhatsApp Admin",
  message,
  variant = "outline",
  size = "md",
  className = "",
}: WhatsAppButtonProps) {
  const href = buildWhatsAppUrl(message);

  const variantClasses =
    variant === "primary"
      ? "bg-white text-zinc-950 hover:bg-zinc-200 border border-white"
      : variant === "ghost"
      ? "text-zinc-300 hover:text-white border border-transparent hover:border-zinc-800 hover:bg-zinc-900"
      : "border border-zinc-700 bg-zinc-950 text-white hover:border-white hover:bg-zinc-900";

  const sizeClasses =
    size === "sm"
      ? "px-3 py-1.5 text-[11px]"
      : size === "lg"
      ? "px-6 py-3.5 text-xs"
      : "px-4 py-2.5 text-xs";

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 font-mono font-semibold tracking-wider uppercase transition ${variantClasses} ${sizeClasses} ${className}`}
    >
      <MessageCircle className="h-3.5 w-3.5" />
      <span>{label}</span>
    </a>
  );
}
