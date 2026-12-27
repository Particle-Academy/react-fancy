// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Autocomplete } from "../src/components/Autocomplete";
import { Select } from "../src/components/inputs/Select";
import { disposals, expectPicker, mountPicker, pickerKey, typePicker } from "./listbox-test-utils";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }];
const visible = (host: Element) => host.querySelector<HTMLInputElement>('input[type="text"]')!;
const submitted = (host: Element) => new FormData(host.querySelector("form")!).get("choice");
const focus = (input: HTMLElement) => act(() => input.focus());
function choose(input: HTMLInputElement) {
  focus(input);
  pickerKey(input, "ArrowDown");
  pickerKey(input, "Enter");
}
beforeEach(() => {
  vi.stubGlobal("requestAnimationFrame", () => 1);
  vi.stubGlobal("cancelAnimationFrame", () => {});
});
afterEach(() => {
  while (disposals.length) disposals.pop()!();
  document.body.innerHTML = "";
  vi.unstubAllGlobals();
});

describe("Autocomplete field props", () => {
  it("keeps the markup unchanged without the new props", () => {
    expect(renderToStaticMarkup(<Autocomplete options={options} placeholder="Pick one" />)).toMatchSnapshot();
  });

  it("passes input id and ARIA names through without adding a Field", () => {
    const ref = createRef<HTMLInputElement>();
    const { host } = mountPicker(<><p id="hint">Hint</p><Autocomplete ref={ref} id="choice-input" aria-label="Choices" aria-describedby="hint" options={options} placeholder="Fallback" /></>);
    const input = visible(host);
    expect(input.id).toBe("choice-input");
    expect(ref.current).toBe(input);
    expect(input.getAttribute("aria-label")).toBe("Choices");
    expect(input.getAttribute("aria-describedby")).toBe("hint");
    expect(host.querySelector("[data-react-fancy-field]")).toBeNull();
    focus(input);
    expectPicker(input, "Choices");
  });

  it("uses aria-labelledby ahead of aria-label and a label for the list", () => {
    const { host } = mountPicker(<><span id="title">External name</span><Autocomplete aria-labelledby="title" aria-label="Explicit name" label="Field name" options={options} /></>);
    const input = visible(host);
    expect(input.getAttribute("aria-labelledby")).toBe("title");
    focus(input);
    const list = expectPicker(input, "External name");
    expect(list.getAttribute("aria-labelledby")).toBe("title");
  });

  it.each([false, true])("associates a Field label with the input, hidden=%s", (labelHidden) => {
    const { host } = mountPicker(<Autocomplete label="Field name" labelHidden={labelHidden} options={options} placeholder="Fallback" />);
    const input = visible(host);
    const label = host.querySelector("label")!;
    expect(label).not.toBeNull();
    expect(input.id).not.toBe("");
    expect(label.htmlFor).toBe(input.id);
    expect(input.labels?.[0]).toBe(label);
    expect(label.classList.contains("sr-only")).toBe(labelHidden);
    focus(input);
    expectPicker(input, "Field name");
  });

  it("joins external description ids with Field messages and invalid state", () => {
    const render = (error?: string) => <><p id="external">External help</p><Autocomplete id="field" label="Field name" description="Choose an option" error={error} aria-describedby="external" required options={options} /></>;
    const { host, render: update } = mountPicker(render());
    let input = visible(host);
    expect(input.getAttribute("aria-describedby")?.split(/\s+/)).toEqual(["external", "field-description"]);
    expect(document.getElementById("field-description")?.textContent).toBe("Choose an option");
    expect(input.hasAttribute("aria-invalid")).toBe(false);
    expect(input.required).toBe(true);
    update(render("Select a listed value"));
    input = visible(host);
    expect(input.getAttribute("aria-describedby")?.split(/\s+/)).toEqual(["external", "field-error"]);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById("field-error")?.getAttribute("role")).toBe("alert");
    expect(document.getElementById("field-description")).toBeNull();
    update(render());
    expect(visible(host).hasAttribute("aria-invalid")).toBe(false);
  });

  it("gives two generated field inputs distinct ids and list relationships", () => {
    const { host } = mountPicker(<><Autocomplete label="First" options={options} /><Autocomplete label="Second" options={options} /></>);
    const inputs = [...host.querySelectorAll<HTMLInputElement>('input[type="text"]')];
    expect(inputs[0].id).not.toBe("");
    expect(inputs[0].id).not.toBe(inputs[1].id);
    focus(inputs[0]); const first = expectPicker(inputs[0], "First");
    focus(inputs[1]); const second = expectPicker(inputs[1], "Second");
    expect(first.id).not.toBe(second.id);
  });
});

