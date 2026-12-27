// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, StrictMode, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { Modal } from "../src/components/Modal";
import { Drawer } from "../src/components/Drawer";

/* `returnFocusTo`: where the focus goes when the opener cannot take it back. */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nativeFocus = HTMLElement.prototype.focus;
const noop = () => {};
const id = () => document.activeElement?.id;
const get = (name: string) => document.getElementById(name) as HTMLElement;
let root: Root;

beforeEach(() => {
  // A browser ignores focus() inside an inert subtree; jsdom does not.
  HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (!this.closest("[inert]")) nativeFocus.call(this, options);
  };
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  HTMLElement.prototype.focus = nativeFocus;
  document.body.innerHTML = "";
  document.body.style.overflow = "";
});

const show = (ui: ReactElement) => act(() => root.render(ui));

type Props = { open: boolean; returnFocusTo?: () => HTMLElement | null };
const kinds: Array<[string, (p: Props) => ReactElement]> = [
  ["Modal", (p) => <Modal onClose={noop} {...p}><button id="inside">inside</button></Modal>],
  ["Drawer", (p) => <Drawer onClose={noop} {...p}><button id="inside">inside</button></Drawer>],
];

describe.each(kinds)("%s returnFocusTo", (_name, dialog) => {
  const page = (open: boolean, opener: "there" | "gone" | "disabled", fn?: Props["returnFocusTo"]) => (
    <>
      <div key="a">
        {opener === "gone" ? (
          <h1 id="next" tabIndex={-1}>Saved</h1>
        ) : (
          <button id="opener" disabled={opener === "disabled"}>open</button>
        )}
      </div>
      <button id="elsewhere">elsewhere</button>
      <div key="d">{dialog({ open, returnFocusTo: fn })}</div>
    </>
  );
  const openIt = (fn?: Props["returnFocusTo"]) => {
    show(page(false, "there", fn));
    act(() => get("opener").focus());
    show(page(true, "there", fn));
    expect(id()).toBe("inside");
  };

  it("is not called while the opener can take the focus back", () => {
    const fn = vi.fn(() => get("elsewhere"));
    openIt(fn);
    show(page(false, "there", fn));
    expect(id()).toBe("opener");
    expect(fn).not.toHaveBeenCalled();
  });

  it("is called once, after the closing render, when the opener has left the page", () => {
    const fn = vi.fn(() => get("next"));
    openIt(fn);
    show(page(false, "gone", fn));
    expect(id()).toBe("next");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("is called when the opener is still there but refuses the focus", () => {
    const fn = vi.fn(() => get("elsewhere"));
    openIt(fn);
    show(page(false, "disabled", fn));
    expect(id()).toBe("elsewhere");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("uses the function of the closing render, not the one it opened with", () => {
    openIt(() => get("elsewhere"));
    show(page(false, "gone", () => get("next")));
    expect(id()).toBe("next");
  });

  it("focuses nothing when it returns null", () => {
    openIt(() => null);
    show(page(false, "gone", () => null));
    expect(id()).not.toBe("next");
    expect(id()).not.toBe("elsewhere");
  });

  it("leaves the focus alone when it has already moved outside the dialog", () => {
    const fn = vi.fn(() => get("next"));
    openIt(fn);
    // Added after opening, so not inert, as a toast is.
    const toast = document.createElement("button");
    toast.id = "toast";
    document.body.append(toast);
    act(() => toast.focus());
    show(page(false, "there", fn));
    expect(id()).toBe("toast");
    expect(fn).not.toHaveBeenCalled();
  });

  it("works when the open dialog is removed instead of closed", () => {
    const fn = vi.fn(() => get("next"));
    openIt(fn);
    show(<h1 id="next" tabIndex={-1}>Saved</h1>);
    expect(id()).toBe("next");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("is not called by StrictMode's rehearsed unmount", () => {
    const fn = vi.fn(() => get("elsewhere"));
    show(<StrictMode>{page(true, "gone", fn)}</StrictMode>);
    expect(fn).not.toHaveBeenCalled();
    expect(id()).toBe("inside");
  });
});

it("a Drawer attached to a container never calls it", () => {
  const fn = vi.fn(() => null);
  const ui = (open: boolean) => (
    <Drawer attach="container" open={open} onClose={noop} returnFocusTo={fn}><button>x</button></Drawer>
  );
  show(ui(true));
  show(ui(false));
  expect(fn).not.toHaveBeenCalled();
});

it("does not reach the DOM as an attribute", () => {
  const error = vi.spyOn(console, "error").mockImplementation(noop);
  show(<Modal open onClose={noop} returnFocusTo={() => null}>x</Modal>);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});
