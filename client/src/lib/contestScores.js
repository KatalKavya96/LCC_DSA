// The latest contest with a date, or else the last one listed.
export const latestEvent = (events) => events.filter((e) => e.heldAt).at(-1) ?? events.at(-1);

// Everyone with a result in one contest, highest first and absences last. A
// search also finds students without one. A mark from home counts only in an
// OA, so elsewhere it never reads as passed.
export function contestRows(event, students, query = "") {
  const all = students.map((student) => {
    const result = student.results.find((r) => r.eventId === event._id) ?? null;
    const passed = event.passMark != null && result?.percent != null && result.place !== "home" && result.percent >= event.passMark;
    return { student, result, passed };
  });
  const q = query.trim().toLowerCase();
  const rows = all
    .filter(({ student: s, result }) => (q ? [s.name, s.email, s.enrollmentNo].some((text) => text?.toLowerCase().includes(q)) : result))
    .sort((a, b) => (b.result?.percent ?? -1) - (a.result?.percent ?? -1) || (a.student.name || a.student.email).localeCompare(b.student.name || b.student.email));
  return { rows, passed: all.filter((r) => r.passed).length };
}
