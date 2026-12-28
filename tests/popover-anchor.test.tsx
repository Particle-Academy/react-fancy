// @vitest-environment jsdom
import { act, createRef, useState, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Popover, usePopover } from "../src/components/Popover";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
beforeEach(() => { host = document.body.appendChild(document.createElement("div")); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

const render = (ui: ReactElement) => act(() => root.render(ui));
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const panel = () => $("[data-react-fancy-popover]");
/** A real press: the outside-click listener hears mousedown, the button hears click. */
const press = (el: Element) => {
  // Two acts: a browser renders between the two, and a trigger wrongly closed on
  // mousedown is reopened by the click only then.
  act(() => { el.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); });
  act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
};
/** Give an element a box, so the popover's position says which one it follows. */
const place = (el: Element, left: number) => {
  el.getBoundingClientRect = () => ({ x: left, y: 100, left, top: 100, right: left + 20, bottom: 120, width: 20, height: 20 }) as DOMRect;
};
const settle = () => act(() => { window.dispatchEvent(new Event("resize")); });

describe("Popover.Anchor", () => {
  it("adds nothing to its child but a ref and a handle", () => {
    const ref = createRef<HTMLButtonElement>();
    const onClick = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <Popover open={false} onOpenChange={onOpenChange}>
        <Popover.Anchor><button id="save" ref={ref} className="mine" onClick={onClick}>Save</button></Popover.Anchor>
        <Popover.Content>Saved</Popover.Content>
      </Popover>,
    );
    expect(host.innerHTML).toBe('<button id="save" class="mine" data-react-fancy-popover-anchor="">Save</button>');
    expect(ref.current).toBe($("#save"));
    press($("#save")!);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("wraps text and several nodes in a plain span", () => {
    render(<Popover><Popover.Anchor>Total</Popover.Anchor></Popover>);
    expect(host.innerHTML).toBe('<span data-react-fancy-popover-anchor="">Total</span>');
    render(<Popover><Popover.Anchor><><b>1</b><i>2</i></></Popover.Anchor></Popover>);
    expect(host.innerHTML).toBe('<span data-react-fancy-popover-anchor=""><b>1</b><i>2</i></span>');
  });

  it("does not move the focus, and a press on the anchor is not outside", () => {
    const onOpenChange = vi.fn();
    const ui = (open: boolean) => (
      <>
        <input id="typing" />
        <Popover open={open} onOpenChange={onOpenChange}>
          <Popover.Anchor><button id="save">Save</button></Popover.Anchor>
          <Popover.Content>Saved</Popover.Content>
        </Popover>
      </>
    );
    render(ui(false));
    $("#typing")!.focus();
    render(ui(true));
    expect(panel()!.textContent).toBe("Saved");
    expect(document.activeElement).toBe($("#typing"));
    press($("#save")!);
    expect(onOpenChange).not.toHaveBeenCalled();
    press($("#typing")!);
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    render(ui(false));
    expect(document.activeElement).toBe($("#typing"));
  });

  it("Escape asks to close", () => {
    const onOpenChange = vi.fn();
    render(<Popover open onOpenChange={onOpenChange}><Popover.Anchor><i>x</i></Popover.Anchor><Popover.Content>Saved</Popover.Content></Popover>);
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  describe.each(["before", "after"])("with a Trigger, placed %s it", (order) => {
    const Both = ({ anchor = true }: { anchor?: boolean }) => {
      const a = anchor ? <Popover.Anchor key="a"><div id="anchor" /></Popover.Anchor> : null;
      const t = <Popover.Trigger key="t"><button id="trigger">Open</button></Popover.Trigger>;
      return <Popover placement="bottom-start">{order === "before" ? [a, t] : [t, a]}<Popover.Content>Panel</Popover.Content></Popover>;
    };

    it("the Trigger opens and closes, and carries the ARIA", () => {
      render(<Both />);
      expect($("#anchor")!.getAttributeNames()).toEqual(["id", "data-react-fancy-popover-anchor"]);
      press($("#trigger")!);
      expect($("#trigger")!.getAttribute("aria-expanded")).toBe("true");
      expect(panel()).not.toBeNull();
      press($("#trigger")!);
      expect(panel()).toBeNull();
    });

    it("the Anchor sets the position, and the Trigger does once it is gone", () => {
      render(<Both />);
      place($("#anchor")!, 400);
      place($("#trigger")!, 50);
      press($("#trigger")!);
      settle();
      expect(panel()!.style.left).toBe("400px");
      render(<Both anchor={false} />);
      settle();
      expect(panel()!.style.left).toBe("50px");
    });
  });

  it("leaves an app that sets usePopover().anchorRef itself alone", () => {
    const Own = () => { const { anchorRef } = usePopover(); return <div id="own" ref={anchorRef as React.RefObject<HTMLDivElement>} />; };
    render(<Popover placement="bottom-start" open><Own /><Popover.Content>Saved</Popover.Content></Popover>);
    place($("#own")!, 300);
    settle();
    expect(panel()!.style.left).toBe("300px");
  });

  it("the documented message keeps one status element whose text changes", () => {
    const Example = () => {
      const [message, setMessage] = useState("");
      return (
        <>
          <Popover open={message !== ""} onOpenChange={(open) => !open && setMessage("")}>
            <Popover.Anchor><button id="save" onClick={() => setMessage("Saved")}>Save</button></Popover.Anchor>
            <Popover.Content role="presentation" aria-hidden="true">{message}</Popover.Content>
          </Popover>
          <span role="status" className="sr-only">{message}</span>
        </>
      );
    };
    render(<Example />);
    const status = $('[role="status"]')!;
    expect(status.textContent).toBe("");
    press($("#save")!);
    expect($('[role="status"]')).toBe(status);
    expect(status.textContent).toBe("Saved");
    expect(panel()!.getAttribute("role")).toBe("presentation");
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(0);
    expect(document.querySelectorAll("button")).toHaveLength(1);
  });
});
