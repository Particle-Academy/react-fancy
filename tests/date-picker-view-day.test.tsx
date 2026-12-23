import { afterAll, describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DatePicker } from "../src/components/inputs";

/**
 * A date with no time is a calendar day, not a moment. `new Date("2026-12-23")`
 * is midnight UTC, which is still the 22nd anywhere west of Greenwich.
 */
const original = process.env.TZ;
afterAll(() => {
  if (original === undefined) delete process.env.TZ;
  else process.env.TZ = original;
});

const ZONES = ["America/Los_Angeles", "America/Sao_Paulo", "UTC", "Asia/Tokyo", "Pacific/Kiritimati"];
const day = (d: number) =>
  new Date(2026, 11, d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

describe("DatePicker view mode shows the day it was given", () => {
  it.each(ZONES)("in %s", (zone) => {
    process.env.TZ = zone;
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(zone);

    expect(renderToStaticMarkup(<DatePicker mode="view" value="2026-12-23" />)).toContain(day(23));

    const range = renderToStaticMarkup(<DatePicker mode="view" range value={["2026-12-05", "2026-12-23"]} />);
    expect(range).toContain(day(5));
    expect(range).toContain(day(23));
  });

  it("keeps a local date and time as typed, and shows what is not a date as it is", () => {
    process.env.TZ = "America/Los_Angeles";
    const at = new Date(2026, 11, 23, 9, 30).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    expect(renderToStaticMarkup(<DatePicker mode="view" includeTime value="2026-12-23T09:30" />)).toContain(at);
    expect(renderToStaticMarkup(<DatePicker mode="view" value="soon" />)).toContain("soon");
  });
});
