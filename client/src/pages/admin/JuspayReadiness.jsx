import { useState } from "react";
import { READY_FILTERS, readiness } from "../../lib/juspayReadiness.js";
import { PLACES } from "../../lib/scores.js";
import DownloadList from "./DownloadList.jsx";
import Empty from "./Empty.jsx";
import SearchBox from "./SearchBox.jsx";
import { card, ghost, input, percent, share } from "./ui.js";

const PAGE = 50;
const signed = (n) => (n > 0 ? `+${n}` : String(n));

function Mark({ mark }) {
  if (!mark) return <span className="text-subtle-foreground">-</span>;
  if (mark.percent === null) return <span className="text-subtle-foreground">{PLACES.absent}</span>;
  return <>{percent(mark.percent)}{mark.place !== "present" && <span className="block text-xs text-subtle-foreground">{PLACES[mark.place]}</span>}</>;
}

// Who is ready for the Juspay OA, from the mock OAs.
function JuspayReadiness({ batch, onOpen }) {
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const { oas, rows } = readiness(batch);
  if (!oas.length) return <div className={card}><Empty>This fills in once a Juspay mock OA has scores.</Empty></div>;

  const q = query.trim().toLowerCase();
  const { matches, label } = READY_FILTERS.find((f) => f.id === filter);
  const list = rows.filter((r) => matches(r) && [r.student.name, r.student.email, r.student.enrollmentNo].some((t) => t?.toLowerCase().includes(q)));
  const took = rows.filter((r) => r.latest !== null).length;

  return (
    <div className="flex flex-col gap-6">
      <section className={card} aria-label="Mock OAs so far">
        <h2 className="text-lg font-bold">{took} of {rows.length} students have taken a Juspay mock OA</h2>
        <div className="mt-5 flex flex-wrap gap-x-12 gap-y-5">
          {oas.map((e) => (
            <div key={e._id}>
              <p className="text-sm text-muted-foreground">{e.title}</p>
              <p className="mt-1 text-xl font-bold tracking-tight">{percent(e.average)}</p>
              <p className="text-xs text-subtle-foreground">average, {e.took} took it ({share(e.took, rows.length)})</p>
            </div>
          ))}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <SearchBox value={query} onChange={(t) => { setQuery(t); setShown(PAGE); }} />
        <select aria-label="Show" value={filter} onChange={(e) => { setFilter(e.target.value); setShown(PAGE); }} className={`${input} h-10 max-w-full`}>
          {READY_FILTERS.map((f) => <option key={f.id} value={f.id}>{f.label} ({rows.filter(f.matches).length})</option>)}
        </select>
        <DownloadList
          name={`juspay mock oas ${filter && label}`}
          students={list.map((r) => ({ ...r.student, row: r }))}
          columns={[
            ...oas.map((e, i) => [`${e.title} %`, (s) => (s.row.marks[i] ? s.row.marks[i].percent ?? PLACES.absent : "")]),
            ["Change", (s) => s.row.change],
          ]}
        />
      </div>
      <div className={`${card} overflow-x-auto p-0`}>
        {!list.length ? <Empty>No students match.</Empty> : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-subtle-foreground">
              <tr>
                <th className="px-6 py-4 font-medium max-sm:px-4">Student</th>
                {oas.map((e) => <th key={e._id} className="px-3 py-4 text-right font-medium">{e.title}</th>)}
                <th className="py-4 pl-3 pr-6 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {list.slice(0, shown).map(({ student: s, marks, change }) => (
                <tr key={s.email} onClick={() => onOpen(s.email)} className="cursor-pointer border-t border-border hover:bg-foreground/[0.03]">
                  <td className="min-w-40 px-6 py-4 max-sm:px-4">
                    <button className="cursor-pointer text-left font-medium">{s.name || s.email}</button>
                    <span className="block text-xs text-subtle-foreground">{[s.enrollmentNo, s.group].filter(Boolean).join(" · ")}</span>
                  </td>
                  {marks.map((m, i) => <td key={oas[i]._id} className="px-3 text-right tabular-nums"><Mark mark={m} /></td>)}
                  <td className={`pl-3 pr-6 text-right font-bold tabular-nums ${change > 0 ? "text-success" : change < 0 ? "text-destructive" : ""}`}>{change === null ? "-" : signed(change)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {list.length > shown && <button onClick={() => setShown((n) => n + PAGE)} className={`${ghost} self-center`}>Show more</button>}
      <p className="text-xs text-subtle-foreground">Lowest latest mark first. Change is from the mock OA they took before, in percentage points; mocks aren&apos;t equally hard, so compare it with how the averages moved.</p>
    </div>
  );
}

export default JuspayReadiness;
