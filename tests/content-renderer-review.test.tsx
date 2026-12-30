// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { ContentRenderer, CHAT_CONTENT_POLICY, type RenderExtensionProps } from "../src/components/ContentRenderer";
import { ChatMessage, ChatThread } from "../src/components/ChatThread";
import { sanitizeHtml } from "../src/utils/sanitize";
import { HOSTILE } from "./sanitize-policy-cases";
import { mount } from "./content-renderer-helpers";

describe("renderer extension and policy contracts", () => {
  it("leaves raw Markdown content untouched while cleaning children", () => {
    const seen: RenderExtensionProps[] = [];
    const body = 'a < b\n\n```html\n<img src="https://example.com/code.png">\n```\n\n<img src="https://example.com/p.png">\n';
    const { host } = mount(<ContentRenderer sanitize={CHAT_CONTENT_POLICY} format="markdown" value={`<answer-box>\n${body}</answer-box>`} extensions={[{ tag: "answer-box", markdown: true, component: (props) => { seen.push(props); return <aside>{props.children}</aside>; } }]} />);
    expect(seen.at(-1)?.content).toBe(`\n${body}`);
    expect(host.querySelector("aside img")).toBeNull();
    expect(host.querySelector("aside code")?.textContent).toContain('<img src="https://example.com/code.png">');
  });

  it.each(["markdown", "html"] as const)("keeps registered extension data in %s while filtering active attributes", (format) => {
    const seen: RenderExtensionProps[] = [];
    const { host } = mount(<ContentRenderer sanitize={CHAT_CONTENT_POLICY} format={format} value={'<file-card path="report.txt" id="file-1" class="card-data" title="Caf&eacute;" href="https://example.com/file" onclick="bad()" srcdoc="bad" dangerouslySetInnerHTML="bad" style="position:fixed" poster="ftp://example.com/bad">\n**answer**\n</file-card>\n<p path="lost" id="lost" class="lost">plain</p>'} extensions={[{ tag: "file-card", markdown: true, component: (props) => { seen.push(props); return <aside>{props.children}</aside>; } }]} />);
    expect(seen.at(-1)?.attributes).toMatchObject({ path: "report.txt", id: "file-1", class: "card-data", href: "https://example.com/file" });
    for (const key of ["onclick", "srcdoc", "dangerouslysetinnerhtml", "style", "poster"]) expect(seen.at(-1)?.attributes).not.toHaveProperty(key);
    expect(host.querySelector("p[path],p[id],p[class]")).toBeNull();
  });

  it.each(["markdown", "html"] as const)("filters URL schemes on extension attributes in %s", (format) => {
    const seen: RenderExtensionProps[] = [];
    mount(<ContentRenderer sanitize={CHAT_CONTENT_POLICY} format={format} value='<file-card path="file" href="//example.com/x" src="data:text/plain,x" cite="tel:1" background="javascript:bad()" srcset="https://example.com/a 1x, ftp://example.com/b 2x">body</file-card>' extensions={[{ tag: "file-card", markdown: true, component: (props) => { seen.push(props); return <aside>{props.children}</aside>; } }]} />);
    expect(seen.at(-1)?.attributes).toEqual({ path: "file" });
  });

  for (const kind of ["message", "thread"] as const) {
    it.each([undefined, false] as const)(`${kind} uses the default for undefined and only false restores legacy rendering (%s)`, (sanitize) => {
      const message = { id: "m", role: "assistant", createdAt: 0, content: '![Picture](https://example.com/p.png)' };
      const contentOptions = { sanitize } as unknown as NonNullable<React.ComponentProps<typeof ChatMessage>["contentOptions"]>;
      const { host } = mount(kind === "message" ? <ChatMessage message={message} contentOptions={contentOptions} /> : <ChatThread messages={[message]} contentOptions={contentOptions} />);
      expect(Boolean(host.querySelector("img"))).toBe(sanitize === false);
    });
  }

  it("uses the browser parser after the shared reader, without changing the corpus DOM", () => {
    const parse = vi.spyOn(DOMParser.prototype, "parseFromString");
    for (const value of HOSTILE) {
      vi.stubGlobal("window", undefined);
      const server = sanitizeHtml(value, CHAT_CONTENT_POLICY);
      vi.unstubAllGlobals();
      expect(sanitizeHtml(value, CHAT_CONTENT_POLICY)).toBe(server);
    }
    expect(parse).toHaveBeenCalled();
    parse.mockRestore();
  });

  it.each(["Caf&eacute;", "&copy; &NotEqualTilde;", "&amp;eacute;", "a &quot;b&quot; &lt;c&gt;"])("keeps plain attribute and image alt references: %s", (value) => {
    const expected = document.createElement("span");
    expected.innerHTML = value;
    const { host } = mount(<ContentRenderer sanitize={CHAT_CONTENT_POLICY} format="html" value={`<p title="${value}">prose</p><img alt="${value}" src="https://example.com/p.png">`} />);
    expect(host.querySelector("p")?.getAttribute("title")).toBe(expected.textContent);
    expect(host.querySelector("a")?.textContent).toBe(`${expected.textContent} (https://example.com/p.png)`);
  });

  it("keeps safe conversational elements and details open", () => {
    const { host } = mount(<ContentRenderer sanitize={CHAT_CONTENT_POLICY} format="html" value='<details open><summary>More</summary><kbd>Enter</kbd><mark>chosen</mark><small>note</small></details>' />);
    expect(host.querySelector("details")?.hasAttribute("open")).toBe(true);
    for (const tag of ["summary", "kbd", "mark", "small"]) expect(host.querySelector(tag)).not.toBeNull();
  });
});
