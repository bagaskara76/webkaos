export type ProductStatus = "OPEN" | "CLOSED" | "SOLD OUT";

export type TShirtSize = "S" | "M" | "L" | "XL" | "XXL" | "XXXL";

export type PaymentStatus = "BELUM BAYAR" | "DP" | "LUNAS";

export type ProductionStage =
  | "PO OPEN"
  | "PO CLOSED"
  | "PREPARATION"
  | "PRODUCTION"
  | "FINISHING"
  | "PRODUCTION COMPLETED"
  | "SHIPPING / READY TO PICK UP"
  | "PRE-ORDER COMPLETED";

export type StageStatus = "Pending" | "In Progress" | "Completed";

export interface SizeChartRow {
  size: TShirtSize;
  chest_cm: number;
  length_cm: number;
  sleeve_cm?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  images: string[];
  colors: string[];
  sizes: TShirtSize[];
  size_chart: SizeChartRow[];
  po_start_date: string | null;
  po_end_date: string | null;
  estimated_production: string | null;
  status: ProductStatus;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  order_id: string;
  full_name: string;
  address: string;
  postal_code: string;
  whatsapp_number: string;
  product_id: string;
  batch_id: string | null;
  color: string;
  size: TShirtSize;
  total_price: number;
  dp_amount: number;
  remaining_payment: number;
  payment_status: PaymentStatus;
  order_date: string;
  created_at: string;
  updated_at: string;
}

export interface ProductionBatch {
  id: string;
  product_id: string;
  batch_name: string;
  current_stage: ProductionStage;
  status: StageStatus;
  created_at: string;
  updated_at: string;
}

export interface ProductionUpdate {
  id: string;
  batch_id: string;
  stage: ProductionStage;
  status: StageStatus;
  description: string | null;
  documentation_image: string | null;
  updated_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  created_at: string;
}

/** Public-safe order shape returned by POST /api/check-order (NEVER includes address or whatsapp_number) */
export interface PublicOrderResult {
  order_id: string;
  customer_name: string;
  product_name: string;
  product_slug: string;
  product_image: string | null;
  color: string;
  size: TShirtSize;
  total_price: number;
  dp_amount: number;
  remaining_payment: number;
  payment_status: PaymentStatus;
  order_date: string;
  batch_name: string | null;
  current_stage: ProductionStage;
  stage_status: StageStatus;
  last_updated: string;
  timeline: Array<{
    stage: ProductionStage;
    status: StageStatus;
    description: string | null;
    documentation_image: string | null;
    updated_at: string | null;
  }>;
}
