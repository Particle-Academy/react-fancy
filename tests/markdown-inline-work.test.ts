import {afterEach,expect,it,vi} from "vitest";
import {boundedMarkdownLexer,renderMarkdown,MarkdownLimitError} from "../src/utils/markdown";
import {Tokenizer,Hooks,marked} from "marked";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {ContentRenderer} from "../src/components/ContentRenderer/ContentRenderer";
import {CHAT_CONTENT_POLICY} from "../src/components/ContentRenderer/chat-policy";

afterEach(() => vi.restoreAllMocks());

it.each(["An ordinary **answer** with _emphasis_.", "An ordinary **answer** and a trailing @"])("indexes email candidates once for %s", (text) => {
  const lexer = boundedMarkdownLexer({});
  const original = lexer.options.tokenizer!.rules.inline.text;
  vi.spyOn(original,"exec").mockImplementation(() => {throw new Error("unnecessary email candidate scan");});
  expect(lexer.inlineTokens(text)).not.toHaveLength(0);
});

it("keeps email autolinks and host tokenizers working", () => {
  expect(renderMarkdown("Write team@example.com or **visit** https://example.com.")).toContain('href="mailto:team@example.com"');
  const custom = new Tokenizer();
  const call = vi.spyOn(custom,"inlineText");
  const lexer = boundedMarkdownLexer({tokenizer:custom});
  lexer.inlineTokens("ordinary text");
  expect(call).toHaveBeenCalled();
});

it("uses a typed refusal and plain source in a real server environment", () => {
  expect(typeof document).toBe("undefined");
  const source = "> ".repeat(90) + "answer <img src=x>";
  expect(() => renderMarkdown(source)).toThrow(MarkdownLimitError);
  const html = renderToStaticMarkup(createElement(ContentRenderer,{value:source,format:"markdown",sanitize:CHAT_CONTENT_POLICY}));
  expect(html).not.toContain("<blockquote>");
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img src=x&gt;");
});

it("validates settings and restores depth after a refused call", () => {
  for (const maxDepth of [0,-1,1.5,NaN,Infinity]) expect(()=>renderMarkdown("answer",undefined,{maxDepth})).toThrow(RangeError);
  expect(()=>renderMarkdown("> ".repeat(90)+"answer")).toThrow(MarkdownLimitError);
  expect(renderMarkdown("**ordinary**")).toBe("<p><strong>ordinary</strong></p>\n");
});

it("preserves host hooks without changing their per-call state", () => {
  const previous = marked.defaults.hooks;
  const hooks = new Hooks();
  hooks.preprocess = text => text.replace("placeholder", "**ordinary**");
  hooks.postprocess = html => html + "<!-- host -->";
  const oldOptions = hooks.options;
  marked.setOptions({hooks});
  try {
    expect(renderMarkdown("placeholder")).toContain("<strong>ordinary</strong>");
    expect(hooks.options).toBe(oldOptions);
  } finally { marked.setOptions({hooks: previous}); }
});
