// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act, useMemo, useRef, type RefObject } from "react";
import { InputTag } from "../src/components/InputTag";
import { contentEditableAdapter, inputAdapter, textareaAdapter } from "../src/components/InputTag/adapters";
import { disposals, mountPicker } from "./listbox-test-utils";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Kind = "input" | "textarea" | "contenteditable";
type Surface = HTMLInputElement | HTMLTextAreaElement | HTMLDivElement;

function Fixture({ kind }: { kind: Kind }) {
  const ref = useRef<Surface>(null);
  const adapter = useMemo(() => kind === "input"
    ? inputAdapter(ref as RefObject<HTMLInputElement | null>)
    : kind === "textarea"
      ? textareaAdapter(ref as RefObject<HTMLTextAreaElement | null>)
      : contentEditableAdapter(ref as RefObject<HTMLDivElement | null>), [kind]);
  return <>
    {kind === "input" ? <input ref={ref as RefObject<HTMLInputElement | null>} />
      : kind === "textarea" ? <textarea ref={ref as RefObject<HTMLTextAreaElement | null>} />
        : <div contentEditable ref={ref as RefObject<HTMLDivElement | null>} />}
    <InputTag adapter={adapter} triggers={{ "/": { items: ["Alpha", "Beta"], insert: (item: string) => item } }} />
  </>;
}

function caret(surface: Surface, index: number) {
  if (surface instanceof HTMLDivElement) {
    const range = document.createRange();
    range.setStart(surface.firstChild!, index);
    range.collapse(true);
    window.getSelection()!.removeAllRanges();
    window.getSelection()!.addRange(range);
  } else surface.setSelectionRange(index, index);
}

function edit(surface: Surface, text: string) {
  act(() => {
    if (surface instanceof HTMLDivElement) surface.textContent = text;
    else surface.value = text;
    caret(surface, text.length);
    surface.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function key(surface: Surface, name: string) {
  for (const type of ["keydown", "keyup"]) act(() => {
    surface.dispatchEvent(new KeyboardEvent(type, { key: name, bubbles: true, cancelable: true }));
  });
}

const list = () => document.querySelector('[role="listbox"]');
afterEach(() => {
  while (disposals.length) disposals.pop()!();
  window.getSelection()?.removeAllRanges();
  document.body.innerHTML = "";
});

describe.each<Kind>(["input", "textarea", "contenteditable"])("InputTag Escape on %s", (kind) => {
  it("stays closed across complete key sequences until the text changes", () => {
    const { host } = mountPicker(<Fixture kind={kind} />);
    const surface = host.querySelector<Surface>("input,textarea,[contenteditable]")!;
    edit(surface, "/");
    expect(list()).not.toBeNull();
    key(surface, "Escape");
    expect(list()).toBeNull();
    for (const name of ["Shift", "ArrowRight", "Escape"]) {
      key(surface, name);
      expect(list(), `unchanged text and caret after ${name}`).toBeNull();
    }
    act(() => surface.dispatchEvent(new Event("focus")));
    expect(list(), "a focus notification is not a text or caret change").toBeNull();
    edit(surface, "/a");
    expect(list()?.querySelector('[role="option"]')?.textContent).toBe("Alpha");
    key(surface, "Escape");
    expect(list()).toBeNull();
    edit(surface, "/b");
    expect(list()?.querySelector('[role="option"]')?.textContent).toBe("Beta");
  });

  it("detects the trigger again after a real caret change", () => {
    const { host } = mountPicker(<Fixture kind={kind} />);
    const surface = host.querySelector<Surface>("input,textarea,[contenteditable]")!;
    edit(surface, "/a");
    expect(list()).not.toBeNull();
    key(surface, "Escape");
    expect(list()).toBeNull();
    act(() => caret(surface, 1));
    key(surface, "ArrowLeft");
    expect(list()?.querySelectorAll('[role="option"]').length).toBe(2);
    key(surface, "Escape");
    expect(list()).toBeNull();
    act(() => caret(surface, 0));
    key(surface, "Home");
    expect(list()).toBeNull();
    act(() => caret(surface, 2));
    key(surface, "End");
    expect(list()?.querySelector('[role="option"]')?.textContent).toBe("Alpha");
  });
});
