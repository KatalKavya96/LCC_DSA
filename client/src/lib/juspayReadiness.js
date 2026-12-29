const byName = (a, b) => (a.name || a.email).localeCompare(b.name || b.email);

// Every student's Juspay mock OAs, lowest latest mark first and those who took
// none at the end. Marks from home count, as on the Scores page. `change` is
// from the one they took before, in percentage points.
export function readiness({ events, students }) {
  const oas = events.filter((e) => e.kind === "oa");
  const rows = students.map((student) => {
    const marks = oas.map((e) => student.results.find((r) => r.eventId === e._id) ?? null);
    const taken = marks.filter((m) => m?.percent != null);
    const latest = taken.at(-1)?.percent ?? null;
    const change = taken.length > 1 ? Math.round((latest - taken.at(-2).percent) * 10) / 10 : null;
    return { student, marks, latest, change };
  });
  rows.sort((a, b) => (a.latest === null) - (b.latest === null) || a.latest - b.latest || byName(a.student, b.student));
  return { oas, rows };
}

export const READY_FILTERS = [
  { id: "", label: "Everyone", matches: () => true },
  { id: "none", label: "Took no mock OA", matches: (r) => r.latest === null },
  { id: "down", label: "Lower than their last one", matches: (r) => r.change < 0 },
  { id: "up", label: "Higher than their last one", matches: (r) => r.change > 0 },
];
