import { BarChartView } from "./BarChartView";
import { LineChartView } from "./LineChartView";
import { DataTableView, SingleValueView } from "./DataTableView";

interface ResultViewProps {
  columns: string[];
  rows: Record<string, unknown>[];
  chartType: string;
  chartXKey: string | null;
  chartYKey: string | null;
}

/**
 * Picks the right visualization based on the backend's chart recommendation
 * (ai/chart_recommender.py). Falls back to a table if the recommended chart
 * type can't actually be rendered with the given keys (defensive - the
 * backend and frontend should always agree, but never trust blindly).
 */
export function ResultView({ columns, rows, chartType, chartXKey, chartYKey }: ResultViewProps) {
  if (chartType === "single_value" && rows.length === 1 && columns.length === 1) {
    return <SingleValueView label={columns[0]} value={rows[0][columns[0]]} />;
  }

  if (chartType === "bar" && chartXKey && chartYKey) {
    return <BarChartView rows={rows} xKey={chartXKey} yKey={chartYKey} />;
  }

  if (chartType === "line" && chartXKey && chartYKey) {
    return <LineChartView rows={rows} xKey={chartXKey} yKey={chartYKey} />;
  }

  return <DataTableView columns={columns} rows={rows} />;
}

