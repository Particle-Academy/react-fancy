// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { htmlToMarkdown } from "../src/components/Editor/editor.utils";

const marker = '<pre data-markdown-source="" style="white-space: pre-wrap">';

describe("Enter inside preformatted text", () => {
  it("keeps the line break Chromium writes as a <br> in a code block", () => {
    expect(htmlToMarkdown('<pre><code class="language-js">one<br>two</code></pre>')).toBe("```js\none\ntwo\n```");
  });

  it("does not count the <br> that only holds the cursor's line open", () => {
    expect(htmlToMarkdown("<pre><code>one<br><br></code></pre>")).toBe("```\none\n```");
  });

  it("keeps it in refused source too, also when WebKit split the block", () => {
    expect(htmlToMarkdown(`${marker}<span></span>> one<br>> two</pre>`)).toBe("> one\n> two");
    expect(htmlToMarkdown(`${marker}<span></span>> one<br><br></pre>`)).toBe("> one\n");
    expect(htmlToMarkdown(`${marker}<span></span>> one</pre>${marker}> two\n</pre>`)).toBe("> one\n> two\n");
  });
});
