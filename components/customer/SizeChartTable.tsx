import type { SizeChartRow } from "@/types/database";
import { DEFAULT_SIZE_CHART } from "@/lib/constants/brand";

interface SizeChartTableProps {
  rows?: SizeChartRow[];
}

export function SizeChartTable({ rows }: SizeChartTableProps) {
  const data = rows && rows.length > 0 ? rows : DEFAULT_SIZE_CHART;

  return (
    <div className="overflow-x-auto border border-zinc-800">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-zinc-800 bg-zinc-900/70 font-mono text-[11px] tracking-wider text-zinc-400 uppercase">
          <tr>
            <th className="px-4 py-3">Size</th>
            <th className="px-4 py-3">Lebar Dada (cm)</th>
            <th className="px-4 py-3">Panjang (cm)</th>
            <th className="px-4 py-3">Lengan (cm)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-900 bg-zinc-950 font-mono text-zinc-200">
          {data.map((row) => (
            <tr key={row.size} className="hover:bg-zinc-900/40">
              <td className="px-4 py-2.5 font-semibold text-white">
                {row.size}
              </td>
              <td className="px-4 py-2.5">{row.chest_cm}</td>
              <td className="px-4 py-2.5">{row.length_cm}</td>
              <td className="px-4 py-2.5">{row.sleeve_cm ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
