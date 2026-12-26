// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import type { CSSProperties, ReactElement } from "react";

import { ActivityLight } from "../src/components/ActivityLight";
import { Avatar } from "../src/components/Avatar";
import { Badge } from "../src/components/Badge";
import { Button } from "../src/components/Button";
import { Carousel } from "../src/components/Carousel";
import { FileBrowser } from "../src/components/FileBrowser";
import { PromptInput } from "../src/components/PromptInput";
import { Toast } from "../src/components/Toast";
import { TreeNav } from "../src/components/TreeNav";
import { mount, unmountAll } from "./contrast-assert";
import { installRenderedCss, removeRenderedCss, resolveVars } from "./rendered-css";

/**
 * Interface colours that were still literal after the 6.33.0 sweep: the folder
 * and plain-file icons, the online dot, the carousel's completed step, the
 * "recent" activity light, PromptInput's budget meter and Stop button, and the
 * toast stack's "+N" badge.
 *
 * Each is measured as the page resolves it: with nothing set it equals the
 * colour written here from the released source (a hex, or the old utility
 * rendered in the same stylesheet), in light and dark; with the token set it is
 * the token. File-type marks are data and must NOT move.
 */

afterEach(() => {
  unmountAll();
  removeRenderedCss();
  document.body.innerHTML = "";
});

type Vars = Record<`--fancy-${string}`, string>;

function place(el: ReactElement, dark: boolean, vars?: Vars): HTMLElement {
  return mount(
    <div className={dark ? "dark" : undefined} style={vars as CSSProperties}>
      {el}
    </div>,
  ).host;
}

const pick = (host: HTMLElement, selector: string): HTMLElement => {
  const el = host.querySelector<HTMLElement>(selector);
  if (!el) throw new Error(`nothing matches ${selector}`);
  return el;
};
const css = (el: Element, prop: "color" | "background-color") =>
  resolveVars(el, getComputedStyle(el).getPropertyValue(prop));

/* ── SVG icons and inline styles: hex in, hex out ───────────────────────── */

const tree = (
  <TreeNav
    nodes={[
      { id: "closed", label: "closed", type: "folder", children: [] },
      { id: "open", label: "open", type: "folder", children: [{ id: "plain", label: "LICENSE", type: "file", ext: "unknown" }] },
      { id: "code", label: "a.ts", type: "file", ext: "ts" },
    ]}
    defaultExpandedIds={["open"]}
  />
);
const files = (
  <FileBrowser
    snapshot={[
      { path: "/closed", name: "closed", kind: "dir", children: [{ path: "/closed/y.ts", name: "y.ts", kind: "file" }] },
      { path: "/open", name: "open", kind: "dir", children: [{ path: "/open/x.unknown", name: "x.unknown", kind: "file" }] },
      { path: "/a.ts", name: "a.ts", kind: "file" },
    ]}
    defaultExpandedPaths={["/open"]}
  />
);

/** Every colour the file and folder icons paint, resolved, without repeats. */
function iconColours(host: HTMLElement) {
  const of = (attr: "fill" | "stroke") =>
    [...host.querySelectorAll(`svg[viewBox="0 0 16 16"] path[${attr}]`)].map((p) => resolveVars(p, p.getAttribute(attr)!));
  return { folder: [...new Set(of("fill"))], file: [...new Set(of("stroke"))].sort(), folderPaths: of("fill").length };
}

describe.each([
  ["TreeNav", tree],
  ["FileBrowser", files],
])("%s icons", (_name, el) => {
  it.each([false, true])("no token: the released colours (dark: %s)", (dark) => {
    const got = iconColours(place(el, dark));
    // One path for the closed folder, two for the open one.
    expect(got).toEqual({ folder: ["#fbbf24"], file: ["#3178c6", "#71717a"], folderPaths: 3 });
  });

  it("a token repaints the folder and the plain file, never a file type's mark", () => {
    const got = iconColours(place(el, false, { "--fancy-p-warning-400": "#111111", "--fancy-p-neutral-500": "#222222" }));
    expect(got).toMatchObject({ folder: ["#111111"], file: ["#222222", "#3178c6"] });
  });
});

