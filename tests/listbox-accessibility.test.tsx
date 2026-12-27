// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, createRef } from "react";
import { Autocomplete } from "../src/components/Autocomplete";
import { Select } from "../src/components/inputs/Select";
import { InputTag, type InputTagAdapter } from "../src/components/InputTag";
import { inputAdapter, textareaAdapter, contentEditableAdapter, controlledAdapter } from "../src/components/InputTag/adapters";
import { PromptInput } from "../src/components/PromptInput";
import { disposals, expectPicker, mountPicker, pickerKey, pickerName, TagPicker, typePicker } from "./listbox-test-utils";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const OPTIONS = [{ value: "alpha", label: "Alpha" }, { value: "beta", label: "Beta" }];
const commands = [{ name: "/alpha", hint: "First" }, { name: "/beta", hint: "Second" }];
let scrolled: Element[];
let frames: Map<number, FrameRequestCallback>;
let frameId = 0;
function frame() {
  const pending = [...frames.values()];
  frames.clear();
  act(() => pending.forEach((cb) => cb(0)));
}
beforeEach(() => {
  scrolled = [];
  frames = new Map();
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.set(++frameId, cb); return frameId; });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  Object.defineProperty(Element.prototype, "scrollIntoView", { configurable: true, value: function (this: Element) { scrolled.push(this); } });
});
afterEach(() => {
  while (disposals.length) disposals.pop()!();
  document.body.innerHTML = "";
  delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
  vi.unstubAllGlobals();
});
const focus = (element: HTMLElement) => { act(() => element.focus()); frame(); };
const click = (element: HTMLElement) => { act(() => element.click()); frame(); };
function expectNoPicker(control: Element) {
  expect(control.hasAttribute("aria-controls")).toBe(false);
  expect(control.hasAttribute("aria-activedescendant")).toBe(false);
  expect(document.querySelector('[role="listbox"]')).toBeNull();
}

describe("Autocomplete open list", () => {
  it.each([false, true])("links the named list and announces a scrolled option, loading=%s", (loading) => {
    const { host } = mountPicker(<Autocomplete options={OPTIONS} placeholder="City" loading={loading} />);
    const input = host.querySelector("input")!;
    expect(input.hasAttribute("aria-controls")).toBe(false);
    focus(input);
    const popup = document.querySelector('[data-react-fancy-portal]')!;
    if (!loading) expectPicker(input, "City");
    pickerKey(input, "ArrowDown");
    if (loading) {
      expectNoPicker(input);
      expect(document.querySelector('[role="status"]')?.textContent).toContain("Loading...");
    } else {
      const option = document.getElementById(input.getAttribute("aria-activedescendant")!);
      expect(option?.textContent).toBe("Alpha");
      expect(scrolled).toContain(option);
    }
    pickerKey(input, "Escape");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    expect(popup.isConnected).toBe(false);
  });

  it("has a status-only empty popup and no nonexistent list or active option", () => {
    const { host } = mountPicker(<Autocomplete options={[]} placeholder="City" />);
    const input = host.querySelector("input")!;
    focus(input);
    pickerKey(input, "ArrowUp");
    expectNoPicker(input);
    expect(document.querySelector('[role="status"]')?.textContent).toContain("No results found.");
  });

  it.each(["aria-label", "aria-labelledby", "label", "placeholder", "fallback"])("takes the list name from %s without changing the input name", (source) => {
    const ref = createRef<HTMLInputElement>();
    const box = <Autocomplete ref={ref} options={OPTIONS} placeholder={source === "fallback" ? " " : "Suggestions for cities"} />;
    const { host } = mountPicker(<><span id="existing-name">Existing name</span>{source === "placeholder" || source === "fallback" ? box : <label>City{box}</label>}</>);
    const input = ref.current!;
    if (source === "aria-label") input.setAttribute("aria-label", "Existing name");
    if (source === "aria-labelledby") input.setAttribute("aria-labelledby", "existing-name");
    const before = { label: input.getAttribute("aria-label"), by: input.getAttribute("aria-labelledby") };
    focus(input);
    expectPicker(input, source.startsWith("aria-") ? "Existing name" : source === "label" ? "City" : source === "placeholder" ? "Suggestions for cities" : "Suggestions");
    expect({ label: input.getAttribute("aria-label"), by: input.getAttribute("aria-labelledby") }).toEqual(before);
    expect(host.querySelector("label")?.id ?? "").toBe("");
  });

  it("drops a highlighted option when the results are replaced with loading or empty results", () => {
    const render = (options = OPTIONS, loading = false) => <Autocomplete options={options} placeholder="City" loading={loading} />;
    const { host, render: update } = mountPicker(render());
    const input = host.querySelector("input")!;
    focus(input); pickerKey(input, "ArrowDown");
    expect(input.getAttribute("aria-activedescendant")).toBeTruthy();
    update(render(OPTIONS, true));
    expectNoPicker(input);
    update(render([]));
    expectNoPicker(input);
  });
});

