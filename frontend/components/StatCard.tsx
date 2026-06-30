/**
 * StatCard - the glow-card stat tile pattern seen across modern SaaS dashboards
 * (Fintrixity-style corner glow + bold number + small trend badge).
 * Reused across the dashboard now, and later for dataset/query stats.
 */
interface StatCardProps {
  label: string;
  value: string;
  trend?: { value: string; positive: boolean };
  glowColor?: string;
  icon?: React.ReactNode;
}

export function StatCard({ label, value, trend, glowColor, icon }: StatCardProps) {
  return (
    <div
      className="glow-card rounded-2xl p-5"
      style={glowColor ? ({ "--glow-color": glowColor } as React.CSSProperties) : undefined}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-text-secondary text-sm">{label}</span>
        {icon && (
          <span className="w-7 h-7 rounded-lg bg-surface-hover flex items-center justify-center text-text-secondary">
            {icon}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-data text-2xl font-medium text-text-primary tabular-nums">
          {value}
        </span>
        {trend && (
          <span
            className={`text-xs font-medium px-1.5 py-0.5 rounded-md ${
              trend.positive
                ? "bg-success/15 text-success"
                : "bg-error/15 text-error"
            }`}
          >
            {trend.positive ? "↑" : "↓"} {trend.value}
          </span>
        )}
      </div>
    </div>
  );
}

