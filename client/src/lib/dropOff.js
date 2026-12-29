import { PLACES } from "./scores.js";

// Turns the drop-off report from the server into the lists the admin page shows. The rules for who counts where are on the server.
export const stageName = ({ level, kind }) => `M${level} ${kind}`;

const round = (n) => Math.round(n * 100) / 100;
const attemptText = ({ title, percent, attendance }) =>
  `${title}: ${percent === null ? PLACES[attendance] ?? "no result" : `${percent}% (${PLACES[attendance]})`}`;

const REASONS = {
  absent: "Absent",
  home: "Only took it from home",
  none: "No result",
  stopped: "Missed the latest one",
  tried: "Sat the latest one",
};

// How big the drops are, in percent. `average` is the usual loss at one step:
// the plain average of the steps, so a small late step weighs as much as the
// first. `overall` is how many of everyone never reached the last step.
export function dropOffRates(steps) {
  const drops = steps.filter((s) => s.lostText && s.from).map((s) => (s.lost / s.from) * 100);
  if (!drops.length) return { average: null, overall: null };
  return {
    average: drops.reduce((sum, rate) => sum + rate, 0) / drops.length,
    overall: (1 - steps.at(-1).count / steps[0].count) * 100,
  };
}

// The same for one student: the share of contests they missed while they still
// needed them. One taken from home counts as missed.
export const missedRate = ({ needed, sat }) => (needed ? ((needed - sat) / needed) * 100 : null);

// Where a student is now, in words.
export function stopText(stop, stages) {
  if (!stop) return "Passed everything held so far";
  return `${stop.step === "sit" ? "Didn't sit" : "Didn't pass"} the ${stageName(stages.find((s) => s.id === stop.stage))}`;
}

// Splits the students who needed a contest by whether they passed and, if not,
// whether they still come.
export function stageSplit({ id, from, sat, passed }, students) {
  const stopped = students.filter((s) => s.stop?.stage === id && s.stop.reason === "stopped").length;
  return { passed, tried: sat - passed - stopped, stopped, never: from - sat };
}

// A mark this close below the pass mark, in percentage points, just missed it.
export const NEAR = 10;

const countBy = (items, ids) => ids.map((id) => ({ ...id, count: items(id.id) })).filter((f) => f.count);
const byBest = (a, b) => (b.stop.best ?? -1) - (a.stop.best ?? -1) || (a.name || a.email).localeCompare(b.name || b.email);

function stopList(stage, step, students) {
  const name = stageName(stage);
  const inList = students.filter((s) => s.stop?.stage === stage.id && s.stop.step === step).sort(byBest);
  const sit = step === "sit";
  const matches = (s, id) => (id === "near" ? s.stop.best >= stage.passMark - NEAR : s.stop.reason === id);
  return {
    id: `${stage.id}:${step}`,
    label: sit ? `Didn't sit the ${name}` : `Didn't pass the ${name}`,
    about: sit
      ? `Never sat the ${name} in class. Anyone who took it from home comes first, best score first.`
      : `Sat the ${name} but are still below ${stage.passMark}%. Closest to passing first.`,
    students: inList,
    filters: countBy(
      (id) => inList.filter((s) => matches(s, id)).length,
      [...(sit ? [] : [{ id: "near", label: `Just missed, within ${NEAR}` }]), ...Object.entries(REASONS).map(([id, label]) => ({ id, label }))],
    ),
    matches,
    describe: ({ stop }) => ({
      line: sit ? REASONS[stop.reason] : `Best is ${stop.best}%, ${round(stage.passMark - stop.best)} short of ${stage.passMark}%`,
      detail: stop.attempts.map(attemptText).join(" · "),
    }),
  };
}

function placeList(id, label, about, students) {
  const inList = students.filter((s) => s[id].length).sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
  const titles = new Map(inList.flatMap((s) => s[id].map((h) => [h.eventId, h.title])));
  const has = (s, eventId) => s[id].some((h) => h.eventId === eventId);
  return {
    id,
    label,
    about,
    students: inList,
    filters: countBy((eventId) => inList.filter((s) => has(s, eventId)).length, [...titles].map(([eventId, title]) => ({ id: eventId, label: title }))),
    matches: has,
    describe: (s) => ({ line: s[id].map((h) => `${h.title}: ${h.score}/${h.maxScore}`).join(" · ") }),
  };
}

const byName = (a, b) => (a.name || a.email).localeCompare(b.name || b.email);

function everyoneList(stages, students) {
  const missed = (s) => s.sat < s.needed;
  const matches = (s, id) => missed(s) === (id === "missed");
  return {
    id: "everyone",
    label: "Everyone",
    about: "How many contests and mocks each student missed while they still needed them. Most missed first.",
    students: [...students].sort((a, b) => missedRate(b) - missedRate(a) || (b.needed - b.sat) - (a.needed - a.sat) || byName(a, b)),
    filters: countBy((id) => students.filter((s) => matches(s, id)).length, [{ id: "missed", label: "Missed at least one" }, { id: "came", label: "Came every time" }]),
    matches,
    describe: (s) => ({ line: `Sat ${s.sat} of ${s.needed}, ${Math.round(missedRate(s))}% missed`, detail: stopText(s.stop, stages) }),
  };
}

// Everyone, then one list for each gap between two steps, then the scores taken from home and
// the ones whose place isn't known, if any.
export function dropOffLists({ stages, students }) {
  const lists = stages.flatMap((s) => [stopList(s, "sit", students), stopList(s, "pass", students)]);
  if (!lists.length && !students.some((s) => s.home.length || s.unknown.length)) return [];
  const home = placeList("home", PLACES.home, "Every score taken from home. For a milestone contest or mock it doesn't count as a pass.", students);
  const unknown = placeList("unknown", PLACES.unknown, "There is a score, but where it was taken isn't recorded.", students);
  return [...(lists.length ? [everyoneList(stages, students)] : []), ...lists, home, ...(unknown.students.length ? [unknown] : [])];
}
