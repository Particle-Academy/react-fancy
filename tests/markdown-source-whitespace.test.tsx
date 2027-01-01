// @vitest-environment jsdom
import {act} from "react";
import {expect,it} from "vitest";
import {Editor} from "../src/components/Editor/Editor";
import {htmlToMarkdown,markdownToEditorHtml} from "../src/components/Editor/editor.utils";
import {mount} from "./content-renderer-helpers";

it.each(["","\n","\n\n"])("preserves refused source whitespace through editing with prefix %j", prefix=>{
  const source=prefix+"> ".repeat(80)+"answer <img src=x>\n\n\nlast\n\n";
  expect(htmlToMarkdown(markdownToEditorHtml(source).html)).toBe(source);
  let output="";
  const {host}=mount(<Editor value={source} onChange={value=>{output=value;}} outputFormat="markdown" valueFormat="markdown"><Editor.Content/></Editor>);
  const field=host.querySelector('[contenteditable="true"]')!;
  expect(field.textContent).toBe(source);
  expect(htmlToMarkdown(field.innerHTML)).toBe(source);
  act(()=>{
    field.querySelector("pre")!.lastChild!.textContent+=" typed";
    field.dispatchEvent(new Event("input",{bubbles:true}));
  });
  expect(output).toBe(source+" typed");
});
