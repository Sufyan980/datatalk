import Link from "next/link";
import { DatasetSummary } from "@/lib/api";

export function DatasetCard({ dataset }: { dataset: DatasetSummary }) {
  const date = dataset.created_at
    ? new Date(dataset.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : "";

  return (
    <Link
      href={`/chat?dataset=${dataset.id}&name=${encodeURIComponent(dataset.name)}`}
      className="flex items-center justify-between bg-surface border border-border rounded-xl px-5 py-4 hover:border-border-strong transition-colors"
    >
      <div className="flex items-center gap-3">
        <span className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
          <span className="w-2 h-2 rounded-[2px] bg-accent" />
        </span>
        <div>
          <p className="text-text-primary text-sm font-medium">{dataset.name}</p>
          <p className="text-text-muted text-xs font-data">
            {dataset.row_count?.toLocaleString() ?? 0} rows · {date}
          </p>
        </div>
      </div>
      <span className="text-text-secondary text-sm">→</span>
    </Link>
  );
}

