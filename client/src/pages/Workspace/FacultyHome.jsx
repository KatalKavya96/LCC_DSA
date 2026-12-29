import { useContext, useEffect, useState } from "react";
import { CalendarDays, ChevronRight, CircleDashed, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { listByMilestone } from "../../api/admin.api";
import Notice from "../../components/home/Notice";
import MilestoneBadge from "../../components/milestones/MilestoneBadge";
import StudentName from "../../components/milestones/StudentName";
import { UserContext } from "../../context/UserContext";
import { batchLabel } from "../../lib/batch";
import { countByLevel, daysAgo, pickStudents } from "../../lib/faculty";
import { milestoneColor } from "../../lib/milestoneColor";

const LEVELS = [1, 2, 3, 4, 5, 0]; // 0 is everyone still working towards M1
const PAGE = 50;

const nameOf = (level) => (level ? `Milestone ${level}` : "No milestone yet");

function LevelButton({ level, count, active, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`panel flex cursor-pointer flex-col items-center gap-2 border-2 px-2 py-5 text-center transition-colors max-sm:py-4 ${active ? "" : "border-transparent hover:bg-foreground/5"}`}
      style={active ? { borderColor: level ? milestoneColor(level) : "var(--foreground)" } : undefined}
    >
      {level ? <MilestoneBadge level={level} size={44} still /> : <CircleDashed size={44} strokeWidth={1.25} className="text-muted-foreground" aria-hidden="true" />}
      <span className="text-2xl font-extrabold leading-none tracking-tight">{count ?? "-"}</span>
      <span className="text-xs font-medium text-muted-foreground">{level ? `Milestone ${level}` : "None yet"}</span>
    </button>
  );
}

function Student({ student: s }) {
  const details = [s.enrollmentNo || `@${s.username}`, batchLabel(s.graduationYear)].filter(Boolean).join(" · ");
  return (
    <li className="border-t border-border first:border-t-0">
      <Link to={`/workspace/profile/${s.username}`} className="flex items-center gap-4 px-6 py-4 hover:bg-foreground/[0.03] max-sm:px-4">
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 font-medium"><StudentName name={s.fullname || s.username} level={s.actual} /></span>
          <span className="mt-0.5 block text-xs text-subtle-foreground">
            {details}
            {!s.verified && <span className="text-warning"> · LeetCode not verified</span>}
          </span>
          {s.readyFor && <span className="mt-0.5 block text-xs font-semibold text-success">Ready for M{s.readyFor}</span>}
        </span>
        <span className="w-20 shrink-0 text-right text-sm font-bold">
          {s.totalQuestions ?? "-"}
          <span className="block text-xs font-normal text-subtle-foreground">questions</span>
        </span>
        <span className="w-20 shrink-0 text-right text-sm max-sm:hidden">
          {s.peakRating ?? "-"}
          <span className="block text-xs text-subtle-foreground">peak rating</span>
        </span>
        <span className="w-24 shrink-0 text-right text-sm max-md:hidden">
          {daysAgo(s.lastActiveAt)}
          <span className="block text-xs text-subtle-foreground">last active</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-subtle-foreground" aria-hidden="true" />
      </Link>
    </li>
  );
}

// Home for faculty: who has reached each milestone. A student is listed under
// the highest one they have been awarded, as on the leaderboard.
export default function FacultyHome() {
  const { user } = useContext(UserContext);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [level, setLevel] = useState(1);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let active = true;
    listByMilestone().then((d) => { if (active) setData(d); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, []);

  const pick = (next) => { setLevel(next); setQuery(""); setShown(PAGE); };
  const students = data?.students ?? [];
  const counts = countByLevel(students);
  const found = pickStudents(students, { level, query });
  const searching = Boolean(query.trim());
  const firstName = user.fullname?.split(" ")[0];

  return (
    <div className="flex flex-col gap-6 text-foreground">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{firstName ? `Hi, ${firstName}` : "Home"}</p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight max-sm:text-2xl">Students by milestone</h1>
          {data && (
            <p className="mt-1.5 text-sm text-muted-foreground">
              {students.length}{data.listed > 0 && ` of ${data.listed}`} students have joined
            </p>
          )}
        </div>
        <Link to="/workspace/calendar" className="flex items-center gap-2 py-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <CalendarDays className="size-4" aria-hidden="true" />
          Contest calendar
        </Link>
      </header>
      <Notice />

      <div role="group" aria-label="Milestone" className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {LEVELS.map((lvl) => (
          <LevelButton key={lvl} level={lvl} count={data ? counts[lvl] ?? 0 : null} active={!searching && level === lvl} onClick={() => pick(lvl)} />
        ))}
      </div>

      <section aria-label={searching ? "Search results" : nameOf(level)} className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">
            {searching ? "Search results" : nameOf(level)}
            {data && <span className="ml-2 text-sm font-normal text-muted-foreground">{found.length}</span>}
          </h2>
          <label className="flex h-10 w-72 items-center gap-2 rounded-lg bg-card px-3.5 text-sm focus-within:outline-2 focus-within:outline-brand max-sm:w-full">
            <Search size={15} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">Search all students</span>
            <input
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }}
              placeholder="Name or enrollment no"
              className="w-full bg-transparent outline-none placeholder:text-subtle-foreground"
            />
          </label>
        </div>
        <div className="panel p-0">
          {failed ? (
            <p role="alert" className="p-8 text-center text-sm text-destructive">Couldn't load the students. Reload the page to try again.</p>
          ) : !data ? (
            <p role="status" className="animate-pulse p-8 text-center text-sm text-subtle-foreground">Loading...</p>
          ) : !found.length ? (
            <p className="p-8 text-center text-sm text-subtle-foreground">{searching ? "No student matches." : "No one here yet."}</p>
          ) : (
            <ul>{found.slice(0, shown).map((s) => <Student key={s._id} student={s} />)}</ul>
          )}
        </div>
        {found.length > shown && (
          <button type="button" onClick={() => setShown((n) => n + PAGE)} className="cursor-pointer self-center rounded-lg bg-card px-4 py-2 text-sm font-medium">
            Show more
          </button>
        )}
      </section>
    </div>
  );
}
