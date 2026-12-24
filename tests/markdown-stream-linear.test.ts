import { describe, expect, it } from "vitest";
import { streamingCut, streamingProgressive } from "../src/components/ContentRenderer/markdown-blocks";

/**
 * Streamed text is not written by the app, and both functions run again on
 * every chunk. One long unfinished-looking tag used to cost the square of its
 * length: 80,000 characters took seconds.
 */
describe("a partial tag at the end of a stream", () => {
  const long = "<" + "a".repeat(100_000) + ">";

  it("reads a long tag-like run in linear time", () => {
    const start = performance.now();
    expect(streamingCut(long, ["result"], true)).toBe(long.length);
    expect(streamingProgressive(long, ["result"], true).source).toBe(long);
    expect(performance.now() - start).toBeLessThan(2_000);
  }, 120_000);

  it("reads a line of unfinished registered tags in linear time", () => {
    const line = "<result ".repeat(60_000);
    const start = performance.now();
    expect(streamingCut(line, ["result"], true)).toBe(line.lastIndexOf("<"));
    expect(performance.now() - start).toBeLessThan(2_000);
  }, 120_000);

  it("still holds back only what could become a registered tag", () => {
    const cut = (s: string) => streamingCut(s, ["result"], true);
    for (const held of ["<", "</", "<res", "</res", "<result", '<result title="x']) {
      expect(cut("hi " + held)).toBe(3);
    }
    for (const kept of ["a < b", "a<b", "<other", "<res>", "<b>x", "<resx y"]) {
      expect(cut("hi " + kept)).toBe(3 + kept.length);
    }
  });
});
