import { sanitizeHtmlString } from "./sanitize-string";
import { imageAddressText } from "./sanitize-address";

/**
 * HTML and URL sanitization utilities.
 *
 * Hand-rolled (no third-party deps) using browser-native `DOMParser`. Designed
 * for the trust model "consumer passes user-generated markdown/HTML to a
 * react-fancy component" — strips script tags, event handlers, and dangerous
 * URI schemes from `href`/`src` attributes.
 *
 * For server-side rendering (no `DOMParser`), `sanitizeHtml` applies the same
 * rules with its own reader; see `sanitize-string.ts`.
 */

const DANGEROUS_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "link",
  "meta",
  "base",
  "form",
  // A <title> anywhere in the document retitles the host's tab.
  "title",
  // Read as text in one parse and as markup in another (scripting on or off,
  // a shadow root on the server), so they can carry markup past a sanitiser.
  "noscript",
  "noembed",
  "noframes",
  "xmp",
  "plaintext",
  "template",
  // Obsolete ways to load another document.
  "frame",
  "frameset",
  "applet",
]);

const URL_ATTRS = new Set(["href", "src", "action", "formaction", "xlink:href"]);

/** `<animate>` and `<set>` can write a `javascript:` URL after sanitising. */
function isUnsafeAnimation(attributeName: string): boolean {
  const target = attributeName.trim().toLowerCase();
  return URL_ATTRS.has(target) || target.startsWith("on");
}

/*
 * The href allow-list. Anything not matched here is refused.
 *
 * `blob:` (5.72.0) is allowed, and only in the form a browser mints it:
 * `blob:<origin>/<id>`, where the origin is `http(s)://host`, `null` (an
 * opaque-origin document such as a sandboxed iframe) or `file://`. Why it is
 * safe to allow, so nobody strips it as an oversight:
 *   - A blob URL is bound to the origin that created it. A same-origin blob
 *     was created by the app's own script; a cross-origin
 *     `blob:https://other.example/...` opens that other origin's content,
 *     which is no different from an `https:` link to it.
 *   - It does not run script in OUR origin the way `javascript:` does.
 *   - The inner part must be a real origin, so `blob:javascript:...` and
 *     `blob:data:...` are refused. Browsers would not navigate them anyway
 *     (no such blob exists), but they are never what an app meant.
 *
 * `data:` is REFUSED, every media type, with or without `download`: a
 * navigable `data:text/html` is the risky case, and allowing some media types
 * would turn this regex into a MIME parser. Decided in 5.72.0; pinned by
 * tests/sanitize-href.test.tsx.
 *
 * Normalisation is `trim()` only. That fails closed: a URL with a control
 * character or whitespace hidden inside its scheme (`java<TAB>script:`,
 * `<U+0001>javascript:`) still contains a colon but matches no prefix, so it is
 * refused. The `[^:]*$` branch (a relative URL) can only match a string with
 * no colon at all, so it can never carry a scheme.
 */
