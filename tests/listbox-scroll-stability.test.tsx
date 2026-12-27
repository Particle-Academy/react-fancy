// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, useMemo, useRef } from "react";
import { Autocomplete } from "../src/components/Autocomplete";
import { Select } from "../src/components/inputs/Select";
import { InputTag } from "../src/components/InputTag";
import { textareaAdapter } from "../src/components/InputTag/adapters";
import { PromptInput } from "../src/components/PromptInput";
import { disposals, mountPicker, pickerKey, typePicker } from "./listbox-test-utils";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
type Kind = "Autocomplete" | "Select" | "InputTag" | "PromptInput";
function Fixture({ kind, tick }: { kind: Kind; tick: number }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const adapter = useMemo(() => textareaAdapter(ref), []);
  // Intentionally fresh props on each render, as in an app's inline lists.
  const options = Array.from({ length: 60 }, (_, i) => ({ value: `v${i}`, label: `Option ${i}` }));
  return <div data-tick={tick}>{kind === "Autocomplete" ? <Autocomplete options={options} />
    : kind === "Select" ? <Select variant="listbox" list={options} />
      : kind === "InputTag" ? <><textarea ref={ref} /><InputTag adapter={adapter} maxItems={60} triggers={{ "/": { items: options, keyOf: (item) => item.label, insert: (item) => item.label } }} /></>
        : <PromptInput budgetTokens={1000} commands={options.map((item) => ({ name: `/${item.value}`, hint: item.label }))} />}</div>;
}

let scroll: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
  scroll = vi.fn();
  Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: scroll });
});
afterEach(() => {
  while (disposals.length) disposals.pop()!();
  document.body.innerHTML = "";
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  vi.unstubAllGlobals();
});

it.each<Kind>(["Autocomplete", "Select", "InputTag", "PromptInput"])("%s scrolls once per highlight change and never on a parent rerender", (kind) => {
  const { host, render } = mountPicker(<Fixture kind={kind} tick={0} />);
  const control = kind === "Select" ? host.querySelector<HTMLElement>('[data-react-fancy-select]')! : host.querySelector<HTMLInputElement | HTMLTextAreaElement>(kind === "Autocomplete" ? "input" : "textarea")!;
  if (kind === "Select") act(() => control.click());
  else if (kind === "Autocomplete") act(() => control.focus());
  else typePicker(control as HTMLTextAreaElement, "/");
  pickerKey(control, "ArrowDown");
  scroll.mockClear();
  pickerKey(control, "ArrowDown");
  expect(scroll).toHaveBeenCalledTimes(1);
  scroll.mockClear();
  const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
  list.scrollTop = 600;
  render(<Fixture kind={kind} tick={1} />);
  expect(scroll).not.toHaveBeenCalled();
  expect(list.scrollTop).toBe(600);
  pickerKey(control, "ArrowDown");
  expect(scroll).toHaveBeenCalledTimes(1);
  scroll.mockClear();
  render(<Fixture kind={kind} tick={2} />);
  expect(scroll).not.toHaveBeenCalled();
});
