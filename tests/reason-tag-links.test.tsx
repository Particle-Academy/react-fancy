// @vitest-environment jsdom
import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReasonTag } from "../src/components/ReasonTag";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLDivElement;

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
  vi.restoreAllMocks();
});

function show(href?: string) {
  act(() => root.render(<ReasonTag value="42" reason="Example reason" sources={[{ label: "Example source", href }]} />));
  const trigger = host.querySelector("[data-react-fancy-popover-trigger]")!;
  act(() => {
    trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    vi.advanceTimersByTime(201);
  });
  const popup = document.querySelector("[data-react-fancy-popover]")!;
  expect(popup, "the real source popover must be open").not.toBeNull();
  return popup;
}

describe("ReasonTag source links", () => {
  it.each([
    "javascript:alert(1)", "JaVaScRiPt:alert(1)", " javascript:alert(1)",
    `java${String.fromCharCode(9)}script:alert(1)`,
    `java${String.fromCharCode(10)}script:alert(1)`,
    `${String.fromCharCode(1)}javascript:alert(1)`,
    "data:text/html,x", "data:image/png,example", "vbscript:x",
    "file:///private/example", "intent://example", "",
  ])("keeps the label without linking a refused address %j", (href) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const popup = show(href);
    expect(popup.textContent).toContain("Example source");
    expect(popup.querySelector("a")).toBeNull();
  });

  it.each([
    "https://example.com/source", "http://example.com/", "mailto:a@example.com",
    "tel:+15550100", "sms:+15550100", "ftp://example.com/file", "/source",
    "./source", "../source", "#source", "source", "//example.com/source",
  ])("preserves this line's supported address %j", (href) => {
    const popup = show(href);
    expect(popup.querySelector("a")?.getAttribute("href")).toBe(href);
    expect(popup.querySelector("a")?.textContent).toBe("Example source");
  });

  it("retains a source with no href", () => {
    expect(show().querySelector("a")).toBeNull();
    expect(document.body.textContent).toContain("Example source");
  });

  it("keeps the blob links already supported on the 5.x line", () => {
    const href = "blob:https://example.com/example";
    expect(show(href).querySelector("a")?.getAttribute("href")).toBe(href);
  });

  it("checks a changed source in an already-open popover", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    show("https://example.com/source");
    act(() => root.render(<ReasonTag value="42" reason="Example reason" sources={[{ label: "Changed source", href: "data:text/html,x" }]} />));
    const popup = document.querySelector("[data-react-fancy-popover]")!;
    expect(popup.textContent).toContain("Changed source");
    expect(popup.querySelector("a")).toBeNull();
  });
});
