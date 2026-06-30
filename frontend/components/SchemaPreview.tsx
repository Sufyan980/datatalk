import { SchemaColumn } from "@/lib/api";

const TYPE_LABELS: Record<string, string> = {
  text: "text",
  number: "number",
  date: "date",
  boolean: "true/false",
};

const TYPE_COLORS: Record<string, string> = {
  text: "var(--color-text-secondary)",
  number: "var(--color-data)",
  date: "var(--color-violet)",
  boolean: "var(--color-success)",
};

export function SchemaPreview({ schema }: { schema: SchemaColumn[] }) {
  return (
    <div className="space-y-1.5">
      {schema.map((col) => (
        <div
          key={col.column_name}
          className="flex items-center justify-between bg-surface border border-border rounded-lg px-4 py-2.5"
        >
          <div className="flex items-center gap-2.5">
            <span className="text-success text-sm">✓</span>
            <span className="font-data text-sm text-text-primary">
              {col.column_name}
            </span>
          </div>
          <span
            className="text-xs font-medium px-2 py-0.5 rounded-md"
            style={{
              color: TYPE_COLORS[col.detected_type] ?? "var(--color-text-secondary)",
              background: `${TYPE_COLORS[col.detected_type] ?? "var(--color-text-secondary)"}1a`,
            }}
          >
            {TYPE_LABELS[col.detected_type] ?? col.detected_type}
          </span>
        </div>
      ))}
    </div>
  );
}

