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
 * So wherever a browser finds a tag in the output, it is one of these. The
 * nesting rules below (`OpenTags`) are not part of that: they keep content
 * from closing, or staying open past, the element it is put in.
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
  /** Optional allowlist; omitted for the legacy blocklist. */
  allowedTags?: ReadonlySet<string>;
  filterAttributes?: (tag: string, attributes: Record<string, string>) => Record<string, string>;
  /** `inLink`: an `<a>` is open here, so the replacement must not open another. */
  replaceElement?: (tag: string, attributes: Record<string, string>, originals: Record<string, string>, inLink: boolean) => string | undefined;
}

const words = (list: string): ReadonlySet<string> => new Set(list.split(" "));

const VOID = words(
  "area base basefont bgsound br col embed frame hr image img input keygen link meta param source track wbr",
);

/** Their content is text, so it ends at the first matching end tag. */
const RAW_TEXT = words("script style iframe title noscript noembed noframes xmp textarea");

/** In content, a browser applies these to the page's own element instead. */
const DOCUMENT = words("html head body");

const HEADINGS = words("h1 h2 h3 h4 h5 h6");

/** An end tag for one of these leaves blocks opened inside it open. */
const FORMATTING = words("a b big code em font i nobr s small strike strong tt u");

/** An end tag for another inline element cannot reach past one of these. */
const SPECIAL = words(
  "address applet article aside blockquote button caption center colgroup dd details dir div dl dt fieldset " +
    "figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup li listing main marquee menu nav object ol p pre " +
    "search section select summary table tbody td template tfoot th thead tr ul " +
    "mi mo mn ms mtext annotation-xml foreignobject desc",
);

/** Starting one of these ends an open paragraph. */
const ENDS_PARAGRAPH = words(
  "address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption figure footer h1 h2 h3 " +
    "h4 h5 h6 header hgroup hr li listing main menu nav ol p pre search section summary table ul",
);

/** End tags do not reach past one of these. */
const SCOPE = words("applet caption table td th marquee object template mi mo mn ms mtext annotation-xml foreignobject desc");

const TABLE_PARTS = words("td th tr tbody thead tfoot caption colgroup");

/** HTML can be put inside these, although they are SVG or MathML. */
const INTEGRATION = words("foreignobject desc mi mo mn ms mtext annotation-xml");

/** Starting one of these inside SVG or MathML ends the SVG or MathML. */
const BREAKS_OUT = words(
  "b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i img li listing menu meta " +
    "nobr ol p pre ruby s small span strong strike sub sup table tt u ul var",
);

