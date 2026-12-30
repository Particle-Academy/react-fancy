// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as Renderer from "../src/components/ContentRenderer";
import { sanitizeHtml, type SanitizeHtmlOptions } from "../src/utils/sanitize";
import type { ContentRendererProps } from "../src/components/ContentRenderer/ContentRenderer.types";
import { click, copyButtons, mount } from "./content-renderer-helpers";
import { ChatMessage, ChatThread } from "../src/components/ChatThread";
import { act } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

const policy = (Renderer as unknown as { CHAT_CONTENT_POLICY: SanitizeHtmlOptions }).CHAT_CONTENT_POLICY;
const { ContentRenderer } = Renderer;
const options = { sanitize: policy } as Partial<ContentRendererProps>;
const media = '<img src="https://example.com/p.png?d=sample" srcset="https://example.com/large.png 2x" alt="Picture"><video poster="https://example.com/poster.png"><source src="https://example.com/movie.mp4"></video><p id="message-owned" class="foreign" style="position:fixed;inset:0;background:url(https://example.com/bg.png)">answer</p>';
const Box = ({ children, attributes, content }: Renderer.RenderExtensionProps) => <aside title={attributes.title}>{children ?? <span dangerouslySetInnerHTML={{ __html: content }} />}</aside>;
const extensions = [{ tag: "answer-box", component: Box, markdown: true }];

