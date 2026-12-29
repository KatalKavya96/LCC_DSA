import { describe, expect, it } from "vitest";
import { groupOf, openTab } from "../src/lib/adminTabs.js";
import { contestRows, latestEvent } from "../src/lib/contestScores.js";

const tabOf = (search) => openTab(new URLSearchParams(search));

describe("the admin page's sections", () => {
  it("opens the one in the address, and the first for anything else", () => {
    expect([tabOf(""), tabOf("tab=dropoff"), tabOf("tab=manage"), tabOf("tab=x")]).toEqual(["milestones", "dropoff", "milestones", "milestones"]);
    expect(groupOf("report").id).toBe("manage");
  });

  it("returns to Newton scores in the middle of a marks sync", () => {
    expect(tabOf("sheetState=abc&sheetCode=1")).toBe("newton");
  });
});

describe("the marks of one contest", () => {
  const event = { _id: "c1", passMark: 70 };
  const student = (name, result) => ({ name, email: `${name}@x`, enrollmentNo: "", results: result ? [{ eventId: "c1", ...result }] : [] });
  const students = [
    student("absent", { percent: null, place: "absent" }), student("none"),
    student("pass", { percent: 70, place: "present" }), student("home", { percent: 95, place: "home" }), student("low", { percent: 0, place: "unknown" }),
  ];

  it("lists the highest first, absences last, and never passes a mark from home", () => {
    const { rows, passed } = contestRows(event, students);
    expect(rows.map((r) => r.student.name)).toEqual(["home", "pass", "low", "absent"]);
    expect(rows.filter((r) => r.passed).map((r) => r.student.name)).toEqual(["pass"]);
    expect(passed).toBe(1);
  });

  it("finds students without a result only in a search", () => {
    const found = contestRows(event, students, " NON");
    expect(found.rows.map((r) => r.student.name)).toEqual(["none"]);
    expect(found.passed).toBe(1);
  });

  it("opens the latest dated contest first", () => {
    expect(latestEvent([{ _id: 1, heldAt: "2026-12-01" }, { _id: 2, heldAt: "2026-12-09" }, { _id: 3, heldAt: null }])._id).toBe(2);
    expect(latestEvent([{ _id: 1, heldAt: null }])._id).toBe(1);
  });
});
