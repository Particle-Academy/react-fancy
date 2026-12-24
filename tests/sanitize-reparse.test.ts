// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { sanitizeHtml } from "../src/utils/sanitize";

/**
 * The sanitiser parses with scripting off and the page parses with it on, so
 * an element whose content is read differently in the two can hide markup.
 */
describe("the default sanitiser in a browser", () => {
  it.each(["noscript", "noembed", "noframes", "xmp", "plaintext", "template", "applet"])(
    "removes <%s> with its content",
    (tag) => {
      const out = sanitizeHtml(`<p>keep</p><${tag}><p title="</${tag}><img src=x onerror=alert(1)>">in</p></${tag}>`);
      expect(out).toContain("<p>keep</p>");
      expect(out).not.toContain(`<${tag}`);
      expect(out).not.toContain("onerror=");
    },
  );

  it.each(["href", "xlink:href", " HREF ", "onclick"])("removes an SVG animation of %j", (name) => {
    for (const tag of ["animate", "set"]) {
      const out = sanitizeHtml(`<svg><a><${tag} attributeName="${name}" to="javascript:alert(1)"/><text>x</text></a></svg>`);
      expect(out).not.toContain("javascript:");
      expect(out).toContain("<text>x</text>");
    }
  });

  /**
   * A form's fields and a document's named elements shadow DOM properties, so
   * content could choose what the sanitiser walked. Safari resolves
   * `document.body` to an element named "body"; jsdom and Chromium do not, so
   * the parsed document is asked for here the way Safari answers.
   */
  it.each([
    '<form name=body><input name=children><img src=x onerror="alert(1)"></form><p>keep</p>',
    '<form name=body><input name=childNodes><img src=x onerror="alert(1)"></form><p>keep</p>',
    "<img name=body><p>keep</p>",
  ])("is not steered by an element named like a DOM property: %s", (html) => {
    const original = Object.getOwnPropertyDescriptor(Document.prototype, "body")!;
    Object.defineProperty(Document.prototype, "body", {
      ...original,
      get(this: Document) {
        return this.querySelector('[name="body"]') ?? original.get!.call(this);
      },
    });
    try {
      for (const options of [undefined, { allowedTags: ["p"] }]) {
        const out = sanitizeHtml(html, options);
        expect(out).toContain("<p>keep</p>");
        expect(out).not.toContain("onerror");
      }
    } finally {
      Object.defineProperty(Document.prototype, "body", original);
    }
  });

  it.each(["children", "childNodes", "attributes", "tagName", "parentNode", "remove", "removeChild", "setAttribute", "firstChild"])(
    "survives a form field named %s",
    (name) => {
      const html = `<p>keep</p><form><input name="${name}"><img src=x onerror="alert(1)"></form>`;
      expect(sanitizeHtml(html)).toBe("<p>keep</p>");
      expect(sanitizeHtml(html, { allowedTags: ["p"] })).toBe("<p>keep</p>");
    },
  );

  it("keeps an SVG animation of anything else", () => {
    const svg = '<svg><rect><animate attributeName="opacity" values="0;1"></animate></rect></svg>';
    expect(sanitizeHtml(svg)).toBe(svg);
  });
});
