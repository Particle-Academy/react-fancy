// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

import { Popover } from "../src/components/Popover";
import { Tooltip } from "../src/components/Tooltip";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * A press focuses the button, so one hover starts TWO shows. The second used to
 * overwrite the first one's timer reference; `hide()` then cleared only the
 * second, and the first opened a tooltip that nothing would close.
 */

let host: HTMLElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.useRealTimers();
});

const render = (node: ReactNode) => act(() => root.render(node));
const button = () => host.querySelector("button")!;
const enter = () =>
  act(() => void button().dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
const leave = () =>
  act(() => void button().dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })));
const focus = () => act(() => button().focus());
const blur = () => act(() => button().blur());
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
/** Timers still pending, after jsdom's own 0 ms selection timers from focus/blur have run. */
const pending = () => {
  wait(0);
  return vi.getTimerCount();
};
const shown = () => document.querySelectorAll("[data-react-fancy-tooltip]").length;

const tip = (delay?: number) => (
  <Tooltip content="hi" delay={delay}>
    <button type="button">trigger</button>
  </Tooltip>
);

describe("Tooltip timers", () => {
  it.each([
    ["mouse leaves first", [leave, blur]],
    ["focus leaves first", [blur, leave]],
  ])("stays closed after arriving, pressing and leaving within the delay (%s)", (_name, exits) => {
    render(tip());
    enter();
    wait(50);
    focus();
    wait(50);
    exits.forEach((exit) => exit());

    expect(pending()).toBe(0);
    wait(10_000);
    expect(shown()).toBe(0);
  });

  it("still shows after resting on it, with or without a press, and hides on leaving", () => {
    render(tip());
    enter();
    wait(200);
    expect(shown()).toBe(1);
    leave();
    expect(shown()).toBe(0);

    enter();
    wait(50);
    focus();
    wait(200);
    expect(shown()).toBe(1);
    leave();
    blur();
    wait(10_000);
    expect(shown()).toBe(0);
  });

  it("leaves no timer behind when it unmounts inside the delay", () => {
    render(tip());
    enter();
    focus();
    act(() => root.render(null));

    expect(pending()).toBe(0);
    wait(10_000);
    expect(shown()).toBe(0);
  });

  it("can still be cancelled when `delay` changes while a timer runs", () => {
    render(tip(200));
    enter();
    wait(50);
    render(tip(1000));
    focus();
    leave();
    blur();

    expect(pending()).toBe(0);
    wait(10_000);
    expect(shown()).toBe(0);
  });
});

describe("Popover hover timer", () => {
  it("does not report an open after it has unmounted", () => {
    const onOpenChange = vi.fn();
    render(
      <Popover hover open={false} onOpenChange={onOpenChange}>
        <Popover.Trigger>
          <button type="button">trigger</button>
        </Popover.Trigger>
        <Popover.Content>body</Popover.Content>
      </Popover>,
    );
    enter();
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    act(() => root.render(null));
    wait(10_000);

    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
