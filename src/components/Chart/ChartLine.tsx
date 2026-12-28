import { useMemo, useRef, useState } from "react";
import { cn } from "../../utils/cn";
import { DEFAULT_COLORS, createLinearScale, linearPath, monotonePath, niceScale } from "./chart.utils";
import { ChartAxis, ChartXLabelList } from "./ChartAxis";
import { formatXTick, visibleXTickIndexes, xLabelStep } from "./chart.ticks";
import { ChartGrid } from "./ChartGrid";
import { ChartTooltip } from "./ChartTooltip";
import { ChartValue } from "./ChartValue";
import { isKnown, lineRuns, normalizeChartValues, resolveValueLabels, valueText } from "./chart.values";
import type { ChartLineProps } from "./Chart.types";

const PADDING = { top: 16, right: 16, bottom: 40, left: 48 };

/** `Chart.Line` and `Chart.Area`; `chart` names the one in use in a warning. */
export function LineChart({
  chart,
  labels,
  series,
  height = 240,
  curve = "monotone",
  showDots = true,
  fill = false,
  fillOpacity = 0.1,
  xAxis = true,
  yAxis = true,
  grid = true,
  tooltip = true,
  animate = true,
  responsive = false,
  xLabelInterval = "auto",
  xTickFormat,
  valueLabels,
  className,
}: ChartLineProps & { chart: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverInfo, setHoverInfo] = useState<{ x: number; y: number; labelIdx: number } | null>(null);
  const width = 500;

  const plotWidth = width - PADDING.left - PADDING.right;
  const plotHeight = height - PADDING.top - PADDING.bottom;

  const seriesValues = useMemo(
    () => series.map((s) => normalizeChartValues(chart, s.data)),
    [chart, series],
  );
  const allValues = seriesValues.flat();
  const known = allValues.filter(isKnown);
  const missing = known.length < allValues.length;
  const words = resolveValueLabels(valueLabels);
  const dataMin = Math.min(0, ...known);
  // Only missing values: 0 to 1, so the axes have something to measure.
  const dataMax = missing && known.length === 0 ? 1 : Math.max(...known);

  const { min: yMin, max: yMax, ticks: yTicks } = useMemo(
    () => niceScale(dataMin, dataMax, 5),
    [dataMin, dataMax],
  );

  const xScale = useMemo(
    () => createLinearScale([0, labels.length - 1], [PADDING.left, PADDING.left + plotWidth]),
    [labels.length, plotWidth],
  );
  const yScale = useMemo(
    () => createLinearScale([yMin, yMax], [PADDING.top + plotHeight, PADDING.top]),
    [yMin, yMax, plotHeight],
  );

  const pathFn = curve === "monotone" ? monotonePath : linearPath;

  const tickTexts = useMemo(
    () => labels.map((label, i) => formatXTick(label, i, xTickFormat)),
    [labels, xTickFormat],
  );
  const xSlot = labels.length > 1 ? plotWidth / (labels.length - 1) : null;
  const xTicks = visibleXTickIndexes(labels.length, xLabelStep(tickTexts, xSlot, xLabelInterval, 10));

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!tooltip || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * width;
    const closestIdx = Math.round(((svgX - PADDING.left) / plotWidth) * (labels.length - 1));
    const idx = Math.max(0, Math.min(labels.length - 1, closestIdx));
    setHoverInfo({
      x: ((xScale(idx) / width) * rect.width),
      y: e.clientY - rect.top,
      labelIdx: idx,
    });
  };

  const svgProps = responsive
    ? { viewBox: `0 0 ${width} ${height}`, width: "100%", preserveAspectRatio: "xMidYMid meet" as const }
    : { width, height };

  return (
    <div
      ref={containerRef}
      data-react-fancy-chart-line=""
      className={cn("relative", className)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverInfo(null)}
    >
      <svg {...svgProps} height={responsive ? undefined : height}>
        {grid && (
          <ChartGrid
            x={PADDING.left}
            y={PADDING.top}
            width={plotWidth}
            height={plotHeight}
            horizontal={{ ticks: yTicks, scale: yScale }}
          />
        )}

        {series.map((s, si) => {
          const color = s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length];
          const points = seriesValues[si].map((v, i): [number, number] | null =>
            v === null ? null : [xScale(i), yScale(v)],
          );
          const { lines, isolated } = lineRuns(points);
          const paths = lines.map((run) => ({ run, d: pathFn(run) }));
          const base = yScale(yMin);

          return (
            <g key={s.label}>
              {fill && (
                <path
                  d={paths.map(({ run, d }) => `${d} L${run[run.length - 1][0]},${base} L${run[0][0]},${base} Z`).join(" ")}
                  fill={color}
                  fillOpacity={fillOpacity}
                />
              )}
              <path
                d={paths.map((p) => p.d).join(" ")}
                fill="none"
                stroke={color}
                strokeWidth={2}
                className={animate ? "transition-all duration-500" : ""}
              />
              {!showDots && isolated.map(([px, py]) => (
                <circle key={px} data-react-fancy-chart-lone-point="" cx={px} cy={py} r={3} fill={color} />
              ))}
              {showDots && points.map((point, i) => point && (
                <circle
                  key={i}
                  cx={point[0]}
                  cy={point[1]}
                  r={3}
                  // The dot's hole is the surface it sits on. It was white in
                  // both modes, so both fallbacks stay white; a host's tokens
                  // move it.
                  className="fill-[color:var(--fancy-surface,var(--color-white))] dark:fill-[color:var(--fancy-surface-dark,var(--color-white))]"
                  stroke={color}
                  strokeWidth={2}
                />
              ))}
            </g>
          );
        })}

        {yAxis && (
          <ChartAxis orientation="y" ticks={yTicks} scale={yScale} x={PADDING.left} y={PADDING.top} length={plotHeight} />
        )}
        {xAxis && (
          <ChartAxis
            orientation="x"
            ticks={xTicks}
            scale={xScale}
            x={PADDING.left}
            y={PADDING.top + plotHeight}
            length={plotWidth}
            formatTick={(v) => tickTexts[Math.round(v)] ?? ""}
            tickTextAriaHidden
          />
        )}

        {/* Hover line */}
        {hoverInfo !== null && (
          <line
            x1={xScale(hoverInfo.labelIdx)}
            y1={PADDING.top}
            x2={xScale(hoverInfo.labelIdx)}
            y2={PADDING.top + plotHeight}
            stroke="currentColor"
            strokeDasharray="4 4"
            className="text-[color:var(--fancy-text-faint,var(--color-zinc-400))] dark:text-[color:var(--fancy-text-faint-dark,var(--color-zinc-500))]"
          />
        )}
      </svg>
      {(xAxis || missing) && (
        <ChartXLabelList
          labels={
            missing
              ? labels.map((label, li) =>
                  `${label}: ${series.map((s, si) => `${s.label} ${valueText(seriesValues[si][li] ?? null, words)}`).join(", ")}`,
                )
              : labels
          }
        />
      )}

      {tooltip && hoverInfo !== null && (
        <ChartTooltip
          visible
          x={hoverInfo.x}
          y={hoverInfo.y}
          content={
            <div>
              <div className="mb-1 font-medium">{labels[hoverInfo.labelIdx]}</div>
              {series.map((s, si) => (
                <div key={s.label} className="flex items-center gap-2">
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length] }}
                  />
                  <span className="text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]">{s.label}:</span>
                  <span className="font-medium">
                    <ChartValue value={seriesValues[si][hoverInfo.labelIdx] ?? null} labels={words} />
                  </span>
                </div>
              ))}
            </div>
          }
        />
      )}

      {/* Legend */}
      {series.length > 1 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-4">
          {series.map((s, si) => (
            <div key={s.label} className="flex items-center gap-1.5 text-xs">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length] }}
              />
              <span className="text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]">{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChartLine(props: ChartLineProps) {
  return <LineChart {...props} chart="Chart.Line" />;
}

ChartLine.displayName = "ChartLine";
