// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { Chart } from "../src/components/Chart";
import { hover } from "./chart-number-only.fixtures";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type V = number | null;
const DASH = "–";
const LABELS = ["Jan", "Feb", "Mar", "Apr", "May"];

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  warn.mockRestore();
  vi.unstubAllEnvs();
});

/** Static markup as a DOM, checked for the two ways a bad number shows up. */
function draw(el: ReactElement): HTMLElement {
  const html = renderToStaticMarkup(el);
  expect(html).not.toContain("NaN");
  expect(html).not.toContain("Infinity");
  const host = document.createElement("div");
  host.innerHTML = html;
  return host;
}

const labelsFor = (n: number) => LABELS.slice(0, n);
const items = (values: V[]) => values.map((value, i) => ({ label: LABELS[i]!, value }));
const texts = (host: Element, selector: string) => [...host.querySelectorAll(selector)].map((n) => n.textContent);

/** The words a screen reader gets: everything that is not hidden from it. */
function spoken(host: HTMLElement): string {
  const copy = host.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return [copy.textContent, ...[...copy.querySelectorAll("[aria-label]")].map((n) => n.getAttribute("aria-label"))].join(" | ");
}

/** The words on the screen: everything that is not visually hidden. */
function visible(host: Element): string {
  const copy = host.cloneNode(true) as HTMLElement;
  copy.querySelectorAll(".sr-only").forEach((n) => n.remove());
  return copy.textContent ?? "";
}

const ALL: [string, (values: V[], more?: Record<string, unknown>) => ReactElement][] = [
  ["Line", (v, m) => <Chart.Line labels={labelsFor(v.length)} series={[{ label: "S", data: v }]} {...m} />],
  ["Area", (v, m) => <Chart.Area labels={labelsFor(v.length)} series={[{ label: "S", data: v }]} {...m} />],
  ["Sparkline", (v, m) => <Chart.Sparkline data={v} {...m} />],
  ["Bar", (v, m) => <Chart.Bar data={items(v)} {...m} />],
  ["HorizontalBar", (v, m) => <Chart.HorizontalBar data={items(v)} {...m} />],
  ["StackedBar", (v, m) => <Chart.StackedBar labels={labelsFor(v.length)} series={[{ label: "S", data: v }]} {...m} />],
  ["Pie", (v, m) => <Chart.Pie data={items(v)} {...m} />],
  ["Donut", (v, m) => <Chart.Donut data={items(v)} {...m} />],
];

/** How many marks a chart drew for its values: bars, slices, or line pieces and dots. */
function marks(kind: string, host: HTMLElement): number {
  switch (kind) {
    case "Bar":
      return host.querySelectorAll("[data-react-fancy-chart-bar-item]").length;
    case "HorizontalBar":
      return host.querySelectorAll("[style*='background-color']").length;
    case "StackedBar":
      return host.querySelectorAll("svg rect:not([data-react-fancy-chart-hit-area])").length;
    case "Pie":
      return host.querySelectorAll("svg path").length;
    case "Donut":
      return host.querySelectorAll("svg circle").length;
    default:
      return linePieces(host).length + host.querySelectorAll("[data-react-fancy-chart-lone-point]").length;
  }
}

/** The stroked line's pieces, one per `M`. */
function linePieces(host: HTMLElement): string[] {
  const d = host.querySelector("path[fill='none']")!.getAttribute("d")!;
  return d.match(/M[^M]*/g)?.map((p) => p.trim()) ?? [];
}

/** The x of every point a path piece passes through. */
function xs(piece: string): number[] {
  return (piece.match(/[MLC][^MLC]*/g) ?? []).map((seg) => {
    const n = seg.slice(1).split(/[ ,]+/).filter(Boolean).map(Number);
    return n[n.length - 2]!;
  });
}

const isLine = (kind: string) => ["Line", "Area", "Sparkline"].includes(kind);