describe("Autocomplete selected-value form submission", () => {
  it("submits the untouched initial value and blanks an edited query", () => {
    const { host } = mountPicker(<form><Autocomplete name="choice" defaultValue="a" options={options} /></form>);
    expect(submitted(host)).toBe("a");
    const input = visible(host);
    expect(input.name).toBe("");
    typePicker(input, "Al");
    expect(submitted(host)).toBe("");
    typePicker(input, "Alpha");
    expect(submitted(host)).toBe("a");
    typePicker(input, "alpha");
    expect(submitted(host)).toBe("");
  });

  it("submits a selected value rather than its label or free text", () => {
    const changed = vi.fn();
    const { host } = mountPicker(<form><Autocomplete name="choice" onChange={changed} options={options} /></form>);
    expect(submitted(host)).toBe("");
    const input = visible(host);
    choose(input);
    expect(changed).toHaveBeenCalledExactlyOnceWith("a");
    expect(input.value).toBe("Alpha");
    expect(submitted(host)).toBe("a");
    typePicker(input, "Something else");
    expect(submitted(host)).toBe("");
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("keeps the chosen label when async search replaces all options", () => {
    const changed = vi.fn();
    const initial = <form><Autocomplete name="choice" onChange={changed} options={options} /></form>;
    const { host, render } = mountPicker(initial);
    choose(visible(host));
    render(<form><Autocomplete name="choice" onChange={changed} options={[]} /></form>);
    typePicker(visible(host), "Al");
    expect(submitted(host)).toBe("");
    typePicker(visible(host), "Alpha");
    expect(submitted(host)).toBe("a");
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it("updates the submitted value when the app changes a controlled selection", () => {
    const render = (value: string) => <form><Autocomplete name="choice" value={value} options={options} /></form>;
    const { host, render: update } = mountPicker(render("a"));
    typePicker(visible(host), "edited");
    expect(submitted(host)).toBe("");
    update(render("b"));
    expect(submitted(host)).toBe("b");
    update(render("a"));
    expect(submitted(host)).toBe("a");
  });

  it("omits a disabled field from FormData", () => {
    const { host } = mountPicker(<form><Autocomplete name="choice" value="a" disabled options={options} /></form>);
    expect(host.querySelector<HTMLInputElement>('input[type="hidden"]')?.disabled).toBe(true);
    expect(visible(host).disabled).toBe(true);
    expect(submitted(host)).toBeNull();
  });

  it("uses native required on visible text; a typed unselected value submits empty", () => {
    const { host } = mountPicker(<form><Autocomplete name="choice" required options={options} /></form>);
    const input = visible(host);
    expect(input.required).toBe(true);
    expect(input.checkValidity()).toBe(false);
    typePicker(input, "Unlisted text");
    expect(input.checkValidity()).toBe(true);
    expect(input.validity.customError).toBe(false);
    expect(submitted(host)).toBe("");
  });

  it("matches Select by submitting nothing in view mode", () => {
    const { host } = mountPicker(<form><Autocomplete name="choice" label="Auto" value="a" mode="view" options={options} /><Select name="select" label="Select" value="a" mode="view" list={options} /></form>);
    const data = new FormData(host.querySelector("form")!);
    expect(data.get("choice")).toBeNull();
    expect(data.get("select")).toBeNull();
    expect(host.querySelector('input[type="hidden"]')).toBeNull();
    expect(host.querySelectorAll("[data-react-fancy-field]")).toHaveLength(2);
  });
});
