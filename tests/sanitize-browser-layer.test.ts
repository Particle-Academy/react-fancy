// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
// A planted defect in the first cleaner must still be refused by the browser.
vi.mock("../src/utils/sanitize-string", () => ({ sanitizeHtmlString: (html: string) => html }));
import { sanitizeHtml } from "../src/utils/sanitize";
import { CHAT_CONTENT_POLICY } from "../src/components/ContentRenderer/chat-policy";

describe("independent browser policy layer", () => {
  it.each([
    '<p style="position:fixed" onclick="bad()" class="cover" id="cover">ok</p>',
    '<script>bad()</script><iframe srcdoc="bad"></iframe><p>ok</p>',
    '<a href="javascript:bad()">ok</a>',
    '<img src="https://example.com/x"><video poster="https://example.com/x"></video>',
    '<input type="text"><input type="checkbox"><code class="cover language-js">ok</code>',
    '<p constructor="not-listed" __proto__="not-listed">ok</p>',
  ])("catches an unsafe first-pass result: %s", (html) => {
    const root = document.createElement("div");
    root.innerHTML = sanitizeHtml(html, CHAT_CONTENT_POLICY);
    expect(root.querySelector("script,iframe,img,video,[style],[id],.cover,[onclick],input")).toBeNull();
    expect(root.querySelector("[constructor],[__proto__]")).toBeNull();
    expect(root.querySelector("a")?.hasAttribute("href") ?? false).toBe(false);
    if (html.includes("<code")) expect(root.querySelector("code")?.className).toBe("language-js");
  });
});
