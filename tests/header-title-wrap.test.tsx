// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { act } from "react";
import { Modal } from "../src/components/Modal";
import { Drawer } from "../src/components/Drawer";
import { MobileMenu } from "../src/components/MobileMenu";
import { disposals, mountPicker } from "./listbox-test-utils";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { while (disposals.length) disposals.pop()!(); document.body.innerHTML = ""; });
it.each(["Modal", "Drawer", "MobileMenu"])("%s protects its close button while preserving consumer whitespace choices", (kind) => {
  const close = vi.fn();
  const title = <span style={{ whiteSpace: "nowrap" }}>{"Unbroken".repeat(50)}</span>;
  mountPicker(kind === "Modal" ? <Modal open onClose={close}><Modal.Header>{title}</Modal.Header></Modal>
    : kind === "Drawer" ? <Drawer open onClose={close}><Drawer.Header>{title}</Drawer.Header></Drawer>
      : <MobileMenu.Flyout open onClose={close} title={title} />);
  const heading = document.querySelector<HTMLElement>(kind === "Modal" ? "[data-react-fancy-modal-title]" : kind === "Drawer" ? "[data-react-fancy-drawer-title]" : "[data-react-fancy-mobile-menu-flyout] span")!;
  expect(heading.classList.contains("min-w-0")).toBe(true);
  expect(heading.classList.contains("break-words")).toBe(true);
  expect(heading.classList.contains("flex-1")).toBe(false);
  expect(heading.classList.contains("[overflow-wrap:anywhere]")).toBe(false);
  expect([...heading.classList].some((name) => name.includes("whitespace-"))).toBe(false);
  expect(heading.querySelector("span")?.style.whiteSpace).toBe("nowrap");
  expect(heading.parentElement!.classList.contains("gap-3")).toBe(true);
  const button = heading.parentElement!.querySelector("button")!;
  expect(button.classList.contains("shrink-0")).toBe(true);
  act(() => button.click()); expect(close).toHaveBeenCalledOnce();
});
