import { act, useMemo, useRef, type ReactElement } from "react";
import { createRoot } from "react-dom/client";
import { expect } from "vitest";
import { InputTag } from "../src/components/InputTag";
import { textareaAdapter } from "../src/components/InputTag/adapters";

export const disposals: Array<() => void> = [];

export function mountPicker(element: ReactElement) {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  act(() => root.render(element));
  disposals.push(() => { act(() => root.unmount()); host.remove(); });
  return { host, render: (next: ReactElement) => act(() => root.render(next)) };
}

export function typePicker(input: HTMLInputElement | HTMLTextAreaElement, text: string) {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(input, text);
    input.setSelectionRange(text.length, text.length);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

export function pickerKey(element: Element, key: string, composing = false) {
  act(() => element.dispatchEvent(new KeyboardEvent("keydown", { key, isComposing: composing, bubbles: true, cancelable: true })));
}

export function pickerName(element: Element): string {
  const ids = element.getAttribute("aria-labelledby")?.trim().split(/\s+/);
  if (ids?.length) {
    const name = ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
    if (name) return name;
  }
  return element.getAttribute("aria-label")?.trim() ?? "";
}

export function expectPicker(control: Element, name: string) {
  const id = control.getAttribute("aria-controls");
  expect(id, "the open control must refer to its mounted list").toBeTruthy();
  const list = document.getElementById(id!);
  expect(list?.getAttribute("role")).toBe("listbox");
  expect(pickerName(list!)).toBe(name);
  expect(pickerName(list!)).not.toBe("");
  for (const option of list!.querySelectorAll('[role="option"]')) expect(option.id).not.toBe("");
  expect(list!.querySelector('input, textarea, button:not([role="option"]), [role="status"]')).toBeNull();
  for (const child of list!.children) expect(["option", "group", "presentation", "none"]).toContain(child.getAttribute("role"));
  const activeId = control.getAttribute("aria-activedescendant");
  if (activeId) {
    const active = document.getElementById(activeId);
    expect(active?.getAttribute("role")).toBe("option");
    expect(list!.contains(active)).toBe(true);
  }
  return list!;
}

export function TagPicker({ label = "Message", items = ["Alpha", "Beta"] }: { label?: string; items?: string[] }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const adapter = useMemo(() => textareaAdapter(ref), []);
  return <><label>{label}<textarea ref={ref} /></label><InputTag adapter={adapter} triggers={{ "/": { items, insert: (item: string) => item } }} /></>;
}
