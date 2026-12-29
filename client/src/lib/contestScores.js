import { NEAR } from "./dropOff.js";

// The latest contest with a date, or else the last one listed.
export const latestEvent = (events) => events.filter((e) => e.heldAt).at(-1) ?? events.at(-1);

// Everyone with a result in one contest, highest first and absences last. A
// search also finds students without one. `near` just missed the pass mark. A mark from home counts only in an
// OA, so elsewhere it never reads as passed.
export function contestRows(event, students, { query = "", only = "" } = {}) {
  const all = students.map((student) => {
    const result = student.results.find((r) => r.eventId === event._id) ?? null;
    const counted = event.passMark != null && result?.percent != null && result.place !== "home";
    const passed = counted && result.percent >= event.passMark;
    return { student, result, passed, near: counted && !passed && result.percent >= event.passMark - NEAR, below: counted && !passed };
  });
  const q = query.trim().toLowerCase();
  const rows = all
    .filter((r) => !only || r[only])
    .filter(({ student: s, result }) => (q ? [s.name, s.email, s.enrollmentNo].some((text) => text?.toLowerCase().includes(q)) : result))
    .sort((a, b) => (b.result?.percent ?? -1) - (a.result?.percent ?? -1) || (a.student.name || a.student.email).localeCompare(b.student.name || b.student.email));
  const count = (key) => all.filter((r) => r[key]).length;
  return { rows, passed: count("passed"), near: count("near"), below: count("below") };
}