describe.each(ALL)("Chart.%s with missing values", (kind, render) => {
  const noDots = isLine(kind) && kind !== "Sparkline" ? { showDots: false } : {};

  it.each<[string, V[], number, number]>([
    // name, values, known values, line pieces + lone dots
    ["at the start", [null, 2, 3, 4], 3, 1],
    ["in the middle", [1, 2, null, 4, 5], 4, 2],
    ["at the end", [1, 2, 3, null], 3, 1],
    ["around a single value", [1, 2, null, 4, null], 3, 2],
    ["after a single first value", [1, null, 3, 4], 3, 2],
    ["before a single last value", [1, 2, null, 4], 3, 2],
    ["with negative values", [-1, -2, null, -4, 5], 4, 2],
  ])("%s", (_name, values, known, pieces) => {
    const host = draw(render(values, noDots));
    expect(marks(kind, host)).toBe(isLine(kind) ? pieces : known);
    expect(spoken(host)).toContain("no value");
  });

  it("only missing values: nothing is drawn but the chart itself", () => {
    const host = draw(render([null, null, null]));
    expect(marks(kind, host)).toBe(0);
    expect(host.querySelectorAll("[data-react-fancy-chart-lone-point]")).toHaveLength(0);
    for (const p of host.querySelectorAll("path")) expect(p.getAttribute("d")).toBe("");
    expect(spoken(host).match(/no value/g)).toHaveLength(3);
    if (["Line", "Area", "StackedBar"].includes(kind)) {
      const ticks = texts(host, "svg text");
      expect(ticks).toEqual(expect.arrayContaining(["0", "1", "Jan", "Feb", "Mar"]));
    }
  });

  it("one missing value and nothing else", () => {
    expect(marks(kind, draw(render([null])))).toBe(0);
  });

  it("a real 0 beside a missing value is drawn, and is read out as 0", () => {
    // 0 and a gap trade places: nothing about the two pictures may agree.
    const zeroFirst = draw(render([5, 0, null, 4], noDots));
    const gapFirst = draw(render([5, null, 0, 4], noDots));
    const zeros = draw(render([5, 0, 0, 4], noDots));
    expect(marks(kind, zeroFirst)).toBe(isLine(kind) ? 2 : 3);
    expect(marks(kind, zeros)).toBe(isLine(kind) ? 1 : 4);
    expect(zeroFirst.innerHTML).not.toBe(gapFirst.innerHTML);
    expect(spoken(zeroFirst)).not.toBe(spoken(gapFirst));
    expect(spoken(zeroFirst)).toMatch(/\D0(?!\d).*no value/);
    expect(spoken(gapFirst)).toMatch(/no value.*\D0(?!\d)/);
  });

  it("0 and nothing else but gaps", () => {
    const host = draw(render([0, null, 0, null], noDots));
    expect(marks(kind, host)).toBe(2);
  });

  it.each<[string, unknown, number | null]>([
    ['"5.50"', "5.50", 5.5],
    ['"0"', "0", 0],
    ['"-3"', "-3", -3],
    ['"+3"', "+3", 3],
    ['"1e3"', "1e3", 1000],
    ['""', "", null],
    ['"-"', "-", null],
    ['" 5 "', " 5 ", null],
    ['"5 "', "5 ", null],
    ['"5 with a newline"', "5\n", null],
    ['"0x10"', "0x10", null],
    ['"1,200"', "1,200", null],
    ['"1e999"', "1e999", null],
    ['"NaN"', "NaN", null],
    ['"Infinity"', "Infinity", null],
    ["undefined", undefined, null],
    ["NaN", NaN, null],
    ["Infinity", Infinity, null],
    ["-Infinity", -Infinity, null],
    ["true", true, null],
    ["an object", {}, null],
    ["an array", [5], null],
  ])("reads %s as every other chart does", (_name, given, read) => {
    const markup = (v: unknown) => draw(render([1, 2, v as V, 4])).innerHTML;
    expect(markup(given)).toBe(markup(read));
  });

  it("the words can be changed", () => {
    const host = draw(
      render([1, null, 3], { valueLabels: { missing: "?", noValue: "kein Wert", incomplete: "unvollständig" }, showValues: true }),
    );
    expect(spoken(host)).toContain("kein Wert");
    expect(spoken(host)).not.toContain("no value");
    if (["StackedBar", "Pie", "Donut"].includes(kind)) expect(spoken(host)).toContain("unvollständig");
    else expect(spoken(host)).not.toContain("unvollständig");
    expect(host.textContent).not.toContain(DASH);
  });

  it("changing one word leaves the others", () => {
    const host = draw(render([1, null, 3], { valueLabels: { missing: "?" } }));
    expect(spoken(host)).toContain("no value");
  });

  it("visually hidden words stay inside a positioned element of the chart", () => {
    const host = draw(render([1, null, 3], { showValues: true }));
    for (const el of host.querySelectorAll("span.sr-only")) {
      expect(el.parentElement!.closest(".relative, .absolute"), el.outerHTML).not.toBeNull();
    }
  });
});

