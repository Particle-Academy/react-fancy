// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, useEffect, useState, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { Modal } from "../src/components/Modal";
import { Drawer } from "../src/components/Drawer";

/*
 * A browser refuses to focus an element inside an `inert` subtree. jsdom does
 * not know `inert`, so `document.activeElement` alone passed here while the
 * focus fell to <body> in Chromium: the trap gave the focus back before the
 * page stopped being inert. This makes `focus()` obey `inert`, as a browser does.
 */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nativeFocus = HTMLElement.prototype.focus;

function obeyInert() {
  HTMLElement.prototype.focus = function (this: HTMLElement, options?: FocusOptions) {
    if (this.closest("[inert]")) return;
    nativeFocus.call(this, options);
  };
}

afterEach(() => {
  HTMLElement.prototype.focus = nativeFocus;
  document.body.innerHTML = "";
  document.body.style.overflow = "";
});

const noop = () => {};
const cases: Array<[string, (open: boolean) => ReactElement]> = [
  ["Modal", (open) => <Modal open={open} onClose={noop}><button id="inside">inside</button></Modal>],
  ["Modal keepMounted", (open) => <Modal open={open} onClose={noop} keepMounted><button id="inside">inside</button></Modal>],
  ["Drawer", (open) => <Drawer open={open} onClose={noop}><button id="inside">inside</button></Drawer>],
  ["Drawer keepMounted", (open) => <Drawer open={open} onClose={noop} keepMounted><button id="inside">inside</button></Drawer>],
];

function setup(render: (open: boolean) => ReactElement) {
  obeyInert();
  const trigger = document.createElement("button");
  const host = document.createElement("div");
  document.body.append(trigger, host);
  const root = createRoot(host);
  act(() => root.render(render(false)));
  act(() => trigger.focus());
  act(() => root.render(render(true)));
  expect(trigger.hasAttribute("inert")).toBe(true);
  expect(document.activeElement?.id).toBe("inside");
  return { trigger, root };
}

describe.each(cases)("%s gives the focus back to its opener", (_name, render) => {
  it("when it closes", () => {
    const { trigger, root } = setup(render);
    act(() => root.render(render(false)));
    expect(trigger.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(trigger);
  });

  it("when it is removed while open", () => {
    const { trigger, root } = setup(render);
    act(() => root.unmount());
    expect(document.activeElement).toBe(trigger);
  });
});

it("a Modal opened from a Modal gives the focus back inside the first one", () => {
  obeyInert();
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const both = (second: boolean) => (
    <>
      <Modal open onClose={noop}><button id="opener">open the second</button></Modal>
      <Modal open={second} onClose={noop}><button id="inner">inner</button></Modal>
    </>
  );
  act(() => root.render(both(false)));
  expect(document.activeElement?.id).toBe("opener");
  act(() => root.render(both(true)));
  expect(document.activeElement?.id).toBe("inner");
  act(() => root.render(both(false)));
  expect(document.activeElement?.id).toBe("opener");
});

it("an app that moves the focus itself when the dialog closes keeps its choice", () => {
  obeyInert();
  const host = document.createElement("div");
  document.body.append(host);
  let close = noop;
  function App() {
    const [open, setOpen] = useState(false);
    const [saved, setSaved] = useState(false);
    close = () => {
      setSaved(true);
      setOpen(false);
    };
    useEffect(() => {
      if (saved) document.getElementById("next")?.focus();
    }, [saved]);
    return (
      <>
        <button id="opener" onClick={() => setOpen(true)}>open</button>
        <button id="next">next</button>
        <Modal open={open} onClose={noop}><button id="inside">inside</button></Modal>
      </>
    );
  }
  act(() => createRoot(host).render(<App />));
  act(() => document.getElementById("opener")?.focus());
  act(() => document.getElementById("opener")?.click());
  expect(document.activeElement?.id).toBe("inside");
  act(() => close());
  expect(document.activeElement?.id).toBe("next");
});
