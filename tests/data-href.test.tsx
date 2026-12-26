// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";

import { IndexList, NotificationInbox, ReasonTag } from "../src";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/*
 * Links that arrive as DATA (an agent's sources, a server's notifications, a
 * list's items) follow the same rule as Button and ChatMessage: an unlisted
 * scheme renders without a link, and the text stays.
 */

const COMPONENTS: Record<string, (href: string) => ReactElement> = {
  ReasonTag: (href) => <ReasonTag value="1" reason="r" sources={[{ label: "The entry", href }]} />,
  IndexList: (href) => <IndexList items={[{ title: "The entry", href }]} />,
  NotificationInbox: (href) => (
    <NotificationInbox items={[{ id: "n1", title: "The entry", time: "2026-01-01T00:00:00Z", read: true, href }]} />
  ),
};

let root: Root;
let warn: ReturnType<typeof vi.spyOn>;

function mount(el: ReactElement) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(el));
  // ReasonTag shows its sources in a popover that opens on hover.
  const trigger = host.querySelector(".cursor-help");
  if (trigger) {
    act(() => {
      trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      vi.advanceTimersByTime(1000);
    });
  }
}

beforeEach(() => {
  vi.useFakeTimers();
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  act(() => root.unmount());
  document.body.innerHTML = "";
  warn.mockRestore();
  vi.useRealTimers();
});

describe.each(Object.entries(COMPONENTS))("%s: a link from data", (name, make) => {
  it.each(["vbscript:msgbox(1)", "data:text/html,<b>x</b>", "file:///etc/hosts", "java\tscript:alert(1)"])(
    "refuses %j, keeps the text and warns by name",
    (href) => {
      mount(make(href));
      expect(document.body.textContent).toContain("The entry");
      expect(document.querySelector("a")).toBeNull();
      expect(warn.mock.calls.map((c) => String(c[0])).join()).toContain(name);
    },
  );

  it.each(["https://example.com/a", "/work/a", "#a", "mailto:a@example.com"])("links %j", (href) => {
    mount(make(href));
    expect(document.querySelector("a")?.getAttribute("href")).toBe(href);
    expect(warn).not.toHaveBeenCalled();
  });
});
