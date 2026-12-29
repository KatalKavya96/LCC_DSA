import { counts } from "../config/attendance.js";
import { eventSummary } from "./batchReport.service.js";
import { loadBatch, placeOf, stepsOf } from "./dropOff.service.js";

const mean = (numbers) =>
  (numbers.length ? Math.round((numbers.reduce((sum, n) => sum + n, 0) / numbers.length) * 100) / 100 : null);

// Marks that say how someone does in milestone contests and mocks. Juspay mock
// OAs are a different kind of test, so they stay out of every average.
const averaged = ({ place, percent, kind }) =>
  (place && kind !== "oa" && counts({ attendance: place, kind }) ? [percent] : []);

// Contest scores and drop-off, for the whole batch and for each student.
//   average:       of every mark that counts, null without one
//   needed / sat:  contests held while the student still needed them, and how
//                  many of those they sat
//   results:       everything they have a result for. An absence has no score.
export async function batchOverview() {
  const { levels, events, students, total, stages, stops, turnout } = await loadBatch();
  const passMarkOf = ({ level, kind }) =>
    levels.find((l) => l.level === level)?.criteria.find((c) => c.type === "event_score" && c.eventKind === kind)?.minPercent ?? null;

  const marks = [];
  const rows = students.map(({ key, email, userId, username, name, enrollmentNo, group, graduationYear, results }) => {
    const all = events.flatMap((event) => {
      const result = results.get(String(event._id));
      const place = placeOf(result);
      return place ? [{ event, place, result }] : [];
    });
    const own = all.flatMap(({ event, place, result }) => averaged({ place, percent: result.percent, kind: event.kind }));
    marks.push(...own);
    // Every kind, OA mocks included, whatever the student has passed since.
    const taken = (wanted) => all.filter(({ place }) => place === wanted)
      .map(({ event, result }) => ({ eventId: event._id, title: event.title, score: result.score, maxScore: event.maxScore }));
    return {
      email, userId, username, name, enrollmentNo, group, graduationYear,
      average: mean(own),
      ...turnout.get(key),
      stop: stops.get(key) ?? null,
      home: taken("home"),
      unknown: taken("unknown"),
      results: all.map(({ event, place, result }) => ({
        eventId: event._id, place,
        score: place === "absent" ? null : result.score,
        percent: place === "absent" ? null : result.percent,
      })),
    };
  });

  return {
    total,
    joined: students.filter((s) => s.userId).length,
    average: mean(marks),
    steps: stepsOf({ total, stages }),
    stages,
    events: events.map((e) => ({ ...eventSummary(e, students), passMark: passMarkOf(e) })),
    students: rows,
  };
}
