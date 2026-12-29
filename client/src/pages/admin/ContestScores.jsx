import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { contestRows, latestEvent } from "../../lib/contestScores.js";
import { NEAR } from "../../lib/dropOff.js";
import { heldOn, PLACES } from "../../lib/scores.js";
import { card, ghost, input, percent, share } from "./ui.js";
import Empty from "./Empty.jsx";
import DownloadList from "./DownloadList.jsx";
import SearchBox from "./SearchBox.jsx";
import Spread from "./Spread.jsx";

const PAGE = 50;

// Every contest with its average, and the way to choose one.
function Contests({ events, chosen, onChoose }) {
  return (
    <section className={`${card} p-0`} aria-label="Contests">
      <div className="px-6 pb-4 pt-6 max-sm:px-4">
        <h2 className="text-lg font-bold">Average in each contest</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">Choose one to see its marks below.</p>
      </div>
      <ul>
        {[...events].reverse().map((e) => (
          <li key={e._id} className="border-t border-border">
            <button
              aria-pressed={e._id === chosen}
              onClick={() => onChoose(e._id)}
              className={`grid w-full cursor-pointer items-center gap-x-6 gap-y-2.5 px-6 py-4 text-left max-sm:px-4 md:grid-cols-[14rem_1fr] ${e._id === chosen ? "bg-brand/10" : "hover:bg-foreground/[0.03]"}`}
            >
              <span className="min-w-0">
                <span className="block break-words text-sm font-medium">{e.title}</span>
                <span className="block text-xs text-subtle-foreground">{heldOn(e.heldAt)} · {e.took} took it</span>
              </span>
              <span className="flex items-center gap-3">
                <span className="h-3 min-w-0 flex-1 rounded bg-foreground/5">
                  <span className="block h-full rounded bg-brand" style={{ width: `${e.average ?? 0}%` }} />
                </span>
                <span className="w-14 shrink-0 text-right text-sm font-bold tabular-nums">{percent(e.average)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Fact({ label, value, about }) {
  return (
    <div>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold tracking-tight">{value}</p>
      {about && <p className="text-xs text-subtle-foreground">{about}</p>}
    </div>
  );
}

function Row({ row: { student: s, result, passed }, maxScore, onOpen }) {
  const place = result && result.place !== "present" && PLACES[result.place];
  return (
    <li className="border-t border-border first:border-t-0">
      <button onClick={onOpen} className="flex w-full cursor-pointer items-center gap-4 px-6 py-4 text-left hover:bg-foreground/[0.03] max-sm:px-4">
        <span className="min-w-0 flex-1">
          <span className="block break-words font-medium">{s.name || s.email}</span>
          <span className="mt-0.5 block text-xs text-subtle-foreground">{[s.enrollmentNo, s.group, !s.userId && "Not joined yet"].filter(Boolean).join(" · ")}</span>
        </span>
        <span className="w-24 shrink-0 text-right text-sm tabular-nums max-sm:hidden">
          {percent(s.average)}
          <span className="block text-xs text-subtle-foreground">average so far</span>
        </span>
        <span className="w-24 shrink-0 text-right text-sm tabular-nums">
          <span className={`font-bold ${passed ? "text-success" : ""}`}>{result ? (result.percent === null ? place : percent(result.percent)) : "No result"}</span>
          {result?.percent != null && <span className="block text-xs text-subtle-foreground">{result.score}/{maxScore}{place && ` · ${place}`}</span>}
        </span>
      </button>
    </li>
  );
}

function ContestScores({ batch, onOpen }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState("");
  const [shown, setShown] = useState(PAGE);
  const { events, students } = batch;
  if (!events.length) return <div className={card}><Empty>This fills in once a contest, mock or OA has scores.</Empty></div>;

  const event = events.find((e) => e._id === params.get("contest")) ?? latestEvent(events);
  const { rows, passed, near, below } = contestRows(event, students, { query, only });
  const hasPassMark = event.passMark != null;

  return (
    <div className="flex flex-col gap-6">
      <Contests
        events={events}
        chosen={event._id}
        onChoose={(contest) => { setParams({ tab: "contests", contest }, { replace: true }); setQuery(""); setOnly(""); setShown(PAGE); }}
      />
      <section className={card} aria-label={event.title}>
        <h2 className="text-lg font-bold">{event.title}</h2>
        {!event.resultsFinal && <p className="mt-1.5 text-sm text-warning">Results are still coming in.</p>}
        <div className="mt-5 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          <div className="grid grid-cols-2 content-start gap-6 sm:grid-cols-3">
            <Fact label="Average" value={percent(event.average)} />
            <Fact label="Median" value={percent(event.median)} />
            <Fact label="Highest" value={percent(event.highest)} />
            <Fact label="Took it" value={event.took} about={`of ${students.length} students`} />
            {hasPassMark && <Fact label="Passed" value={passed} about={`${share(passed, event.took)} of those who took it`} />}
            {hasPassMark && <Fact label="Just missed" value={near} about={`${event.passMark - NEAR} to ${event.passMark}%`} />}
          </div>
          {event.average !== null && <Spread event={{ ...event, title: "How the marks were spread" }} passMark={event.passMark} />}
        </div>
      </section>
      <section aria-label="Marks" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Marks <span className="ml-1 text-sm font-normal text-muted-foreground">{rows.length}</span></h2>
          <div className="flex flex-wrap items-center gap-2 max-sm:w-full">
            {hasPassMark && (
              <select aria-label="Show" value={only} onChange={(e) => { setOnly(e.target.value); setShown(PAGE); }} className={`${input} h-10`}>
                <option value="">Everyone</option>
                <option value="passed">Passed ({passed})</option>
                <option value="near">Just missed ({near})</option>
                <option value="below">Below the pass mark ({below})</option>
              </select>
            )}
            <SearchBox value={query} onChange={(text) => { setQuery(text); setShown(PAGE); }} />
            <DownloadList
              name={`${event.title} ${only === "near" ? "just missed" : only}`}
              students={rows.map((r) => ({ ...r.student, result: r.result }))}
              columns={[
                [`Score out of ${event.maxScore}`, (s) => s.result?.score],
                ["Percent", (s) => s.result?.percent],
                ["Taken", (s) => (s.result ? PLACES[s.result.place] : "No result")],
                ["Average so far %", (s) => s.average],
              ]}
            />
          </div>
        </div>
        <div className={`${card} p-0`}>
          {!rows.length
            ? <Empty>No students match.</Empty>
            : <ul>{rows.slice(0, shown).map((row) => <Row key={row.student.email} row={row} maxScore={event.maxScore} onOpen={() => onOpen(row.student.email)} />)}</ul>}
        </div>
        {rows.length > shown && <button onClick={() => setShown((n) => n + PAGE)} className={`${ghost} self-center`}>Show more</button>}
      </section>
    </div>
  );
}

export default ContestScores;
