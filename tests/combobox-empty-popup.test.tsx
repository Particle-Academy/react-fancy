// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { act } from "react";
import { Autocomplete } from "../src/components/Autocomplete/Autocomplete";
import { Select } from "../src/components/inputs/Select/Select";
import { mount, unmountAll } from "./contrast-assert";

/**
 * A combobox that says it is expanded must name the popup it opened. With no
 * match (or while loading) the list is replaced by a message, and the field
 * said "expanded" with no `aria-controls`.
 */
afterEach(unmountAll);

/** Every combobox in the page that claims an open popup it does not name. */
const dangling = () =>
  [...document.querySelectorAll<HTMLElement>('[role="combobox"][aria-expanded="true"]')].filter((el) => {
    const id = el.getAttribute("aria-controls");
    return !id || !document.getElementById(id);
  });

function type(el: HTMLInputElement, text: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, text);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("a combobox names the popup it says is open", () => {
  it.each([
    ["options", { options: [{ value: "a", label: "Apple" }] }, "true"],
    ["no options", { options: [] }, "false"],
    ["loading", { options: [], loading: true }, "false"],
  ])("Autocomplete with %s", (_name, props, expanded) => {
    const { host } = mount(<Autocomplete aria-label="Fruit" {...props} />);
    const input = host.querySelector("input")!;
    act(() => input.focus());
    expect(document.querySelector(expanded === "true" ? '[role="listbox"]' : '[role="status"]')).not.toBeNull();
    expect(input.getAttribute("aria-expanded")).toBe(expanded);
    expect(dangling()).toEqual([]);
  });

  it("searchable Select, with matches and without", () => {
    const { host } = mount(<Select variant="listbox" searchable aria-label="Fruit" list={["Apple"]} />);
    act(() => host.querySelector("button")!.click());
    const search = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
    expect(search.getAttribute("aria-expanded")).toBe("true");
    expect(dangling()).toEqual([]);
    type(search, "zzz");
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(search.getAttribute("aria-expanded")).toBe("false");
    expect(host.querySelector("button")!.getAttribute("aria-expanded")).toBe("true");
    expect(dangling()).toEqual([]);
  });

  it("plain Select without any option", () => {
    const { host } = mount(<Select variant="listbox" aria-label="Fruit" list={[]} />);
    act(() => host.querySelector("button")!.click());
    expect(dangling()).toEqual([]);
  });
});
