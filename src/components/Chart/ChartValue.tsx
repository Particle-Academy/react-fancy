import type { ChartValue as Value, ChartValueLabels } from "./Chart.types";

/** A printed value: the number, or a dash that screen readers hear as words. */
export function ChartValue({ value, labels }: { value: Value; labels: ChartValueLabels }) {
  if (value !== null) return <>{value}</>;
  return (
    // `relative` keeps the visually hidden words inside the chart's own box.
    <span data-react-fancy-chart-no-value="" className="relative">
      <span aria-hidden="true">{labels.missing}</span>
      <span className="sr-only">{labels.noValue}</span>
    </span>
  );
}

ChartValue.displayName = "ChartValue";

const NOTE =
  "text-xs text-[color:var(--fancy-text-muted,var(--color-zinc-500))] dark:text-[color:var(--fancy-text-muted-dark,var(--color-zinc-400))]";

/**
 * Says that a total or a percentage covers the known parts only. `inline` takes
 * the look of the text around it; otherwise it is a small note of its own.
 */
export function ChartIncomplete({ labels, inline }: { labels: ChartValueLabels; inline?: boolean }) {
  return (
    <span data-react-fancy-chart-incomplete="" className={inline ? undefined : NOTE}>
      {labels.incomplete}
    </span>
  );
}

ChartIncomplete.displayName = "ChartIncomplete";
