"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { CHART_COLORS, CHART_GRID_COLOR, CHART_TEXT_COLOR, ChartTooltip } from "./chartTheme";

interface BarChartViewProps {
  rows: Record<string, unknown>[];
  xKey: string;
  yKey: string;
}

export function BarChartView({ rows, xKey, yKey }: BarChartViewProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} vertical={false} />
        <XAxis
          dataKey={xKey}
          stroke={CHART_GRID_COLOR}
          tick={{ fill: CHART_TEXT_COLOR, fontSize: 12 }}
          tickLine={false}
        />
        <YAxis
          stroke={CHART_GRID_COLOR}
          tick={{ fill: CHART_TEXT_COLOR, fontSize: 12 }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
        <Bar dataKey={yKey} fill={CHART_COLORS[0]} radius={[6, 6, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  );
}