describe("PromptInput budget meter", () => {
  const cases = [
    { level: "ok", token: "--fancy-p-success-500", released: "#10b981", props: { usedTokens: 10 } },
    { level: "caution", token: "--fancy-p-warning-500", released: "#f59e0b", props: { usedTokens: 70 } },
    { level: "warn", token: "--fancy-p-danger-500", released: "#ef4444", props: { usedTokens: 90 } },
    { level: "muted", token: "--fancy-p-neutral-400", released: "#a1a1aa", props: { usedTokens: 80, meter: "near-limit" } },
  ] as const;

  /** The bar's fill and the count's text, resolved. */
  function meter(props: object, dark: boolean, vars?: Vars) {
    const host = place(<PromptInput budgetTokens={100} onSubmit={() => {}} {...props} />, dark, vars);
    const root = pick(host, "[data-react-fancy-prompt-input-meter]");
    const bar = pick(root, "[style*='background-color']");
    const text = pick(root, "span");
    return {
      level: root.dataset.level,
      bar: asHex(resolveVars(bar, bar.style.backgroundColor)),
      text: asHex(resolveVars(text, text.style.color)),
    };
  }

  /** jsdom rewrites a plain inline hex as rgb(); a var() keeps its fallback as written. */
  function asHex(value: string): string {
    if (!value.startsWith("rgb(")) return value;
    return `#${value.match(/[0-9]+/g)!.map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`;
  }

  it.each(cases)("$level, no token: the released colour in light and dark", ({ level, released, props }) => {
    for (const dark of [false, true]) expect(meter(props, dark)).toEqual({ level, bar: released, text: released });
  });

  it.each(cases)("$level: a token changes it", ({ level, token, props }) => {
    expect(meter(props, false, { [token]: "#123456" } as Vars)).toEqual({ level, bar: "#123456", text: "#123456" });
  });
});

/* ── Classes: compared with the released utilities in the same stylesheet ── */

interface ClassCase {
  name: string;
  el: ReactElement;
  selector: string;
  /** An element painted exactly as the released component painted it. */
  released: ReactElement;
  props: ReadonlyArray<"color" | "background-color">;
  light: Vars;
  dark: Vars;
}

const span = (className: string) => <span data-released="" className={className} />;
const steps = (
  <Carousel variant="wizard" defaultIndex={1}>
    <Carousel.Panels>
      <Carousel.Slide name="One">1</Carousel.Slide>
      <Carousel.Slide name="Two">2</Carousel.Slide>
    </Carousel.Panels>
    <Carousel.Steps />
  </Carousel>
);

const CLASS_CASES: ClassCase[] = [
  {
    name: "Avatar online dot",
    el: <Avatar fallback="A" status="online" />,
    selector: "[data-react-fancy-avatar] > span:last-child",
    released: span("bg-green-500"),
    props: ["background-color"],
    light: { "--fancy-p-success-500": "#111111" },
    dark: { "--fancy-p-success-500": "#111111" },
  },
  {
    name: "ActivityLight recent",
    el: <ActivityLight level="recent" label="x" />,
    selector: "[data-react-fancy-activity-light]",
    released: span("text-sky-500 dark:text-sky-400"),
    props: ["color"],
    light: { "--fancy-p-info-500": "#111111" },
    dark: { "--fancy-p-info-400": "#111111" },
  },
  {
    name: "Carousel completed label",
    el: steps,
    selector: "[data-react-fancy-carousel-steps] button",
    released: span("text-green-600 dark:text-green-400"),
    props: ["color"],
    light: { "--fancy-p-success-600": "#111111" },
    dark: { "--fancy-p-success-400": "#111111" },
  },
  {
    name: "Carousel completed marker",
    el: steps,
    selector: "[data-react-fancy-carousel-steps] button > span",
    released: span("bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300"),
    props: ["background-color", "color"],
    light: { "--fancy-p-success-100": "#111111", "--fancy-p-success-700": "#111111" },
    dark: { "--fancy-p-success-900": "#111111", "--fancy-p-success-300": "#111111" },
  },
  {
    name: "PromptInput Stop",
    el: <PromptInput budgetTokens={100} onSubmit={() => {}} running onStop={() => {}} />,
    selector: "button[data-react-fancy-prompt-input-stop]",
    released: <Button data-released="" color="zinc" size="sm" />,
    props: ["background-color"],
    light: { "--fancy-p-neutral-500": "#111111", "--fancy-p-neutral-600": "#222222" },
    dark: { "--fancy-p-neutral-600": "#111111", "--fancy-p-neutral-500": "#222222" },
  },
  {
    name: 'ToastStack "+N" badge',
    el: (
      <Toast.Stack
        items={["1", "2", "3", "4"].map((id) => ({ id }))}
        position="inline"
        depth={1}
        renderItem={(item) => <span>{item.id}</span>}
      />
    ),
    selector: "[data-react-fancy-toast-stack-more]",
    released: (
      <Badge data-released="" size="sm" color="zinc" className="dark:bg-zinc-800 dark:text-zinc-100" />
    ),
    props: ["background-color", "color"],
    light: { "--fancy-surface-muted": "#111111", "--fancy-text-soft": "#111111" },
    dark: { "--fancy-surface-muted-dark": "#111111", "--fancy-text-dark": "#111111" },
  },
];

