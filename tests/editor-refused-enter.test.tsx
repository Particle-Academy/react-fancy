// @vitest-environment jsdom
import {expect,it} from "vitest";
import {htmlToMarkdown} from "../src/components/Editor/editor.utils";
const marker='<pre data-markdown-source="" style="white-space: pre-wrap">';
it("keeps it in refused source too, also when WebKit split the block", () => {
    expect(htmlToMarkdown(`${marker}<span></span>> one<br>> two</pre>`)).toBe("> one\n> two");
    expect(htmlToMarkdown(`${marker}<span></span>> one<br><br></pre>`)).toBe("> one\n");
    expect(htmlToMarkdown(`${marker}<span></span>> one</pre>${marker}> two\n</pre>`)).toBe("> one\n> two\n");
  });
