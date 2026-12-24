import { sanitizeHref } from "../../utils/sanitize";
import type { ComponentType } from "react";

/** Props passed to every render-extension component. */
export interface RenderExtensionProps {
  /** The inner content of the custom tag (raw string). */
  content: string;
  /** Parsed HTML attributes from the opening tag. */
  attributes: Record<string, string>;
}

/** Registers a custom tag with a React component for rendering. */
export interface RenderExtension {
  /** Tag name to match, e.g. "questions", "thinking". Case-insensitive. */
  tag: string;
  /** React component that renders the matched tag. */
  component: ComponentType<RenderExtensionProps>;
  /**
   * Whether this is a block-level element.
   * Block extensions are wrapped in a `<div>`, inline in a `<span>`.
   * @default true
   */
  block?: boolean;
}

const URL_ATTRS = new Set(["href", "src", "action", "formaction", "xlink:href"]);

/**
 * Drop attributes that could run code if a component spread them onto the
 * DOM — the same rules the HTML sanitiser applies to an element.
 */
export function safeAttributes(attrs: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(attrs)) {
    const lower = name.toLowerCase();
    // Spread onto an element, the last one would make React throw.
    if (lower.startsWith("on") || lower === "srcdoc" || lower === "dangerouslysetinnerhtml") continue;
    if (URL_ATTRS.has(lower)) {
      const safe = sanitizeHref(value);
      if (safe === undefined) continue;
      out[name] = safe;
      continue;
    }
    out[name] = value;
  }
  return out;
}

/** Parse, and unless `unsafe`, clean the attribute text of an opening tag. */
export function tagAttributes(raw: string, unsafe: boolean): Record<string, string> {
  const attrs = raw ? parseAttributes(raw) : {};
  return unsafe ? attrs : safeAttributes(attrs);
}

/** A parsed segment — either raw HTML or a matched extension tag. */
export type ContentSegment =
  | { type: "html"; content: string }
  | { type: "extension"; tag: string; content: string; attributes: Record<string, string> };

// ---------------------------------------------------------------------------
// Global extension registry
// ---------------------------------------------------------------------------

const globalRegistry: RenderExtension[] = [];

/** Register a single render extension globally (available to all ContentRenderer and Editor instances). */
export function registerExtension(extension: RenderExtension): void {
  const idx = globalRegistry.findIndex(
    (e) => e.tag.toLowerCase() === extension.tag.toLowerCase(),
  );
  if (idx >= 0) {
    globalRegistry[idx] = extension;
  } else {
    globalRegistry.push(extension);
  }
}

/** Register multiple render extensions globally. */
export function registerExtensions(extensions: RenderExtension[]): void {
  for (const ext of extensions) {
    registerExtension(ext);
  }
}

/** Get a snapshot of the current global registry. */
export function getGlobalExtensions(): RenderExtension[] {
  return [...globalRegistry];
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

/** Parse attributes from an opening tag string like `tag foo="bar" baz="qux"`. */
function parseAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /(\w[\w-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|(\S+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrString)) !== null) {
    attrs[m[1]] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return attrs;
}

/**
 * Split an HTML string into segments of plain HTML and matched extension tags.
 *
 * Handles:
 * - `<tag>content</tag>`
 * - `<tag attr="val">content</tag>`
 * - Nested different-tags inside the content (preserved as raw HTML)
 * - Self-nesting of the same tag (the first closing tag ends it)
 *
 * Attributes are cleaned like those of any element unless `unsafe`.
 */
export function parseSegments(
  html: string,
  extensions: RenderExtension[],
  unsafe = false,
): ContentSegment[] {
  if (extensions.length === 0) {
    return html ? [{ type: "html", content: html }] : [];
  }

  const tagNames = extensions.map((e) => e.tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  // Only the opening tag is a pattern. Its end and the closing tag are looked
  // up by index: one pattern for the whole element searches to the end of the
  // content again for every opening tag that is never closed. If same-tag
  // nesting is needed the consumer should use distinct tag names.
  const opening = new RegExp(`<(${tagNames})(?=[\\s>])`, "gi");
  const lowerHtml = html.replace(/[A-Z]+/g, (s) => s.toLowerCase()); // same length
  const nextClose = new Map<string, number>();

  const segments: ContentSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = opening.exec(html)) !== null) {
    const tag = match[1].toLowerCase();
    const attrsStart = match.index + match[0].length;
    const attrsEnd = html.indexOf(">", attrsStart);
    if (attrsEnd < 0) break;
    const closing = `</${tag}>`;
    let close = nextClose.get(tag) ?? -2;
    if (close !== -1 && close <= attrsEnd) {
      close = lowerHtml.indexOf(closing, attrsEnd + 1);
      nextClose.set(tag, close);
    }
    if (close < 0) continue;

    // Push any HTML before this match
    if (match.index > lastIndex) {
      segments.push({ type: "html", content: html.slice(lastIndex, match.index) });
    }

    segments.push({
      type: "extension",
      tag,
      content: html.slice(attrsEnd + 1, close),
      attributes: tagAttributes(html.slice(attrsStart, attrsEnd).trim(), unsafe),
    });

    lastIndex = close + closing.length;
    opening.lastIndex = lastIndex;
  }

  // Push any trailing HTML
  if (lastIndex < html.length) {
    segments.push({ type: "html", content: html.slice(lastIndex) });
  }

  return segments;
}

/**
 * Merge per-instance extensions with the global registry.
 * Instance extensions override globals with the same tag name.
 */
export function mergeExtensions(
  instanceExtensions?: RenderExtension[],
): RenderExtension[] {
  const globals = getGlobalExtensions();
  if (!instanceExtensions || instanceExtensions.length === 0) return globals;
  if (globals.length === 0) return instanceExtensions;

  const merged = [...globals];
  for (const ext of instanceExtensions) {
    const idx = merged.findIndex(
      (e) => e.tag.toLowerCase() === ext.tag.toLowerCase(),
    );
    if (idx >= 0) {
      merged[idx] = ext;
    } else {
      merged.push(ext);
    }
  }
  return merged;
}
