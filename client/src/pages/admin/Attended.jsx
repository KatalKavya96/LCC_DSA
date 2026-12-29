import { stageName, stageSplit } from "../../lib/dropOff.js";
import { card, share } from "./ui.js";

const PARTS = [
  { id: "passed", label: "Passed", color: "bg-success" },
  { id: "tried", label: "Sat the latest one, not passed", color: "bg-brand" },
  { id: "stopped", label: "Sat one, then missed the latest", color: "bg-warning" },
  { id: "never", label: "Never sat it", color: "bg-foreground/25" },
];

// Attendance next to results: whether those who haven't passed are still
// coming. The first need teaching, the others need a call.
function Attended({ stages }) {
  const rows = stages.filter((s) => s.from);
  const worst = rows.filter((s) => s.stopped).sort((a, b) => b.stopped - a.stopped)[0];
  if (!rows.length) return null;
  return (
    <section className={card} aria-label="Attendance and results">
      <h2 className="text-lg font-bold">
        {worst
          ? `${worst.stopped} of the ${worst.stopped + worst.tried} who sat the ${stageName(worst)} without passing missed the latest one`
          : "Attendance and results"}
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Students who came and didn&apos;t pass need help with the problems. Students who stopped coming need a call first. This shows who, not why.
      </p>
      <ul className="mt-6 flex flex-col gap-6">
        {rows.map((s) => (
          <li key={s.id}>
            <p className="text-sm font-medium">{stageName(s)} <span className="font-normal text-subtle-foreground">{s.from} students needed it</span></p>
            <div className="mt-2 flex h-5 gap-0.5 overflow-hidden rounded" aria-hidden="true">
              {PARTS.filter((p) => s[p.id]).map((p) => <div key={p.id} className={p.color} style={{ width: `${(s[p.id] / s.from) * 100}%` }} />)}
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-muted-foreground">
              {PARTS.filter((p) => s[p.id]).map((p) => (
                <li key={p.id} className="flex items-center gap-1.5">
                  <span className={`size-2.5 shrink-0 rounded-sm ${p.color}`} aria-hidden="true" />
                  {p.label}: <b className="text-foreground">{s[p.id]}</b> ({share(s[p.id], s.from)})
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AttendedByStage({ stages, students }) {
  return <Attended stages={stages.map((s) => ({ ...s, ...stageSplit(s, students) }))} />;
}
