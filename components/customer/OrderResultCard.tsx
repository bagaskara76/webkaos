import Image from "next/image";
import Link from "next/link";
import type { PublicOrderResult } from "@/types/database";
import { formatIDR, formatIndonesianDate } from "@/lib/utils/format";
import {
  Badge,
  getPaymentStatusVariant,
  getStageStatusVariant,
} from "@/components/ui/Badge";
import { ProgressTimeline } from "@/components/customer/ProgressTimeline";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";

interface OrderResultCardProps {
  order: PublicOrderResult;
}

export function OrderResultCard({ order }: OrderResultCardProps) {
  return (
    <article className="border border-zinc-800 bg-zinc-950">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-800 bg-zinc-900/40 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono text-xs font-semibold tracking-widest text-white uppercase">
              {order.order_id}
            </span>
            {order.batch_name ? (
              <Badge variant="neutral">{order.batch_name}</Badge>
            ) : null}
          </div>
          <h3 className="mt-1.5 font-display text-xl font-bold text-white">
            {order.customer_name}
          </h3>
          <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
            Update terakhir: {formatIndonesianDate(order.last_updated)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={getPaymentStatusVariant(order.payment_status)}>
            Pembayaran: {order.payment_status}
          </Badge>
          <Badge variant={getStageStatusVariant(order.stage_status)}>
            {order.current_stage}
          </Badge>
        </div>
      </div>

      {/* Product & Payment Summary */}
      <div className="grid gap-6 border-b border-zinc-800 p-6 md:grid-cols-12">
        <div className="flex items-start gap-4 md:col-span-6">
          <div className="relative h-24 w-20 shrink-0 overflow-hidden border border-zinc-800 bg-zinc-900">
            {order.product_image ? (
              <Image
                src={order.product_image}
                alt={order.product_name}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-mono text-[9px] text-zinc-600 uppercase">
                NO IMG
              </div>
            )}
          </div>

          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase">
              Produk Dipesan
            </p>
            <Link
              href={`/products/${order.product_slug}`}
              className="mt-1 block font-display text-base font-semibold text-white hover:underline"
            >
              {order.product_name}
            </Link>
            <div className="mt-2 flex flex-wrap gap-2 font-mono text-xs text-zinc-300">
              <span className="border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                Warna: {order.color}
              </span>
              <span className="border border-zinc-800 bg-zinc-900 px-2 py-0.5">
                Size: {order.size}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 border-t border-zinc-900 pt-4 md:col-span-6 md:border-t-0 md:border-l md:pt-0 md:pl-6">
          <div>
            <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
              Total Harga
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-white">
              {formatIDR(order.total_price)}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
              Sudah Bayar
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-zinc-200">
              {formatIDR(order.dp_amount)}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] tracking-wider text-zinc-500 uppercase">
              Sisa Bayar
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-white">
              {formatIDR(order.remaining_payment)}
            </p>
          </div>
        </div>
      </div>

      {/* Production Timeline */}
      <div className="p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] tracking-[0.25em] text-zinc-500 uppercase">
              Production Progress
            </p>
            <h4 className="mt-1 font-display text-base font-semibold text-white">
              Tahapan Produksi Batch
            </h4>
          </div>
          <WhatsAppButton
            label="Tanya Admin Soal Pesanan Ini"
            message={`Halo Admin, saya ingin bertanya mengenai Pre-Order kaos dengan nomor pesanan ${order.order_id} (${order.product_name}).`}
            size="sm"
            variant="outline"
          />
        </div>

        <ProgressTimeline timeline={order.timeline} />
      </div>
    </article>
  );
}
