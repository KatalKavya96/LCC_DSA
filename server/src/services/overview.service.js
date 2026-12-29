import { counts } from "../config/attendance.js";
import { StudentNote } from "../models/studentNote.models.js";
import { eventSummary } from "./batchReport.service.js";
import { loadBatch, placeOf, stepsOf } from "./dropOff.service.js";

const mean = (numbers) =>
  (numbers.length ? Math.round((numbers.reduce((sum, n) => sum + n, 0) / numbers.length) * 100) / 100 : null);

// Marks that say how someone does in milestone contests and mocks. Juspay mock
// OAs are a different kind of test, so they stay out of every average.
const averaged = ({ place, percent, kind }) =>
  (place && kind !== "oa" && counts({ attendance: place, kind }) ? [percent] : []);

// How far a mark has to drop, in percentage points, to be worth a look.
const FELL_BY = 10;

// Students whose latest mark fell well below the one before it. A harder paper
// pulls everyone down, so a fall counts only as far as it is bigger than the
// average change of the students who sat both papers. Only papers of the same
// kind and milestone are compared, and OAs apart from milestone contests.
// Pure. Returns a Map of student key to { from, to, points, classPoints }.
export function scoreFalls({ events, students }) {
  const seriesOf = (e) => `${e.level ?? ""}:${e.kind}`;
  const marks = new Map(students.map(({ key, results }) => [key, events.flatMap((event) => {
    const result = results.get(String(event._id));
    const attendance = placeOf(result);
    return attendance && counts({ attendance, kind: event.kind }) ? [{ event, percent: result.percent }] : [];
  })]));

  const changes = new Map(); // of everyone who sat both papers
  const classChange = (from, to) => {
    const id = `${from._id}:${to._id}`;
    if (!changes.has(id)) {
      changes.set(id, mean([...marks.values()].flatMap((own) => {
        const [a, b] = [from, to].map((e) => own.find((m) => m.event === e));
        return a && b ? [b.percent - a.percent] : [];
      })));
    }
    return changes.get(id);
  };

  const falls = new Map();
  for (const { key } of students) {
    const own = marks.get(key);
    const found = [own.filter((m) => m.event.kind !== "oa"), own.filter((m) => m.event.kind === "oa")].flatMap((list) => {
      const to = list.at(-1);
      const from = to && list.slice(0, -1).findLast((m) => seriesOf(m.event) === seriesOf(to.event));
      if (!from) return [];
      const points = to.percent - from.percent;
      const classPoints = classChange(from.event, to.event);
      if (points > -FELL_BY || points - classPoints > -FELL_BY) return [];
      const short = ({ event, percent }) => ({ title: event.title, percent });
      return [{ from: short(from), to: short(to), points: mean([points]), classPoints }];
    });
    if (found.length) falls.set(key, found.sort((a, b) => a.points - b.points)[0]);
  }
  return falls;
}

async function notesByEmail() {
  const notes = await StudentNote.find().sort({ createdAt: -1 }).populate("authorId", "fullname username").lean();
  return Map.groupBy(notes, (n) => n.email);
}

// Contest scores and drop-off, for the whole batch and for each student.
//   average:       of every mark that counts, null without one
//   needed / sat:  contests held while the student still needed them, and how
//                  many of those they sat
//   level:         their highest milestone, 0 for none
//   fell:          their latest mark, if it dropped (scoreFalls)
//   notes:         what admins wrote about them, newest first
//   results:       everything they have a result for. An absence has no score.
export async function batchOverview() {
  const [batch, notes] = await Promise.all([loadBatch(), notesByEmail()]);
  const { levels, events, students, total, stages, stops, turnout } = batch;
  const falls = scoreFalls(batch);
  const passMarkOf = ({ level, kind }) =>
    levels.find((l) => l.level === level)?.criteria.find((c) => c.type === "event_score" && c.eventKind === kind)?.minPercent ?? null;

  const marks = [];
  const rows = students.map(({ key, email, userId, username, name, enrollmentNo, group, graduationYear, awarded, results }) => {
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
      level: Math.max(0, ...awarded),
      average: mean(own),
      fell: falls.get(key) ?? null,
      notes: (notes.get(email) ?? []).map(({ _id, text, createdAt, authorId }) =>
        ({ _id, text, at: createdAt, by: authorId?.fullname || authorId?.username || "" })),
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
