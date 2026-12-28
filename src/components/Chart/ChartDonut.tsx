import { useMemo } from "react";
import { cn } from "../../utils/cn";
import { DEFAULT_COLORS } from "./chart.utils";
import { ChartIncomplete, ChartValue } from "./ChartValue";
import { normalizeChartItems, resolveValueLabels, sumKnown, valueText } from "./chart.values";
import type { ChartDonutProps } from "./Chart.types";

export function ChartDonut({
  data: rawData,
  size = 160,
  strokeWidth = 24,
  showLegend = true,
  valueLabels,
  className,
}: ChartDonutProps) {
  const data = useMemo(() => normalizeChartItems("Chart.Donut", rawData), [rawData]);
  const missing = data.some((item) => item.value === null);
  const words = resolveValueLabels(valueLabels);

  const total = useMemo(() => sumKnown(data.map((d) => d.value)), [data]);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const segments = useMemo(() => {
    let offset = 0;
    return data.map((item, i) => {
      const value = item.value ?? 0;
      const pct = total > 0 ? value / total : 0;
      const dash = pct * circumference;
      const gap = circumference - dash;
      // Only zeros: there is no total to divide by.
      const rotation = total === 0 ? 0 : (offset / total) * 360;
      offset += value;

      return {
        ...item,
        dash,
        gap,
        rotation,
        color: item.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length],
      };
    });
  }, [data, total, circumference]);

  return (
    <div data-react-fancy-chart-donut="" className={cn("inline-flex items-center gap-6", className)}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden={(!showLegend && missing) || undefined}>
        {/* Without a legend, pointing at the ring is the only place left to say it. */}
        {!showLegend && missing && <title>{words.incomplete}</title>}
        {segments.map((seg) => seg.value === null ? null : (
          <circle
            key={seg.label}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${seg.dash} ${seg.gap}`}
            strokeLinecap="round"
            transform={`rotate(${seg.rotation - 90} ${size / 2} ${size / 2})`}
          />
        ))}
      </svg>
      {showLegend && (
        <div className="flex flex-col gap-2">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center gap-2 text-sm">
              <div
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]">
                {seg.label}
              </span>
              <span className="font-medium">
                <ChartValue value={seg.value} labels={words} />
              </span>
            </div>
          ))}
          {missing && <ChartIncomplete labels={words} />}
        </div>
      )}
      {!showLegend && missing && (
        <span className="relative">
          <span className="sr-only">
            {[...segments.map((seg) => `${seg.label}: ${valueText(seg.value, words)}`), words.incomplete].join(", ")}
          </span>
        </span>
      )}
    </div>
  );
}

ChartDonut.displayName = "ChartDonut";
