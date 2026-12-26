import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { compile } from "tailwindcss";
import { PRIMITIVE_SCALES, PRIMITIVE_SHADES, primitiveVariable } from "../src/theme-tokens";

/**
 * Tier-1 primitive tokens: `--fancy-p-<scale>-<shade>`.
 *
 * A palette class the semantic roles do not cover reads a primitive instead
 * of the raw palette, with the raw palette colour as its fallback:
 *
 *   text-zinc-200
 *   text-[color:var(--fancy-p-neutral-200,var(--color-zinc-200))]
 *
 * What this pins:
 *  - every primitive in the source names a known scale and step, and its
 *    fallback is THAT scale's hue at THAT step (neutral-200 can never fall back
 *    to zinc-300, or setting nothing would change a colour);
 *  - Tailwind generates every one of those classes;
 *  - the generated rule is the old utility's rule with the colour wrapped in
 *    the token, so with nothing set the computed value is identical.
 */

const require = createRequire(import.meta.url);

const ENTRY = [
  "@layer theme, base, components, utilities;",
  '@import "tailwindcss/theme.css" layer(theme);',
  '@import "tailwindcss/utilities.css" layer(utilities);',
].join("\n");

async function compileFor(candidates: string[]): Promise<string> {
  const { build } = await compile(ENTRY, {
    base: process.cwd(),
    loadStylesheet: async (id: string, base: string) => {
      const resolved = id.startsWith("tailwindcss")
        ? require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id)
        : path.resolve(base, id);
      return { path: resolved, base: path.dirname(resolved), content: await readFile(resolved, "utf8") };
    },
  });
  return build(candidates);
}

