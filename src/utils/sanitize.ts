import { sanitizeHtmlString } from "./sanitize-string";

/**
 * HTML and URL sanitization utilities.
 *
 * Hand-rolled (no third-party deps) using browser-native `DOMParser`. Designed
 * for the trust model "consumer passes user-generated markdown/HTML to a
 * react-fancy component" — strips script tags, event handlers, and dangerous
 * URI schemes from `href`/`src` attributes.
 *
 * For server-side rendering (no `window`), `sanitizeHtml` returns the input
 * unchanged. Consumers SSR-rendering untrusted content should sanitize on the
 * server with their own pipeline.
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

function animatesUnsafeAttribute(el: Element, tag: string): boolean {
  if (tag !== "animate" && tag !== "set") return false;
  return Array.from(el.attributes).some(
    (a) => a.name.toLowerCase() === "attributename" && isUnsafeAnimation(a.value),
  );
}

const SAFE_PROTOCOL = /^(?:https?:|mailto:|tel:|sms:|ftp:|#|\/|\.\/|\.\.\/|[^:]*$)/i;

/**
 * Validate a URL/href against an allow-list of safe protocols. Returns the
 * input if safe, or `undefined` if it begins with a dangerous scheme like
 * `javascript:`, `data:`, or `vbscript:`. Relative URLs and fragment links
 * are allowed.
 */
export function sanitizeHref(href: string | undefined | null): string | undefined {
  if (href == null) return undefined;
  const trimmed = href.trim();
  if (!trimmed) return undefined;
  return SAFE_PROTOCOL.test(trimmed) ? trimmed : undefined;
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
 * Sanitize an HTML string by removing dangerous tags (script, iframe, etc.),
 * event-handler attributes (`onclick`, `onerror`, ...), and dangerous URI
 * schemes in `href`/`src` attributes.
 *
 * Uses the browser's `DOMParser` where there is one, and the same rules with
 * `sanitize-string.ts` on a server.
 */
export function sanitizeHtml(html: string): string {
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
