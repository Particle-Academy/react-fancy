// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act } from "react";
import { Autocomplete } from "../src/components/Autocomplete";
import { disposals, mountPicker, pickerKey, typePicker } from "./listbox-test-utils";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }];
const input = (host: Element) => host.querySelector<HTMLInputElement>('input[type="text"]')!;
beforeEach(() => { vi.stubGlobal("requestAnimationFrame", () => 1); vi.stubGlobal("cancelAnimationFrame", () => {}); });
afterEach(() => { while (disposals.length) disposals.pop()!(); document.body.innerHTML = ""; vi.unstubAllGlobals(); });

it("shows the matching label on first render but keeps the raw mount search", () => {
  const search = vi.fn();
  const { host } = mountPicker(<Autocomplete value="a" options={options} onSearch={search} />);
  expect(input(host).value).toBe("Alpha");
  expect(search).toHaveBeenCalledExactlyOnceWith("a");
});

it("shows the label when the app changes value without creating a search", () => {
  const search = vi.fn();
  const render = (value: string) => <Autocomplete value={value} options={options} onSearch={search} />;
  const { host, render: update } = mountPicker(render("a"));
  update(render("b"));
  expect(input(host).value).toBe("Beta");
  expect(search).toHaveBeenCalledExactlyOnceWith("a");
});

it("shows a late option label without creating a search", () => {
  const search = vi.fn();
  const { host, render } = mountPicker(<Autocomplete value="a" options={[]} onSearch={search} />);
  expect(input(host).value).toBe("a");
  render(<Autocomplete value="a" options={options} onSearch={search} />);
  expect(input(host).value).toBe("Alpha");
  expect(search).toHaveBeenCalledExactlyOnceWith("a");
});

it("does not replace an edit when options arrive late", () => {
  const { host, render } = mountPicker(<Autocomplete value="a" options={[]} />);
  typePicker(input(host), "Typing");
  render(<Autocomplete value="a" options={options} />);
  expect(input(host).value).toBe("Typing");
});

it("does not reset typing on a parent rerender with the same value", () => {
  const { host, render } = mountPicker(<Autocomplete value="a" options={options} />);
  typePicker(input(host), "Typing");
  render(<Autocomplete value="a" options={options.map((option) => ({ ...option }))} />);
  expect(input(host).value).toBe("Typing");
});

it("keeps a raw value when no option matches", () => {
  const { host } = mountPicker(<Autocomplete value="Free text" options={options} />);
  expect(input(host).value).toBe("Free text");
});

it("shows a new unmatched raw value when the app changes value", () => {
  const { host, render } = mountPicker(<Autocomplete value="a" options={options} />);
  render(<Autocomplete value="Free text" options={options} />);
  expect(input(host).value).toBe("Free text");
});

it("empties the text when the app clears value, including an edited field", () => {
  const { host, render } = mountPicker(<Autocomplete value="a" options={options} />);
  typePicker(input(host), "Typing");
  render(<Autocomplete value="" options={options} />);
  expect(input(host).value).toBe("");
});

it("keeps the selection search with its label", () => {
  const search = vi.fn();
  const { host } = mountPicker(<Autocomplete value="a" options={options} onSearch={search} />);
  act(() => input(host).focus());
  pickerKey(input(host), "ArrowDown"); pickerKey(input(host), "Enter");
  expect(search.mock.calls.map(([query]) => query)).toEqual(["a", "Alpha"]);
});

it("searches a real edit even if it equals the query before an app update", () => {
  const search = vi.fn();
  const { host, render } = mountPicker(<Autocomplete value="a" options={options} onSearch={search} />);
  render(<Autocomplete value="b" options={options} onSearch={search} />);
  typePicker(input(host), "a");
  expect(search.mock.calls.map(([query]) => query)).toEqual(["a", "a"]);
});

it("updates the cached label for an untouched late selection", () => {
  const render = (list: typeof options) => <form><Autocomplete value="a" name="choice" options={list} /></form>;
  const { host, render: update } = mountPicker(render([]));
  update(render(options));
  expect(input(host).value).toBe("Alpha");
  typePicker(input(host), "Al");
  expect(new FormData(host.querySelector("form")!).get("choice")).toBe("");
  typePicker(input(host), "Alpha");
  expect(new FormData(host.querySelector("form")!).get("choice")).toBe("a");
});

it("keeps the selected text and cached label when search removes the option", () => {
  const { host, render } = mountPicker(<form><Autocomplete name="choice" options={options} /></form>);
  act(() => input(host).focus()); pickerKey(input(host), "ArrowDown"); pickerKey(input(host), "Enter");
  render(<form><Autocomplete name="choice" options={[]} /></form>);
  expect(input(host).value).toBe("Alpha");
  typePicker(input(host), "Al"); typePicker(input(host), "Alpha");
  expect(new FormData(host.querySelector("form")!).get("choice")).toBe("a");
});

it("does not repeat the search when the chosen label is the text just typed", () => {
  const search = vi.fn();
  const { host } = mountPicker(<Autocomplete options={options} onSearch={search} />);
  typePicker(input(host), "Alpha");
  pickerKey(input(host), "ArrowDown"); pickerKey(input(host), "Enter");
  expect(input(host).value).toBe("Alpha");
  expect(search.mock.calls.map(([query]) => query)).toEqual(["", "Alpha"]);
});