const SAFE_PROTOCOL =
  /^(?:https?:|mailto:|tel:|sms:|ftp:|blob:(?:https?:\/\/|null\/|file:\/\/)|#|\/|\.\/|\.\.\/|[^:]*$)/i;

/**
 * Validate a URL/href against an allow-list of safe protocols. Returns the
 * (trimmed) input if safe, or `undefined` if it is empty or begins with any
 * scheme not on the list, including `javascript:`, `data:`, `vbscript:` and
 * `file:`. Allowed: `http:`, `https:`, `mailto:`, `tel:`, `sms:`, `ftp:`,
 * `blob:` (as minted by `URL.createObjectURL`), and relative URLs and
 * fragment links.
 *
 * It judges the scheme, not the destination: `//other.example/x` passes
 * because `https://other.example/x` does. To keep links on one site, compare
 * the origin yourself.
 */
export function sanitizeHref(href: string | undefined | null): string | undefined {
  if (href == null) return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  return SAFE_PROTOCOL.test(trimmed) ? trimmed : undefined;
}

// Bundlers replace `process.env.NODE_ENV` textually; without one, the
// reference throws and we read that as production.
declare const process: { env: Record<string, string | undefined> };

function isDev(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

const warnedHrefs = new Set<string>();

/** How much of a refused href a warning shows. It may be long or carry a secret. */
const WARN_PREFIX = 24;

/**
 * {@link sanitizeHref} for an href a CONSUMER handed to a component as a prop.
 * In development, a non-empty href that is refused logs one `console.warn`
 * per distinct component + href, naming the component and the scheme, so a
 * dead link is not silent. Not used when sanitising content (markdown, HTML,
 * extension tags): refusing hostile markup is that code's job, not a mistake
 * to report, and its URLs are not the developer's.
 *
 * @internal Not exported from the package root.
 */
export function sanitizeComponentHref(
  component: string,
  href: string | undefined | null,
): string | undefined {
  const safe = sanitizeHref(href);
  if (safe !== undefined || href == null || !href.trim() || !isDev()) return safe;
  const key = `${component}\u0000${href}`;
  if (warnedHrefs.has(key)) return safe;
  warnedHrefs.add(key);
  const visible = stripControlAndSpace(href);
  const scheme = SCHEME.exec(visible)?.[1].toLowerCase();
  const prefix = visible.length > WARN_PREFIX ? `${visible.slice(0, WARN_PREFIX)}...` : visible;
  console.warn(
    `${component}: refused href ${JSON.stringify(prefix)}` +
      (scheme ? ` (scheme "${scheme}")` : "") +
      ". Allowed: http:, https:, mailto:, tel:, sms:, ftp:, blob: and relative URLs; " +
      "data: is refused by design. Rendering without a link.",
  );
  return safe;
}

function stripDangerousAttrs(el: Element): void {
  // Collect names first; mutating during iteration is awkward with NamedNodeMap.
  const names: string[] = [];
  for (let i = 0; i < el.attributes.length; i++) {
    names.push(el.attributes[i].name);
  }

  for (const name of names) {
    const lower = name.toLowerCase();

    // All on* event handlers
    if (lower.startsWith("on")) {
      el.removeAttribute(name);
      continue;
    }

    // URL attributes — protocol-filter
    if (URL_ATTRS.has(lower)) {
      const sanitized = sanitizeHref(el.getAttribute(name));
      if (sanitized === undefined) {
        el.removeAttribute(name);
      } else {
        el.setAttribute(name, sanitized);
      }
      continue;
    }

    // srcdoc executes JS in the iframe — drop wholesale
    if (lower === "srcdoc") {
      el.removeAttribute(name);
    }
  }
}

function animatesUnsafeAttribute(el: Element, tag: string): boolean {
  if (tag !== "animate" && tag !== "set") return false;
  return Array.from(el.attributes).some(
    (a) => a.name.toLowerCase() === "attributename" && isUnsafeAnimation(a.value),
  );
}

function walk(el: Element, removeQueue: Element[]): void {
  const tag = el.tagName.toLowerCase();

  if (DANGEROUS_TAGS.has(tag) || animatesUnsafeAttribute(el, tag)) {
    removeQueue.push(el);
    return;
  }

  stripDangerousAttrs(el);

  const children = Array.from(el.children);
  for (const child of children) {
    walk(child, removeQueue);
  }
}

/**
 * Allowlist options for {@link sanitizeHtml}. Passing ANY options object
 * (even `{}`) switches from the default blocklist to allowlist mode, where
 * everything not listed is removed.
 */
export interface SanitizeHtmlOptions {
  /**
   * Tags to keep, e.g. `["p", "a", "strong"]`. A tag that is not listed is
   * removed but its text and (cleaned) children are kept. Default: none, so
   * only text survives.
   *
   * Some tags are removed WITH their content even when listed, because no
   * attribute filtering makes them safe: `script`, `style`, `iframe`, `frame`,
   * `frameset`, `object`, `embed`, `applet`, `link`, `meta`, `base`, `form`,
   * `title`, `template`, `noscript`, `noembed`, `noframes`, `xmp`,
   * `plaintext`, `svg` and `math`.
   */
  allowedTags?: readonly string[];
  /**
   * Attributes to keep. Either one list for every allowed tag, or a map from
   * tag name to its list, where the key `"*"` applies to every tag. A trailing
   * `*` matches a prefix (`"data-*"`, `"aria-*"`). Default: none.
   *
   * Never kept, even when listed: event handlers (`on*`), `srcdoc` and
   * `srcset`.
   */
  allowedAttributes?: readonly string[] | Readonly<Record<string, readonly string[]>>;
  /**
   * URL schemes allowed in URL attributes (`href`, `src`, `action`,
   * `formaction`, `cite`, `poster`, `background`, `ping`, `xlink:href`), with
   * the colon: `["https:", "mailto:"]`. A URL attribute whose scheme is not
   * listed is removed. Default: `["http:", "https:", "mailto:"]`.
   *
   * `javascript:` and `vbscript:` are never kept, even when listed.
   */
  allowedSchemes?: readonly string[];
  /**
   * Keep URLs with no scheme that stay on this site: `/x`, `x/y`, `../x`,
   * `?q`, `#frag`. Protocol-relative URLs (`//host/x`, and the backslash
   * spellings a browser treats the same way) leave the site and are always
   * removed. Default: `false`.
   */
  allowRelative?: boolean;
  /** Further narrow a listed attribute's decoded value; undefined removes it. */
  filterAttribute?: (tag: string, name: string, value: string) => string | undefined;
  /** Further narrow listed elements; false removes the tag, preserving its text. */
  filterTag?: (tag: string, attributes: Readonly<Record<string, string>>) => boolean;
  /** Render disallowed images as visible links, subject to the same link policy. */
  linkImages?: boolean;
  /** Soft limit for visible image addresses (default 200); a valid scheme/host stays whole. */
  imageAddressMaxLength?: number;
}

/** Removed with their content in allowlist mode, whatever the options say. */
const ALWAYS_REMOVED_TAGS = new Set([
  ...DANGEROUS_TAGS,
  // Foreign content: namespace confusion is how mutation XSS gets past
  // sanitisers that re-serialise, as this one does.
  "svg",
  "math",
]);

const ALLOWLIST_URL_ATTRS = new Set([
  "href",
  "src",
  "action",
  "formaction",
  "cite",
  "poster",
  "background",
  "ping",
  "xlink:href",
]);

const NEVER_ALLOWED_ATTRS = new Set(["srcdoc", "srcset"]);

const NEVER_ALLOWED_SCHEMES = new Set(["javascript:", "vbscript:"]);

const DEFAULT_SCHEMES = ["http:", "https:", "mailto:"];

const SCHEME = /^([a-z][a-z0-9+.-]*:)/i;

const SLASH = 47;
const BACKSLASH = 92;

interface Policy {
  tags: Set<string>;
  globalAttrs: string[];
  tagAttrs: Map<string, string[]>;
  schemes: Set<string>;
  allowRelative: boolean;
}

function lowerAll(list: readonly string[] | undefined): string[] {
  return (list ?? []).map((s) => s.toLowerCase());
}

function toPolicy(options: SanitizeHtmlOptions): Policy {
  const tagAttrs = new Map<string, string[]>();
  let globalAttrs: string[] = [];
  const attrs = options.allowedAttributes;
  if (Array.isArray(attrs)) {
    globalAttrs = lowerAll(attrs);
  } else if (attrs) {
    for (const [tag, list] of Object.entries(attrs as Record<string, readonly string[]>)) {
      if (tag === "*") globalAttrs = lowerAll(list);
      else tagAttrs.set(tag.toLowerCase(), lowerAll(list));
    }
  }
  return {
    tags: new Set(lowerAll(options.allowedTags)),
    globalAttrs,
    tagAttrs,
    schemes: new Set(lowerAll(options.allowedSchemes ?? DEFAULT_SCHEMES)),
    allowRelative: options.allowRelative === true,
  };
}

function attrListed(name: string, list: string[] | undefined): boolean {
  if (!list) return false;
  for (const entry of list) {
    if (entry === name) return true;
    if (entry.endsWith("*") && name.startsWith(entry.slice(0, -1))) return true;
  }
  return false;
}

/**
 * Browsers ignore ASCII whitespace and control characters inside a URL's
 * scheme (`java<TAB>script:` runs), so judge the URL with them removed.
 */
function stripControlAndSpace(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 32) out += value[i];
  }
  return out;
}

