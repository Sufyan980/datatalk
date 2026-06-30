"""
Chart recommendation logic.
Looks at the shape of a query result (column names, inferred types, row count)
and decides how it should be visualized: as a single number, a bar chart,
a line chart, or a plain data table.

This is deliberately rule-based rather than another AI call - the result
shape itself contains enough signal to make a fast, deterministic, free
decision without spending an extra API call per question.
"""

import re
from typing import Literal

ChartType = Literal["single_value", "bar", "line", "table"]

# Column names that strongly suggest a time/date dimension - used to prefer
# a line chart over a bar chart when present.
DATE_HINT_PATTERN = re.compile(
    r"(date|time|month|year|day|created_at|updated_at|timestamp)", re.IGNORECASE
)


class ChartRecommendation:
    def __init__(self, chart_type: ChartType, x_key: str | None = None, y_key: str | None = None):
        self.chart_type = chart_type
        self.x_key = x_key  # column to use for the x-axis (categories or dates)
        self.y_key = y_key  # column to use for the y-axis (the numeric value)

    def to_dict(self) -> dict:
        return {"chart_type": self.chart_type, "x_key": self.x_key, "y_key": self.y_key}


def _is_numeric(value) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def recommend_chart(columns: list[str], rows: list[dict]) -> ChartRecommendation:
    """
    Decides the best chart type for a query result.

    Decision rules, in order:
    1. No rows, or only one row with one column -> single_value
       (e.g. "What's our total revenue?" -> just show the number big)
    2. Exactly one numeric column + one non-numeric (category/date) column,
       with a reasonable number of rows -> bar or line chart
       (line if the non-numeric column looks like a date, bar otherwise)
    3. Anything else (many columns, no numeric column, too many rows to
       chart meaningfully) -> table
    """
    if not rows:
        return ChartRecommendation(chart_type="table")

    if len(rows) == 1 and len(columns) == 1:
        return ChartRecommendation(chart_type="single_value")

    numeric_columns = []
    non_numeric_columns = []

    sample_row = rows[0]
    for col in columns:
        if _is_numeric(sample_row.get(col)):
            numeric_columns.append(col)
        else:
            non_numeric_columns.append(col)

    # Exactly one numeric + one non-numeric column, and a chartable row count
    if len(numeric_columns) == 1 and len(non_numeric_columns) == 1 and len(rows) <= 50:
        category_col = non_numeric_columns[0]
        value_col = numeric_columns[0]

        if DATE_HINT_PATTERN.search(category_col):
            return ChartRecommendation(chart_type="line", x_key=category_col, y_key=value_col)

        return ChartRecommendation(chart_type="bar", x_key=category_col, y_key=value_col)

    # Everything else - too many dimensions, no numeric column, or too many
    # rows to chart meaningfully - just show the table.
    return ChartRecommendation(chart_type="table")

