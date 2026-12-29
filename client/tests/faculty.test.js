import { describe, expect, it } from "vitest";
import { countByLevel, daysAgo, pickStudents } from "../src/lib/faculty.js";
import { navItems } from "../src/pages/Workspace/navItems.js";

const students = [
  { username: "asha", fullname: "Asha Rao", enrollmentNo: "9999010001", actual: 2 },
  { username: "dev_p", fullname: "", enrollmentNo: "", actual: 0 },
  { username: "sara", fullname: "Sara Khan", enrollmentNo: "9999010002", actual: 1 },
  { username: "tara", fullname: "Tara Bose", enrollmentNo: "9999010003", actual: 1 },
];
const names = (list) => list.map((s) => s.username);

describe("the faculty home page", () => {
  it("lists each student once, under the milestone they reached", () => {
    expect(countByLevel(students)).toEqual({ 0: 1, 1: 2, 2: 1 });
    expect(names(pickStudents(students, { level: 1 }))).toEqual(["sara", "tara"]);
    expect(pickStudents(students, { level: 5 })).toEqual([]);
  });

  it("searches every milestone by name, username or enrollment number", () => {
    expect(names(pickStudents(students, { level: 1, query: " ASHA " }))).toEqual(["asha"]);
    expect(names(pickStudents(students, { level: 1, query: "dev" }))).toEqual(["dev_p"]);
    expect(names(pickStudents(students, { level: 0, query: "010003" }))).toEqual(["tara"]);
  });

  it("says when a student was last active", () => {
    const now = new Date("2026-12-29T10:00:00Z");
    expect([null, "2026-12-29T00:00:00Z", "2026-12-28T00:00:00Z", "2026-12-20T00:00:00Z"].map((d) => daysAgo(d, now)))
      .toEqual(["Never", "Today", "Yesterday", "9 days ago"]);
  });

  it("leaves Progress out of the faculty menu only", () => {
    const labels = (user) => navItems(user).map((i) => i.label);
    expect(labels({ username: "a" })).toContain("Progress");
    expect(labels({ username: "a", isFaculty: true })).toEqual(["Home", "Practice", "Leaderboard", "Profile"]);
  });
});