function urlAllowed(value: string, policy: Policy): boolean {
  const url = stripControlAndSpace(value);
  const match = SCHEME.exec(url);
  if (match) {
    const scheme = match[1].toLowerCase();
    return !NEVER_ALLOWED_SCHEMES.has(scheme) && policy.schemes.has(scheme);
  }
  if (!policy.allowRelative) return false;
  const a = url.charCodeAt(0);
  const b = url.charCodeAt(1);
  const isSlash = (c: number) => c === SLASH || c === BACKSLASH;
  // `//host`, and its backslash spellings, is another site.
  return !(isSlash(a) && isSlash(b));
}

/** Internal shared rule for DOM elements and render-extension attributes. */
export function sanitizeAttributes(attrs: Readonly<Record<string, string>>, tag: string, options: SanitizeHtmlOptions, extension = false): Record<string, string> {
  return filterAttributes(attrs, tag, options, toPolicy(options), extension);
}

function filterAttributes(attrs: Readonly<Record<string, string>>, tag: string, options: SanitizeHtmlOptions, policy: Policy, extension = false): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [name, original] of Object.entries(attrs)) {
    const lower = name.toLowerCase();
    if (lower.startsWith("on") || lower === "srcdoc" || lower === "dangerouslysetinnerhtml" || (extension ? lower === "style" : NEVER_ALLOWED_ATTRS.has(lower))) continue;
    if (!extension && !attrListed(lower, policy.globalAttrs) && !attrListed(lower, policy.tagAttrs.get(tag))) continue;
    const value = !extension && options.filterAttribute ? options.filterAttribute(tag, lower, original) : original;
    if (value === undefined || (ALLOWLIST_URL_ATTRS.has(lower) && !urlAllowed(value, policy))) continue;
    if (extension && lower === "srcset" && !value.split(",").every((part) => urlAllowed(part.trim().split(/\s+/)[0], policy))) continue;
    out[lower] = value;
  }
  return out;
}

