/** @vitest-environment jsdom */
import { act, type CSSProperties } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContextMenu } from "../src/components/ContextMenu";
import { Popover } from "../src/components/Popover";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;

/**
 * A popup taller than the viewport is capped and scrolls; one that fits gets no
 * overflow at all. jsdom does no layout, so the panel's natural height is fed in
 * and `offsetHeight` honours the max-height the component sets, as a browser
 * does. The real layout is checked by `scripts/check-dialog-scroll.mjs`.
 */
let natural = 0;
const own = ["offsetHeight", "scrollHeight", "clientHeight"] as const;
const before = own.map((key) => Object.getOwnPropertyDescriptor(HTMLElement.prototype, key));
const boxOf = (el: HTMLElement) => {
  if (!el.matches("[data-react-fancy-popover], [data-react-fancy-context-menu]")) return 0;
  const cap = Number.parseFloat(el.style.maxHeight);
  return Number.isNaN(cap) ? natural : Math.min(natural, cap);
};

beforeEach(() => {
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  window.innerHeight = 700;
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", { configurable: true, get() { return boxOf(this); } });
  // A 1px border on each side.
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return Math.max(0, boxOf(this) - 2); } });
  Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get() { return Math.max(0, Math.max(natural, boxOf(this)) - 2); } });
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  own.forEach((key, i) => {
    const d = before[i];
    if (d) Object.defineProperty(HTMLElement.prototype, key, d);
    else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[key];
  });
});

const show = (style?: CSSProperties) =>
  act(() => root.render(
    <Popover open>
      <Popover.Trigger><button>Open</button></Popover.Trigger>
      <Popover.Content style={style}>Content</Popover.Content>
    </Popover>,
  ));
const panel = () => document.querySelector<HTMLElement>("[data-react-fancy-popover]")!;
const resize = (height: number) => act(() => { natural = height; window.dispatchEvent(new Event("resize")); });

describe("a popup taller than the viewport", () => {
  it("is capped to the viewport and scrolls", () => {
    natural = 2000;
    show();
    resize(2000);
    expect(panel().style.maxHeight).toBe("692px");
    expect(panel().style.overflowY).toBe("auto");
    expect(panel().style.top).toBe("4px");
  });

  it("gets no overflow while it fits, so nothing that overhangs it is clipped", () => {
    natural = 300;
    show();
    resize(300);
    expect(panel().style.maxHeight).toBe("");
    expect(panel().style.overflowY).toBe("");
  });

  it("stays capped when measured again, and lets go when the content shrinks", () => {
    natural = 2000;
    show();
    for (let i = 0; i < 3; i++) resize(2000);
    expect(panel().style.maxHeight).toBe("692px");
    resize(300);
    expect(panel().style.maxHeight).toBe("");
  });

  it("leaves the caller's own maxHeight alone", () => {
    natural = 2000;
    show({ maxHeight: 200 });
    resize(2000);
    expect(panel().style.maxHeight).toBe("200px");
  });
});

describe("a context menu", () => {
  const menu = () => document.querySelector<HTMLElement>("[data-react-fancy-context-menu]")!;
  const openAt = async (y: number, submenu = false) => {
    act(() => root.render(
      <ContextMenu>
        <ContextMenu.Trigger><div id="area">Area</div></ContextMenu.Trigger>
        <ContextMenu.Content>
          <ContextMenu.Item onClick={() => {}}>One</ContextMenu.Item>
          {submenu ? <ContextMenu.Sub><ContextMenu.SubTrigger>More</ContextMenu.SubTrigger><ContextMenu.SubContent>Sub</ContextMenu.SubContent></ContextMenu.Sub> : null}
        </ContextMenu.Content>
      </ContextMenu>,
    ));
    act(() => {
      document.querySelector("#area")!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 20, clientY: y }));
    });
    // The menu measures itself a frame after it mounts.
    await act(async () => { await new Promise((done) => setTimeout(done, 60)); });
  };

  it("moves up when it would run off the bottom", async () => {
    natural = 300;
    await openAt(600);
    expect(menu().style.top).toBe("392px");
    expect(menu().style.maxHeight).toBe("");
  });

  it("is capped and scrolls when it is taller than the viewport", async () => {
    natural = 2000;
    await openAt(100);
    expect(menu().style.maxHeight).toBe("684px");
    expect(menu().style.overflowY).toBe("auto");
    expect(menu().style.top).toBe("8px");
  });

  const sub = () => document.querySelector<HTMLElement>("[data-react-fancy-context-menu-sub-content]");
  const openSub = () => act(() => {
    document.querySelector<HTMLElement>("[data-react-fancy-context-menu-sub-trigger]")!.click();
  });

  it("scrolls with submenus too, and opens them outside so they are not clipped", async () => {
    natural = 2000;
    await openAt(100, true);
    expect(menu().style.overflowY).toBe("auto");
    openSub();
    expect(menu().contains(sub())).toBe(false);
    expect(sub()!.className).toContain("fixed");
  });

  it("stays open for a press inside such a submenu, and closes for one outside", async () => {
    natural = 2000;
    await openAt(100, true);
    openSub();
    act(() => { sub()!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); });
    expect(sub()).not.toBeNull();
    act(() => { document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); });
    expect(sub()).toBeNull();
  });

  it("keeps submenus inside a menu that fits", async () => {
    natural = 300;
    await openAt(100, true);
    openSub();
    expect(menu().contains(sub())).toBe(true);
  });
});
