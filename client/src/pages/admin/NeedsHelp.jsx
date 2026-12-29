import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Copy } from "lucide-react";
import { listNeedsHelp } from "../../api/admin.api.js";
import Tabs from "../../components/Tabs";
import StudentName from "../../components/milestones/StudentName";
import { batchLabel } from "../../lib/batch.js";
import { withFalls } from "../../lib/needsHelp.js";
import { card, input, ghost, errMsg, percent } from "./ui.js";
import DownloadList from "./DownloadList.jsx";
import Empty from "./Empty.jsx";
import NoteLine from "./NoteLine.jsx";
import StudentDetail from "./StudentDetail.jsx";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function missingText({ level, type, label, current, target }) {
  const goal = `for M${level}`;
  if (type === "questions_total") return `${plural(target - current, "more question")} ${goal} (${current} of ${target})`;
  if (type === "sheet_complete") return `${plural(target - current, "more problem")} ${goal}: ${label} (${current} of ${target})`;
  if (type === "peak_rating") return `${current == null ? "No contest rating yet" : `Peak rating ${current}`}, needs ${target} ${goal}`;
  if (type === "contest_badge") return `${label} ${goal} (${current ? `has ${current}` : "no badge yet"})`;
  if (type === "admin_check") return `${label} ${goal}, then an admin approves it`;
  return `${label}: ${current == null ? "no score yet" : `best is ${current}%`}, needs ${target}%`;
}

// Closest first. Someone with no score or rating yet comes last, and so does
// anything without a number, such as a badge.
const progressOf = ({ current, target }) => (typeof current === "number" ? current / target : 0);
// No visible activity at all counts as the longest break.
const idleDays = ({ days }) => days ?? Infinity;
const byJoined = (a, b) => new Date(a.joinedAt) - new Date(b.joinedAt);

const UNVERIFIED = {
  setup: () => "Hasn't finished signing up",
  not_found: (s) => `LeetCode has no user called "${s.leetcode}"`,
  unverified: () => "Added a username but hasn't verified it",
};
const NOT_UPDATING = {
  not_found: (s) => `LeetCode has no user called "${s.leetcode}" any more`,
  never: () => "Verified, but their numbers have never loaded",
  stale: (s) => `Last updated ${plural(s.reasons.notUpdating.days, "day")} ago`,
};

const move = (points) => (Math.round(points) ? `${points > 0 ? "rose" : "fell"} ${Math.abs(Math.round(points))}` : "stayed level");
const fallText = ({ from, to, points, classPoints }) =>
  `${from.title}: ${percent(from.percent)}, ${to.title}: ${percent(to.percent)}. They ${move(points)}, the class ${move(classPoints)}`;

const groups = (inactiveAfterDays) => [
  {
    id: "inactive",
    label: "Inactive",
    about: `Verified students with no LeetCode activity for ${inactiveAfterDays} days or more. Longest break first.`,
    text: (s) => (s.reasons.inactive.days == null ? "No activity visible on LeetCode" : `Inactive for ${plural(s.reasons.inactive.days, "day")}`),
    sort: (a, b) => (idleDays(a.reasons.inactive) === idleDays(b.reasons.inactive) ? 0 : idleDays(b.reasons.inactive) - idleDays(a.reasons.inactive)),
  },
  {
    id: "oneAway",
    label: "One step away",
    about: "One requirement left for their next milestone. Closest first.",
    text: (s) => missingText(s.reasons.oneAway),
    sort: (a, b) => progressOf(b.reasons.oneAway) - progressOf(a.reasons.oneAway),
  },
  {
    id: "falling",
    label: "Falling scores",
    about: "Their latest mark dropped by 10 points or more, and by at least 10 more than the class. A paper that was hard for everyone doesn't count. Biggest fall first.",
    text: (s) => fallText(s.reasons.falling),
    sort: (a, b) => a.reasons.falling.points - b.reasons.falling.points,
  },
  {
    id: "unverified",
    label: "Not verified",
    about: "Until they verify LeetCode, nothing they solve counts. Waiting longest first.",
    text: (s) => UNVERIFIED[s.reasons.unverified](s),
    sort: byJoined,
  },
  {
    id: "notUpdating",
    label: "Not updating",
    about: "Verified, but the site can't get their latest LeetCode numbers, so it can't tell whether they're practising.",
    text: (s) => NOT_UPDATING[s.reasons.notUpdating.why](s),
    sort: byJoined,
  },
];

function NeedsHelp({ batch, onOpen, onOverviewChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("inactive");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(null);

  const load = useCallback(
    () => listNeedsHelp().then(setData).catch((e) => setError(errMsg(e, "Couldn't load students"))),
    [],
  );
  useEffect(() => { load(); }, [load]);

  if (!data || !batch) return <div className={card}><Empty>{error || "Loading..."}</Empty></div>;

  const everyone = withFalls(data.students, batch.students);
  const all = groups(data.inactiveAfterDays);
  const group = all.find((g) => g.id === tab);
  const query = q.trim().toLowerCase();
  const inGroup = everyone.filter((s) => s.reasons[tab]);
  const students = inGroup
    .filter((s) => [s.name, s.email, s.group].some((v) => v.toLowerCase().includes(query)))
    .sort(group.sort);

  const copyEmails = async () => {
    try {
      await navigator.clipboard.writeText(students.map((s) => s.email).join(", "));
      toast.success(`Copied ${plural(students.length, "email")}`);
    } catch {
      toast.error("Couldn't copy the emails");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <Tabs
        look="pill"
        label="Reasons"
        value={tab}
        onChange={setTab}
        tabs={all.map(({ id, label }) => ({ id, label: `${label} (${everyone.filter((s) => s.reasons[id]).length})` }))}
      />
      <p className="text-sm text-muted-foreground">{group.about}</p>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or group" className={`${input} min-w-56 flex-1`} />
        <button onClick={copyEmails} disabled={!students.length} className={`${ghost} inline-flex items-center gap-2`}>
          <Copy size={14} /> Copy emails
        </button>
        <DownloadList name={group.label} students={students} columns={[["Why", (s) => group.text(s)]]} />
      </div>
      <div className={`${card} p-0`}>
        {!students.length ? <Empty>{inGroup.length ? "No students match." : "Nobody here right now."}</Empty> : (
          <ul>
            {students.map((s) => {
              const also = all.filter((g) => g.id !== tab && s.reasons[g.id]);
              return (
                <li key={s.email} className="border-t border-border first:border-t-0">
                  <button
                    onClick={() => (s.inBatch ? onOpen(s.email) : setSelected(s._id))}
                    className="grid w-full cursor-pointer gap-x-6 gap-y-2 px-5 py-4 text-left hover:bg-foreground/[0.03] md:grid-cols-2"
                  >
                    <span className="min-w-0">
                      <span className="block font-medium"><StudentName name={s.name} level={s.actual} /></span>
                      <span className="block break-words text-xs text-subtle-foreground">
                        {[s.email, s.group, batchLabel(s.graduationYear), s.inBatch && !s.inBatch.userId && "Not joined yet"].filter(Boolean).join(" · ")}
                      </span>
                      <NoteLine notes={s.inBatch?.notes} />
                    </span>
                    <span className="min-w-0 text-sm">
                      <span className="block break-words">{group.text(s)}</span>
                      {also.map((g) => (
                        <span key={g.id} className="block break-words text-xs text-subtle-foreground">Also: {g.text(s)}</span>
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {selected && <StudentDetail id={selected} onClose={() => setSelected(null)} onChanged={() => { load(); onOverviewChanged(); }} />}
    </div>
  );
}

export default NeedsHelp;
