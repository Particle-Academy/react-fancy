// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Autocomplete } from "../src/components/Autocomplete";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const options = [
  { value: "north", label: "North Harbour Road" },
  { value: "south", label: "South Harbour Road" },
];

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

const input = () => host.querySelector<HTMLInputElement>('[role="combobox"]')!;
const list = () => document.querySelector<HTMLElement>('[role="listbox"]');

function render(props: Partial<React.ComponentProps<typeof Autocomplete>> = {}) {
  act(() =>
    root.render(
      <>
        <Autocomplete options={options} {...props} />
        <button id="next">Next</button>
      </>,
    ),
  );
}

function type(text: string) {
  act(() => {
    input().focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input(), text);
    input().dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("Autocomplete: option label", () => {
  // jsdom does no layout; scripts/check-listbox-a11y.mjs reads the drawn text in a browser.
  it("does not lay the parts of a highlighted label out as columns", () => {
    render();
    type("harbour");
    for (const option of list()!.querySelectorAll('[role="option"]')) {
      expect(option.classList.contains("flex")).toBe(false);
      expect(option.textContent).toMatch(/^(North|South) Harbour Road$/);
    }
  });
});

describe("Autocomplete: leaving the field", () => {
  it("closes the list when focus moves to another control", () => {
    render();
    act(() => input().focus());
    expect(list()).not.toBeNull();
    act(() => host.querySelector<HTMLButtonElement>("#next")!.focus());
    expect(list()).toBeNull();
    expect(input().getAttribute("aria-expanded")).toBe("false");
  });

  it("closes the list when the field simply loses focus", () => {
    render();
    act(() => input().focus());
    act(() => input().blur());
    expect(list()).toBeNull();
  });

  it("stays open when only the window loses focus", () => {
    render();
    act(() => input().focus());
    // The browser blurs the field but keeps it as the active element.
    act(() => {
      input().dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    });
    expect(document.activeElement).toBe(input());
    expect(list()).not.toBeNull();
  });

  it("stays open when focus moves into the list, and closes when it leaves from there", () => {
    render();
    act(() => input().focus());
    const option = list()!.querySelector<HTMLElement>('[role="option"]')!;
    act(() => option.focus());
    expect(list()).not.toBeNull();
    act(() => host.querySelector<HTMLButtonElement>("#next")!.focus());
    expect(list()).toBeNull();
  });

  it("keeps the options out of the tab order", () => {
    render();
    act(() => input().focus());
    for (const option of list()!.querySelectorAll<HTMLElement>('[role="option"]')) expect(option.tabIndex).toBe(-1);
  });

  it("returns an inline field to its text", () => {
    render({ mode: "view", defaultValue: "north" });
    act(() => host.querySelector<HTMLElement>('[data-mode="view"]')!.click());
    expect(input()).not.toBeNull();
    expect(document.activeElement).toBe(input());
    act(() => host.querySelector<HTMLButtonElement>("#next")!.focus());
    expect(list()).toBeNull();
    expect(host.querySelector('[data-mode="view"]')?.textContent).toBe("North Harbour Road");
  });
});
