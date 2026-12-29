// Adds the students whose scores are falling to the ones who need help for
// another reason. They come from the marks, so some haven't joined the site.
// `inBatch` is the student's row there, null for an account that isn't on the
// student list.
export function withFalls(students, batch) {
  const rowOf = new Map(batch.map((s) => [s.email, s]));
  const known = new Set(students.map((s) => s.email));
  return [
    ...students.map((s) => {
      const inBatch = rowOf.get(s.email) ?? null;
      return { ...s, inBatch, reasons: { ...s.reasons, ...(inBatch?.fell && { falling: inBatch.fell }) } };
    }),
    ...batch.filter((s) => s.fell && !known.has(s.email)).map((s) => ({
      _id: s.userId, name: s.name || s.email, email: s.email, group: s.group, graduationYear: s.graduationYear, actual: s.level,
      inBatch: s, reasons: { falling: s.fell },
    })),
  ];
}