describe("a hole in a sparse array is a missing value", () => {
  // eslint-disable-next-line no-sparse-arrays
  const sparse = [1, 2, , 4] as V[];
  it("Line", () => {
    expect(linePieces(draw(<Chart.Line labels={labelsFor(4)} series={[{ label: "S", data: sparse }]} />))).toHaveLength(1);
    expect(spoken(draw(<Chart.Line labels={labelsFor(4)} series={[{ label: "S", data: sparse }]} />))).toContain("Mar: S no value");
  });
  it("Sparkline", () => {
    expect(draw(<Chart.Sparkline data={sparse} />).querySelector("svg")!.getAttribute("aria-label")).toBe("1, 2, no value, 4");
  });
});

describe.each([
  ["Line", Chart.Line],
  ["Area", Chart.Area],
])("Chart.%s gaps", (kind, C) => {
  const series = (data: V[]) => [{ label: "S", data }];

  it.each(["linear", "monotone"] as const)("%s: each piece covers exactly the values on its side of the gap", (curve) => {
    const whole = draw(<C labels={LABELS} series={series([1, 2, 3, 4, 5])} curve={curve} />);
    const x = xs(linePieces(whole)[0]!);
    const gap = linePieces(draw(<C labels={LABELS} series={series([1, 2, null, 4, 5])} curve={curve} />));
    expect(gap.map(xs)).toEqual([[x[0], x[1]], [x[3], x[4]]]);
  });

  it("the curve on one side of a gap does not depend on the other side", () => {
    const at = (last: number) => linePieces(draw(<C labels={LABELS} series={series([1, 9, 3, null, last])} />))[0];
    expect(at(2)).toBe(at(8));
  });

  it("showDots draws a dot per known value, and no extra one", () => {
    const host = draw(<C labels={LABELS} series={series([1, null, 3, null, 5])} />);
    expect(host.querySelectorAll("circle")).toHaveLength(3);
    expect(host.querySelectorAll("[data-react-fancy-chart-lone-point]")).toHaveLength(0);
    expect(linePieces(host)).toHaveLength(0);
  });

  it("without dots, only the values that would vanish get one", () => {
    const host = draw(<C labels={LABELS} series={[{ label: "S", data: [1, null, 3, 4, 5], color: "#ff0000" }]} showDots={false} />);
    const dots = host.querySelectorAll("circle");
    expect(dots).toHaveLength(1);
    expect(dots[0]!.getAttribute("fill")).toBe("#ff0000");
  });

  it("one series' gap leaves the other series whole", () => {
    const host = draw(
      <C labels={LABELS} series={[...series([1, 2, null, 4, 5]), { label: "T", data: [5, 4, 3, 2, 1] }]} showDots={false} />,
    );
    const lines = [...host.querySelectorAll("path[fill='none']")].map((p) => p.getAttribute("d")!.match(/M/g)!.length);
    expect(lines).toEqual([2, 1]);
    expect(texts(host, "[data-react-fancy-chart-x-labels] li")[2]).toBe("Mar: S no value, T 3");
  });

  it("missing values do not move the axis", () => {
    const ticks = (data: V[]) => texts(draw(<C labels={LABELS} series={series(data)} xAxis={false} />), "svg text");
    expect(ticks([10, null, 40, null, 20])).toEqual(ticks([10, 10, 40, 10, 20]));
    expect(ticks([-10, null, -40, null, -20])).toEqual(ticks([-10, -10, -40, -10, -20]));
  });

  it("the hidden words are there without an x-axis too", () => {
    expect(spoken(draw(<C labels={LABELS} series={series([1, null, 0, 4, 5])} xAxis={false} />))).toContain("Feb: S no value");
  });

  it("the tooltip shows a dash and says the words, and 0 for a real 0", () => {
    const el = <C labels={LABELS} series={[...series([null, 2, 3, 4, 5]), { label: "T", data: [0, 1, 1, 1, 1] }]} />;
    hover(el, "[data-react-fancy-chart-line]", 0, (host) => {
      const tip = host.querySelector(".pointer-events-none")!;
      expect(visible(tip)).toBe(`JanS:${DASH}T:0`);
      expect(spoken(tip as HTMLElement)).toContain("JanS:no valueT:0");
      expect(host.innerHTML).not.toContain("NaN");
    });
  });

  it("the tooltip shows a dash past the end of a short series", () => {
    const el = <C labels={LABELS} series={[...series([1, 2]), { label: "T", data: [0, 1, 1, 1, 7] }]} />;
    hover(el, "[data-react-fancy-chart-line]", 0, (host) => {
      expect(visible(host.querySelector(".pointer-events-none")!)).toBe(`MayS:${DASH}T:7`);
    }, 484);
  });

  if (kind === "Area") {
    it("the fill stops and starts with the line, down to the same baseline", () => {
      const host = draw(<C labels={LABELS} series={series([1, 2, null, 4, 5])} />);
      const d = host.querySelector("path[fill-opacity]")!.getAttribute("d")!;
      const pieces = d.match(/M[^M]*/g)!;
      expect(pieces).toHaveLength(2);
      const lines = linePieces(host);
      pieces.forEach((p, i) => {
        expect(p.startsWith(lines[i]!)).toBe(true);
        expect(p.trim()).toMatch(/L[\d.]+,200 L[\d.]+,200 Z$/);
      });
    });
  }
});

