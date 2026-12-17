"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, Clock, Loader2, X, Camera } from "lucide-react";
import type { PublicOrderResult } from "@/types/database";
import { formatIndonesianDate } from "@/lib/utils/format";
import { Badge, getStageStatusVariant } from "@/components/ui/Badge";

interface ProgressTimelineProps {
  timeline: PublicOrderResult["timeline"];
}

export function ProgressTimeline({ timeline }: ProgressTimelineProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  return (
    <>
      <ol className="relative space-y-5 border-l border-zinc-800 pl-6">
        {timeline.map((step, index) => {
          const isCompleted = step.status === "Completed";
          const isInProgress = step.status === "In Progress";

          return (
            <li key={step.stage} className="relative">
              {/* Step Indicator */}
              <span
                className={`absolute -left-[33px] flex h-4 w-4 items-center justify-center rounded-full border ${
                  isCompleted
                    ? "border-emerald-400 bg-emerald-500 text-zinc-950"
                    : isInProgress
                    ? "border-amber-400 bg-zinc-950 text-amber-300"
                    : "border-zinc-700 bg-zinc-950 text-zinc-600"
                }`}
              >
                {isCompleted ? (
                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                ) : isInProgress ? (
                  <Loader2 className="h-2.5 w-2.5 animate-spin" />
                ) : (
                  <Clock className="h-2 w-2" />
                )}
              </span>

              <div className="border border-zinc-800/80 bg-zinc-900/30 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-[10px] text-zinc-500">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h4 className="font-display text-sm font-semibold tracking-wide text-white uppercase">
                      {step.stage}
                    </h4>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {step.updated_at ? (
                      <span className="font-mono text-[11px] text-zinc-500">
                        {formatIndonesianDate(step.updated_at)}
                      </span>
                    ) : null}
                    <Badge variant={getStageStatusVariant(step.status)}>
                      {step.status}
                    </Badge>
                  </div>
                </div>

                {step.description ? (
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">
                    {step.description}
                  </p>
                ) : null}

                {step.documentation_image ? (
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => setPreviewUrl(step.documentation_image)}
                      className="group inline-flex items-center gap-3 border border-zinc-800 bg-zinc-950 p-1.5 pr-3 text-left transition hover:border-zinc-500"
                    >
                      <div className="relative h-12 w-12 overflow-hidden bg-zinc-900">
                        <Image
                          src={step.documentation_image}
                          alt={`Dokumentasi ${step.stage}`}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] tracking-wider text-zinc-300 uppercase group-hover:text-white">
                          <Camera className="h-3 w-3" />
                          Foto Dokumentasi
                        </span>
                        <p className="text-[11px] text-zinc-500">
                          Klik untuk memperbesar
                        </p>
                      </div>
                    </button>
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {/* Lightbox Preview */}
      {previewUrl ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setPreviewUrl(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setPreviewUrl(null)}
            className="absolute top-4 right-4 border border-zinc-700 bg-zinc-950 p-2 text-white hover:border-white"
            aria-label="Tutup foto"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="relative max-h-[85vh] w-full max-w-3xl aspect-[4/3] border border-zinc-800 bg-zinc-950"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={previewUrl}
              alt="Dokumentasi Produksi"
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-contain"
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
