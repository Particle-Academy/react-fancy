// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import type { CSSProperties } from "react";

import { Badge } from "../src/components/Badge";
import { mount, unmountAll } from "./contrast-assert";
import { installRenderedCss, removeRenderedCss, resolveVars } from "./rendered-css";

/**
 * A Badge with no `color` is neutral interface colour and follows the theme.
 * `color="zinc"` is the host's choice and never moves. With nothing set the two
 * are the same badge.
 */

afterEach(() => {
  unmountAll();
  removeRenderedCss();
  document.body.innerHTML = "";
});

const PROPS = ["color", "background-color", "border-top-color"] as const;
type Props = { color?: "zinc"; variant: "solid" | "outline" | "soft" };

const render = (props: Props, dark = false, vars?: Record<string, string>) =>
  mount(
    <div className={dark ? "dark" : undefined} style={vars as CSSProperties}>
      <Badge dot {...props}>x</Badge>
    </div>,
  ).host.querySelector("[data-react-fancy-badge]")!;

async function paint(props: Props, dark: boolean, vars?: Record<string, string>) {
  const badge = render(props, dark, vars);
  await installRenderedCss();
  return [badge, badge.firstElementChild!].flatMap((el) => PROPS.map((p) => resolveVars(el, getComputedStyle(el).getPropertyValue(p))));
}

/** `bg-[color:var(--fancy-x,var(--color-zinc-100))]/30` with nothing set is `bg-zinc-100/30`. */
const unset = (el: Element) =>
  [...el.classList].map((c) => c.replace(/\[color:var\(--fancy-[a-z0-9-]+,var\(--color-(zinc-\d+)\)\)\]/, "$1")).sort();

const TOKENS = Object.fromEntries(
  ["surface-muted", "text-soft", "text-soft-dark", "p-neutral-300", "p-neutral-500", "p-neutral-600", "p-neutral-900"].map((t) => [`--fancy-${t}`, "rgb(1, 2, 3)"]),
);

describe.each(["solid", "outline", "soft"] as const)("Badge without a color: %s", (variant) => {
  // Read from the classes: jsdom cannot mix a var() with an opacity, so the soft
  // dark background would compare unequal when rendered.
  it("is the zinc badge with no token set, class for class", () => {
    const plain = render({ variant });
    const zinc = render({ variant, color: "zinc" });
    expect(plain.className).toContain("--fancy-");
    expect(unset(plain)).toEqual(unset(zinc));
    expect(unset(plain.firstElementChild!)).toEqual(unset(zinc.firstElementChild!));
  });

  it.each([false, true])("follows the theme, and an explicit zinc does not (dark: %s)", async (dark) => {
    expect(await paint({ variant }, dark, TOKENS)).not.toEqual(await paint({ variant }, dark));
    expect(await paint({ variant, color: "zinc" }, dark, TOKENS)).toEqual(await paint({ variant, color: "zinc" }, dark));
  });
});
