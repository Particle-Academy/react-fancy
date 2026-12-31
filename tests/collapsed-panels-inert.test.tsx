// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import { renderToString } from "react-dom/server";
import { Accordion } from "../src/components/Accordion";
import { Menu } from "../src/components/Menu";
import { Sidebar } from "../src/components/Sidebar";
import { mount } from "./content-renderer-helpers";

/**
 * A closed panel stays mounted so it can animate and keep its fields' values.
 * It was only clipped, so Tab reached inputs nobody could see and screen
 * readers read the closed text.
 */

function expectConcealed(el: Element | null | undefined, concealed: boolean) {
  expect(el).toBeTruthy();
  expect(el!.hasAttribute("inert")).toBe(concealed);
  expect(el!.getAttribute("aria-hidden")).toBe(concealed ? "true" : null);
}

const panelOf = (root: ParentNode, value: string) =>
  root.querySelector(`[data-value="${value}"] [data-react-fancy-accordion-content]`);

function profile(props: Record<string, unknown> = {}) {
  return (
    <Accordion defaultOpen={["name"]} {...props}>
      <Accordion.Item value="name">
        <Accordion.Trigger data-testid="name-trigger">Name</Accordion.Trigger>
        <Accordion.Content>
          <input name="name" />
        </Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value="contact">
        <Accordion.Trigger>Contact</Accordion.Trigger>
        <Accordion.Content>
          <input name="email" required />
        </Accordion.Content>
      </Accordion.Item>
      <Accordion.Item value="billing">
        <Accordion.Trigger>Billing</Accordion.Trigger>
        <Accordion.Content>
          <input name="vat" required />
        </Accordion.Content>
      </Accordion.Item>
    </Accordion>
  );
}

describe("closed Accordion.Content", () => {
  it("is inert and hidden from screen readers, and comes back when opened", () => {
    const { host: container } = mount(profile());
    expectConcealed(panelOf(container, "name"), false);
    expectConcealed(panelOf(container, "contact"), true);

    act(() => container.querySelectorAll<HTMLElement>("[data-react-fancy-accordion-trigger]")[1].click());
    expectConcealed(panelOf(container, "name"), true);
    expectConcealed(panelOf(container, "contact"), false);
  });

  it("keeps its content mounted, so typed values survive closing", () => {
    const { host: container } = mount(profile());
    const input = container.querySelector<HTMLInputElement>('[name="name"]')!;
    input.value = "Ada";
    act(() => container.querySelector<HTMLElement>("[data-react-fancy-accordion-trigger]")!.click());
    expect(container.querySelector<HTMLInputElement>('[name="name"]')).toBe(input);
    expect(input.value).toBe("Ada");
  });

  it("is inert in the server's HTML too", () => {
    const root = document.createElement("div");
    root.innerHTML = renderToString(profile());
    expectConcealed(panelOf(root, "name"), false);
    expectConcealed(panelOf(root, "contact"), true);
  });

  it("opens for the form's first invalid field, which the browser cannot focus while it is closed", () => {
    const { host: container } = mount(<form>{profile()}<button id="save">Save</button></form>);
    act(() => container.querySelector<HTMLElement>("#save")!.click());
    expectConcealed(panelOf(container, "contact"), false);
    expectConcealed(panelOf(container, "billing"), true);
  });

  it("asks the app to open it when the accordion is controlled", () => {
    const onChange = vi.fn();
    const { host: container } = mount(<form>{profile({ defaultOpen: undefined, value: "name", onChange })}<button id="save">Save</button></form>);
    act(() => container.querySelector<HTMLElement>("#save")!.click());
    expect(onChange.mock.calls).toEqual([["contact"]]);
  });

  it("moves the focus to that field, which not every browser does by itself", async () => {
    const { host: container } = mount(<form>{profile()}<button id="save">Save</button></form>);
    act(() => container.querySelector<HTMLElement>("#save")!.click());
    await new Promise((done) => requestAnimationFrame(done));
    expect((document.activeElement as HTMLInputElement).name).toBe("email");
  });

  it("stays closed when the app only asks whether the form is valid", () => {
    const { host: container } = mount(<form>{profile()}<button id="save">Save</button></form>);
    act(() => void container.querySelector("form")!.checkValidity());
    expectConcealed(panelOf(container, "name"), false);
    expectConcealed(panelOf(container, "contact"), true);
  });

  it("does not close an open section whose own field is invalid", () => {
    const { host: container } = mount(<form>{profile({ defaultOpen: ["contact"] })}<button id="save">Save</button></form>);
    act(() => container.querySelector<HTMLElement>("#save")!.click());
    expectConcealed(panelOf(container, "contact"), false);
  });
});

describe("Accordion.Trigger", () => {
  it("passes data-* and aria-* to the button", () => {
    const { host: container } = mount(
      <Accordion>
        <Accordion.Item value="a">
          <Accordion.Trigger data-testid="profile-trigger" data-agent-id="profile" aria-label="Profile section" aria-describedby="hint">
            A
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion>,
    );
    const button = container.querySelector("button")!;
    expect(button.getAttribute("data-testid")).toBe("profile-trigger");
    expect(button.getAttribute("data-agent-id")).toBe("profile");
    expect(button.getAttribute("aria-label")).toBe("Profile section");
    expect(button.getAttribute("aria-describedby")).toBe("hint");
  });

  it("keeps its own handle and state whatever it is passed", () => {
    const { host: container } = mount(
      <Accordion>
        <Accordion.Item value="a">
          <Accordion.Trigger data-react-fancy-accordion-trigger="mine" aria-expanded>
            A
          </Accordion.Trigger>
        </Accordion.Item>
      </Accordion>,
    );
    const button = container.querySelector("button")!;
    expect(button.getAttribute("data-react-fancy-accordion-trigger")).toBe("");
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });
});

describe("closed submenus", () => {
  const cases = {
    "Sidebar.Submenu": (
      <Sidebar>
        <Sidebar.Submenu label="Reports">
          <Sidebar.Item href="/daily">Daily</Sidebar.Item>
        </Sidebar.Submenu>
      </Sidebar>
    ),
    "Menu.Submenu": (
      <Menu orientation="vertical">
        <Menu.Submenu label="Reports">
          <Menu.Item href="/daily">Daily</Menu.Item>
        </Menu.Submenu>
      </Menu>
    ),
  };

  it.each(Object.entries(cases))("%s is inert while closed, and its button says which it is", (_name, ui) => {
    const { host: container } = mount(ui);
    const button = container.querySelector("button")!;
    const panel = button.nextElementSibling;
    expectConcealed(panel, true);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    act(() => button.click());
    expectConcealed(panel, false);
    expect(button.getAttribute("aria-expanded")).toBe("true");
  });
});