describe("Chart.Sparkline gaps", () => {
  it("draws a single value as a dot that is not cut off at the edge", () => {
    const host = draw(<Chart.Sparkline data={[3, null, 5, null, 9]} width={100} height={20} />);
    const dots = [...host.querySelectorAll("circle")];
    expect(dots).toHaveLength(3);
    for (const dot of dots) {
      expect(Number(dot.getAttribute("cx"))).toBeGreaterThanOrEqual(2);
      expect(Number(dot.getAttribute("cx"))).toBeLessThanOrEqual(98);
      expect(Number(dot.getAttribute("cy"))).toBeGreaterThanOrEqual(2);
      expect(Number(dot.getAttribute("cy"))).toBeLessThanOrEqual(18);
    }
  });

  it("says its values, in order, only when one is missing", () => {
    const svg = draw(<Chart.Sparkline data={[5, null, 0]} />).querySelector("svg")!;
    expect(svg.getAttribute("role")).toBe("img");
    expect(svg.getAttribute("aria-label")).toBe("5, no value, 0");
    expect(draw(<Chart.Sparkline data={[5, 0]} />).querySelector("svg")!.hasAttribute("aria-label")).toBe(false);
  });

  it("min still applies", () => {
    const host = draw(<Chart.Sparkline data={[4, 4, null, 4, 4]} min={0} height={32} />);
    expect(linePieces(host).map((p) => /,([\d.]+)/.exec(p)![1])).toEqual(["2", "2"]);
  });
});

describe("Chart.Bar and Chart.HorizontalBar gaps", () => {
  it("Bar keeps the column and its label", () => {
    const host = draw(<Chart.Bar data={items([3, null, 0])} showValues />);
    const columns = [...host.querySelectorAll("[data-react-fancy-chart-bar-column]")];
    expect(columns.map((c) => c.children.length)).toEqual([1, 0, 1]);
    expect(texts(host, "[data-react-fancy-chart-bar-label]")).toEqual(["Jan", "Feb", "Mar"]);
    expect(visible(host.querySelector(".mb-1")!)).toBe(`3${DASH}0`);
  });

  it("Bar reads every value out once, with its label", () => {
    const host = draw(<Chart.Bar data={items([3, null, 0])} showValues />);
    expect(texts(host, "[data-react-fancy-chart-x-labels] li")).toEqual(["Jan: 3", "Feb: no value", "Mar: 0"]);
    expect(spoken(host).match(/no value/g)).toHaveLength(1);
  });

  it("HorizontalBar keeps the row, with a dash where the number was", () => {
    const host = draw(<Chart.HorizontalBar data={items([3, null, 0])} />);
    const rows = [...host.querySelectorAll(".items-center")];
    expect(rows.map(visible)).toEqual(["Jan3", `Feb${DASH}`, "Mar0"]);
    expect(rows.map((r) => r.querySelectorAll(".h-7").length)).toEqual([1, 1, 1]);
  });

  it("HorizontalBar without values still says them", () => {
    const host = draw(<Chart.HorizontalBar data={items([3, null, 0])} showValues={false} />);
    expect(visible(host)).toBe("JanFebMar");
    expect(spoken(host)).toContain("Jan3Febno valueMar0");
  });
});