describe("Select listbox", () => {
  it.each([false, true])("links a named list and announces focus separately from multiple selection, multiple=%s", (multiple) => {
    const { host } = mountPicker(<Select variant="listbox" label="City" list={OPTIONS} multiple={multiple} defaultValues={["beta"]} />);
    const trigger = host.querySelector<HTMLElement>('[role="combobox"]')!;
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    click(trigger);
    const list = expectPicker(trigger, "City");
    expect(list.getAttribute("aria-multiselectable")).toBe(multiple ? "true" : null);
    pickerKey(trigger, "ArrowDown");
    const option = document.getElementById(trigger.getAttribute("aria-activedescendant")!);
    expect(option?.textContent).toContain("Alpha");
    expect(option?.getAttribute("aria-selected")).toBe("false");
    expect(scrolled).toContain(option);
    pickerKey(trigger, "Escape");
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    expect(trigger.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it.each(["aria-label", "aria-labelledby", "placeholder"])("names the popup and focused search control from %s", (source) => {
    const { host } = mountPicker(<><span id="select-caption">Country</span><Select variant="listbox" searchable list={OPTIONS} placeholder="Country" aria-label={source === "aria-label" ? "Country" : undefined} aria-labelledby={source === "aria-labelledby" ? "select-caption" : undefined} /></>);
    click(host.querySelector<HTMLElement>('[data-react-fancy-select]')!);
    const search = document.querySelector<HTMLInputElement>('input[type="text"]')!;
    const list = expectPicker(search, "Country");
    expect(pickerName(search)).toBe("Country");
    expect(document.activeElement).toBe(search);
    expect(list.contains(search)).toBe(false);
    pickerKey(search, "ArrowDown");
    expect(document.getElementById(search.getAttribute("aria-activedescendant")!)?.textContent).toContain("Alpha");
    typePicker(search, "does not exist");
    expectNoPicker(search);
    expect(list.isConnected).toBe(false);
  });

  it("keeps create and search controls outside listbox ownership and preserves creation", () => {
    const created = vi.fn();
    const { host } = mountPicker(<Select variant="listbox" label="City" creatable multiple list={OPTIONS} onCreate={created} />);
    click(host.querySelector<HTMLElement>('[data-react-fancy-select]')!);
    const search = document.querySelector<HTMLInputElement>('input[type="text"]')!;
    typePicker(search, "Gamma");
    expectNoPicker(search);
    const create = [...document.querySelectorAll("button")].find((el) => el.textContent?.includes('Create "Gamma"'))!;
    expect(create).toBeTruthy(); expect(create.closest('[role="listbox"]')).toBeNull();
    pickerKey(search, "Enter", true); expect(created).not.toHaveBeenCalled();
    click(create); expect(created).toHaveBeenCalledWith("Gamma");
    expectPicker(search, "City");
  });
});

describe("InputTag built-in adapters", () => {
  it("announces pointer highlights without scrolling the menu under the pointer", () => {
    const { host } = mountPicker(<TagPicker />);
    const input = host.querySelector("textarea")!;
    typePicker(input, "/");
    const list = expectPicker(input, "Pick a command");
    const second = list.querySelectorAll('[role="option"]')[1];
    const before = scrolled.length;
    act(() => second.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)).toBe(second);
    expect(scrolled).toHaveLength(before);
    pickerKey(input, "ArrowUp");
    expect(scrolled.length).toBeGreaterThan(before);
  });

  it.each(["input", "textarea", "contenteditable", "controlled", "unlabelled-role"])("binds and restores existing attributes on %s, including a second open and unmount", (kind) => {
    const element = document.createElement(kind === "input" || kind === "controlled" ? "input" : kind === "textarea" ? "textarea" : "div");
    document.body.append(element);
    element.setAttribute("aria-label", "Message");
    element.setAttribute("aria-controls", "owned-before");
    element.setAttribute("aria-activedescendant", "active-before");
    element.setAttribute("aria-autocomplete", "both");
    if (kind !== "unlabelled-role") element.setAttribute("role", "textbox");
    if (kind === "contenteditable" || kind === "unlabelled-role") element.contentEditable = "true";
    const ref = { current: element };
    const adapter = kind === "input" ? inputAdapter(ref as { current: HTMLInputElement }) : kind === "textarea" ? textareaAdapter(ref as { current: HTMLTextAreaElement }) : kind === "contenteditable" || kind === "unlabelled-role" ? contentEditableAdapter(ref) : controlledAdapter({ anchorRef: ref, onReplaceRange: () => {} });
    const { render } = mountPicker(<InputTag adapter={adapter} triggers={{ "/": { items: ["Alpha", "Beta"], insert: (s: string) => s } }} />);
    const open = (text = "/") => {
      if (kind === "input" || kind === "textarea") typePicker(element as HTMLInputElement, text);
      else if ("notify" in adapter) act(() => adapter.notify({ text, caretIndex: text.length }));
      else act(() => {
        element.textContent = text;
        const range = document.createRange(); range.selectNodeContents(element); range.collapse(false);
        window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(range);
        element.dispatchEvent(new Event("input", { bubbles: true }));
      });
    };
    open();
    let list = expectPicker(element, "Pick a command");
    expect(element.getAttribute("role")).toBe("textbox");
    expect(document.getElementById(element.getAttribute("aria-activedescendant")!)?.textContent).toBe("Alpha");
    pickerKey(element, "ArrowDown");
    const second = document.getElementById(element.getAttribute("aria-activedescendant")!);
    expect(second?.textContent).toBe("Beta"); expect(scrolled).toContain(second);
    pickerKey(element, "Escape");
    expect(element.getAttribute("aria-controls")).toBe("owned-before");
    expect(element.getAttribute("aria-activedescendant")).toBe("active-before");
    expect(element.getAttribute("role")).toBe(kind === "unlabelled-role" ? null : "textbox");
    expect(element.getAttribute("aria-autocomplete")).toBe("both");
    expect(element.getAttribute("role")).toBe(kind === "unlabelled-role" ? null : "textbox");
    expect(list.isConnected).toBe(false);
    open("/a"); list = expectPicker(element, "Pick a command");
    render(<></>);
    expect(element.getAttribute("aria-controls")).toBe("owned-before");
    expect(element.getAttribute("aria-activedescendant")).toBe("active-before");
    expect(element.getAttribute("aria-autocomplete")).toBe("both");
    expect(list.isConnected).toBe(false);
    element.remove();
  });

  it("does not guess or modify a custom adapter's element", () => {
    let notify: (s: { text: string; caretIndex: number }) => void = () => {};
    const custom: InputTagAdapter = { subscribe: (fn) => { notify = fn; return () => {}; }, onKey: () => () => {}, getAnchorRect: () => new DOMRect(), replaceRange: () => {} };
    const { host } = mountPicker(<><textarea aria-label="Custom" /><InputTag adapter={custom} triggers={{ "/": { items: ["Alpha"], insert: (s: string) => s, label: "Commands" } }} /></>);
    const input = host.querySelector("textarea")!; focus(input);
    act(() => notify({ text: "/", caretIndex: 1 }));
    const list = document.querySelector('[role="listbox"]')!;
    expect(list.id).not.toBe(""); expect(pickerName(list)).toBe("Commands");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });
});

describe("PromptInput", () => {
  it.each(["aria-label", "aria-labelledby"])("uses the composer %s only when the trigger's existing name is empty", async (attribute) => {
    const { host } = mountPicker(<><span id="composer-caption">Composer</span><PromptInput budgetTokens={1000} triggers={[{ char: ":", label: "", search: () => [{ id: "first", label: "First" }] }]} placeholder="Message" aria-label={attribute === "aria-label" ? "Composer" : undefined} aria-labelledby={attribute === "aria-labelledby" ? "composer-caption" : undefined} /></>);
    const input = host.querySelector("textarea")!;
    typePicker(input, ":");
    await act(async () => {});
    expectPicker(input, "Composer");
  });

  it("links a named mention list and drops the link when its filter becomes empty", () => {
    const { host } = mountPicker(<PromptInput budgetTokens={1000} mentions={[{ id: "alpha", name: "Alpha", kind: "person" }]} placeholder="Message" />);
    const input = host.querySelector("textarea")!;
    typePicker(input, "@");
    const list = expectPicker(input, "Mentions");
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toContain("Alpha");
    expect(list.querySelectorAll('[role="option"]')).toHaveLength(1);
    typePicker(input, "@missing");
    expect(input.hasAttribute("aria-controls")).toBe(false);
  });

  it("links mounted async results, including retained rows while a new query loads", async () => {
    let resolve: (items: Array<{ id: string; label: string }>) => void = () => {};
    const { host } = mountPicker(<PromptInput budgetTokens={1000} placeholder="Message" triggers={[{ char: ":", label: "Emoji", search: () => new Promise((done) => { resolve = done; }) }]} />);
    const input = host.querySelector("textarea")!;
    typePicker(input, ":");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    await act(async () => resolve([{ id: "wave", label: "Wave" }]));
    const list = expectPicker(input, "Emoji");
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toBe("Wave");
    expect(list.querySelectorAll('[role="option"]')).toHaveLength(1);
    typePicker(input, ":new");
    // The previous rows remain during the next request. Their references stay
    // valid until the rows actually disappear; loading does not hide them.
    expectPicker(input, "Emoji");
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toBe("Wave");
    await act(async () => resolve([]));
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it.each([false, true])("links the editor's named command list and keeps active options in the DOM, inline=%s", (inline) => {
    const { host } = mountPicker(<PromptInput budgetTokens={1000} commands={commands} placeholder="Message" pasteThreshold={inline ? 50 : undefined} />);
    const input = host.querySelector<HTMLElement>(inline ? '[contenteditable="true"]' : "textarea")!;
    expect(input.hasAttribute("aria-controls")).toBe(false);
    if (inline) act(() => { input.textContent = "/"; const range = document.createRange(); range.selectNodeContents(input); range.collapse(false); window.getSelection()!.removeAllRanges(); window.getSelection()!.addRange(range); input.dispatchEvent(new Event("input", { bubbles: true })); });
    else typePicker(input as HTMLTextAreaElement, "/");
    const list = expectPicker(input, "Commands");
    expect(document.getElementById(input.getAttribute("aria-activedescendant")!)?.textContent).toContain("/alpha");
    pickerKey(input, "ArrowDown");
    const second = document.getElementById(input.getAttribute("aria-activedescendant")!);
    expect(second?.textContent).toContain("/beta"); expect(scrolled).toContain(second);
    pickerKey(input, "Enter", true); expect(list.isConnected).toBe(true);
    pickerKey(input, "Escape");
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });

  it("removes relationships when filtering leaves no options", () => {
    const { host } = mountPicker(<PromptInput budgetTokens={1000} commands={commands} placeholder="Message" />);
    const input = host.querySelector("textarea")!;
    typePicker(input, "/"); expectPicker(input, "Commands");
    typePicker(input, "/missing");
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(input.hasAttribute("aria-controls")).toBe(false);
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
  });
});

it.each(["Autocomplete", "Select", "InputTag", "PromptInput"])("keeps two %s instances' list and option ids unique", (component) => {
  const one = () => component === "Autocomplete" ? <Autocomplete options={OPTIONS} placeholder="City" /> : component === "Select" ? <Select variant="listbox" list={OPTIONS} label="City" /> : component === "InputTag" ? <TagPicker /> : <PromptInput budgetTokens={1000} commands={commands} placeholder="Message" />;
  const { host } = mountPicker(<>{one()}{one()}</>);
  const controls = component === "Select" ? host.querySelectorAll<HTMLElement>('[data-react-fancy-select]') : host.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(component === "Autocomplete" ? "input" : "textarea");
  for (const control of controls) {
    if (component === "Select") click(control);
    else if (component === "Autocomplete") focus(control);
    else typePicker(control as HTMLTextAreaElement, "/");
    expectPicker(control, component === "Autocomplete" || component === "Select" ? "City" : component === "InputTag" ? "Pick a command" : "Commands");
    pickerKey(control, "ArrowDown");
  }
  const all = [...document.querySelectorAll('[role="listbox"], [role="option"]')].map((el) => el.id);
  expect(all.length).toBeGreaterThan(2);
  expect(new Set(all).size).toBe(all.length);
});
