import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NEW_YEAR_ENDS, isNewYear } from "../src/lib/newYear.js";

describe("the New Year look", () => {
  it("ends at 12:35 AM on 3 January 2027 in India", () => {
    expect(new Date(NEW_YEAR_ENDS).toISOString()).toBe("2027-01-02T19:05:00.000Z");
    expect(isNewYear(NEW_YEAR_ENDS - 1)).toBe(true);
    expect(isNewYear(NEW_YEAR_ENDS)).toBe(false);
  });

  it("ends at the same time in the script that runs before the page draws", () => {
    const script = readFileSync(new URL("../public/theme.js", import.meta.url), "utf8");
    expect(Date.parse(script.match(/Date\.parse\("([^"]+)"\)/)[1])).toBe(NEW_YEAR_ENDS);
  });
});
