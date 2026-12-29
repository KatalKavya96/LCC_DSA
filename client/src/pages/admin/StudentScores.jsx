import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { missedRate, stopText } from "../../lib/dropOff.js";
import { heldOn, PLACES } from "../../lib/scores.js";
import { card, ghost, percent, primary } from "./ui.js";
import StudentNotes from "./StudentNotes.jsx";
import StudentDetail from "./StudentDetail.jsx";

const Fact = ({ label, value }) => (
  <div>
    <p className="text-xl font-bold tracking-tight">{value}</p>
    <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
  </div>
);

// One student's contest scores and drop-off, whether or not they have joined.
function StudentScores({ student: s, batch, onClose, onChanged }) {
  const [account, setAccount] = useState(false);
  useEffect(() => {
    const close = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  if (account) return <StudentDetail id={s.userId} onClose={onClose} onChanged={onChanged} />;
  const resultOf = new Map(s.results.map((r) => [r.eventId, r]));
  return (
    <div className="covers-page fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={s.name || s.email} className="flex h-full w-full max-w-xl flex-col gap-6 overflow-y-auto border-l border-border bg-background p-8 text-foreground max-sm:p-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="break-words text-xl font-bold">{s.name || s.email}</h2>
            <p className="break-words text-sm text-subtle-foreground">{[s.name && s.email, s.enrollmentNo, s.group].filter(Boolean).join(" · ")}</p>
          </div>
          <button autoFocus onClick={onClose} className={ghost} aria-label="Close"><X size={16} /></button>
        </div>
        {s.userId ? (
          <div className="flex flex-wrap gap-3">
            <Link to={`/workspace/profile/${s.username}`} className={primary}>Open profile</Link>
            <button onClick={() => setAccount(true)} className={ghost}>Manage account</button>
          </div>
        ) : <p className="text-sm text-muted-foreground">Hasn&apos;t joined the site yet. These marks are added to their account when they do.</p>}

        <section className={card} aria-label="Summary">
          <div className="grid grid-cols-3 gap-4">
            <Fact label="Average score" value={percent(s.average)} />
            <Fact label="Contests sat" value={s.needed ? `${s.sat} of ${s.needed}` : "-"} />
            <Fact label="Missed" value={percent(missedRate(s))} />
          </div>
          {batch.stages.length > 0 && <p className="mt-5 text-sm">Where they are now: <b>{stopText(s.stop, batch.stages)}</b></p>}
          <p className="mt-2 text-xs text-subtle-foreground">
            Only contests they still needed are counted as sat or missed. A milestone contest taken from home counts as missed, and OAs aren&apos;t in the average.
          </p>
        </section>

        <StudentNotes student={s} onChanged={onChanged} />

        <section className={`${card} p-0`} aria-label="Every result">
          <h3 className="px-6 pb-3 pt-5 font-semibold">Every result</h3>
          <ul>
            {batch.events.map((e) => {
              const result = resultOf.get(e._id);
              return (
                <li key={e._id} className="flex items-center justify-between gap-4 border-t border-border px-6 py-3.5 text-sm">
                  <span className="min-w-0">
                    <span className="block break-words font-medium">{e.title}</span>
                    <span className="block text-xs text-subtle-foreground">{heldOn(e.heldAt)}</span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block font-bold">{result ? (result.percent === null ? PLACES.absent : percent(result.percent)) : "No result"}</span>
                    {result?.percent != null && <span className="block text-xs text-subtle-foreground">{result.score}/{e.maxScore} · {PLACES[result.place]}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </div>
  );
}

export default StudentScores;
