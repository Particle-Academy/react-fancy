import type { SanitizeHtmlOptions } from "../../utils/sanitize";

/** Prose for untrusted chat text. Registered extensions remain host-owned code. */
export const CHAT_CONTENT_POLICY: SanitizeHtmlOptions = Object.freeze({
  allowedTags: Object.freeze([
    "p", "br", "strong", "em", "b", "i", "u", "s", "del", "sub", "sup", "a", "ul", "ol", "li",
    "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "code", "pre", "span", "div", "hr",
    "table", "caption", "thead", "tbody", "tfoot", "tr", "th", "td", "dl", "dt", "dd", "input",
    "kbd", "mark", "small", "details", "summary",
  ]),
  allowedAttributes: Object.freeze({
    "*": Object.freeze(["title"]),
    a: Object.freeze(["href"]),
    th: Object.freeze(["align", "colspan", "rowspan"]),
    td: Object.freeze(["align", "colspan", "rowspan"]),
    code: Object.freeze(["class"]),
    ol: Object.freeze(["start"]),
    input: Object.freeze(["type", "disabled", "checked"]),
    details: Object.freeze(["open"]),
  }),
  allowedSchemes: Object.freeze(["https:", "http:", "mailto:"]),
  allowRelative: false,
  linkImages: true,
  filterTag: (tag: string, attrs: Readonly<Record<string, string>>) => tag !== "input" || (attrs.type?.toLowerCase() === "checkbox" && Object.prototype.hasOwnProperty.call(attrs, "disabled")),
  filterAttribute: (tag: string, name: string, value: string) => {
    if (name === "class") return tag === "code" ? value.split(/\s+/).filter((c) => /^language-[\w+-]+$/.test(c)).join(" ") || undefined : undefined;
    if (name === "align") return /^(left|center|right)$/.test(value) ? value : undefined;
    if (name === "colspan" || name === "rowspan" || name === "start") return /^\d{1,6}$/.test(value) ? value : undefined;
    return value;
  },
});
