#!/usr/bin/env node
// Adds the intent tones (accent, info, success, warning, danger) to every
// colour-prop map typed Record<Color, ...> under src/components.
//
// An intent is the hue it stands for, with every colour class reading the
// matching tier-1 primitive token instead of the raw palette:
//
//   red:    "bg-red-600 text-white"
//   danger: "bg-[color:var(--fancy-p-danger-600,var(--color-red-600))] text-white"
//
// So color="danger" paints exactly what color="red" paints until a theme sets
// --fancy-p-danger-*, and then it follows the theme. Literal strings, because
// Tailwind only generates classes it can see in the source.
//
// Idempotent: the block between the markers is rebuilt on every run. Run it
// after any gen-*-colors script (npm run gen:colors runs them all).
const fs = require("fs");
const path = require("path");

const INTENTS = [
  ["accent", "violet"],
  ["info", "blue"],
  ["success", "emerald"],
  ["warning", "amber"],
  ["danger", "red"],
];
const SCALE = { violet: "accent", blue: "info", emerald: "success", amber: "warning", red: "danger" };
const PROPS = "bg|text|border(?:-[trblxy])?|ring(?:-offset)?|outline|divide|from|via|to|fill|stroke|shadow|accent|caret|decoration|placeholder";
const CLASS_RE = new RegExp(
  `(?<![\\w-])((?:[a-z0-9-]+:)*)(${PROPS})-(violet|blue|emerald|amber|red)-(50|[1-9]00|950)(\\/\\d{1,3})?(?![\\w-])`,
  "g",
);
const START = "  // intents:start (scripts/add-intent-colors.cjs)";
const END = "  // intents:end";

function tokenise(classes) {
  return classes.replace(CLASS_RE, (m, v, prop, hue, shade, op) =>
    `${v}${prop}-[color:var(--fancy-p-${SCALE[hue]}-${shade},var(--color-${hue}-${shade}))]${op || ""}`,
  );
}

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith(".colors.ts")) out.push(p);
  }
  return out;
}

let maps = 0;
for (const file of walk(path.join(__dirname, "..", "src", "components"))) {
  let src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  // drop any previous intent block
  src = src.replace(new RegExp(`\\n${START.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}[\\s\\S]*?${END}`, "g"), "");
  const out = src.replace(/(Record<Color,\s*\w+>\s*=\s*\{)([\s\S]*?)\n\};/g, (whole, head, body) => {
    const lines = [];
    for (const [intent, hue] of INTENTS) {
      const m = body.match(new RegExp(`\\b${hue}:\\s*("[^"]*"|'[^']*'|\\{[^}\n]*\\})`));
      if (!m) throw new Error(`${path.basename(file)}: no ${hue} entry to derive ${intent} from`);
      lines.push(`  ${intent}: ${tokenise(m[1])},`);
    }
    maps++;
    return `${head}${body}\n${START}\n${lines.join("\n")}\n${END}\n};`;
  });
  fs.writeFileSync(file, out);
}
console.log(`intent tones written into ${maps} colour maps`);
