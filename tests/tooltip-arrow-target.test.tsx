// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act } from "react";
import { Tooltip } from "../src/components/Tooltip";
import type { Placement } from "../src/utils/types";
import { disposals, mountPicker } from "./listbox-test-utils";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Case = { name: string; placement: Placement; side: string; left: number; top: number; expected: number; dir?: "ltr" | "rtl" };
const cases: Case[] = [
  { name: "center top", placement: "top", side: "top", left: 150, top: 140, expected: 100 },
  { name: "center bottom", placement: "bottom", side: "bottom", left: 150, top: 140, expected: 100 },
  { name: "center left", placement: "left", side: "left", left: 250, top: 100, expected: 40 },
  { name: "center right", placement: "right", side: "right", left: 100, top: 100, expected: 40 },
  ...(["top", "bottom"] as const).flatMap((placement) => [
    { name: `${placement} left clamp`, placement, side: placement, left: 0, top: 140, expected: 12 },
    { name: `${placement} right clamp`, placement, side: placement, left: 380, top: 140, expected: 188 },
  ]),
  ...(["left", "right"] as const).flatMap((placement) => [
    { name: `${placement} upper clamp`, placement, side: placement, left: placement === "left" ? 250 : 100, top: 0, expected: 12 },
    { name: `${placement} lower clamp`, placement, side: placement, left: placement === "left" ? 250 : 100, top: 280, expected: 68 },
  ]),
  { name: "top flips", placement: "top", side: "bottom", left: 150, top: 0, expected: 100 },
  { name: "bottom flips", placement: "bottom", side: "top", left: 150, top: 280, expected: 100 },
  { name: "left flips", placement: "left", side: "right", left: 0, top: 100, expected: 40 },
  { name: "right flips", placement: "right", side: "left", left: 380, top: 100, expected: 40 },
  ...(["ltr", "rtl"] as const).flatMap((dir) => (["top", "bottom"] as const).flatMap((side) => (["start", "end"] as const).map((align) => ({
    name: `${side}-${align} ${dir}`, placement: `${side}-${align}` as Placement, side, left: 100, top: 140, expected: (align === "start") === (dir === "ltr") ? 12 : 106, dir,
  })))),
  ...(["ltr", "rtl"] as const).flatMap((dir) => (["left", "right"] as const).flatMap((side) => (["start", "end"] as const).map((align) => ({
    name: `${side}-${align} ${dir}`, placement: `${side}-${align}` as Placement, side, left: side === "left" ? 250 : 100, top: 100, expected: align === "start" ? 12 : 68, dir,
  })))),
  { name: "RTL aligned flip and clamp", placement: "top-start", side: "bottom", left: 380, top: 0, expected: 188, dir: "rtl" },
  { name: "RTL end flip and clamp", placement: "bottom-end", side: "top", left: 0, top: 280, expected: 12, dir: "rtl" },
];
let anchor: DOMRect;
let frames: FrameRequestCallback[];
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("innerWidth", 400); vi.stubGlobal("innerHeight", 300);
  frames = [];
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
  vi.stubGlobal("cancelAnimationFrame", () => {});
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function () {
    return this.hasAttribute("data-anchor") ? anchor : this.hasAttribute("data-react-fancy-tooltip") ? new DOMRect(0, 0, 200, 80) : new DOMRect();
  });
});
afterEach(() => {
  while (disposals.length) disposals.pop()!();
  document.body.innerHTML = ""; vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers();
});
function open(placement: Placement, dir = "ltr") {
  const { host } = mountPicker(<div dir={dir}><Tooltip delay={0} placement={placement} content="A bubble"><button data-anchor="">Anchor</button></Tooltip></div>);
  act(() => host.querySelector("button")!.focus());
  act(() => vi.advanceTimersByTime(0));
  act(() => { const pending = frames.splice(0); pending.forEach((callback) => callback(0)); });
  return document.querySelector<HTMLElement>('[data-react-fancy-tooltip]')!;
}
function arrowOffset(bubble: HTMLElement, vertical: boolean) {
  const arrow = bubble.lastElementChild as HTMLElement;
  const value = vertical ? arrow.style.left : arrow.style.top;
  if (value) return Number.parseFloat(value);
  expect(arrow.classList.contains(vertical ? "left-1/2" : "top-1/2")).toBe(true);
  return vertical ? 100 : 40;
}
it.each(cases)("points at the anchor with corner clearance: $name", (example) => {
  anchor = new DOMRect(example.left, example.top, 20, 20);
  const bubble = open(example.placement, example.dir);
  const vertical = example.side === "top" || example.side === "bottom";
  expect(arrowOffset(bubble, vertical)).toBe(example.expected);
  const sideClass = { top: "bottom-[-4px]", bottom: "top-[-4px]", left: "right-[-4px]", right: "left-[-4px]" }[example.side];
  expect(bubble.lastElementChild!.classList.contains(sideClass!)).toBe(true);
  expect(bubble.dir).toBe(example.dir ?? "ltr");
});

it("updates the arrow when the anchor moves inside an unchanged clamped bubble", () => {
  anchor = new DOMRect(10, 140, 20, 20);
  const bubble = open("top");
  expect(bubble.style.left).toBe("4px");
  expect(arrowOffset(bubble, true)).toBe(16);
  anchor = new DOMRect(20, 140, 20, 20);
  act(() => window.dispatchEvent(new Event("resize")));
  expect(bubble.style.left).toBe("4px");
  expect(arrowOffset(bubble, true)).toBe(26);
});
