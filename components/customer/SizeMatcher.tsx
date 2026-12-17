"use client";

import { useState, type FormEvent } from "react";
import { Sparkles, Ruler, CheckCircle2, X } from "lucide-react";
import type { SizeChartRow, TShirtSize } from "@/types/database";
import { DEFAULT_SIZE_CHART } from "@/lib/constants/brand";

interface SizeMatcherProps {
  availableSizes: TShirtSize[];
  sizeChart?: SizeChartRow[];
}

type FitPreference = "regular" | "oversized";

interface RecommendationResult {
  size: TShirtSize;
  chest_cm: number;
  length_cm: number;
  reason: string;
}

function recommendSize(
  heightCm: number,
  weightKg: number,
  fit: FitPreference,
  availableSizes: TShirtSize[],
  chart: SizeChartRow[]
): RecommendationResult {
  // Estimate chest width (cm) and garment length (cm) from height & weight
  // Base formula calibrated for Indonesian streetwear sizing
  const estimatedChest =
    37 + weightKg * 0.24 + (heightCm - 165) * 0.06 + (fit === "oversized" ? 2.5 : 0);
  const estimatedLength =
    heightCm * 0.42 + (weightKg > 80 ? 1.5 : 0) + (fit === "oversized" ? 2 : 0);

  const validRows = chart.filter((row) =>
    availableSizes.length > 0 ? availableSizes.includes(row.size) : true
  );
  const pool = validRows.length > 0 ? validRows : chart;

  let bestRow = pool[0];
  let bestScore = Number.POSITIVE_INFINITY;

  for (const row of pool) {
    const chestDiff = row.chest_cm - estimatedChest;
    const lengthDiff = row.length_cm - estimatedLength;
    // Penalize too-tight shirts slightly more than slightly-loose shirts
    const chestPenalty = chestDiff < 0 ? Math.abs(chestDiff) * 1.45 : chestDiff * 0.9;
    const lengthPenalty =
      lengthDiff < 0 ? Math.abs(lengthDiff) * 1.25 : lengthDiff * 0.8;
    const score = chestPenalty + lengthPenalty;

    if (score < bestScore) {
      bestScore = score;
      bestRow = row;
    }
  }

  const fitLabel = fit === "oversized" ? "oversized/relaxed" : "regular";
  return {
    size: bestRow.size,
    chest_cm: bestRow.chest_cm,
    length_cm: bestRow.length_cm,
    reason: `Berdasarkan tinggi ${heightCm} cm & berat ${weightKg} kg dengan preferensi ${fitLabel}, ukuran ${bestRow.size} (lebar dada ${bestRow.chest_cm} cm, panjang ${bestRow.length_cm} cm) paling ideal untukmu.`,
  };
}

export function SizeMatcher({ availableSizes, sizeChart }: SizeMatcherProps) {
  const [open, setOpen] = useState(false);
  const [height, setHeight] = useState("");
  const [weight, setWeight] = useState("");
  const [fit, setFit] = useState<FitPreference>("regular");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecommendationResult | null>(null);

  const chart =
    sizeChart && sizeChart.length > 0 ? sizeChart : DEFAULT_SIZE_CHART;

  function handleCalculate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const h = Number(height);
    const w = Number(weight);

    if (!h || h < 120 || h > 220) {
      setError("Masukkan tinggi badan antara 120 – 220 cm.");
      return;
    }
    if (!w || w < 30 || w > 180) {
      setError("Masukkan berat badan antara 30 – 180 kg.");
      return;
    }

    const rec = recommendSize(h, w, fit, availableSizes, chart);
    setResult(rec);
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 border border-zinc-700 bg-zinc-900/70 px-3.5 py-2 font-mono text-[11px] font-semibold tracking-wider text-white uppercase transition hover:border-white hover:bg-zinc-900"
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
        <span>Cocokkan Ukuran</span>
      </button>

      {open ? (
        <div className="border border-zinc-800 bg-zinc-950 p-4 sm:p-5">
          <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
            <div className="flex items-center gap-2">
              <Ruler className="h-4 w-4 text-zinc-400" />
              <h3 className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                AI Size Recommender
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-zinc-500 transition hover:text-white"
              aria-label="Tutup pencocok ukuran"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleCalculate} className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sm-height"
                  className="block font-mono text-[10px] tracking-wider text-zinc-400 uppercase"
                >
                  Tinggi Badan (cm)
                </label>
                <input
                  id="sm-height"
                  type="number"
                  min={120}
                  max={220}
                  required
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="Contoh: 170"
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900/70 px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="sm-weight"
                  className="block font-mono text-[10px] tracking-wider text-zinc-400 uppercase"
                >
                  Berat Badan (kg)
                </label>
                <input
                  id="sm-weight"
                  type="number"
                  min={30}
                  max={180}
                  required
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="Contoh: 65"
                  className="mt-1.5 w-full border border-zinc-800 bg-zinc-900/70 px-3 py-2 font-mono text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <p className="font-mono text-[10px] tracking-wider text-zinc-400 uppercase">
                Preferensi Fit
              </p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFit("regular")}
                  className={`border px-3 py-2 font-mono text-[11px] uppercase transition ${
                    fit === "regular"
                      ? "border-white bg-white font-bold text-zinc-950"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-white"
                  }`}
                >
                  Regular Fit
                </button>
                <button
                  type="button"
                  onClick={() => setFit("oversized")}
                  className={`border px-3 py-2 font-mono text-[11px] uppercase transition ${
                    fit === "oversized"
                      ? "border-white bg-white font-bold text-zinc-950"
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-white"
                  }`}
                >
                  Oversized / Loose
                </button>
              </div>
            </div>

            {error ? (
              <p className="text-xs text-rose-400">{error}</p>
            ) : null}

            <button
              type="submit"
              className="w-full bg-white px-4 py-2.5 font-mono text-xs font-bold tracking-wider text-zinc-950 uppercase transition hover:bg-zinc-200"
            >
              Cek Ukuran yang Cocok
            </button>
          </form>

          {result ? (
            <div className="mt-4 border border-emerald-500/40 bg-emerald-500/10 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-emerald-300 uppercase">
                  <CheckCircle2 className="h-4 w-4" />
                  Rekomendasi Ukuran
                </span>
                <span className="border border-emerald-400/50 bg-zinc-950 px-3 py-1 font-display text-lg font-bold text-white">
                  {result.size}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-zinc-200">
                {result.reason}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
