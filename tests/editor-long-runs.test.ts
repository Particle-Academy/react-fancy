// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { htmlToMarkdown, markdownToEditorHtml } from "../src/components/Editor/editor.utils";

/**
 * A long run of blank lines or spaces in the MIDDLE of a text. A pattern that is
 * anchored only at the end tried again at every one of them: many seconds, with
 * the page frozen.
 */
const N = 60_000;
const LIMIT_MS = 1_500;

function timed<T>(run: () => T): [T, number] {
  const start = performance.now();
  const out = run();
  return [out, performance.now() - start];
}

describe("the editor stays quick on long runs", () => {
  it.each([
    ["blank lines in a code block", `<pre><code>a${"\n".repeat(N)}b</code></pre>`],
    ["blank lines in a paragraph", `<p style="white-space: pre-wrap">a${"\n".repeat(N)}b</p>`],
    ["spaces in a list item", `<ul><li><code>a${" ".repeat(N)}b</code></li></ul>`],
  ])("%s", (_name, html) => {
    const [markdown, ms] = timed(() => htmlToMarkdown(html));
    expect(markdown.startsWith(" ")).toBe(false);
    expect(markdown).toMatch(/a[^]*b/);
    expect(ms).toBeLessThan(LIMIT_MS);
  });

  it("keeps an unchanged document byte for byte", () => {
    const text = `one\n\n\`\`\`\na${"\n".repeat(N)}b\n\`\`\`\n\ntwo  \n\n`;
    const [out, ms] = timed(() => {
      const { html, source } = markdownToEditorHtml(text) as never as { html: string; source: never };
      return htmlToMarkdown(html, source);
    });
    expect(out).toBe(text);
    expect(ms).toBeLessThan(LIMIT_MS);
  });
});
