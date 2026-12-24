/**
 * The default sanitiser for places with no `DOMParser`: server rendering.
 *
 * It never decides that a piece of the input is harmless and copies it. It
 * reads the input as tokens and writes new markup, and what makes the result
 * safe does not depend on reading it exactly as a browser would:
 *
 * - every `<` in the output starts a tag (or a plain comment) written here;
 * - every such tag has been through the attribute rules, and its attribute
 *   values cannot contain `<`, `>` or `"`.
 *
 * So wherever a browser finds a tag in the output, it is one of these.
 */

export interface StringSanitizerRules {
  /** Tags removed with their content, lower case. */
  removedTags: ReadonlySet<string>;
  /** Attributes holding a URL, lower case. */
  urlAttributes: ReadonlySet<string>;
  /** The URL to keep, or `undefined` to drop the attribute. */
  safeUrl: (url: string) => string | undefined;
  /** An SVG animation of this attribute is removed. */
  unsafeAnimation: (attributeName: string) => boolean;
}

const VOID = new Set([
  "area", "base", "br", "col", "embed", "frame", "hr", "img", "input", "link", "meta", "source", "track", "wbr",
]);

/** Their content is text, so it ends at the first matching end tag. */
const RAW_TEXT = new Set(["script", "style", "iframe", "title", "noscript", "noembed", "noframes", "xmp", "textarea"]);

/** An end tag for one of these leaves the others above it open. */
const FORMATTING = new Set([
  "a", "b", "big", "code", "em", "font", "i", "nobr", "s", "small", "strike", "strong", "tt", "u",
]);

/** A browser closes these by itself; an extra `</p>` would add an empty paragraph. */
const IMPLIED_END = new Set([
  "p", "li", "dd", "dt", "option", "optgroup", "rb", "rp", "rt", "rtc", "tr", "td", "th", "tbody", "thead", "tfoot",
  "colgroup", "caption",
]);

const TABLE_PARTS = new Set(["td", "th", "tr", "tbody", "thead", "tfoot", "caption", "colgroup"]);

/** Browsers stop nesting at about this depth too. Bounds the work per end tag. */
const MAX_DEPTH = 512;

const TAG_NAME = /^[a-z][a-z0-9:._-]*$/i;
const ATTRIBUTE_NAME = /^[a-z_:@][a-z0-9_:.@-]*$/i;

function isSpace(c: string | undefined): boolean {
  return c === " " || c === "\n" || c === "\t" || c === "\r" || c === "\f";
}

function isLetter(c: string | undefined): boolean {
  return c !== undefined && ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z"));
}

/**
 * Decode what could change how a URL is judged. A scheme needs a colon, and a
 * colon can only be written literally, as a number, or as `&colon;`, so other
 * named references cannot turn a relative URL into one with a scheme.
 */