describe("Chart.StackedBar gaps", () => {
  const series = [
    { label: "N", data: [5, 5, 0] as V[] },
    { label: "S", data: [null, 0, null] as V[] },
    { label: "W", data: [2, 2, null] as V[] },
  ];
  const el = (more = {}) => <Chart.StackedBar labels={labelsFor(3)} series={series} {...more} />;
  const tooltipOf = (index: number, more = {}) =>
    hover(el(more), "svg > g", 1 + index, (host) => {
      expect(host.innerHTML).not.toContain("NaN");
      const tip = host.querySelector<HTMLElement>(".pointer-events-none")!;
      return { visible: visible(tip), spoken: spoken(tip) };
    });

  it("the other parts stack as they would on a 0", () => {
    const rects = (g: number) =>
      [...draw(el()).querySelectorAll("svg > g")[1 + g]!.querySelectorAll("rect:not([data-react-fancy-chart-hit-area])")].map(
        (r) => [r.getAttribute("y"), r.getAttribute("height")],
      );
    const [n, w] = rects(0);
    const [n0, , w0] = rects(1);
    expect([n, w]).toEqual([n0, w0]);
  });

  it("marks a stack with a part missing, and not one with a part of 0", () => {
    const host = draw(<Chart.StackedBar labels={["Jan", "Feb"]} series={[{ label: "N", data: [null, 0] }, { label: "S", data: [5, 5] }]} valueLabels={{ missing: "?" }} />);
    const found = [...host.querySelectorAll("[data-react-fancy-chart-incomplete-mark]")];
    expect(found.map((el) => el.textContent)).toEqual(["?"]);
    expect(found[0].getAttribute("aria-hidden")).toBe("true");
  });

  it("the tooltip totals the known parts and says it is incomplete", () => {
    expect(tooltipOf(0).visible).toBe(`JanN:5S:${DASH}W:2Total: 7 incomplete`);
    expect(tooltipOf(0).spoken).toContain("S:no value");
    expect(tooltipOf(1).visible).toBe("FebN:5S:0W:2Total: 7");
    expect(tooltipOf(2).visible).toBe(`MarN:0S:${DASH}W:${DASH}Total: 0 incomplete`);
  });

  it("a stack with nothing in it can be pointed at, and has no total", () => {
    const none = <Chart.StackedBar labels={["Jan"]} series={[{ label: "N", data: [null] }]} />;
    hover(none, "[data-react-fancy-chart-hit-area]", 0, (host) => {
      expect(visible(host.querySelector(".pointer-events-none")!)).toBe(`JanN:${DASH}Total: ${DASH} incomplete`);
    });
  });

  it("the hidden words name the missing part and the incomplete stacks", () => {
    expect(texts(draw(el()), "[data-react-fancy-chart-x-labels] li")).toEqual([
      "Jan: N 5, S no value, W 2, incomplete",
      "Feb: N 5, S 0, W 2",
      "Mar: N 0, S no value, W no value, incomplete",
    ]);
  });

  it("without a tooltip the legend says it", () => {
    expect(visible(draw(el({ tooltip: false })))).toContain("incomplete");
    expect(visible(draw(el()))).not.toContain("incomplete");
  });

  it("a series shorter than its labels is missing there, not 0", () => {
    const short = <Chart.StackedBar labels={labelsFor(3)} series={[{ label: "N", data: [5] }, { label: "S", data: [1, 2, 3] }]} />;
    const host = draw(short);
    expect(marks("StackedBar", host)).toBe(4);
    expect(texts(host, "[data-react-fancy-chart-x-labels] li")).toEqual([
      "Jan: N 5, S 1",
      "Feb: N no value, S 2, incomplete",
      "Mar: N no value, S 3, incomplete",
    ]);
  });
});

