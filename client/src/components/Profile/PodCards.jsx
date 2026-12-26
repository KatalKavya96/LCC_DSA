import { CheckCircle2 } from "lucide-react";
import { formatTask } from "../../lib/nextMilestone";
import Card from "./stats/Card.jsx";

function progress(c) {
  if (c.type === "event_score" && !c.unavailable) return c.current == null ? `Needs ${c.target}%` : `${c.current}% of ${c.target}%`;
  return formatTask(c);
}

// Only what is still missing; the Milestones page has the whole list.
function NextMilestone({ next }) {
  const left = next.criteria.filter((c) => !c.met);
  return (
    <Card title={`Left for ${next.name}`}>
      {left.length ? (
        <ul className="flex flex-col gap-3 text-sm">
          {left.map((c) => (
            <li key={c.label} className="flex justify-between gap-4">
              <span className="min-w-0 text-muted-foreground">{c.label}</span>
              <span className="shrink-0 font-semibold">{progress(c)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 size={16} className="shrink-0 text-success" aria-hidden="true" />
          {next.criteria.length ? "Every requirement is met. An admin has to approve it." : "An admin approves this one."}
        </p>
      )}
    </Card>
  );
}

function Solved({ label, done, total }) {
  return (
    <li>
      <p className="flex justify-between gap-4 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{done} / {total}</span>
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden="true">
        <div className="h-full rounded-full bg-brand" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
    </li>
  );
}

function Practice({ practice }) {
  return (
    <Card title="Problems solved">
      <ul className="flex flex-col gap-4">
        <Solved label="Juspay OA" {...practice.juspay} />
        <Solved label="Assignments" {...practice.assignments} />
      </ul>
    </Card>
  );
}

// What an admin checks on a student's profile. The student sees the same on
// the Milestones, Juspay OA and Assignments pages.
export default function PodCards({ next, practice }) {
  return (
    <div className="grid gap-6 @2xl:grid-cols-2">
      {next && <NextMilestone next={next} />}
      <Practice practice={practice} />
    </div>
  );
}
