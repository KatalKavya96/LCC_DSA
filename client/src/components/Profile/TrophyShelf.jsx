import { ChevronRight, Lock } from "lucide-react";
import { Link } from "react-router-dom";
import MilestoneBadge from "../milestones/MilestoneBadge";
import ScoreRing, { AverageRing } from "../milestones/ScoreRing";
import { milestoneColor } from "../../lib/milestoneColor";
import { short } from "../../lib/scores";
import Card from "./stats/Card.jsx";

const KINDS = { contest: "contests", mock: "mocks" };
const day = (date) => new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

// A badge with the average as a ring around it. Only the student and admins
// get the scores behind the ring, because the server sends them to no one else.
function Trophy({ level, name, kinds, events, earned }) {
  const main = kinds.find((k) => k.average != null);
  const badge = <MilestoneBadge level={level} size={64} label={name} locked={!earned} still className="max-sm:size-10" />;
  if (!main) return <span className="flex size-28 items-center justify-center max-sm:size-[60px]">{badge}</span>;
  const ring = { label: `${name} ${KINDS[main.kind]}`, average: main.average, color: milestoneColor(level), badge };
  return events
    ? <ScoreRing {...ring} passMark={main.passMark} events={events.filter((e) => e.kind === main.kind)} />
    : <AverageRing {...ring} />;
}

// All five milestones: earned ones in colour with their date, the rest locked.
// Classmates get averages only and visitors get neither scores nor averages.
export default function TrophyShelf({ milestone }) {
  const { awards, scores, averages } = milestone;
  const scored = scores?.milestones ?? averages?.map((m) => ({ ...m, kinds: m.averages })) ?? [];
  const levels = scored.length ? scored : [1, 2, 3, 4, 5].map((level) => ({ level, name: `Milestone ${level}`, kinds: [] }));
  return (
    <Card title="Milestones" aside={<span className="text-sm text-muted-foreground">{awards.length} of {levels.length} earned</span>} className="relative">
      <ol className="grid grid-cols-5 gap-2 max-sm:gap-1">
        {levels.map(({ level, name, kinds, events }) => {
          const award = awards.find((a) => a.level === level);
          return (
            <li key={level} className="flex flex-col items-center text-center">
              <Trophy level={level} name={name} kinds={kinds} events={events} earned={Boolean(award)} />
              <span className={`mt-3 text-sm font-bold ${award ? "" : "text-muted-foreground"}`}>M{level}</span>
              <span className="mt-0.5 flex items-center gap-1 text-xs text-subtle-foreground">
                {award ? day(award.awardedAt) : <><Lock size={11} aria-hidden="true" /><span className="max-sm:sr-only">Not yet</span></>}
              </span>
              {kinds.filter((k) => k.average != null).map((k) => (
                <span key={k.kind} className="mt-1.5 text-xs text-muted-foreground">
                  <span className="whitespace-nowrap">avg <span className="font-semibold text-foreground">{short(k.average)}%</span></span>{" "}
                  <span className="block">{KINDS[k.kind]}</span>
                </span>
              ))}
            </li>
          );
        })}
      </ol>
      {scored.some((m) => m.kinds.some((k) => k.average != null)) && (
        <p className="mt-6 text-xs text-subtle-foreground">A ring shows the average score, not progress.</p>
      )}
    </Card>
  );
}

function Row({ to, title, text }) {
  return (
    <Link to={to} className="group flex items-center gap-4 py-4 first:pt-0 last:pb-0">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">{text}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
    </Link>
  );
}

// The student's own way to the marks and tasks that have their own pages.
export function OwnLinks({ next, oa }) {
  const left = next?.criteria.filter((c) => !c.met).length;
  return (
    <Card title="Only you can see this">
      <div className="divide-y divide-border">
        {next && (
          <Row
            to="/workspace/milestones"
            title={`Next: ${next.name}`}
            text={left ? `${left} ${left === 1 ? "thing" : "things"} left to do` : "Everything is done. An admin has to approve it."}
          />
        )}
        <Row to="/workspace/scores" title="Your scores" text={oa.average == null ? "Every contest, mock and Juspay OA" : `Every contest and mock. Juspay mock OAs average ${short(oa.average)}%`} />
      </div>
    </Card>
  );
}
