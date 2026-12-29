import { describe, expect, it } from "vitest";
import { groupOf, openTab } from "../src/lib/adminTabs.js";
import { readiness } from "../src/lib/juspayReadiness.js";
import { toCsv } from "../src/lib/csv.js";
import { withFalls } from "../src/lib/needsHelp.js";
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

  it("picks out those who just missed", () => {
    const near = student("near", { percent: 60, place: "present" });
    const homeNear = student("homeNear", { percent: 65, place: "home" });
    const list = contestRows(event, [...students, near, homeNear], { only: "near" });
    expect(list.rows.map((r) => r.student.name)).toEqual(["near"]);
    expect(list).toMatchObject({ passed: 1, near: 1, below: 2 });
  });

  it("finds students without a result only in a search", () => {
    const found = contestRows(event, students, { query: " NON" });
    expect(found.rows.map((r) => r.student.name)).toEqual(["none"]);
    expect(found.passed).toBe(1);
  });

  it("opens the latest dated contest first", () => {
    expect(latestEvent([{ _id: 1, heldAt: "2026-12-01" }, { _id: 2, heldAt: "2026-12-09" }, { _id: 3, heldAt: null }])._id).toBe(2);
    expect(latestEvent([{ _id: 1, heldAt: null }])._id).toBe(1);
  });
});

describe("Juspay readiness", () => {
  it("compares each mock OA with the one taken before, lowest first", () => {
    const events = [{ _id: "o1", kind: "oa" }, { _id: "c", kind: "contest" }, { _id: "o2", kind: "oa" }, { _id: "o3", kind: "oa" }];
    const student = (name, ...marks) => ({ name, email: name, results: marks.map(([eventId, percent]) => ({ eventId, percent, place: percent === null ? "absent" : "home" })) });
    const { oas, rows } = readiness({ events, students: [student("none", ["c", 90]), student("up", ["o1", 50], ["o2", null], ["o3", 70.25]), student("one", ["o2", 40])] });
    expect(oas).toHaveLength(3);
    expect(rows.map((r) => [r.student.name, r.latest, r.change])).toEqual([["one", 40, null], ["up", 70.25, 20.3], ["none", null, null]]);
  });
});

describe("who needs attention", () => {
  it("adds falling scores to a student already listed, and lists the rest once", () => {
    const fell = { points: -30 };
    const list = withFalls(
      [{ email: "a", reasons: { inactive: {} } }, { email: "admin", reasons: { inactive: {} } }],
      [{ email: "a", fell }, { email: "b", fell, level: 1 }, { email: "c", fell: null }],
    );
    expect(list.map((s) => [s.email, Object.keys(s.reasons), Boolean(s.inBatch)])).toEqual([["a", ["inactive", "falling"], true], ["admin", ["inactive"], false], ["b", ["falling"], true]]);
  });
});

describe("a downloaded list", () => {
  it("never lets a name run as a formula", () => {
    const text = toCsv([["Name", (r) => r.name], ["Change", (r) => r.change]], [{ name: '=HYPERLINK("x","y")', change: -5 }, { name: "Rao, Asha", change: null }]);
    expect(text).toBe('\uFEFFName,Change\r\n"\'=HYPERLINK(""x"",""y"")",-5\r\n"Rao, Asha",\r\n');
  });
});
