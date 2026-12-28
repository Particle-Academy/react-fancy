import type { ReactElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { Chart } from "../src/components/Chart";

/**
 * Charts whose data is numbers only. `fixtures/chart-number-only.json` holds the
 * markup each one produced in 6.35.1, before charts accepted missing values.
 * Never regenerate that file from the current source to make a test pass: it is
 * the record of what these charts drew before the change.
 */

const M = ["Jan", "Feb", "Mar", "Apr", "May"];
const DAYS = Array.from({ length: 30 }, (_, i) => `2026-10-${String(i + 1).padStart(2, "0")}`);
const two = [
  { label: "North", data: [3, 0, 7.25, 12, 5] },
  { label: "South", data: [1, 4, 0, 2, 9], color: "#123456" },
];
const days = [
  { label: "A", data: DAYS.map((_, i) => (i * 7) % 11) },
  { label: "B", data: DAYS.map((_, i) => (i * 5) % 13) },
];
const signed = [{ label: "Net", data: [-3, 5, -8.5, 0, 2] }];
const items = [
  { label: "A", value: 12 },
  { label: "B", value: 0 },
  { label: "C", value: 7.5, color: "#abcdef" },
  { label: "D", value: 1200 },
];
const signedItems = [{ label: "A", value: -4 }, { label: "B", value: 6 }, { label: "C", value: 0 }];
const zeros = [{ label: "A", value: 0 }, { label: "B", value: 0 }];

export const NUMBER_ONLY: Record<string, ReactElement> = {};
const add = (name: string, el: ReactElement) => {
  NUMBER_ONLY[name] = el;
};

for (const [kind, C] of [["Line", Chart.Line], ["Area", Chart.Area]] as const) {
  add(`${kind} defaults`, <C labels={M} series={two} />);
  add(`${kind} linear, no dots`, <C labels={M} series={two} curve="linear" showDots={false} />);
  add(`${kind} monotone, no dots, no axes, no grid`, <C labels={M} series={two} showDots={false} xAxis={false} yAxis={false} grid={false} />);
  add(`${kind} negative values`, <C labels={M} series={signed} animate={false} responsive />);
  add(`${kind} all negative`, <C labels={M} series={[{ label: "n", data: [-1, -2, -3, -4, -5] }]} />);
  add(`${kind} all zero`, <C labels={M} series={[{ label: "z", data: [0, 0, 0, 0, 0] }]} />);
  add(`${kind} one point`, <C labels={["Jan"]} series={[{ label: "s", data: [5] }]} />);
  add(`${kind} one point, no dots`, <C labels={["Jan"]} series={[{ label: "s", data: [5] }]} showDots={false} />);
  add(`${kind} two points`, <C labels={["Jan", "Feb"]} series={[{ label: "s", data: [5, 9] }]} showDots={false} />);
  add(`${kind} series shorter than labels`, <C labels={M} series={[{ label: "s", data: [5, 9] }, two[0]!]} />);
  add(`${kind} one value for many labels, no dots`, <C labels={M} series={[{ label: "s", data: [5] }]} showDots={false} />);
  add(`${kind} series longer than labels`, <C labels={["Jan", "Feb"]} series={two} />);
  add(`${kind} no series`, <C labels={M} series={[]} />);
  add(`${kind} 30 days`, <C labels={DAYS} series={days} xTickFormat="date-short" />);
  add(`${kind} extremes`, <C labels={["a", "b", "c"]} series={[{ label: "s", data: [1e9, 0.0001, 1e3] }]} />);
}
add("Line filled", <Chart.Line labels={M} series={two} fill fillOpacity={0.3} />);
add("Line empty data", <Chart.Line labels={M} series={[{ label: "s", data: [] }]} />);

add("StackedBar defaults", <Chart.StackedBar labels={M} series={two} />);
add("StackedBar no axes, no grid, responsive", <Chart.StackedBar labels={M} series={two} xAxis={false} yAxis={false} grid={false} responsive />);
add("StackedBar negative values", <Chart.StackedBar labels={M} series={[...signed, two[0]!]} />);
add("StackedBar all zero", <Chart.StackedBar labels={["a", "b"]} series={[{ label: "z", data: [0, 0] }]} />);
add("StackedBar longer than labels", <Chart.StackedBar labels={["a", "b"]} series={two} />);
add("StackedBar no series", <Chart.StackedBar labels={M} series={[]} />);
add("StackedBar no labels", <Chart.StackedBar labels={[]} series={[]} />);
add("StackedBar no tooltip", <Chart.StackedBar labels={M} series={two} tooltip={false} />);
add("StackedBar 30 days", <Chart.StackedBar labels={DAYS} series={days} xLabelInterval={7} />);

for (const [kind, C] of [["Bar", Chart.Bar], ["HorizontalBar", Chart.HorizontalBar]] as const) {
  add(`${kind} defaults`, <C data={items} />);
  add(`${kind} showValues`, <C data={items} showValues height={300} className="x" />);
  add(`${kind} without values`, <C data={items} showValues={false} />);
  add(`${kind} negative values`, <C data={signedItems} showValues />);
  add(`${kind} all zero`, <C data={zeros} showValues />);
  add(`${kind} empty`, <C data={[]} />);
}

for (const [kind, C] of [["Pie", Chart.Pie], ["Donut", Chart.Donut]] as const) {
  add(`${kind} defaults`, <C data={items} />);
  add(`${kind} sized`, <C data={items} size={90} className="x" />);
  add(`${kind} one whole`, <C data={[{ label: "All", value: 4 }]} />);
  add(`${kind} whole beside a zero`, <C data={[{ label: "All", value: 4 }, { label: "None", value: 0 }]} />);
  add(`${kind} negative values`, <C data={signedItems} />);
  add(`${kind} all zero`, <C data={zeros} />);
  add(`${kind} empty`, <C data={[]} />);
}
add("Pie labels", <Chart.Pie data={items.slice(0, 3)} showLabels />);
add("Donut no legend", <Chart.Donut data={items} showLegend={false} strokeWidth={8} />);

add("Sparkline defaults", <Chart.Sparkline data={[5, 10, 8, 15, 0, 20]} />);
add("Sparkline sized", <Chart.Sparkline data={[5, 10, 8]} width={200} height={50} color="red" className="x" />);
add("Sparkline min", <Chart.Sparkline data={[5, 6, 5, 7]} min={0} />);
add("Sparkline flat", <Chart.Sparkline data={[4, 4, 4]} />);
add("Sparkline negative values", <Chart.Sparkline data={[-4, 3, -1]} />);
add("Sparkline two", <Chart.Sparkline data={[1, 2]} />);
add("Sparkline one", <Chart.Sparkline data={[5]} />);
add("Sparkline empty", <Chart.Sparkline data={[]} />);

/** Charts with a hover state, and the element to point at. */
export const HOVERED: Record<string, { el: ReactElement; target: string; index: number }> = {
  "Line hovered": { el: <Chart.Line labels={M} series={two} />, target: "[data-react-fancy-chart-line]", index: 0 },
  "Area hovered": { el: <Chart.Area labels={M} series={two} />, target: "[data-react-fancy-chart-line]", index: 0 },
  "StackedBar hovered": { el: <Chart.StackedBar labels={M} series={two} />, target: "svg > g > rect", index: 0 },
  "Pie hovered": { el: <Chart.Pie data={items} />, target: "svg path", index: 0 },
};

const RECT = { left: 0, top: 0, right: 500, bottom: 240, width: 500, height: 240, x: 0, y: 0, toJSON: () => ({}) };

/** Mount, point at `target` and hand the container to `read`. */
export function hover<T>(
  el: ReactElement,
  target: string,
  index: number,
  read: (host: HTMLElement) => T,
  clientX = 48,
): T {
  const host = document.createElement("div");
  document.body.append(host);
  const original = Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect = () => RECT as DOMRect;
  const root = createRoot(host);
  try {
    act(() => root.render(el));
    const node = host.querySelectorAll(target)[index];
    if (!node) throw new Error(`nothing matches ${target} [${index}]`);
    const at = { bubbles: true, clientX, clientY: 100 };
    act(() => {
      node.dispatchEvent(new MouseEvent("mouseover", { ...at, relatedTarget: document.body }));
    });
    act(() => {
      node.dispatchEvent(new MouseEvent("mousemove", at));
    });
    return read(host);
  } finally {
    act(() => root.unmount());
    Element.prototype.getBoundingClientRect = original;
    host.remove();
  }
}
