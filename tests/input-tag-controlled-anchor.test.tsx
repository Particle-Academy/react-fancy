// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { act } from "react";
import { InputTag } from "../src/components/InputTag";
import { controlledAdapter } from "../src/components/InputTag/adapters";
import { disposals, mountPicker, pickerKey } from "./listbox-test-utils";
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { while (disposals.length) disposals.pop()!(); document.body.innerHTML = ""; });

it.each(["plain", "false", "true", "", "plaintext-only", "input", "textarea"])("controlled adapter binds only its actual editable anchor (%s)", (kind) => {
  const anchor = document.createElement(kind === "input" || kind === "textarea" ? kind : "div");
  if (kind !== "plain" && kind !== "input" && kind !== "textarea") anchor.setAttribute("contenteditable", kind);
  anchor.setAttribute("aria-controls", "original-list");
  anchor.setAttribute("aria-activedescendant", "original-option");
  anchor.setAttribute("aria-autocomplete", "both");
  // An editable descendant does not make the wrapper itself editable.
  if (kind === "plain") anchor.append(document.createElement("input"));
  document.body.append(anchor);
  const original = anchor.outerHTML;
  const adapter = controlledAdapter({ anchorRef: { current: anchor }, onReplaceRange: () => {} });
  const { render } = mountPicker(<InputTag adapter={adapter} triggers={{ "/": { items: ["Alpha"], insert: (item: string) => item } }} />);
  act(() => adapter.notify({ text: "/", caretIndex: 1 }));
  const list = document.querySelector('[role="listbox"]')!;
  expect(list).not.toBeNull();
  if (kind === "plain" || kind === "false") expect(anchor.outerHTML).toBe(original);
  else {
    expect(anchor.getAttribute("aria-controls")).toBe(list.id);
    expect(document.getElementById(anchor.getAttribute("aria-activedescendant")!)?.getAttribute("role")).toBe("option");
  }
  pickerKey(anchor, "Escape");
  expect(anchor.outerHTML).toBe(original);
  act(() => adapter.notify({ text: "/a", caretIndex: 2 }));
  render(<></>);
  expect(anchor.outerHTML).toBe(original);
});
