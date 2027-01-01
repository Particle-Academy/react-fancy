// @vitest-environment jsdom
import { act, useState } from "react";
import { htmlToMarkdown, markdownToEditorHtml } from "../src/components/Editor/editor.utils";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import * as markdown from "../src/utils/markdown";
import { ContentRenderer } from "../src/components/ContentRenderer/ContentRenderer";
import { Editor } from "../src/components/Editor/Editor";
import { mount } from "./content-renderer-helpers";

const nested = "> ".repeat(80) + "answer <img src=x>";
const render = markdown.renderMarkdown as (s: string, policy?: undefined, limits?: { maxDepth?: number }) => string;
const Renderer = ContentRenderer as React.ComponentType<React.ComponentProps<typeof ContentRenderer> & { markdownLimits?: { maxDepth?: number } }>;

describe("Markdown depth budget", () => {
  it("refuses recursive block work with a typed error before the stack fails", () => {
    const error = (() => { try { render(nested); } catch (e) { return e; } })();
    expect(error).toMatchObject({ name: "MarkdownLimitError", limit: "maxDepth", maximum: 64 });
  });

  it("counts inline recursion too, and accepts an app's depth setting", () => {
    expect(() => render("**outer _inner_**", undefined, {maxDepth: 2})).toThrow();
    expect(render("**outer _inner_**", undefined, {maxDepth: 12})).toContain("<em>inner</em>");
    expect(render(nested, undefined, {maxDepth: 200})).toContain("<blockquote>");
  });

  it.each([false, true, "progressive"] as const)("renders refused Markdown as escaped text while streaming=%s", streaming => {
    const { host } = mount(<Renderer value={nested + "\n\n"} format="markdown" streaming={streaming} />);
    expect(host.querySelector("blockquote,img")).toBeNull();
    expect(host.textContent).toContain(nested);
  });

  it("uses the configurable budget in the component and nested extension bodies", () => {
    const Box = ({children}: {children?: React.ReactNode}) => <aside>{children}</aside>;
    const {host} = mount(<Renderer value="<box>\n**outer _inner_**\n</box>" format="markdown" markdownLimits={{maxDepth: 2}} extensions={[{tag:"box",component:Box,markdown:true}]} />);
    expect(host.querySelector("strong,em")).toBeNull();
    expect(host.textContent).toContain("**outer _inner_**");
  });

  it("survives server rendering and the Editor Markdown seed path", () => {
    const html = renderToStaticMarkup(<ContentRenderer value={nested} format="markdown" />);
    expect(html).not.toContain("<blockquote>");
    const {host} = mount(<Editor value={nested} onChange={() => {}} outputFormat="markdown" valueFormat="markdown"><Editor.Content /></Editor>);
    expect(host.querySelector('[contenteditable="true"]')?.textContent).toBe(nested);
    expect(host.querySelector("img,blockquote")).toBeNull();
  });

  it("leaves ordinary Markdown, code, tables and task lists unchanged", () => {
    const html = render("# Title\n\n- [x] Done\n\n| A | B |\n| - | - |\n| 1 | 2 |\n\n```js\nconst x = 1;\n```\n");
    expect(html).toContain("<h1>Title</h1>");
    expect(html).toContain("<table>");
    expect(html).toContain('class="language-js"');
    expect(html).toContain('type="checkbox"');
  });

  it("lets the app configure the same depth limit in editable and view modes", () => {
    const ConfiguredEditor = Editor as React.ComponentType<React.ComponentProps<typeof Editor> & {markdownLimits?: {maxDepth?: number}}>;
    for (const mode of ["edit", "view"] as const) {
      const {host} = mount(<ConfiguredEditor value="**outer _inner_**" onChange={()=>{}} outputFormat="markdown" valueFormat="markdown" mode={mode} markdownLimits={{maxDepth:2}}><Editor.Content /></ConfiguredEditor>);
      expect(host.querySelector("strong,em")).toBeNull();
      expect(host.textContent).toContain("**outer _inner_**");
    }
  });
  it("gives the Editor the refused source back exactly when somebody edits it", () => {
    const source = nested + "\n\n```js\nconst a = 1 < 2;\n```\n\n* [x](y) & _z_";
    expect(markdownToEditorHtml(source).html).not.toContain("<img");
    expect(htmlToMarkdown(markdownToEditorHtml(source).html)).toBe(source);
  });

  it("keeps whitespace when refused source is serialized and edited", () => {
    const source="\n\n"+nested+"\n\n\nlast\n\n";
    const {host}=mount(<Editor value={source} onChange={()=>{}} outputFormat="markdown" valueFormat="markdown"><Editor.Content/></Editor>);
    const field=host.querySelector('[contenteditable="true"]')!;
    expect(htmlToMarkdown(field.innerHTML)).toBe(source);
  });


  it("keeps the edited content in place when the app writes the limits inline", () => {
    const Page = () => {
      const [value, setValue] = useState("one **two**");
      return <Editor value={value} onChange={setValue} outputFormat="markdown" valueFormat="markdown" markdownLimits={{maxDepth: 32}}><Editor.Content /></Editor>;
    };
    const {host} = mount(<Page />);
    const field = host.querySelector('[contenteditable="true"]')!;
    const text = field.querySelector("strong")!.firstChild!;
    act(() => {
      text.textContent = "two typed";
      field.dispatchEvent(new Event("input", {bubbles: true}));
    });
    expect(field.contains(text)).toBe(true);
    expect(field.textContent).toContain("two typed");
  });
});
