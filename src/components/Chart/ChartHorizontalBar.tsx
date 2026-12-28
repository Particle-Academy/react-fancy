import { useMemo } from "react";
import { cn } from "../../utils/cn";
import { DEFAULT_COLORS } from "./chart.utils";
import { ChartValue } from "./ChartValue";
import { isKnown, normalizeChartItems, resolveValueLabels, valueText } from "./chart.values";
import type { ChartHorizontalBarProps } from "./Chart.types";

export function ChartHorizontalBar({
  data: rawData,
  height,
  showValues = true,
  valueLabels,
  className,
}: ChartHorizontalBarProps) {
  const data = useMemo(() => normalizeChartItems("Chart.HorizontalBar", rawData), [rawData]);
  const missing = data.some((item) => item.value === null);
  const words = resolveValueLabels(valueLabels);

  const maxValue = useMemo(
    () => Math.max(...data.map((d) => d.value).filter(isKnown), 1),
    [data],
  );

  const barHeight = 28;
  const gap = 8;
  const computedHeight = height ?? data.length * (barHeight + gap) - gap;

  return (
    <div className={cn("w-full", className)} data-react-fancy-chart-horizontal-bar="">
      <div className="flex flex-col gap-2" style={{ height: computedHeight }}>
        {data.map((item, i) => {
          const color = item.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length];

          return (
            <div key={item.label} className="flex items-center gap-3">
              <span className="w-20 shrink-0 truncate text-end text-xs text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">
                {item.label}
              </span>
              <div className="relative flex-1">
                {item.value === null ? (
                  // Keeps the row as tall as its neighbours.
                  <div className="h-7" />
                ) : (
                  <div
                    className="h-7 rounded-e-md transition-all duration-500"
                    style={{
                      width: `${(item.value / maxValue) * 100}%`,
                      backgroundColor: color,
                      minWidth: 4,
                    }}
                  />
                )}
                {!showValues && missing && <span className="sr-only">{valueText(item.value, words)}</span>}
                {showValues && (
                  <span className="absolute top-1/2 start-full ms-2 -translate-y-1/2 text-xs font-medium text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">
                    <ChartValue value={item.value} labels={words} />
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

ChartHorizontalBar.displayName = "ChartHorizontalBar";
