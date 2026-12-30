// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { JSDOM } from "jsdom";
import { sanitizeHtml } from "../src/utils/sanitize";
import { CHAT_CONTENT_POLICY } from "../src/components/ContentRenderer/chat-policy";
import { HOSTILE } from "./sanitize-policy-cases";

const reparses = [
  ...["noscript", "noembed", "noframes", "xmp", "plaintext", "template", "applet"].map((tag) => `<p>keep</p><${tag}><p title="</${tag}><img src=x onerror=alert(1)>">in</p></${tag}>`),
  ...["href", "xlink:href", " HREF ", "onclick"].flatMap((name) => ["animate", "set"].map((tag) => `<svg><a><${tag} attributeName="${name}" to="javascript:alert(1)"/><text>x</text></a></svg>`)),
  ...["children", "childNodes", "attributes", "tagName", "parentNode", "remove", "removeChild", "setAttribute", "firstChild"].map((name) => `<p>keep</p><form><input name="${name}"><img src=x onerror="alert(1)"></form>`),
  '<form name=body><input name=children><img src=x onerror="alert(1)"></form><p>keep</p>',
  '<form name=body><input name=childNodes><img src=x onerror="alert(1)"></form><p>keep</p>',
  '<img name=body><p>keep</p>',
  '<svg><rect><animate attributeName="opacity" values="0;1"></animate></rect></svg>',
];

describe("shared policy cleaner", () => {
  it.each(["Caf&eacute;", "&copy; &NotEqualTilde;", "&amp;eacute;", "a &quot;b&quot; &lt;c&gt;"])("preserves plain attribute and image alt references without a DOM: %s", (value) => {
    const server = sanitizeHtml(`<p title="${value}">answer</p><img alt="${value}" src="https://example.com/p.png">`, CHAT_CONTENT_POLICY);
    const dom = new JSDOM(`<div>${server}</div>`);
    try {
      const expected = dom.window.document.createElement("span");
      expected.innerHTML = value;
      expect(dom.window.document.querySelector("p")?.getAttribute("title")).toBe(expected.textContent);
      expect(dom.window.document.querySelector("a")?.textContent).toBe(`${expected.textContent} (https://example.com/p.png)`);
      vi.stubGlobal("window", dom.window);
      vi.stubGlobal("DOMParser", dom.window.DOMParser);
      expect(sanitizeHtml(`<p title="${value}">answer</p><img alt="${value}" src="https://example.com/p.png">`, CHAT_CONTENT_POLICY)).toBe(server);
    } finally {
      vi.unstubAllGlobals();
      dom.window.close();
    }
  });

  it.each([
    ['<a href="https://example.com/page"><img alt="Badge" src="https://example.com/b.png"></a>', '<a href="https://example.com/page">Badge</a>'],
    ['<a href="https://example.com/page"><strong><img src="https://example.com/b.png"></strong></a>', '<a href="https://example.com/page"><strong>Image</strong></a>'],
    ['<a href="https://example.com/page"><img alt="&lt;b&gt;" src="https://example.com/b.png"></a>', '<a href="https://example.com/page">&lt;b&gt;</a>'],
  ])("writes one link for an image inside a link, without a DOM: %s", (input, expected) => {
    expect(sanitizeHtml(input, CHAT_CONTENT_POLICY)).toBe(expected);
  });

  it.each([...HOSTILE, ...reparses])("agrees without a DOM and reparses within the policy: %j", (input) => {
    const server = sanitizeHtml(input, CHAT_CONTENT_POLICY);
    const dom = new JSDOM("<!doctype html><body><div id=outer></div><p id=after>after</p>", { runScripts: "outside-only" });
    try {
      vi.stubGlobal("window", dom.window);
      vi.stubGlobal("DOMParser", dom.window.DOMParser);
      expect(sanitizeHtml(input, CHAT_CONTENT_POLICY)).toBe(server);
      const root = dom.window.document.getElementById("outer")!;
      root.innerHTML = server;
      for (const element of root.querySelectorAll("*")) {
        expect(CHAT_CONTENT_POLICY.allowedTags).toContain(element.localName);
        expect(element.hasAttribute("style") || element.hasAttribute("id")).toBe(false);
        for (const name of element.getAttributeNames()) expect(name.startsWith("on")).toBe(false);
      }
      expect(root.contains(dom.window.document.getElementById("after"))).toBe(false);
    } finally {
      vi.unstubAllGlobals();
      dom.window.close();
    }
  });

  it("does not decode a twice-encoded URL into an active scheme on reparse", () => {
    const html = sanitizeHtml('<a href="&amp;#106;avascript:bad()">x</a>', { ...CHAT_CONTENT_POLICY, allowRelative: true });
    const dom = new JSDOM(html);
    expect(dom.window.document.querySelector("a")?.getAttribute("href")).not.toBe("javascript:bad()");
    dom.window.close();
  });
});
