// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderToString } from "react-dom/server";
import before from "./fixtures/chart-number-only.json";
import { HOVERED, NUMBER_ONLY, hover } from "./chart-number-only.fixtures";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const recorded = before as Record<string, string>;

/** Charts learned to draw missing values after 6.35.1. A chart without any must not notice. */
describe("a chart given only numbers keeps the markup it had in 6.35.1, byte for byte", () => {
  it("every recorded chart is compared", () => {
    expect([...Object.keys(NUMBER_ONLY), ...Object.keys(HOVERED)].sort()).toEqual(Object.keys(recorded).sort());
  });

  it.each(Object.entries(NUMBER_ONLY))("%s", (name, el) => {
    expect(renderToString(el)).toBe(recorded[name]);
  });

  it.each(Object.entries(HOVERED))("%s", (name, { el, target, index }) => {
    expect(hover(el, target, index, (host) => host.innerHTML)).toBe(recorded[name]);
  });
});
