import {
  WHATSAPP_DEFAULT_MESSAGE,
  WHATSAPP_NUMBER,
} from "@/lib/constants/brand";

export function buildWhatsAppUrl(customMessage?: string): string {
  const message = customMessage?.trim() || WHATSAPP_DEFAULT_MESSAGE;
  const encoded = encodeURIComponent(message);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encoded}`;
}
