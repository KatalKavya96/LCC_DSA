// How many students are at each milestone: { 0: 11, 1: 9 }.
export function countByLevel(students) {
  const counts = {};
  for (const { actual } of students) counts[actual] = (counts[actual] ?? 0) + 1;
  return counts;
}

// The students at one milestone. A search looks through everyone instead, so
// nobody has to know which milestone a student is at.
export function pickStudents(students, { level, query = "" }) {
  const q = query.trim().toLowerCase();
  if (!q) return students.filter((s) => s.actual === level);
  return students.filter((s) => [s.fullname, s.username, s.enrollmentNo].some((text) => text?.toLowerCase().includes(q)));
}

export function daysAgo(date, now = new Date()) {
  if (!date) return "Never";
  const days = Math.floor((now - new Date(date)) / (24 * 60 * 60 * 1000));
  if (days < 1) return "Today";
  return days === 1 ? "Yesterday" : `${days} days ago`;
}
