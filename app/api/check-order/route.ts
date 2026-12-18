import { NextResponse } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { checkOrderSchema } from "@/lib/validations/schemas";
import { checkRateLimit, getClientIp } from "@/lib/utils/rate-limit";
import { normalizeName } from "@/lib/utils/format";
import { PRODUCTION_STAGES } from "@/lib/constants/brand";
import type {
  ProductionStage,
  ProductionUpdate,
  PublicOrderResult,
  StageStatus,
} from "@/types/database";

const NOT_FOUND_MESSAGE =
  "Order not found. Please check your full name and postal code.";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`check-order:${ip}`, {
    maxRequests: 12,
    windowMs: 60_000,
  });

  if (!rate.allowed) {
    return NextResponse.json(
      {
        message: `Terlalu banyak percobaan pencarian. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Payload permintaan tidak valid." },
      { status: 400 }
    );
  }

  const parsed = checkOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ||
          "Nama lengkap dan kode pos tidak valid.",
      },
      { status: 400 }
    );
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return NextResponse.json(
      {
        message:
          "Layanan pencarian pesanan belum aktif karena konfigurasi database Supabase belum lengkap.",
      },
      { status: 503 }
    );
  }

  const targetName = normalizeName(parsed.data.full_name);
  const targetPostalCode = parsed.data.postal_code.trim();

  try {
    const adminClient = createAdminSupabaseClient();

    // Query strictly by postal_code first on the server; NEVER expose address or whatsapp_number
    const { data: candidates, error: customerError } = await adminClient
      .from("customers")
      .select(
        "id, order_id, full_name, postal_code, product_id, batch_id, color, size, total_price, dp_amount, remaining_payment, payment_status, order_date, updated_at"
      )
      .eq("postal_code", targetPostalCode)
      .order("order_date", { ascending: false });

    if (customerError) {
      return NextResponse.json(
        { message: "Gagal memeriksa data pesanan." },
        { status: 500 }
      );
    }

    const matchedCustomers = (candidates ?? []).filter(
      (c) => normalizeName(c.full_name) === targetName
    );

    if (matchedCustomers.length === 0) {
      return NextResponse.json(
        { message: NOT_FOUND_MESSAGE },
        { status: 404 }
      );
    }

    const productIds = Array.from(
      new Set(matchedCustomers.map((c) => c.product_id))
    );

    const { data: products } = await adminClient
      .from("products")
      .select("id, name, slug, images")
      .in("id", productIds);

    const productMap = new Map(
      (products ?? []).map((p) => [p.id as string, p])
    );

    const explicitBatchIds = matchedCustomers
      .map((c) => c.batch_id)
      .filter((id): id is string => Boolean(id));

    // Also load batches by product_id as fallback if a customer was assigned without explicit batch_id
    const { data: allBatches } = await adminClient
      .from("production_batches")
      .select("id, product_id, batch_name, current_stage, status, updated_at")
      .or(
        explicitBatchIds.length > 0
          ? `id.in.(${explicitBatchIds.join(",")}),product_id.in.(${productIds.join(",")})`
          : `product_id.in.(${productIds.join(",")})`
      )
      .order("created_at", { ascending: true });

    const batchById = new Map(
      (allBatches ?? []).map((b) => [b.id as string, b])
    );
    const defaultBatchByProduct = new Map<string, (typeof allBatches extends Array<infer U> | null ? U : never)>();
    for (const b of allBatches ?? []) {
      if (!defaultBatchByProduct.has(b.product_id)) {
        defaultBatchByProduct.set(b.product_id, b);
      }
    }

    const resolvedBatchIds = Array.from(
      new Set(
        matchedCustomers
          .map((c) => c.batch_id || defaultBatchByProduct.get(c.product_id)?.id)
          .filter((id): id is string => Boolean(id))
      )
    );

    let updatesByBatch = new Map<string, ProductionUpdate[]>();
    if (resolvedBatchIds.length > 0) {
      const { data: updates } = await adminClient
        .from("production_updates")
        .select("id, batch_id, stage, status, description, documentation_image, updated_at")
        .in("batch_id", resolvedBatchIds)
        .order("updated_at", { ascending: true });

      const map = new Map<string, ProductionUpdate[]>();
      for (const u of (updates ?? []) as ProductionUpdate[]) {
        const list = map.get(u.batch_id) ?? [];
        list.push(u);
        map.set(u.batch_id, list);
      }
      updatesByBatch = map;
    }

    const orders: PublicOrderResult[] = matchedCustomers.map((customer) => {
      const product = productMap.get(customer.product_id);
      const batch = customer.batch_id
        ? batchById.get(customer.batch_id)
        : defaultBatchByProduct.get(customer.product_id);

      const batchUpdates = batch ? updatesByBatch.get(batch.id) ?? [] : [];
      const currentStage: ProductionStage =
        (batch?.current_stage as ProductionStage) || "PO OPEN";
      const currentStageIndex = PRODUCTION_STAGES.indexOf(currentStage);

      // Build latest update per stage from history
      const latestPerStage = new Map<ProductionStage, ProductionUpdate>();
      for (const u of batchUpdates) {
        latestPerStage.set(u.stage, u);
      }

      const timeline = PRODUCTION_STAGES.map((stage, idx) => {
        const recorded = latestPerStage.get(stage);
        let derivedStatus: StageStatus = "Pending";
        if (idx < currentStageIndex) {
          derivedStatus = "Completed";
        } else if (idx === currentStageIndex) {
          derivedStatus =
            stage === "PRE-ORDER COMPLETED"
              ? "Completed"
              : (batch?.status as StageStatus) ||
                recorded?.status ||
                "In Progress";
        }

        return {
          stage,
          status: derivedStatus,
          description: recorded?.description ?? null,
          documentation_image: recorded?.documentation_image ?? null,
          updated_at: recorded?.updated_at ?? null,
        };
      });

      const lastUpdateCandidates = [
        customer.updated_at,
        batch?.updated_at,
        batchUpdates[batchUpdates.length - 1]?.updated_at,
      ].filter(Boolean) as string[];
      lastUpdateCandidates.sort(
        (a, b) => new Date(b).getTime() - new Date(a).getTime()
      );

      const images = Array.isArray(product?.images)
        ? (product.images as string[])
        : [];

      return {
        order_id: customer.order_id,
        customer_name: customer.full_name,
        product_name: product?.name || "Produk Pre-Order",
        product_slug: product?.slug || "",
        product_image: images[0] ?? null,
        color: customer.color,
        size: customer.size,
        total_price: customer.total_price,
        dp_amount: customer.dp_amount,
        remaining_payment: customer.remaining_payment,
        payment_status: customer.payment_status,
        order_date: customer.order_date,
        batch_name: batch?.batch_name ?? null,
        current_stage: currentStage,
        stage_status: (batch?.status as StageStatus) || "In Progress",
        last_updated: lastUpdateCandidates[0] || customer.updated_at,
        timeline,
      };
    });

    return NextResponse.json({ orders }, { status: 200 });
  } catch {
    return NextResponse.json(
      { message: "Terjadi kesalahan server saat mencari pesanan." },
      { status: 500 }
    );
  }
}
