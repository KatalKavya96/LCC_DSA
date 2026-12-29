import { describe, expect, it } from "vitest";
import { scoreFalls } from "../../src/services/overview.service.js";

const event = (_id, level, kind) => ({ _id, level, kind, title: _id });
const c1 = event("c1", 1, "contest");
const c2 = event("c2", 1, "contest");
const mock = event("mock", 2, "mock");
const oa1 = event("oa1", null, "oa");
const oa2 = event("oa2", null, "oa");
const student = (key, marks) => ({
  key,
  results: new Map(Object.entries(marks).map(([id, mark]) => [id, typeof mark === "number" ? { percent: mark, attendance: "present" } : mark])),
});
const fallsOf = (events, ...students) => scoreFalls({ events, students });

describe("falling scores", () => {
  it("counts only a fall bigger than the class's", () => {
    // The class loses 20 on average: everyone found the second paper harder.
    const falls = fallsOf([c1, c2], student("a", { c1: 80, c2: 70 }), student("b", { c1: 80, c2: 70 }), student("c", { c1: 90, c2: 50 }));
    expect([...falls.keys()]).toEqual(["c"]);
    expect(falls.get("c")).toEqual({ from: { title: "c1", percent: 90 }, to: { title: "c2", percent: 50 }, points: -40, classPoints: -20 });
  });

  it("doesn't call a steady mark a fall because the class improved", () => {
    expect(fallsOf([c1, c2], student("a", { c1: 60, c2: 60 }), student("b", { c1: 40, c2: 90 })).size).toBe(0);
  });

  it("compares papers of the same kind only, and OAs apart from contests", () => {
    const steady = student("steady", { c1: 80, oa1: 50, oa2: 60 });
    expect(fallsOf([c1, mock], student("a", { c1: 95, mock: 40 }), student("b", { c1: 80, mock: 90 })).size).toBe(0);
    expect([...fallsOf([oa1, c1, oa2], student("a", { oa1: 90, c1: 90, oa2: 40 }), steady).keys()]).toEqual(["a"]);
  });

  it("leaves out absences, marks from home in a contest, and a paper nobody else sat", () => {
    const home = { percent: 10, attendance: "home" };
    const absent = { percent: 0, attendance: "absent" };
    const other = student("other", { c1: 50, c2: 60 });
    expect(fallsOf([c1, c2], student("a", { c1: 90, c2: home }), student("b", { c1: 90, c2: absent }), other).size).toBe(0);
    expect(fallsOf([c1, c2], student("alone", { c1: 90, c2: 20 })).size).toBe(0);
  });
});
