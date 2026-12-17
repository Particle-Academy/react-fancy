import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { COLORS, type Color } from "../src/utils/types";
import { PRIMITIVE_SCALES } from "../src/theme-tokens";

/**
 * Intent tones: color="danger" (and accent / info / success / warning).
 *
 * Each intent is the hue its primitive scale stands for, with every colour
 * class reading that scale's --fancy-p-* token. So with no theme set it paints
 * exactly what the hue paints, and a theme that sets the primitives repaints
 * every intent across the kit. Contrast is the hue's, already measured by the
 * per-colour contrast suites, which iterate COLORS and so include the intents.
 */

const INTENT_HUE: Record<string, string> = {
  accent: PRIMITIVE_SCALES.accent.hue,
  info: PRIMITIVE_SCALES.info.hue,
  success: PRIMITIVE_SCALES.success.hue,
  warning: PRIMITIVE_SCALES.warning.hue,
  danger: PRIMITIVE_SCALES.danger.hue,
};

/** Every colour map typed Record<Color, ...>, loaded as a module. */
async function colourMaps(): Promise<Array<[string, Record<Color, unknown>]>> {
  const root = path.resolve(__dirname, "../src/components");
  const files: string[] = [];
  (function walk(d: string) {
    for (const n of readdirSync(d)) {
      const p = path.join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n.endsWith(".colors.ts") && /Record<Color,/.test(readFileSync(p, "utf8"))) files.push(p);
    }
  })(root);
  const out: Array<[string, Record<Color, unknown>]> = [];
  for (const f of files) {
    const mod = (await import(f)) as Record<string, unknown>;
    for (const [name, value] of Object.entries(mod)) {
      if (value && typeof value === "object" && "rose" in (value as object)) {
        out.push([`${path.basename(f)}:${name}`, value as Record<Color, unknown>]);
      }
    }
  }
  return out;
}

/** Undo the token wrap: bg-[color:var(--fancy-p-danger-600,var(--color-red-600))] -> bg-red-600 */
function untokenise(s: string): string {
  return s.replace(/([a-z-]+)-\[color:var\(--fancy-p-[a-z]+-\d+,var\(--color-([a-z]+-\d+)\)\)\]/g, "$1-$2");
}

describe("intent tones", () => {
  it("are part of Color and COLORS", () => {
    for (const intent of Object.keys(INTENT_HUE)) expect(COLORS).toContain(intent);
  });

  it("every Record<Color> map was found (guard on the guard)", async () => {
    expect((await colourMaps()).length).toBeGreaterThanOrEqual(10);
  });

  it("each intent paints its hue, every colour read through that hue's primitive", async () => {
    const wrong: string[] = [];
    for (const [where, map] of await colourMaps()) {
      for (const [intent, hue] of Object.entries(INTENT_HUE)) {
        const a = JSON.stringify(map[intent as Color]);
        const b = JSON.stringify(map[hue as Color]);
        if (untokenise(a) !== b) wrong.push(`${where}.${intent} is not ${hue}`);
        const scale = Object.entries(PRIMITIVE_SCALES).find(([, v]) => v.hue === hue)![0];
        if (new RegExp(`-${hue}-\\d`).test(a.replace(/var\(--color-[a-z]+-\d+\)/g, ""))) {
          wrong.push(`${where}.${intent} still has a raw ${hue} class`);
        }
        if (a !== b && !a.includes(`--fancy-p-${scale}-`)) wrong.push(`${where}.${intent} reads no ${scale} token`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