function escapeText(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Parse untrusted HTML into an inert `<body>`: nothing in it runs or loads.
 *
 * Content can shadow DOM properties. An element named `body` can answer for
 * `document.body` (Safari), and a form's fields answer for `form.children`. So
 * the body is taken while the document is still empty, and forms, which are
 * never kept, are removed before anything reads a property of one.
 */
function parseInert(html: string): HTMLElement {
  const root = new DOMParser().parseFromString("", "text/html").body;
  root.innerHTML = html;
  for (const form of Array.from(root.querySelectorAll("form"))) {
    Element.prototype.remove.call(form);
  }
  return root;
}

function cleanPolicyChildren(parent: Node, policy: Policy, options: SanitizeHtmlOptions, extensions: ReadonlySet<string>): void {
  for (const node of Array.from(parent.childNodes)) {
    if (node.nodeType === 3) continue;
    if (node.nodeType !== 1) {
      parent.removeChild(node);
      continue;
    }
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (ALWAYS_REMOVED_TAGS.has(tag)) {
      parent.removeChild(el);
      continue;
    }
    cleanPolicyChildren(el, policy, options, extensions);
    const attrs = Object.fromEntries(Array.from(el.attributes, (attr) => [attr.name, attr.value]));
    if (!policy.tags.has(tag) || options.filterTag?.(tag, attrs) === false) {
      while (el.firstChild) parent.insertBefore(el.firstChild, el);
      parent.removeChild(el);
      continue;
    }
    const clean = filterAttributes(attrs, tag, options, policy, extensions.has(tag));
    for (const name of el.getAttributeNames()) if (!Object.prototype.hasOwnProperty.call(clean, name)) el.removeAttribute(name);
    for (const [name, value] of Object.entries(clean)) if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  }
}

function sanitizeAllowlist(html: string, options: SanitizeHtmlOptions, extensions: ReadonlySet<string> = new Set()): string {
  const policy = toPolicy(options);
  const cleaned = sanitizeHtmlString(html, {
    removedTags: ALWAYS_REMOVED_TAGS,
    allowedTags: policy.tags,
    urlAttributes: ALLOWLIST_URL_ATTRS,
    safeUrl: (url) => urlAllowed(url, policy) ? url : undefined,
    unsafeAnimation: () => true,
    filterAttributes: (tag, attrs) => filterAttributes(attrs, tag, options, policy, extensions.has(tag)),
    replaceElement: (tag, attrs, originals, inLink) => {
      if (tag === "img" && options.linkImages && !policy.tags.has("img")) {
        const address = attrs.src || attrs.srcset || "";
        const display = imageAddressText(address, options.imageAddressMaxLength, !attrs.src && Boolean(attrs.srcset));
        const alt = (originals.alt || "Image").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        // A link cannot hold a link, and a second address in its text would mislead.
        if (inLink) return alt;
        const text = alt + (address ? escapeText(` (${display.text})`) : "");
        const href = display.linkable ? sanitizeAttributes({ href: address }, "a", options).href : undefined;
        return policy.tags.has("a") && href ? `<a href="${escapeText(href)}">${text}</a>` : text;
      }
      return options.filterTag && !options.filterTag(tag, attrs) ? "" : undefined;
    },
  });
  if (typeof window === "undefined" || typeof DOMParser === "undefined") return cleaned;
  // The independent browser parser checks the rebuilt output a second time.
  const body = parseInert(cleaned);
  const parsed = body.innerHTML;
  cleanPolicyChildren(body, policy, options, extensions);
  const checked = body.innerHTML;
  // Preserve the shared serialization when the browser found nothing to remove.
  // Entity spelling and repaired table nesting alone are not policy changes.
  return checked === parsed ? cleaned : checked;
}

/** @internal Preserve registered tags/data while cleaning their rendered bodies. */
export function sanitizeExtensionHtml(html: string, options: SanitizeHtmlOptions | undefined, tags: readonly string[]): string {
  if (!options || tags.length === 0) return sanitizeHtml(html, options);
  const extensions = new Set(tags.map((tag) => tag.toLowerCase()));
  return sanitizeAllowlist(html, { ...options, allowedTags: [...(options.allowedTags ?? []), ...extensions] }, extensions);
}

/**
 * Sanitize an HTML string.
 *
 * **With no options** (the default blocklist): removes dangerous tags (script,
 * iframe, etc.), event-handler attributes (`onclick`, `onerror`, ...), and
 * dangerous URI schemes in `href`/`src` attributes. Everything else is kept.
 * On a server the same rules apply without a DOM: the result is safe to send,
 * and a browser reads well-formed markup from it as the same document.
 *
 * **With options** (allowlist mode): keeps ONLY the listed tags, attributes and
 * URL schemes; see {@link SanitizeHtmlOptions}. The allowlist can only narrow:
 * event handlers, `javascript:` URLs and script-capable tags never survive,
 * even when listed. The shared token cleaner runs first; browsers also check
 * its output with their own parser under the same policy.
 *
 * Uses the browser's `DOMParser` where there is one.
 */
export function sanitizeHtml(html: string, options?: SanitizeHtmlOptions): string {
  if (options !== undefined && options !== null) {
    return sanitizeAllowlist(html, options);
  }
  if (typeof window === "undefined" || typeof DOMParser === "undefined") {
    return sanitizeHtmlString(html, {
      removedTags: DANGEROUS_TAGS,
      urlAttributes: URL_ATTRS,
      safeUrl: sanitizeHref,
      unsafeAnimation: isUnsafeAnimation,
    });
  }

  const body = parseInert(html);
  const removeQueue: Element[] = [];
  for (const child of Array.from(body.children)) {
    walk(child, removeQueue);
  }

  for (const el of removeQueue) {
    el.parentNode?.removeChild(el);
  }

  return body.innerHTML;
}