function decodeForUrl(value: string): string {
  return value.replace(/&(?:#x([0-9a-f]+);?|#([0-9]+);?|(colon|tab|newline|amp|sol|num);)/gi, (whole, hex, dec, name) => {
    if (name) {
      const key = String(name).toLowerCase();
      return { colon: ":", tab: "\t", newline: "\n", amp: "&", sol: "/", num: "#" }[key] ?? whole;
    }
    const code = hex ? parseInt(hex, 16) : parseInt(dec, 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "\ufffd";
  });
}

/** A source attribute value (character references intact) as a double-quoted one. */
function quote(value: string): string {
  return `"${value.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}"`;
}

interface Tag {
  name: string;
  attributes: [name: string, value: string | null][];
  /** Index just past the tag's `>`. */
  end: number;
}

/** The start tag at `at` (its `<`), or null when the input ends inside it. */
function readStartTag(src: string, at: number): Tag | null {
  const n = src.length;
  let i = at + 1;
  while (i < n && !isSpace(src[i]) && src[i] !== "/" && src[i] !== ">") i++;
  const tag: Tag = { name: src.slice(at + 1, i), attributes: [], end: n };

  while (i < n) {
    while (i < n && (isSpace(src[i]) || src[i] === "/")) i++;
    if (i >= n) return null;
    if (src[i] === ">") {
      tag.end = i + 1;
      return tag;
    }
    const nameStart = i;
    i++; // a leading "=" belongs to the name
    while (i < n && !isSpace(src[i]) && src[i] !== "/" && src[i] !== ">" && src[i] !== "=") i++;
    const name = src.slice(nameStart, i);
    while (i < n && isSpace(src[i])) i++;
    if (src[i] !== "=") {
      tag.attributes.push([name, null]);
      continue;
    }
    i++;
    while (i < n && isSpace(src[i])) i++;
    const q = src[i];
    if (q === '"' || q === "'") {
      const close = src.indexOf(q, i + 1);
      if (close < 0) return null;
      tag.attributes.push([name, src.slice(i + 1, close)]);
      i = close + 1;
    } else {
      const valueStart = i;
      while (i < n && !isSpace(src[i]) && src[i] !== ">") i++;
      tag.attributes.push([name, src.slice(valueStart, i)]);
    }
  }
  return null;
}

/** Where the content of a raw-text element ends: the index of its `</name`, or -1. */
function rawTextEnd(lower: string, from: number, name: string): number {
  let at = from;
  for (;;) {
    at = lower.indexOf(`</${name}`, at);
    if (at < 0) return -1;
    const after = lower[at + 2 + name.length];
    if (after === ">" || after === "/" || isSpace(after)) return at;
    at += 2;
  }
}

function writeStartTag(tag: Tag, rules: StringSanitizerRules): string {
  let out = `<${tag.name}`;
  const seen = new Set<string>();
  for (const [name, value] of tag.attributes) {
    const lower = name.toLowerCase();
    if (seen.has(lower)) continue; // a browser keeps the first
    seen.add(lower);
    if (!ATTRIBUTE_NAME.test(name) || lower.startsWith("on") || lower === "srcdoc") continue;
    if (rules.urlAttributes.has(lower) && rules.safeUrl(decodeForUrl(value ?? "")) === undefined) continue;
    out += value === null ? ` ${name}` : ` ${name}=${quote(rules.urlAttributes.has(lower) ? value.trim() : value)}`;
  }
  return out + ">";
}

function isUnsafeAnimation(tag: Tag, lower: string, rules: StringSanitizerRules): boolean {
  if (lower !== "animate" && lower !== "set") return false;
  const target = tag.attributes.find(([name]) => name.toLowerCase() === "attributename")?.[1] ?? "";
  // A character reference in an attribute's name has no honest use.
  return target.includes("&") || rules.unsafeAnimation(target);
}

/** Tags written and not yet closed. Keeps content from closing the element it is put in. */
class OpenTags {
  private stack: string[] = [];
  private counts = new Map<string, number>();

  get full(): boolean {
    return this.stack.length >= MAX_DEPTH;
  }

  open(name: string): void {
    this.stack.push(name);
    this.counts.set(name, (this.counts.get(name) ?? 0) + 1);
  }

  private removeAt(index: number): void {
    const [name] = this.stack.splice(index, 1);
    this.counts.set(name!, this.counts.get(name!)! - 1);
  }

  /** Whether an end tag for `name` closes something; if so it is now closed. */
  close(name: string): boolean {
    if (!this.counts.get(name)) return false;
    let k = this.stack.length - 1;
    while (this.stack[k] !== name) {
      // An end tag inside a table or a cell cannot close what is around it.
      const boundary = this.stack[k]!;
      if (boundary === "table" || (!TABLE_PARTS.has(name) && name !== "table" && /^(?:td|th|caption)$/.test(boundary))) {
        return false;
      }
      k--;
    }
    if (!FORMATTING.has(name)) {
      for (let above = this.stack.length - 1; above > k; above--) {
        if (!FORMATTING.has(this.stack[above]!)) this.removeAt(above);
      }
    }
    this.removeAt(k);
    return true;
  }

  closeAll(): string {
    let out = "";
    for (let k = this.stack.length - 1; k >= 0; k--) {
      if (!IMPLIED_END.has(this.stack[k]!)) out += `</${this.stack[k]}>`;
    }
    return out;
  }
}

/** Sanitise `html` with the default blocklist, without a DOM. */
export function sanitizeHtmlString(html: string, rules: StringSanitizerRules): string {
  const src = html.split("\u0000").join("");
  // Same length as `src`: only ASCII letters change.
  const lowerSrc = src.replace(/[A-Z]+/g, (s) => s.toLowerCase());
  const open = new OpenTags();
  const n = src.length;
  let out = "";
  let i = 0;
  // Inside a removed element that can hold elements (form, object, template).
  let removing: { name: string; depth: number } | null = null;

  const write = (s: string) => {
    if (!removing) out += s;
  };

  while (i < n) {
    const lt = src.indexOf("<", i);
    if (lt < 0) {
      write(src.slice(i));
      break;
    }
    if (lt > i) write(src.slice(i, lt));
    const next = src[lt + 1];

    if (next === "!" || next === "?" || (next === "/" && !isLetter(src[lt + 2]))) {
      if (next === "/" && lt + 2 >= n) {
        write("&lt;/");
        break;
      }
      if (src.startsWith("<!--", lt)) {
        const end = src.indexOf("-->", lt + 4);
        const text = end < 0 ? "" : src.slice(lt + 4, end);
        // Written only when nothing about it is special; otherwise read as a
        // browser might, up to the first ">", so nothing after it is lost.
        if (end >= 0 && /^[^<>&"!-]*$/.test(text)) {
          write(`<!--${text}-->`);
          i = end + 3;
          continue;
        }
        if (end >= 0 && !text.startsWith(">") && !text.startsWith("->") && !text.includes("--!>")) {
          i = end + 3;
          continue;
        }
      }
      const gt = src.indexOf(">", lt);
      i = gt < 0 ? n : gt + 1;
      continue;
    }

    if (next === "/") {
      let e = lt + 2;
      while (e < n && !isSpace(src[e]) && src[e] !== "/" && src[e] !== ">") e++;
      const written = src.slice(lt + 2, e);
      const name = written.toLowerCase();
      const gt = src.indexOf(">", e);
      i = gt < 0 ? n : gt + 1;
      if (removing) {
        if (name === removing.name && --removing.depth === 0) removing = null;
      } else if (TAG_NAME.test(written) && open.close(name)) {
        out += `</${written}>`;
      }
      continue;
    }

    if (!isLetter(next)) {
      write("&lt;");
      i = lt + 1;
      continue;
    }

    const tag = readStartTag(src, lt);
    if (!tag) break; // the input ends inside a tag: a browser drops it
    const name = tag.name.toLowerCase();
    i = tag.end;

    if (name === "plaintext") break; // everything after it is its content

    if (RAW_TEXT.has(name)) {
      const end = rawTextEnd(lowerSrc, tag.end, name);
      const contentEnd = end < 0 ? n : end;
      const gt = end < 0 ? -1 : src.indexOf(">", end);
      i = gt < 0 ? n : gt + 1;
      if (rules.removedTags.has(name) || removing) continue;
      const text = src.slice(tag.end, contentEnd).replace(/</g, "&lt;");
      out += `${writeStartTag(tag, rules)}${text}</${tag.name}>`;
      continue;
    }

    if (removing) {
      if (name === removing.name) removing.depth++;
      continue;
    }
    if (rules.removedTags.has(name)) {
      if (!VOID.has(name)) removing = { name, depth: 1 };
      continue;
    }
    if (!TAG_NAME.test(tag.name) || isUnsafeAnimation(tag, name, rules)) continue;
    if (VOID.has(name)) {
      out += writeStartTag(tag, rules);
      continue;
    }
    if (open.full) continue; // its text is kept
    open.open(name);
    out += writeStartTag(tag, rules);
    // `<path/>` closes itself in SVG, and an explicit end tag says the same.
    if (src[tag.end - 2] === "/" && isForeign(name)) {
      open.close(name);
      out += `</${tag.name}>`;
    }
  }

  return out + open.closeAll();
}

const FOREIGN = new Set([
  "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "use", "stop", "image", "animate", "set",
  "animatetransform", "animatemotion", "mpath", "g", "defs", "text", "tspan",
]);

/** SVG elements commonly written self-closing. In HTML the slash means nothing. */
function isForeign(name: string): boolean {
  return FOREIGN.has(name) || name.startsWith("fe");
}