describe("Chart.Pie and Chart.Donut gaps", () => {
  const data = [{ label: "A", value: 3 }, { label: "B", value: null }, { label: "C", value: 1 }, { label: "D", value: 0 }];

  it("Pie percentages cover the known parts, and the legend says so", () => {
    const host = draw(<Chart.Pie data={data} showLabels />);
    expect(texts(host, "svg text")).toEqual(["75%", "25%"]);
    expect(visible(host)).toContain(`A3B${DASH}C1D0incomplete`);
  });

  it("the Pie tooltip says it too", () => {
    hover(<Chart.Pie data={data} />, "svg path", 1, (host) => {
      expect(visible(host.querySelector(".pointer-events-none")!)).toBe("C: 1 (25%) incomplete");
    });
  });

  it("the known slices are the ones the known values alone would draw, in their own colours", () => {
    const slices = (el: ReactElement) => [...draw(el).querySelectorAll("svg path")].map((p) => p.getAttribute("d"));
    expect(slices(<Chart.Pie data={data} />)).toEqual(slices(<Chart.Pie data={data.filter((d) => d.value !== null)} />));
    const third = draw(<Chart.Pie data={data} />).querySelectorAll("svg path")[1]!;
    const thirdWhole = draw(<Chart.Pie data={items([1, 1, 1])} />).querySelectorAll("svg path")[2]!;
    expect(third.getAttribute("fill")).toBe(thirdWhole.getAttribute("fill"));
  });

  it("a slice whose value goes missing while pointed at takes its tooltip along", () => {
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    try {
      act(() => root.render(<Chart.Pie data={items([1, 2])} />));
      act(() => {
        host.querySelector("svg path")!.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body }));
      });
      expect(host.querySelector(".pointer-events-none")).not.toBeNull();
      act(() => root.render(<Chart.Pie data={items([null, 2])} />));
      expect(host.querySelector(".pointer-events-none")).toBeNull();
      expect(host.querySelector("svg path")!.getAttribute("opacity")).toBe("1");
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });

  it("the Donut legend shows the dash and says incomplete", () => {
    const host = draw(<Chart.Donut data={data} />);
    expect(visible(host)).toBe(`A3B${DASH}C1D0incomplete`);
    expect(spoken(host)).toContain("Bno value");
  });

  it("a Donut of only zeros has no broken shape", () => {
    expect(draw(<Chart.Donut data={[{ label: "N", value: 0 }, { label: "S", value: 0 }]} />).innerHTML).not.toContain("NaN");
  });

  it("a Donut without a legend says it when pointed at", () => {
    const host = draw(<Chart.Donut showLegend={false} data={[{ label: "N", value: 3 }, { label: "S", value: null }]} />);
    expect(host.querySelector("svg > title")?.textContent).toBe("incomplete");
  });

  it("a Donut without a legend still says it to screen readers", () => {
    const host = draw(<Chart.Donut data={data} showLegend={false} />);
    expect(visible(host)).toBe("incomplete"); // the ring's own title
    expect(spoken(host)).toContain("A: 3, B: no value, C: 1, D: 0, incomplete");
  });
});

describe("warnings", () => {
  /** A fresh copy of the charts, so an earlier test cannot have used up the warning. */
  async function fresh() {
    vi.resetModules();
    return (await import("../src/components/Chart")).Chart as typeof Chart;
  }
  const bad = (...v: unknown[]) => v as V[];

  it.each(ALL.map(([k]) => k))("Chart.%s warns once per kind of problem, however often it renders", async (kind) => {
    const C = await fresh();
    const el = (v: V[]) => {
      switch (kind) {
        case "Sparkline":
          return <C.Sparkline data={v} />;
        case "Line":
        case "Area":
        case "StackedBar": {
          const S = C[kind];
          return <S labels={labelsFor(v.length)} series={[{ label: "S", data: v }]} />;
        }
        default: {
          const S = C[kind as "Bar" | "HorizontalBar" | "Pie" | "Donut"];
          return <S data={items(v)} />;
        }
      }
    };
    for (let i = 0; i < 3; i++) renderToStaticMarkup(el(bad("5.50", "7", undefined, NaN, "")));
    const messages = warn.mock.calls.map((c) => String(c[0]));
    expect(messages).toHaveLength(2);
    expect(messages[0]).toContain(`Chart.${kind}: the string "5.50" was read as a number`);
    expect(messages[1]).toContain(`Chart.${kind}: undefined is not a number`);
  });

  it("null and numbers are not a problem", async () => {
    const C = await fresh();
    renderToStaticMarkup(<C.Sparkline data={[1, null, 0, -2.5]} />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("production is silent", async () => {
    const C = await fresh();
    vi.stubEnv("NODE_ENV", "production");
    renderToStaticMarkup(<C.Sparkline data={bad("5", undefined, 3)} />);
    expect(warn).not.toHaveBeenCalled();
  });

  it("a long string is cut in the message", async () => {
    const C = await fresh();
    renderToStaticMarkup(<C.Sparkline data={bad("x".repeat(500), 1)} />);
    expect(String(warn.mock.calls[0]![0]).length).toBeLessThan(200);
  });
});
