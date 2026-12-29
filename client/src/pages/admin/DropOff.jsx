import { useState } from "react";
import { toast } from "react-hot-toast";
import { Copy } from "lucide-react";
import Tabs from "../../components/Tabs";
import { batchLabel } from "../../lib/batch.js";
import { dropOffLists, dropOffRates } from "../../lib/dropOff.js";
import { PLACES } from "../../lib/scores.js";
import { card, input, ghost, percent, share } from "./ui.js";
import Attended from "./Attended.jsx";
import DownloadList from "./DownloadList.jsx";
import Empty from "./Empty.jsx";
import NoteLine from "./NoteLine.jsx";
import Steps from "./Steps.jsx";

const PAGE = 50;
const lowerFirst = (text) => text[0].toLowerCase() + text.slice(1);
const COLUMNS = [["expected", "Needed it"], ...["present", "home", "unknown", "absent"].map((place) => [place, PLACES[place]]), ["none", "No result"], ["passed", "Passed"]];

function Attendance({ stages }) {
  return (
    <section className={`${card} px-0! pb-3!`} aria-label="Attendance">
      <div className="px-7 max-sm:px-5">
        <h2 className="text-lg font-bold">Who came each time</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">Only students who still needed it. Anyone who had already passed is left out.</p>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-subtle-foreground">
            <tr>
              <th className="px-7 py-3 font-medium max-sm:px-5">Contest or mock</th>
              {COLUMNS.map(([key, label]) => <th key={key} className="whitespace-nowrap px-4 py-3 text-right font-medium last:pr-7">{label}</th>)}
            </tr>
          </thead>
          <tbody>
            {stages.flatMap((s) => s.events).map((e) => (
              <tr key={e._id} className="border-t border-border">
                <td className="min-w-44 px-7 py-4 font-medium max-sm:px-5">
                  {e.title}
                  <span className="block text-xs font-normal text-subtle-foreground">
                    {share(e.present + e.unknown, e.expected)} sat it{!e.resultsFinal && ", results still coming in"}
                  </span>
                </td>
                {COLUMNS.map(([key]) => (
                  <td key={key} className="px-4 text-right tabular-nums last:pr-7">{e[key]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StudentRow({ student: s, line, detail, onOpen }) {
  return (
    <li className="border-t border-border first:border-t-0">
      <button onClick={onOpen} className="grid w-full cursor-pointer gap-x-6 gap-y-2 px-5 py-4 text-left hover:bg-foreground/[0.03] md:grid-cols-2">
        <span className="min-w-0">
          <span className="block font-medium">{s.name || s.email}</span>
          <span className="block break-words text-xs text-subtle-foreground">
            {[s.name && s.email, s.enrollmentNo, s.group, batchLabel(s.graduationYear), !s.userId && "Not joined yet"].filter(Boolean).join(" · ")}
          </span>
          <NoteLine notes={s.notes} />
        </span>
        <span className="min-w-0 text-sm">
          <span className="block break-words">{line}</span>
          {detail && <span className="block break-words text-xs text-subtle-foreground">{detail}</span>}
        </span>
      </button>
    </li>
  );
}

function FollowUp({ lists, onOpen }) {
  const [tab, setTab] = useState(lists[0].id);
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  const list = lists.find((l) => l.id === tab) ?? lists[0];
  const query = q.trim().toLowerCase();
  const students = list.students.filter((s) =>
    (!filter || list.matches(s, filter)) && [s.name, s.email, s.enrollmentNo, s.group].some((v) => v.toLowerCase().includes(query)));

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(students.map((s) => s.email).join(", "));
      toast.success(`Copied ${students.length} ${students.length === 1 ? "email" : "emails"}`);
    } catch {
      toast.error("Couldn't copy the emails");
    }
  };

  return (
    <section className="flex flex-col gap-6" aria-label="Student by student">
      <h2 className="mt-3 text-lg font-bold">Student by student</h2>
      <Tabs
        label="Where they stopped"
        value={list.id}
        onChange={(id) => { setTab(id); setFilter(""); setShown(PAGE); }}
        tabs={lists.map((l) => ({ id: l.id, label: `${l.label} (${l.students.length})` }))}
      />
      <p className="text-sm text-muted-foreground">{list.about}</p>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, enrollment no or group" className={`${input} min-w-56 flex-1`} />
        {list.filters.length > 1 && (
          <select aria-label="Show" value={filter} onChange={(e) => setFilter(e.target.value)} className={`${input} max-w-full`}>
            <option value="">Everyone ({list.students.length})</option>
            {list.filters.map((f) => <option key={f.id} value={f.id}>{f.label} ({f.count})</option>)}
          </select>
        )}
        <button onClick={copyEmails} disabled={!students.length} className={`${ghost} inline-flex items-center gap-2`}>
          <Copy size={14} /> Copy emails
        </button>
        <DownloadList
          name={list.label}
          students={students}
          columns={[
            ["Now", (s) => list.describe(s).line],
            ["Details", (s) => list.describe(s).detail],
            ["Average %", (s) => s.average],
            ["Sat", (s) => s.sat],
            ["Needed", (s) => s.needed],
          ]}
        />
      </div>
      <div className={`${card} p-0`}>
        {!students.length ? <Empty>{list.students.length ? "No students match." : "Nobody here right now."}</Empty> : (
          <ul>
            {students.slice(0, shown).map((s) => <StudentRow key={s.email} student={s} {...list.describe(s)} onOpen={() => onOpen(s.email)} />)}
          </ul>
        )}
      </div>
      {students.length > shown && <button onClick={() => setShown((n) => n + PAGE)} className={`${ghost} self-center`}>Show more</button>}
    </section>
  );
}

function Rate({ value, label, about }) {
  return (
    <div>
      <p className="text-3xl font-extrabold tracking-tight">{percent(value)}</p>
      <p className="mt-1.5 text-sm font-medium">{label}</p>
      <p className="mt-1 text-sm text-muted-foreground">{about}</p>
    </div>
  );
}

function DropOff({ batch, onOpen }) {
  const { steps, stages } = batch;
  const lists = dropOffLists(batch);
  const rates = dropOffRates(steps);
  const waiting = stages.flatMap((s) => s.events).filter((e) => !e.resultsFinal);

  return (
    <div className="flex flex-col gap-6">
      {stages.length ? (
        <>
          <section className={card} aria-label="Drop-off rate">
            <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
              <Rate value={rates.average} label="Average drop-off at each step" about="Of the students who reach a step, how many are lost there." />
              <Rate value={rates.overall} label="Overall drop-off" about={`Of all ${steps[0].count} students, how many haven't ${lowerFirst(steps.at(-1).label)}. Includes anyone who never came.`} />
            </div>
            {waiting.length > 0 && (
              <p className="mt-6 text-sm text-warning">
                Results are still coming in for {waiting.map((e) => e.title).join(", ")}, so the real drop-off may be lower.
              </p>
            )}
          </section>
          <Attended stages={stages} students={batch.students} />
          <Steps steps={steps} stages={stages} />
          <Attendance stages={stages} />
        </>
      ) : <div className={card}><Empty>This fills in once a milestone contest or mock has scores.</Empty></div>}
      {lists.length > 0 && <FollowUp lists={lists} onOpen={onOpen} />}
    </div>
  );
}

export default DropOff;