/** Browsers stop nesting at about this depth too. Bounds the work per tag. */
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
  return value.replace(/&(?:#x([0-9a-f]+);?|#([0-9]+);?|(colon|tab|newline|amp|sol|num|quot|apos|lt|gt|nbsp);)/gi, (whole, hex, dec, name) => {
    if (name) {
      const key = String(name).toLowerCase();
      return { colon: ":", tab: "\t", newline: "\n", amp: "&", sol: "/", num: "#", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: "\u00a0" }[key] ?? whole;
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
  /** Written as `<name ... />`. Means something only in SVG and MathML. */
  closesItself: boolean;
}

/** The start tag at `at` (its `<`), or null when the input ends inside it. */
function readStartTag(src: string, at: number): Tag | null {
  const n = src.length;
  let i = at + 1;
  while (i < n && !isSpace(src[i]) && src[i] !== "/" && src[i] !== ">") i++;
  const tag: Tag = { name: src.slice(at + 1, i), attributes: [], end: n, closesItself: false };

  while (i < n) {
    while (i < n && (isSpace(src[i]) || src[i] === "/")) i++;
    if (i >= n) return null;
    if (src[i] === ">") {
      tag.end = i + 1;
      tag.closesItself = src[i - 1] === "/";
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
      if (src[i] === ">") {
        // The "/" in `<a href=x/>` belongs to the value.
        tag.end = i + 1;
        return tag;
      }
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

/**
 * `indexOf` for positions that only move forward. Remembering the last answer
 * keeps many unfinished comments from each searching to the end of the input.
 */
function forwardSearch(src: string, needle: string): (from: number) => number {
  let found = -2;
  return (from) => {
    if (found !== -1 && found < from) found = src.indexOf(needle, from);
    return found;
  };
}

function writeStartTag(tag: Tag, rules: StringSanitizerRules): string {
  if (rules.filterAttributes) {
    const decoded = decodedAttributes(tag);
    const originals = originalAttributes(tag);
    const attrs = rules.filterAttributes(tag.name.toLowerCase(), decoded);
    return `<${tag.name.toLowerCase()}${Object.entries(attrs).map(([name, value]) => {
      // Keep character references intact when an ordinary value was not changed.
      // Our small URL decoder deliberately does not know every HTML entity.
      const unchanged = !rules.urlAttributes.has(name) && value === decoded[name];
      return ` ${name}=${quote(unchanged ? originals[name] : value.replace(/&/g, "&amp;"))}`;
    }).join("")}>`;
  }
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

function decodedAttributes(tag: Tag): Record<string, string> {
  const attrs: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [name, value] of tag.attributes) {
    const lower = name.toLowerCase();
    if (ATTRIBUTE_NAME.test(lower) && !Object.prototype.hasOwnProperty.call(attrs, lower)) attrs[lower] = decodeForUrl(value ?? "");
  }
  return attrs;
}

function originalAttributes(tag: Tag): Record<string, string> {
  const attrs: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [name, value] of tag.attributes) {
    const lower = name.toLowerCase();
    if (ATTRIBUTE_NAME.test(lower) && !Object.prototype.hasOwnProperty.call(attrs, lower)) attrs[lower] = value ?? "";
  }
  return attrs;
}

function isUnsafeAnimation(tag: Tag, lower: string, rules: StringSanitizerRules): boolean {
  if (lower !== "animate" && lower !== "set") return false;
  const target = tag.attributes.find(([name]) => name.toLowerCase() === "attributename")?.[1] ?? "";
  // A character reference in an attribute's name has no honest use.
  return target.includes("&") || rules.unsafeAnimation(target);
}

/**
 * The elements a browser has open after reading what was written so far,
 * closely enough that content ends where it should. Names are lower case.
 */
class OpenTags {
  private stack: string[] = [];
  private counts = new Map<string, number>();

  get full(): boolean {
    return this.stack.length >= MAX_DEPTH;
  }

  has(name: string): boolean {
    return (this.counts.get(name) ?? 0) > 0;
  }

  private removeAt(index: number): void {
    const [name] = this.stack.splice(index, 1);
    this.counts.set(name!, this.counts.get(name!)! - 1);
  }

  /** The nearest open element that `wanted` accepts, not past one that `stop` does; or -1. */
  private find(wanted: (name: string) => boolean, stop: (name: string) => boolean): number {
    for (let k = this.stack.length - 1; k >= 0; k--) {
      if (wanted(this.stack[k]!)) return k;
      if (stop(this.stack[k]!)) return -1;
    }
    return -1;
  }

  /** Close the element at `index` and what is open inside it. Formatting carries on after a block ends. */
  private closeAt(index: number, keepFormatting: boolean): void {
    for (let k = this.stack.length - 1; k > index; k--) {
      if (!keepFormatting || !FORMATTING.has(this.stack[k]!)) this.removeAt(k);
    }
    this.removeAt(index);
  }

  /** Outside a table a browser ignores the tags of rows and cells. */
  ignoresStart(name: string): boolean {
    return (TABLE_PARTS.has(name) || name === "col") && !this.has("table") && !this.foreign;
  }

  /** Inside SVG or MathML, where names and `/>` follow XML-like rules. */
  get foreign(): boolean {
    if (!this.has("svg") && !this.has("math")) return false;
    const k = this.find((name) => name === "svg" || name === "math" || INTEGRATION.has(name), () => false);
    return k >= 0 && !INTEGRATION.has(this.stack[k]!);
  }

  /** What a browser closes by itself before `name` starts. */
  beforeStart(name: string): void {
    if (BREAKS_OUT.has(name)) {
      while (this.foreign) this.closeAt(this.find((open) => open === "svg" || open === "math", () => false), false);
    }
    if (this.foreign) return;
    if (name === "li" && this.has("li")) {
      this.endImplied(["li"], "ol ul");
    } else if ((name === "dd" || name === "dt") && (this.has("dd") || this.has("dt"))) {
      this.endImplied(["dd", "dt"], "dl");
    }
    if (ENDS_PARAGRAPH.has(name) && this.has("p")) {
      const k = this.find((open) => open === "p", (open) => open === "button" || SCOPE.has(open));
      if (k >= 0) this.closeAt(k, true);
    }
    if (HEADINGS.has(name) && HEADINGS.has(this.stack[this.stack.length - 1] ?? "")) this.closeAt(this.stack.length - 1, true);
    if ((name === "option" || name === "optgroup") && this.stack[this.stack.length - 1] === "option") {
      this.closeAt(this.stack.length - 1, true);
    }
    if (name === "optgroup" && this.stack[this.stack.length - 1] === "optgroup") this.closeAt(this.stack.length - 1, true);
    if ((name === "a" || name === "button" || name === "nobr") && this.has(name)) this.end(name);
    if (TABLE_PARTS.has(name) && this.has("table")) this.beforeTablePart(name);
  }

  /** A new list item ends the one before it, unless another block is in between. */
  private endImplied(names: string[], lists: string): void {
    const boundary = words(lists);
    const k = this.find(
      (open) => names.includes(open),
      (open) => boundary.has(open) || (SPECIAL.has(open) && open !== "address" && open !== "div" && open !== "p"),
    );
    if (k >= 0) this.closeAt(k, true);
  }

  private beforeTablePart(name: string): void {
    const ends =
      name === "td" || name === "th" ? ["td", "th", "caption", "colgroup"]
      : name === "tr" ? ["td", "th", "tr", "caption", "colgroup"]
      : ["td", "th", "tr", "tbody", "thead", "tfoot", "caption", "colgroup"];
    for (;;) {
      const k = this.find((open) => TABLE_PARTS.has(open), (open) => open === "table");
      if (k < 0 || !ends.includes(this.stack[k]!)) return;
      this.closeAt(k, false);
    }
  }

  start(name: string): void {
    this.stack.push(name);
    this.counts.set(name, (this.counts.get(name) ?? 0) + 1);
  }

  /** Whether an end tag for `name` closes something; if so it is now closed. */
  end(name: string): boolean {
    if (name === "table") {
      const k = this.has(name) ? this.find((open) => open === name, () => false) : -1;
      if (k >= 0) this.closeAt(k, false);
      return k >= 0;
    }
    if (TABLE_PARTS.has(name)) {
      const k = this.has(name) ? this.find((open) => open === name, (open) => open === "table") : -1;
      if (k >= 0) this.closeAt(k, false);
      return k >= 0;
    }
    if (HEADINGS.has(name)) {
      const k = this.find((open) => HEADINGS.has(open), (open) => SCOPE.has(open));
      if (k >= 0) this.closeAt(k, true);
      return k >= 0;
    }
    if (!this.has(name)) return false;
    if (this.foreign) {
      const k = this.find((open) => open === name, (open) => INTEGRATION.has(open) && open !== name);
      if (k >= 0) this.closeAt(k, false);
      return k >= 0;
    }
    if (FORMATTING.has(name)) {
      const k = this.find((open) => open === name, (open) => SCOPE.has(open));
      if (k < 0) return false;
      // A block opened inside stays open, and so does what is around it.
      if (this.stack.slice(k + 1).some((open) => SPECIAL.has(open))) this.removeAt(k);
      else this.closeAt(k, true);
      return true;
    }
    if (SPECIAL.has(name)) {
      const lists = name === "li" ? "ol ul" : "";
      const k = this.find(
        (open) => open === name,
        (open) => SCOPE.has(open) || (name === "p" && open === "button") || (lists !== "" && (open === "ol" || open === "ul")),
      );
      if (k >= 0) this.closeAt(k, true);
      return k >= 0;
    }
    const k = this.find((open) => open === name, (open) => SPECIAL.has(open));
    if (k >= 0) this.closeAt(k, true);
    return k >= 0;
  }

  /** End tags for what is still open. */
  endAll(): string {
    let out = "";
    for (let k = this.stack.length - 1; k >= 0; k--) {
      out += `</${this.stack[k]}>`;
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
  const commentEnd = forwardSearch(src, "-->");
  const commentBadEnd = forwardSearch(src, "--!>");
  const cdataEnd = forwardSearch(src, "]]>");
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
        const end = commentEnd(lt + 4);
        const badEnd = commentBadEnd(lt + 4);
        // Otherwise it is read as a browser might, up to the first ">", so
        // nothing after it is lost.
        if (end >= 0 && (badEnd < 0 || badEnd > end) && src[lt + 4] !== ">" && !src.startsWith("->", lt + 4)) {
          const text = src.slice(lt + 4, end);
          // Written only when nothing about it is special.
          if (!rules.allowedTags && /^[^<>&"!-]*$/.test(text)) write(`<!--${text}-->`);
          i = end + 3;
          continue;
        }
      } else if (src.startsWith("<![CDATA[", lt) && !removing && open.foreign) {
        const end = cdataEnd(lt + 9);
        const text = src.slice(lt + 9, end < 0 ? n : end);
        write(text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));
        i = end < 0 ? n : end + 3;
        continue;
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
      if (gt < 0) break; // the input ends inside a tag: a browser drops it
      if (removing) {
        if (name === removing.name && --removing.depth === 0) removing = null;
      } else if (TAG_NAME.test(written) && !DOCUMENT.has(name)) {
        if (rules.allowedTags && !rules.allowedTags.has(name)) continue;
        if (open.end(name)) out += `</${rules.allowedTags ? name : written}>`;
        else if (name === "br") out += "<br>";
        else if (name === "p") out += "<p></p>";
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
    const empty = tag.closesItself && !removing && open.foreign && !BREAKS_OUT.has(name);

    if (empty) {
      if (rules.removedTags.has(name) || !TAG_NAME.test(tag.name) || isUnsafeAnimation(tag, name, rules)) continue;
      out += `${writeStartTag(tag, rules)}</${tag.name}>`;
      continue;
    }

    if (name === "plaintext") break; // everything after it is its content

    if (RAW_TEXT.has(name)) {
      const end = rawTextEnd(lowerSrc, tag.end, name);
      const contentEnd = end < 0 ? n : end;
      const gt = end < 0 ? -1 : src.indexOf(">", end);
      i = gt < 0 ? n : gt + 1;
      if (rules.removedTags.has(name) || removing) continue;
      const text = src.slice(tag.end, contentEnd).replace(/</g, "&lt;");
      if (rules.allowedTags && !rules.allowedTags.has(name)) {
        out += text;
        continue;
      }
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
    if (!TAG_NAME.test(tag.name) || DOCUMENT.has(name) || isUnsafeAnimation(tag, name, rules)) continue;
    const replacement = rules.replaceElement?.(name, decodedAttributes(tag), originalAttributes(tag), open.has("a"));
    if (replacement !== undefined) {
      out += replacement;
      continue;
    }
    if (rules.allowedTags && !rules.allowedTags.has(name)) continue;
    if (rules.allowedTags) tag.name = name;
    if (open.ignoresStart(name)) continue;
    open.beforeStart(name);
    if (VOID.has(name) && !open.foreign) {
      out += writeStartTag(tag, rules);
      continue;
    }
    if (open.full) continue; // its text is kept
    open.start(name);
    out += writeStartTag(tag, rules);
  }

  return out + open.endAll();
}
