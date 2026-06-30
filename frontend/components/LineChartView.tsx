"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { CHART_COLORS, CHART_GRID_COLOR, CHART_TEXT_COLOR, ChartTooltip } from "./chartTheme";

interface LineChartViewProps {
  rows: Record<string, unknown>[];
  xKey: string;
  yKey: string;
}

export function LineChartView({ rows, xKey, yKey }: LineChartViewProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
        <Tooltip content={<ChartTooltip />} />
        <Line
          type="monotone"
          dataKey={yKey}
          stroke={CHART_COLORS[1]}
          strokeWidth={2}
          dot={{ fill: CHART_COLORS[1], r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

