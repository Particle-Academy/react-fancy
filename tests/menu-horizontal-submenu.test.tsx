// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import { renderToString } from "react-dom/server";
import { Menu } from "../src/components/Menu";
import { mount } from "./content-renderer-helpers";

/**
 * Tynn #292: a horizontal submenu opened with CSS hover only, so nobody using a
 * keyboard, a touch screen or a screen reader could reach its items.
 */

const nav = (props: { onDaily?: () => void; defaultOpen?: boolean } = {}) => (
  <div>
    <Menu orientation="horizontal">
      <Menu.Submenu label="Reports" defaultOpen={props.defaultOpen}>
        <Menu.Item onClick={props.onDaily}>Daily</Menu.Item>
        <Menu.Submenu label="Older">
          <Menu.Item href="#2025">2025</Menu.Item>
        </Menu.Submenu>
      </Menu.Submenu>
      <Menu.Item href="#next">Next</Menu.Item>
    </Menu>
    <p>elsewhere</p>
  </div>
);

function setup(props?: Parameters<typeof nav>[0]) {
  const { host } = mount(nav(props));
  const button = host.querySelector("button")!;
  const panel = document.getElementById(button.getAttribute("aria-controls") ?? "");
  const isOpen = () => {
    const shown = !!panel?.className.split(" ").includes("visible");
    expect(button.getAttribute("aria-expanded")).toBe(String(shown));
    return shown;
  };
  const byText = (text: string) =>
    [...host.querySelectorAll<HTMLElement>("button, a")].find((el) => el.textContent === text)!;
  return { host, button, panel, isOpen, byText };
}

describe("horizontal Menu.Submenu", () => {
  it("opens and closes from its button, which Enter and Space click", () => {
    const { button, panel, isOpen } = setup();
    expect(panel).toBeTruthy();
    expect(isOpen()).toBe(false);
    act(() => button.click());
    expect(isOpen()).toBe(true);
    act(() => button.click());
    expect(isOpen()).toBe(false);
  });

  it("still opens on hover while closed", () => {
    expect(setup().panel!.className).toContain("group-hover:visible");
  });

  it("closes on Escape and puts the focus back on its button", () => {
    const { button, isOpen, byText } = setup();
    act(() => button.click());
    act(() => byText("Daily").focus());
    act(() => void document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("closes when the focus moves on, and not when it moves inside", () => {
    const { button, isOpen, byText } = setup();
    act(() => { button.focus(); button.click(); });
    act(() => byText("Daily").focus());
    expect(isOpen()).toBe(true);
    act(() => byText("Next").focus());
    expect(isOpen()).toBe(false);
  });

  it("closes on a press outside", () => {
    const { host, button, isOpen } = setup();
    act(() => button.click());
    act(() => {
      for (const type of ["pointerdown", "mousedown", "click"])
        host.querySelector("p")!.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    });
    expect(isOpen()).toBe(false);
  });

  it("closes when an item is chosen, and not when a submenu inside is opened", () => {
    const onDaily = vi.fn();
    const { button, isOpen, byText } = setup({ onDaily });
    act(() => button.click());
    act(() => byText("Older").click());
    expect(isOpen()).toBe(true);
    act(() => { byText("Daily").focus(); byText("Daily").click(); });
    expect(onDaily).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it("starts closed whatever defaultOpen says, as before: that is for vertical menus", () => {
    expect(setup({ defaultOpen: true }).isOpen()).toBe(false);
    expect(renderToString(nav({ defaultOpen: true }))).not.toContain('aria-expanded="true"');
  });
});
