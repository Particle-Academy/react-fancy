import type { ChartXLabelInterval, ChartXTickFormat } from "./chart.ticks";

export type { ChartXLabelInterval, ChartXTickFormat };

/** A number, or `null` for "no value". A missing value is never drawn as 0. */
export type ChartValue = number | null;

/** What a chart shows and says where a value is missing, for translation. */
export interface ChartValueLabels {
  /** Printed in place of the number. Hidden from screen readers. @default "–" */
  missing: string;
  /** What screen readers hear in place of the number. @default "no value" */
  noValue: string;
  /**
   * Beside a total or percentage that covers only the known parts, in
   * `Chart.StackedBar`, `Chart.Pie` and `Chart.Donut`. @default "incomplete"
   */
  incomplete: string;
}

/** Shared by every chart. */
export interface ChartValueLabelProps {
  /**
   * The words for a missing value and for a total that covers only the known
   * parts. For translation. See `ChartValueLabels` for the defaults.
   */
  valueLabels?: Partial<ChartValueLabels>;
}

/** X-axis label control, shared by every chart with a category x-axis. */
export interface ChartXLabelProps {
  /**
   * Which labels the x-axis draws: a number shows every Nth (`1` = all), and
   * `"auto"` (the default) thins them so no two overlap, from each label's
   * estimated width against the room per category. Small charts are unchanged.
   */
  xLabelInterval?: ChartXLabelInterval;
  /**
   * The drawn tick only, `(label, index) => string`, or `"date-short"` for
   * `MM-DD`. The tooltip, the bar key and the screen-reader label list keep the
   * full label.
   */
  xTickFormat?: ChartXTickFormat;
}

export interface ChartBarData {
  label: string;
  /** `null` when there is no value. */
  value: ChartValue;
  color?: string;
}

export interface ChartBarProps extends ChartXLabelProps, ChartValueLabelProps {
  data: ChartBarData[];
  height?: number;
  showValues?: boolean;
  className?: string;
}

export interface ChartDonutData {
  label: string;
  /** `null` when there is no value. */
  value: ChartValue;
  color?: string;
}

export interface ChartDonutProps extends ChartValueLabelProps {
  data: ChartDonutData[];
  size?: number;
  strokeWidth?: number;
  showLegend?: boolean;
  className?: string;
}

export interface ChartSeries {
  label: string;
  /** One value per label; `null` where there is none. */
  data: ChartValue[];
  color?: string;
}

export interface ChartCommonProps extends ChartXLabelProps, ChartValueLabelProps {
  className?: string;
  height?: number;
  xAxis?: boolean | { label?: string; tickCount?: number };
  yAxis?: boolean | { label?: string; tickCount?: number };
  grid?: boolean | { horizontal?: boolean; vertical?: boolean };
  tooltip?: boolean;
  animate?: boolean;
  responsive?: boolean;
}

export interface ChartLineProps extends ChartCommonProps {
  labels: string[];
  series: ChartSeries[];
  curve?: "linear" | "monotone";
  showDots?: boolean;
  fill?: boolean;
  fillOpacity?: number;
}

export type ChartAreaProps = Omit<ChartLineProps, "fill">;

export interface ChartPieData {
  label: string;
  /** `null` when there is no value. */
  value: ChartValue;
  color?: string;
}

export interface ChartPieProps extends ChartValueLabelProps {
  data: ChartPieData[];
  size?: number;
  showLabels?: boolean;
  tooltip?: boolean;
  className?: string;
}

export interface ChartSparklineProps extends ChartValueLabelProps {
  /** `null` where there is no value: the line stops and starts again. */
  data: ChartValue[];
  width?: number;
  height?: number;
  color?: string;
  /**
   * The value the bottom edge stands for. Default: the data's own minimum, so
   * the line uses the full height. `min={0}` scales from zero, as `Chart.Line`
   * and `Chart.Bar` always do, so a run of busy-but-quiet values does not sit on
   * the floor. A value below `min` extends the scale rather than being drawn
   * outside the box.
   */
  min?: number;
  className?: string;
}

export interface ChartHorizontalBarProps extends ChartValueLabelProps {
  data: ChartBarData[];
  height?: number;
  showValues?: boolean;
  className?: string;
}

export interface ChartStackedBarProps extends ChartCommonProps {
  labels: string[];
  series: ChartSeries[];
}
