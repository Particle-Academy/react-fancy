import { useMemo } from "react";
import { cn } from "../../utils/cn";
import { createLinearScale, monotonePath } from "./chart.utils";
import { isKnown, lineRuns, normalizeChartValues, resolveValueLabels, valueText } from "./chart.values";
import type { ChartSparklineProps } from "./Chart.types";

export function ChartSparkline({
  data,
  width = 120,
  height = 32,
  color = "#3b82f6",
  min: floor,
  valueLabels,
  className,
}: ChartSparklineProps) {
  const values = useMemo(() => normalizeChartValues("Chart.Sparkline", data), [data]);
  const missing = values.includes(null);
  const words = resolveValueLabels(valueLabels);

  const { d, isolated } = useMemo(() => {
    const known = values.filter(isKnown);
    if (values.length < 2 || known.length === 0) return { d: "", isolated: [] };
    // `min` lowers the bottom of the scale. A value below it still extends the
    // scale, as `Chart.Line` does with zero, so no point lands outside the box.
    const dataMin = Math.min(...known);
    const min = floor === undefined ? dataMin : Math.min(floor, dataMin);
    const max = Math.max(...known);
    const xScale = createLinearScale([0, values.length - 1], [1, width - 1]);
    const yScale = createLinearScale([min, max], [height - 2, 2]);
    const runs = lineRuns(values.map((v, i) => (v === null ? null : [xScale(i), yScale(v)])));
    return { d: runs.lines.map(monotonePath).join(" "), isolated: runs.isolated };
  }, [values, width, height, floor]);

  return (
    <svg
      width={width}
      height={height}
      className={cn("inline-block", className)}
      data-react-fancy-chart-sparkline=""
      // A gap is only visible, so a sparkline with one also says its values.
      role={missing ? "img" : undefined}
      aria-label={missing ? values.map((v) => valueText(v, words)).join(", ") : undefined}
    >
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      {isolated.map(([x, y]) => (
        <circle
          key={x}
          data-react-fancy-chart-lone-point=""
          // Kept clear of the edges, so a first or last value is not cut in half.
          cx={Math.min(Math.max(x, 2), width - 2)}
          cy={y}
          r={2}
          fill={color}
        />
      ))}
    </svg>
  );
}

ChartSparkline.displayName = "ChartSparkline";
