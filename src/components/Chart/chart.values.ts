import type { ChartValue, ChartValueLabels } from "./Chart.types";

export const DEFAULT_VALUE_LABELS: ChartValueLabels = {
  missing: "–",
  noValue: "no value",
  incomplete: "incomplete",
};

export function resolveValueLabels(labels: Partial<ChartValueLabels> | undefined): ChartValueLabels {
  return {
    missing: labels?.missing ?? DEFAULT_VALUE_LABELS.missing,
    noValue: labels?.noValue ?? DEFAULT_VALUE_LABELS.noValue,
    incomplete: labels?.incomplete ?? DEFAULT_VALUE_LABELS.incomplete,
  };
}

// Bundlers replace `process.env.NODE_ENV` textually; without one, the
// reference throws and we read that as production.
declare const process: { env: Record<string, string | undefined> };

function isDev(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

type Problem = "numeric-string" | "not-a-number";

const warned = new Set<string>();

/** How much of a refused string a warning shows. */
const WARN_PREFIX = 24;

function show(value: unknown): string {
  if (typeof value === "string") {
    return JSON.stringify(value.length > WARN_PREFIX ? `${value.slice(0, WARN_PREFIX)}...` : value);
  }
  return typeof value === "number" || value === undefined ? String(value) : `a value of type ${typeof value}`;
}

/** One warning per chart type and kind of problem, in development only. */
function warnOnce(chart: string, problem: Problem, value: unknown): void {
  if (!isDev()) return;
  const key = `${chart}:${problem}`;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(
    problem === "numeric-string"
      ? `${chart}: the string ${show(value)} was read as a number. Pass numbers.`
      : `${chart}: ${show(value)} is not a number, so it is drawn as a missing value. ` +
          "Pass null for a missing value, or 0 for zero.",
  );
}

/** A plain decimal: sign, digits, fraction, exponent. No spaces, hex or separators. */
const DECIMAL = /^[+-]?[0-9]+(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;

function normalizeValue(chart: string, value: unknown): ChartValue {
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && DECIMAL.test(value)) {
    const n = Number(value);
    if (Number.isFinite(n)) {
      warnOnce(chart, "numeric-string", value);
      return n;
    }
  }
  warnOnce(chart, "not-a-number", value);
  return null;
}

/**
 * What a chart draws for the values it was given: a finite number, or `null`
 * for a missing value. EVERY chart reads its data through this one function, so
 * they cannot disagree about what counts as a number.
 *
 * `length` fixes how many places are read: a place past the end of `values` is
 * missing, and values past `length` are ignored.
 */
export function normalizeChartValues(
  chart: string,
  values: readonly unknown[],
  length: number = values.length,
): ChartValue[] {
  // Array.from, not map: a hole in a sparse array is a missing value too.
  return Array.from({ length }, (_, i) => normalizeValue(chart, values[i]));
}

/** `data` with every `value` normalised, for the charts that take `{ label, value }`. */
export function normalizeChartItems<T extends { value: ChartValue }>(chart: string, data: readonly T[]): T[] {
  const values = normalizeChartValues(chart, data.map((item) => item.value));
  return data.map((item, i) => ({ ...item, value: values[i] }));
}

export function isKnown(value: ChartValue): value is number {
  return value !== null;
}

/** The sum of the known values. */
export function sumKnown(values: readonly ChartValue[]): number {
  return values.reduce<number>((sum, v) => sum + (v ?? 0), 0);
}

/** A value in words, for screen readers. */
export function valueText(value: ChartValue, labels: ChartValueLabels): string {
  return value === null ? labels.noValue : String(value);
}

/**
 * The points of a line split where a value is missing. A chart without missing
 * values is one run.
 */
export function splitRuns(points: readonly ([number, number] | null)[]): [number, number][][] {
  const runs: [number, number][][] = [];
  let run: [number, number][] = [];
  for (const point of points) {
    if (point) {
      run.push(point);
    } else if (run.length > 0) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length > 0) runs.push(run);
  return runs;
}

/**
 * Which runs a line can show, and which are a single value beside a gap: those
 * have no length, so they are drawn as a dot instead.
 */
export function lineRuns(points: readonly ([number, number] | null)[]): {
  lines: [number, number][][];
  isolated: [number, number][];
} {
  const runs = splitRuns(points);
  // The only value of a one-value series has no gap beside it.
  if (points.length < 2) return { lines: runs, isolated: [] };
  return {
    lines: runs.filter((run) => run.length > 1),
    isolated: runs.filter((run) => run.length === 1).map((run) => run[0]),
  };
}
