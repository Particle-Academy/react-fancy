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

  it("keeps an SVG animation of anything else", () => {
    const svg = '<svg><rect><animate attributeName="opacity" values="0;1"></animate></rect></svg>';
    expect(sanitizeHtml(svg)).toBe(svg);
  });
});
