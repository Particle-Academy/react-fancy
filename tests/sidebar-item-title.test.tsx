// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { Sidebar } from "../src/components/Sidebar";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/**
 * 6.39.2: `Sidebar.Item` threw the caller's `title` away: expanded it rendered
 * none, collapsed it rendered the item's label in its place. An app that says
 * why an item is locked showed nothing.
 */

const cleanup: Array<() => void> = [];

function mount(el: ReactElement) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(el));
  cleanup.push(() => {
    act(() => root.unmount());
    host.remove();
  });
}

afterEach(() => {
  while (cleanup.length) cleanup.pop()!();
  vi.useRealTimers();
});

const icon = <svg data-icon="" />;
const item = () => document.querySelector("[data-react-fancy-sidebar-item]") as HTMLElement;

/** Content first, `title` only when there is none: how a browser names a button or a link. */
function accessibleName(el: HTMLElement): string {
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[aria-hidden='true']").forEach((n) => n.remove());
  return (copy.textContent ?? "").replace(/\s+/g, " ").trim() || el.getAttribute("title") || "";
}

describe("Sidebar.Item title", () => {
  it("keeps the caller's title when expanded, on a button and on a link", () => {
    mount(<Sidebar><Sidebar.Item icon={icon} title="Needs the Pro plan">Billing</Sidebar.Item></Sidebar>);
    expect(item().title).toBe("Needs the Pro plan");
    expect(accessibleName(item())).toBe("Billing");
    cleanup.pop()!();
    mount(<Sidebar><Sidebar.Item href="/billing" title="Needs the Pro plan">Billing</Sidebar.Item></Sidebar>);
    expect(item().title).toBe("Needs the Pro plan");
  });

  it.each(["icons", "letters"] as const)("collapsed to %s, shows the label and the title, and is still named by its label", (collapseMode) => {
    mount(<Sidebar collapsed collapseMode={collapseMode}><Sidebar.Item icon={icon} title="Needs the Pro plan">Billing</Sidebar.Item></Sidebar>);
    expect(item().title).toBe("Billing\nNeeds the Pro plan");
    expect(accessibleName(item())).toBe("Billing");
  });

  it("collapsed with a label that is not text, shows the title alone and keeps the label as the name", () => {
    mount(<Sidebar collapsed><Sidebar.Item icon={icon} title="Needs the Pro plan"><b>Billing</b></Sidebar.Item></Sidebar>);
    expect(item().title).toBe("Needs the Pro plan");
    expect(accessibleName(item())).toBe("Billing");
  });

  it("with a dot tooltip, the title is in that one bubble and stays a description", () => {
    vi.useFakeTimers();
    mount(
      <Sidebar>
        <Sidebar.Item icon={icon} dot dotLabel="3 unread" dotTooltip title="Needs the Pro plan">Billing</Sidebar.Item>
      </Sidebar>,
    );
    expect(item().hasAttribute("title")).toBe(false);
    expect(item().getAttribute("aria-description")).toBe("Needs the Pro plan");
    act(() => item().focus());
    act(() => vi.advanceTimersByTime(1000));
    expect(document.querySelector("[data-react-fancy-sidebar-tooltip]")?.textContent).toContain("Needs the Pro plan");
  });

  it("changes nothing for an item without a title", () => {
    mount(<Sidebar><Sidebar.Item icon={icon}>Billing</Sidebar.Item></Sidebar>);
    expect(item().hasAttribute("title")).toBe(false);
    expect(item().hasAttribute("aria-description")).toBe(false);
    cleanup.pop()!();
    mount(<Sidebar collapsed><Sidebar.Item icon={icon}>Billing</Sidebar.Item></Sidebar>);
    expect(item().title).toBe("Billing");
    expect(item().querySelector("[data-react-fancy-sidebar-label]")).toBeNull();
  });
});
