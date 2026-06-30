/**
 * Shared chart theming.
 * Recharts' defaults (grey grid, default font, plain tooltip) don't match
 * our established design system, so every chart in the app pulls from
 * this single source: the same accent palette, fonts, and glow-card-style
 * tooltip used everywhere else.
 */

// Ordered palette for chart series - each color already has a defined job
// elsewhere in the app (accent = primary, data = "live data" cue, violet =
// secondary accent, success = positive). Reused here in that same order
// so a chart's first series always reads as "the primary thing."
export const CHART_COLORS = [
  "#5b5fef", // accent
  "#38bdf8", // data (cyan)
  "#a78bfa", // violet
  "#22c55e", // success (green)
  "#f59e0b", // warning (amber) - last resort, reserved color elsewhere
];

export const CHART_GRID_COLOR = "#232733"; // matches --color-border
export const CHART_TEXT_COLOR = "#8b8fa3"; // matches --color-text-secondary

/**
 * Custom tooltip matching the glow-card surface treatment used across
 * the rest of the app, instead of Recharts' plain white default box.
 */
export function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number | string; color: string }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-surface-raised border border-border rounded-lg px-3 py-2 shadow-xl shadow-black/40">
      {label && (
        <p className="text-text-secondary text-xs mb-1 font-data">{label}</p>
      )}
      {payload.map((entry, i) => (
        <p key={i} className="text-text-primary text-sm font-data" style={{ color: entry.color }}>
          {typeof entry.value === "number" ? entry.value.toLocaleString() : entry.value}
        </p>
      ))}
    </div>
  );
}