const read = (el: Element, props: ClassCase["props"]) => props.map((p) => css(el, p));

describe.each(CLASS_CASES)("$name", ({ el, selector, released, props, light, dark }) => {
  it.each([false, true])("no token: identical to the released classes (dark: %s)", async (isDark) => {
    const now = pick(place(el, isDark), selector);
    const before = pick(place(released, isDark), "[data-released]");
    await installRenderedCss();
    const expected = read(before, props);
    // The reference really is painted; two unstyled elements would also be equal.
    for (const value of expected) expect(value).toMatch(/oklch|#[0-9a-f]{3}|rgb\(/);
    expect(read(now, props)).toEqual(expected);
  });

  it("a token changes it, in each mode", async () => {
    const inLight = pick(place(el, false, light), selector);
    const inDark = pick(place(el, true, dark), selector);
    await installRenderedCss();
    expect(new Set(read(inLight, props))).toEqual(new Set(["#111111"]));
    expect(new Set(read(inDark, props))).toEqual(new Set(["#111111"]));
  });
});

describe("PromptInput Stop, hover and border", () => {
  const stop = <PromptInput budgetTokens={100} onSubmit={() => {}} running onStop={() => {}} />;
  const selector = "button[data-react-fancy-prompt-input-stop]";

  it("no token: identical to the released classes; a token changes it", async () => {
    const now = [false, true].map((d) => pick(place(stop, d), selector));
    const before = [false, true].map((d) => pick(place(<Button data-released="" color="zinc" size="sm" />, d), "[data-released]"));
    const themed = [
      pick(place(stop, false, { "--fancy-p-neutral-600": "#111111" }), selector),
      pick(place(stop, true, { "--fancy-p-neutral-500": "#111111" }), selector),
    ];
    for (const el of [...now, ...before, ...themed]) el.setAttribute("data-force-hover", "");
    await installRenderedCss({ forceHover: true });
    expect(now.map((el) => css(el, "background-color"))).toEqual(before.map((el) => css(el, "background-color")));
    expect(themed.map((el) => css(el, "background-color"))).toEqual(["#111111", "#111111"]);
  });

  // jsdom does not resolve var() inside `border-color`, so the rest is compared by class.
  it("every class is the released one, its colour wrapped in the matching token", () => {
    const now = pick(place(stop, false), selector).className;
    const before = pick(place(<Button data-released="" color="zinc" size="sm" />, false), "[data-released]").className;
    const unwrapped = now.replace(
      /\[color:var\(--fancy-p-neutral-(\d+),var\(--color-zinc-(\d+)\)\)\]/g,
      (whole, step, fallback) => (step === fallback ? `zinc-${step}` : whole),
    );
    const sorted = (classes: string) => classes.split(" ").filter((c) => c !== "shrink-0").sort();
    expect(sorted(unwrapped)).toEqual(sorted(before));
    expect(now).toContain("dark:border-[color:var(--fancy-p-neutral-500,");
  });
});