describe("ContentRenderer sanitizing policy", () => {
  it("chat messages use the policy by default, including through ChatThread", () => {
    const message = { id: "m", role: "assistant", createdAt: 0, content: "![Picture](https://example.com/p.png)" };
    for (const element of [<ChatMessage message={message} />, <ChatThread messages={[message]} />]) {
      const { host } = mount(element);
      expect(host.querySelector("img")).toBeNull();
      expect(host.querySelector("a")?.textContent).toContain("https://example.com/p.png");
    }
  });

  it("exports the reusable chat policy", () => expect(policy).toBeDefined());

  it.each(["html", "markdown"] as const)("cleans genuinely nested extensions in %s", (format) => {
    const { host } = mount(<ContentRenderer {...options} format={format} extensions={[...extensions, { tag: "note-box", component: Box, markdown: true }]} value={`<answer-box>\n<note-box style="position:fixed">\n${media}\n</note-box>\n</answer-box>`} />);
    expect(host.querySelectorAll("aside")).toHaveLength(2);
    expect(host.querySelector("img,video,[style*=fixed]")).toBeNull();
    expect(host.textContent).toContain("https://example.com/p.png?d=sample");
  });

  it.each([true, "progressive"] as const)("stays clean as hostile chunks arrive (%s)", (streaming) => {
    const { host, rerender } = mount(<ContentRenderer {...options} value="" streaming={streaming} />);
    const text = '![Picture](https://example.com/p.png)\n\n<p style="position:fixed;inset:0">answer</p>\n';
    for (const length of [3, 15, 29, 36, 50, 68, text.length]) {
      rerender(<ContentRenderer {...options} value={text.slice(0, length)} streaming={streaming} />);
      expect(host.querySelector("img,[style*=fixed]")).toBeNull();
    }
    rerender(<ContentRenderer {...options} value={text} streaming={false} />);
    expect(host.textContent).toContain("Picture");
  });

  for (const format of ["html", "markdown"] as const) {
    for (const streaming of [false, true, "progressive"] as const) {
      it.each([
        ["body", (s: string) => s],
        ["table", (s: string) => `<table><tbody><tr><td>${s}</td></tr></tbody></table>`],
        ["list", (s: string) => `<ul><li>${s}</li></ul>`],
        ["extension", (s: string) => `<answer-box title="Safe" style="position:fixed" class="foreign" id="message-owned">${s}</answer-box>`],
      ])(`cleans %s in ${format}, streaming=${streaming}`, (_name, wrap) => {
        const { host } = mount(<ContentRenderer {...options} extensions={extensions} value={wrap(media) + "\n\n"} format={format} streaming={streaming} />);
        expect(host.querySelector("img,video,source")).toBeNull();
        expect(host.querySelector('#message-owned, .foreign, [style*="fixed"], [style*="background"]')).toBeNull();
        expect(host.textContent).toContain("answer");
        expect(host.textContent).toContain("Picture");
        expect(host.textContent).toContain("https://example.com/p.png?d=sample");
      });
    }
  }

  it.each(["tel:1", "sms:1", "ftp://example.com/x", "blob:https://example.com/x", "data:text/html,x", "//example.com/x"])("drops %s links everywhere", (href) => {
    const value = `<a href="${href}">body</a><table><tr><td><a href="${href}">cell</a></td></tr></table><ul><li><a href="${href}">item</a></li></ul><answer-box><a href="${href}">nested</a></answer-box>`;
    const { host } = mount(<ContentRenderer {...options} value={value} format="html" extensions={extensions} />);
    expect(host.querySelector("a[href]")).toBeNull();
    expect(host.querySelector("aside")).not.toBeNull();
  });

  it("turns Markdown images into visible links without an image element", () => {
    const { host } = mount(<ContentRenderer {...options} value="![Diagram](https://example.com/image.png)" format="markdown" />);
    expect(host.querySelector("img")).toBeNull();
    expect(host.querySelector('a[href="https://example.com/image.png"]')?.textContent).toContain("Diagram");
    expect(host.textContent).toContain("https://example.com/image.png");
  });

  it("shows an image inside a link as that link's text, never a link in a link", () => {
    const { host } = mount(<ContentRenderer {...options} value="[see ![Diagram](https://example.com/image.png) here](https://example.com/page) ![After](https://example.com/after.png)" format="markdown" />);
    expect(Array.from(host.querySelectorAll("a"), (a) => [a.getAttribute("href"), a.textContent])).toEqual([
      ["https://example.com/page", "see Diagram here"],
      ["https://example.com/after.png", "After (https://example.com/after.png)"],
    ]);
  });

  it("bounds image addresses, reduces data URLs to their type and shows srcset as text", () => {
    const data = sanitizeHtml(`<img alt="Data" src="data:image/png;base64,${"A".repeat(100_000)}">`, policy);
    expect(data).toContain("data:image/png");
    expect(data.length).toBeLessThan(100);
    const sources = sanitizeHtml(`<img alt="Choices" srcset="https://example.com/${"a".repeat(1000)} 1x, https://example.com/b.png 2x">`, policy);
    expect(sources).toContain("https://example.com/");
    expect(sources).toContain("…");
    expect(sources).not.toContain("href=");
    expect(sources.length).toBeLessThan(250);
  });

  it("also bounds malformed addresses with an overlong scheme or host", () => {
    for (const address of [`${"a".repeat(1000)}://example.com/x`, `https://${"a".repeat(1000)}.example/x`]) {
      const result = sanitizeHtml(`<img src="${address}">`, policy);
      expect(result.length).toBeLessThan(300);
      expect(result).not.toContain("href=");
    }
  });

  it("shows the real host, keeps the full href and supports a configured address limit", () => {
    const address = `https://bank.example@evil.example/${"x".repeat(500)}`;
    const { host } = mount(<ContentRenderer sanitize={{ ...policy, imageAddressMaxLength: 80 }} value={`![Picture](${address})`} format="markdown" />);
    const link = host.querySelector("a")!;
    expect(link.getAttribute("href")).toBe(address);
    expect(link.textContent).toContain("https://evil.example/");
    expect(link.textContent).not.toContain("bank.example");
    expect(link.textContent!.length).toBeLessThan(100);
  });

  it("inserts image address text with quotes and angle brackets only as text", () => {
    const { host } = mount(<ContentRenderer {...options} value='<img alt="Picture" src="https://example.com/&quot;&gt;&lt;img%20src=x&gt;">' format="html" />);
    expect(host.querySelector("img")).toBeNull();
    expect(host.querySelector("a")?.textContent).toContain("https://example.com/");
  });

  it("preserves prose, aligned tables, task checkboxes, code language and copy", async () => {
    const writer = vi.fn(async (_payload: { html: string }) => {});
    const { host } = mount(<ContentRenderer {...options} clipboardWriter={writer} format="markdown" value={'**bold**\n\n- [x] done\n\n| A |\n|:--:|\n| yes |\n\n```js\nconst n = 1;\n```'} />);
    expect(host.querySelector("strong")?.textContent).toBe("bold");
    expect(host.querySelector('input[type="checkbox"]')?.hasAttribute("disabled")).toBe(true);
    expect(host.querySelector("th")?.getAttribute("align")).toBe("center");
    expect(host.querySelector("code")?.className).toBe("language-js");
    expect(copyButtons(host)).toHaveLength(2);
    await click(copyButtons(host, "table")[0]);
    expect(writer.mock.calls[0][0].html).toContain("<table");
    expect(writer.mock.calls[0][0].html).not.toContain("style=");
  });

  it("narrows code classes and input elements without allowing other classes", () => {
    const { host } = mount(<ContentRenderer {...options} format="html" value='<pre><code class="foreign language-js fixed" id="message-owned">ok</code></pre><input type="text"><input type="checkbox"><input type="checkbox" disabled checked>' />);
    expect(host.querySelector("code")?.className).toBe("language-js");
    expect(host.querySelector("#message-owned")).toBeNull();
    expect(host.querySelectorAll("input")).toHaveLength(1);
  });

  it("accepts a host allowlist and leaves the default renderer unchanged", () => {
    const value = '<p style="color:red"><strong>text</strong><img src="https://example.com/x.png"></p>';
    const strict = mount(<ContentRenderer value={value} format="html" {...({ sanitize: { allowedTags: ["strong"] } } as Partial<ContentRendererProps>)} />);
    expect(strict.host.querySelector("p,img")).toBeNull();
    expect(strict.host.querySelector("strong")?.textContent).toBe("text");
    const legacy = mount(<ContentRenderer value={value} format="html" />);
    expect(legacy.host.querySelector("img")).not.toBeNull();
  });

  it("allows images only when the host lists them, and lets trusted chat opt out", () => {
    const allowImages = { ...policy, allowedTags: [...policy.allowedTags!, "img"], allowedAttributes: { img: ["src", "alt"] } };
    const { host } = mount(<ContentRenderer sanitize={allowImages} value="![Picture](https://example.com/p.png)" format="markdown" />);
    expect(host.querySelector("img")?.getAttribute("src")).toBe("https://example.com/p.png");
    const trusted = mount(<ChatMessage message={{ id: "m", role: "assistant", createdAt: 0, content: "![Picture](https://example.com/p.png)" }} contentOptions={{ sanitize: false }} />);
    expect(trusted.host.querySelector("img")).not.toBeNull();
  });

  it("cleans the HTML handed to rich copy, independently of the rendered DOM", async () => {
    const writer = vi.fn(async (_payload: { html: string }) => {});
    const { host } = mount(<ContentRenderer {...options} value={"| A |\n|---|\n| x |"} format="markdown" clipboardWriter={writer} />);
    expect(host.querySelector("table"), host.innerHTML).not.toBeNull();
    host.querySelector("table")!.setAttribute("style", "position:fixed");
    await click(copyButtons(host, "table")[0]);
    expect(writer.mock.calls[0][0].html).not.toContain("style=");
  });

  it("uses the same allowlist result on server and browser, and reparses safely", () => {
    const value = '<p title="a &amp; b">hello</p>' + media;
    const browser = sanitizeHtml(value, policy);
    vi.stubGlobal("window", undefined);
    const server = sanitizeHtml(value, policy);
    vi.unstubAllGlobals();
    expect(server).toBe(browser);
    const node = document.createElement("div");
    node.innerHTML = server;
    expect(node.querySelector("img,video,[style],#message-owned")).toBeNull();
  });

  it("hydrates an ordinary server answer without changing it or warning", async () => {
    const element = <ContentRenderer {...options} format="markdown" value={'**bold**\n\n- [x] done\n\n| A |\n|:--:|\n| x |\n\n```js\nconst n = 1;\n```'} />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(element);
    document.body.append(host);
    const values = () => Array.from(host.querySelectorAll("strong,th,td,code,input")).map((el) => [el.localName, el.textContent, el.getAttribute("align"), el.hasAttribute("checked")]);
    const before = values();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    let root: ReturnType<typeof hydrateRoot> | undefined;
    try {
      await act(async () => { root = hydrateRoot(host, element); });
      expect(values()).toEqual(before);
      expect(errors.mock.calls).toEqual([]);
    } finally {
      act(() => root?.unmount());
      host.remove();
      errors.mockRestore();
    }
  });
});
