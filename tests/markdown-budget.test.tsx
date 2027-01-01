// @vitest-environment jsdom
import React, { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Tokenizer } from "marked";
import { ContentRenderer } from "../src/components/ContentRenderer/ContentRenderer";
import { Editor } from "../src/components/Editor/Editor";

const Renderer = ContentRenderer as React.ComponentType<React.ComponentProps<typeof ContentRenderer> & {markdownLimits?: {maxDepth?: number}}>;
const Edit = Editor as React.ComponentType<React.ComponentProps<typeof Editor> & {markdownLimits?: {maxDepth?: number}}>;
const nested = "> ".repeat(80) + "answer <img src=x>";
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;

it("shows refused Markdown literally in a server render", () => {
  const html = renderToStaticMarkup(<Renderer value={nested} format="markdown" />);
  expect(html).not.toContain("<blockquote>");
  expect(html).not.toContain("<img");
  expect(html).toContain("&lt;img src=x&gt;");
});

it("uses the app budget and restores rendering for the next streaming prefix", async () => {
  const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
  try {
    for(const value of ["**outer _inner_**",nested]) {
      await act(()=>root.render(<Renderer value={value} format="markdown" markdownLimits={{maxDepth:2}}/>));
      expect(host.querySelector("strong,em,blockquote,img")).toBeNull();expect(host.textContent).toBe(value);
    }
    await act(()=>root.render(<Renderer value="**ordinary**" format="markdown"/>));
    expect(host.querySelector("strong")?.textContent).toBe("ordinary");
  } finally {await act(()=>root.unmount());host.remove();}
});

it.each(["edit","view"] as const)("uses the same budget in Editor %s mode", async mode => {
  const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
  try {
    for(const value of [nested,"**outer _inner_**"]) {
      await act(()=>root.render(<Edit value={value} onChange={()=>{}} outputFormat="markdown" valueFormat="markdown" mode={mode} markdownLimits={{maxDepth:2}}><Editor.Content/></Edit>));
      expect(host.querySelector("strong,em,blockquote,img")).toBeNull();expect(host.textContent).toContain(value);
    }
  } finally {await act(()=>root.unmount());host.remove();}
});

it("does not run the repeated email-candidate lookahead", () => {
  const original=Tokenizer.prototype.inlineText;
  const spy=vi.spyOn(Tokenizer.prototype,"inlineText").mockImplementation(function(this:Tokenizer,text:string){
    expect(this.rules.inline.text.source.includes("+@)")).toBe(false);return original.call(this,text);
  });
  try {expect(renderToStaticMarkup(<Renderer value="**answer** for team@example.com" format="markdown"/>)).toContain("mailto:team@example.com");}
  finally {spy.mockRestore();}
});

it("keeps ordinary output", () => {
  expect(renderToStaticMarkup(<Renderer value="**ordinary**" format="markdown"/>)).toContain("<strong>ordinary</strong>");
});

it("gives the Editor the refused source back exactly when somebody edits it", async () => {
  const source="\n\n"+nested+"\n\n\n```js\nconst a = 1 < 2;\n```\n\n* [x](y) & _z_\n\n";
  let output="";const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
  try {
    await act(()=>root.render(<Edit value={source} onChange={value=>{output=value;}} outputFormat="markdown" valueFormat="markdown"><Editor.Content/></Edit>));
    const field=host.querySelector('[contenteditable="true"]')!;
    await act(()=>field.dispatchEvent(new Event("input",{bubbles:true})));
    expect(output).toBe(source);
  } finally {await act(()=>root.unmount());host.remove();}
});

it("keeps the edited content in place when the app writes the limits inline", async () => {
  const Page=()=>{const [value,setValue]=useState("one **two**");return <Edit value={value} onChange={setValue} outputFormat="markdown" valueFormat="markdown" markdownLimits={{maxDepth:32}}><Editor.Content/></Edit>;};
  const host=document.createElement("div");document.body.append(host);const root=createRoot(host);
  try {
    await act(()=>root.render(<Page/>));const field=host.querySelector('[contenteditable="true"]')!;
    const text=field.querySelector("strong")!.firstChild!;
    await act(()=>{text.textContent="two typed";field.dispatchEvent(new Event("input",{bubbles:true}));});
    expect(field.contains(text)).toBe(true);expect(field.textContent).toContain("two typed");
  } finally {await act(()=>root.unmount());host.remove();}
});
