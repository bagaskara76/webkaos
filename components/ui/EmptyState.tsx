import type { ReactNode } from "react";
import { PackageOpen } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-zinc-800 bg-zinc-950/60 px-6 py-16 text-center">
      <div className="flex h-12 w-12 items-center justify-center border border-zinc-800 bg-zinc-900 text-zinc-400">
        {icon || <PackageOpen className="h-5 w-5" />}
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold tracking-tight text-white">
        {title}
      </h3>
      <p className="mt-2 max-w-md text-sm text-zinc-400">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}