function toSelector(className: string): string {
  return `.${className.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`)}`;
}

/**
 * The body of the first rule whose selector names `className`.
 *
 * Tailwind 4.3.1 nests a child-combinator utility (`.divide-x { :where(& > …) {
 * … } }`); 4.3.5 flattens it to `:where(.divide-x > …) { … }`. Matching only
 * `.cls {` found neither rule under 4.3.5, so CI (which resolves the newest
 * Tailwind) failed while the local 4.3.1 tree passed. This finds the class
 * anywhere in a selector, bounded so `.x-1` never matches `.x-10`.
 */
function ruleBody(css: string, className: string): string | undefined {
  const sel = toSelector(className);
  for (let at = css.indexOf(sel); at >= 0; at = css.indexOf(sel, at + 1)) {
    const next = css[at + sel.length] ?? "";
    if (/[A-Za-z0-9_\\-]/.test(next)) continue;
    const open = css.indexOf("{", at);
    if (open < 0) return undefined;
    return css.slice(open + 1, css.indexOf("}", open)).trim();
  }
  return undefined;
}

const SRC = path.resolve(__dirname, "../src/components");

function sourceFiles(): string[] {
  const out: string[] = [];
  (function walk(d: string) {
    for (const n of readdirSync(d)) {
      const p = path.join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(ts|tsx)$/.test(n) && !/\.test\./.test(n)) out.push(p);
    }
  })(SRC);
  return out;
}

const PRIMITIVE_CLASS =
  /([a-z-]+)-\[color:var\(--fancy-p-([a-z]+)-(\d+),var\(--color-([a-z]+)-(\d+)\)\)\](\/\d+)?/g;

/**
 * State colours drawn in a hue next to their scale's own. The state decides the
 * scale; the fallback stays the hue painted before, so nothing set still means
 * nothing changed. `<scale>-<step> <- <hue>`: where it is used. A stale entry fails.
 */
const OFF_HUE: Record<string, string> = {
  "success-500 <- green": "Avatar: online",
  "success-100 <- green": "CarouselSteps: completed marker",
  "success-300 <- green": "CarouselSteps: completed marker",
  "success-400 <- green": "CarouselSteps: completed label",
  "success-600 <- green": "CarouselSteps: completed label",
  "success-700 <- green": "CarouselSteps: completed marker",
  "success-900 <- green": "CarouselSteps: completed marker",
  "info-400 <- sky": "ActivityLight: recent",
  "info-500 <- sky": "ActivityLight: recent",
};
const offHueKey = (u: Use) => `${u.scale}-${u.shade} <- ${u.hue}`;

interface Use {
  cls: string;
  prop: string;
  scale: string;
  shade: number;
  hue: string;
  fallbackShade: number;
  opacity?: string;
}

function uses(): Use[] {
  const seen = new Map<string, Use>();
  for (const f of sourceFiles()) {
    for (const m of readFileSync(f, "utf8").matchAll(PRIMITIVE_CLASS)) {
      seen.set(m[0], {
        cls: m[0],
        prop: m[1],
        scale: m[2],
        shade: Number(m[3]),
        hue: m[4],
        fallbackShade: Number(m[5]),
        opacity: m[6],
      });
    }
  }
  return [...seen.values()];
}

describe("PRIMITIVE_SCALES — the table", () => {
  it("has the six scales of the token plan, each on a distinct Tailwind hue", () => {
    expect(Object.keys(PRIMITIVE_SCALES).sort()).toEqual(["accent", "danger", "info", "neutral", "success", "warning"]);
    const hues = Object.values(PRIMITIVE_SCALES).map((s) => s.hue);
    expect(new Set(hues).size).toBe(hues.length);
  });

  it("names variables --fancy-p-<scale>-<shade>", () => {
    expect(primitiveVariable("neutral", 200)).toBe("--fancy-p-neutral-200");
    expect(PRIMITIVE_SHADES).toContain(950);
  });
});

describe("primitive token classes in the components", () => {
  it("exist (guard on the guard)", () => {
    expect(uses().length).toBeGreaterThan(100);
  });

  it("each names a known scale and step, and falls back to that scale's hue at that step", () => {
    const wrong: string[] = [];
    for (const u of uses()) {
      const scale = PRIMITIVE_SCALES[u.scale as keyof typeof PRIMITIVE_SCALES];
      if (!scale) wrong.push(`${u.cls}: unknown scale ${u.scale}`);
      else if (scale.hue !== u.hue && !(offHueKey(u) in OFF_HUE)) wrong.push(`${u.cls}: ${u.scale} is ${scale.hue}, fallback is ${u.hue}`);
      if (!(PRIMITIVE_SHADES as readonly number[]).includes(u.shade)) wrong.push(`${u.cls}: unknown step ${u.shade}`);
      if (u.shade !== u.fallbackShade) wrong.push(`${u.cls}: step ${u.shade} falls back to ${u.fallbackShade}`);
    }
    expect(wrong).toEqual([]);
  });

  it("every off-hue entry is still used", () => {
    const used = new Set(uses().map(offHueKey));
    expect(Object.keys(OFF_HUE).filter((k) => !used.has(k))).toEqual([]);
  });

  it("each is a class Tailwind generates", async () => {
    const classes = uses().map((u) => u.cls);
    const css = await compileFor(classes);
    expect(classes.filter((c) => !css.includes(toSelector(c)))).toEqual([]);
  });

  it("with nothing set, each renders the old utility's rule, the colour wrapped in its token", async () => {
    const pairs = uses()
      .filter((u) => !u.opacity)
      .map((u) => [`${u.prop}-${u.hue}-${u.shade}`, u.cls, `--fancy-p-${u.scale}-${u.shade}`, `--color-${u.hue}-${u.shade}`] as const);
    expect(pairs.length).toBeGreaterThan(50);
    const css = await compileFor(pairs.flatMap(([old, cls]) => [old, cls]));
    const wrong: string[] = [];
    for (const [old, cls, token, colour] of pairs) {
      const before = ruleBody(css, old);
      const after = ruleBody(css, cls);
      if (!before || !after) {
        wrong.push(`${cls}: no rule (${before ? "new" : "old"} missing)`);
        continue;
      }
      const expected = before.split(`var(${colour})`).join(`var(${token},var(${colour}))`);
      if (after !== expected) wrong.push(`${cls}:\n  old ${before}\n  new ${after}`);
    }
    expect(wrong).toEqual([]);
  });
});
