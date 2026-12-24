// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { marked } from "marked";
import { htmlToMarkdown } from "../src/components/Editor/editor.utils";

const BS = String.fromCharCode(92);

/** The body cells a renderer shows for a one-row table whose first cell is `text`. */
function cellsAfterSaving(text: string): string[] {
  const doc = document.createElement("div");
  doc.innerHTML = "<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td></td><td>next</td></tr></tbody></table>";
  doc.querySelector("td")!.textContent = text;
  doc.innerHTML = marked.parse(htmlToMarkdown(doc.innerHTML), { async: false });
  return Array.from(doc.querySelectorAll("td")).map((td) => td.textContent ?? "");
}

describe("a pipe in a table cell", () => {
  it.each([
    ["a pipe", "a|b"],
    ["a backslash before the pipe", `a${BS}|b`],
    ["two backslashes before the pipe", `a${BS}${BS}|b`],
    ["a pipe at each end", `|a|`],
    ["a backslash elsewhere", `a${BS}b|c`],
  ])("keeps %s in its own cell", (_name, text) => {
    expect(cellsAfterSaving(text)).toEqual([text, "next"]);
  });

  it("escapes a long run of backslashes in linear time", () => {
    const start = performance.now();
    cellsAfterSaving(BS.repeat(50_000) + "x|y");
    expect(performance.now() - start).toBeLessThan(5_000);
  }, 60_000);
});
