import type {
  PaymentStatus,
  ProductionStage,
  ProductStatus,
  SizeChartRow,
  TShirtSize,
} from "@/types/database";

export const BRAND_NAME = "IDIOTS.CIRCLE";
export const BRAND_TAGLINE = "MORE THAN JUST A T-SHIRT.";
export const BRAND_DESCRIPTION =
  "Discover our latest collection and follow every step of your pre-order journey.";

export const WHATSAPP_NUMBER = "62895333156694";
export const WHATSAPP_DEFAULT_MESSAGE =
  "Halo Admin, saya ingin bertanya mengenai Pre-Order kaos.";

export const T_SHIRT_SIZES: TShirtSize[] = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "XXXL",
];

export const DEFAULT_SIZE_CHART: SizeChartRow[] = [
  { size: "S", chest_cm: 50, length_cm: 69, sleeve_cm: 21 },
  { size: "M", chest_cm: 53, length_cm: 72, sleeve_cm: 22 },
  { size: "L", chest_cm: 56, length_cm: 75, sleeve_cm: 23 },
  { size: "XL", chest_cm: 59, length_cm: 78, sleeve_cm: 24 },
  { size: "XXL", chest_cm: 62, length_cm: 80, sleeve_cm: 25 },
  { size: "XXXL", chest_cm: 65, length_cm: 82, sleeve_cm: 26 },
];

export const PRODUCT_STATUSES: ProductStatus[] = ["OPEN", "CLOSED", "SOLD OUT"];

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "BELUM BAYAR",
  "DP",
  "LUNAS",
];

export const PRODUCTION_STAGES: ProductionStage[] = [
  "PO OPEN",
  "PO CLOSED",
  "PREPARATION",
  "PRODUCTION",
  "FINISHING",
  "PRODUCTION COMPLETED",
  "SHIPPING / READY TO PICK UP",
  "PRE-ORDER COMPLETED",
];

export const PRODUCT_CATEGORIES = [
  "Heavyweight Tee",
  "Boxy Oversized",
  "Graphic Tee",
  "Longsleeve",
  "Limited Capsule",
] as const;
