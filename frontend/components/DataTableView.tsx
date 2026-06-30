/**
 * DataTableView - fallback presentation when a chart doesn't make sense
 * (many columns, no clear numeric series, or too many rows).
 * SingleValueView - for one-row, one-column results (e.g. "total revenue?"),
 * shown as one large number rather than a one-cell table.
 */

interface DataTableViewProps {
  columns: string[];
  rows: Record<string, unknown>[];
}

export function DataTableView({ columns, rows }: DataTableViewProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-surface border-b border-border">
            {columns.map((col) => (
              <th
                key={col}
                className="text-left text-text-secondary font-medium px-3 py-2 whitespace-nowrap font-data"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-border last:border-0 hover:bg-surface/50">
              {columns.map((col) => (
                <td
                  key={col}
                  className="px-3 py-2 text-text-primary whitespace-nowrap font-data"
                >
                  {formatCell(row[col])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SingleValueView({
  label,
  value,
}: {
  label: string;
  value: unknown;
}) {
  return (
    <div className="text-center py-6">
      <p className="font-data text-4xl font-medium text-text-primary tabular-nums mb-1">
        {formatCell(value)}
      </p>
      <p className="text-text-secondary text-sm font-data">{label}</p>
    </div>
  );
}

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") return value.toLocaleString();
  return String(value);
}

