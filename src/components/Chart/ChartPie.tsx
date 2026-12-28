import { useMemo, useRef, useState } from "react";
import { cn } from "../../utils/cn";
import { DEFAULT_COLORS } from "./chart.utils";
import { ChartTooltip } from "./ChartTooltip";
import { ChartIncomplete, ChartValue } from "./ChartValue";
import { normalizeChartItems, resolveValueLabels, sumKnown } from "./chart.values";
import type { ChartPieProps } from "./Chart.types";

export function ChartPie({
  data: rawData,
  size = 200,
  showLabels = false,
  tooltip = true,
  valueLabels,
  className,
}: ChartPieProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const data = useMemo(() => normalizeChartItems("Chart.Pie", rawData), [rawData]);
  const missing = data.some((item) => item.value === null);
  const words = resolveValueLabels(valueLabels);

  const total = useMemo(() => sumKnown(data.map((d) => d.value)), [data]);
  const center = size / 2;
  const radius = size / 2 - 4;

  const slices = useMemo(() => {
    let startAngle = -Math.PI / 2;
    return data.map((item, i) => {
      const pct = total > 0 && item.value !== null ? item.value / total : 0;
      const angle = pct * 2 * Math.PI;
      const endAngle = startAngle + angle;
      const largeArc = angle > Math.PI ? 1 : 0;

      const x1 = center + radius * Math.cos(startAngle);
      const y1 = center + radius * Math.sin(startAngle);
      const x2 = center + radius * Math.cos(endAngle);
      const y2 = center + radius * Math.sin(endAngle);

      const midAngle = startAngle + angle / 2;
      const labelX = center + (radius * 0.65) * Math.cos(midAngle);
      const labelY = center + (radius * 0.65) * Math.sin(midAngle);

      const d = pct >= 1
        ? `M${center},${center - radius} A${radius},${radius} 0 1 1 ${center},${center + radius} A${radius},${radius} 0 1 1 ${center},${center - radius}`
        : `M${center},${center} L${x1},${y1} A${radius},${radius} 0 ${largeArc} 1 ${x2},${y2} Z`;

      const color = item.color ?? DEFAULT_COLORS[i % DEFAULT_COLORS.length];
      startAngle = endAngle;

      return { ...item, d, color, labelX, labelY, pct };
    });
  }, [data, total, center, radius]);

  // A slice whose value goes missing while it is pointed at leaves the page
  // without a mouseleave.
  const hovered = hoverIdx === null ? undefined : slices[hoverIdx];
  const activeIdx = hovered && hovered.value !== null ? hoverIdx : null;

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div ref={containerRef} data-react-fancy-chart-pie="" className={cn("relative inline-flex items-center gap-6", className)} onMouseMove={handleMouseMove}>
      <svg width={size} height={size}>
        {slices.map((slice, i) => slice.value === null ? null : (
          <g key={slice.label}>
            <path
              d={slice.d}
              fill={slice.color}
              strokeWidth={2}
              // The gap between slices is the surface showing through. White in
              // both modes before tokens, so both fallbacks stay white.
              className="transition-opacity stroke-[color:var(--fancy-surface,var(--color-white))] dark:stroke-[color:var(--fancy-surface-dark,var(--color-white))]"
              opacity={activeIdx !== null && activeIdx !== i ? 0.5 : 1}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
            {showLabels && slice.pct > 0.05 && (
              <text
                x={slice.labelX}
                y={slice.labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-white text-[10px] font-medium"
              >
                {Math.round(slice.pct * 100)}%
              </text>
            )}
          </g>
        ))}
      </svg>

      {/* Legend */}
      <div className="flex flex-col gap-2">
        {slices.map((slice) => (
          <div key={slice.label} className="flex items-center gap-2 text-sm">
            <div className="h-3 w-3 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="text-[color:var(--fancy-text-subtle,var(--color-zinc-600))] dark:text-[color:var(--fancy-text-subtle-dark,var(--color-zinc-400))]">{slice.label}</span>
            <span className="font-medium">
              <ChartValue value={slice.value} labels={words} />
            </span>
          </div>
        ))}
        {missing && <ChartIncomplete labels={words} />}
      </div>

      {tooltip && activeIdx !== null && (
        <ChartTooltip
          visible
          x={tooltipPos.x}
          y={tooltipPos.y}
          content={
            <div>
              <span className="font-medium">{slices[activeIdx].label}</span>:{" "}
              {slices[activeIdx].value} ({Math.round(slices[activeIdx].pct * 100)}%)
              {missing && <> <ChartIncomplete labels={words} inline /></>}
            </div>
          }
        />
      )}
    </div>
  );
}

ChartPie.displayName = "ChartPie";
