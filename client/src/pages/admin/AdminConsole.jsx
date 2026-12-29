import { useCallback, useContext, useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { getDropOff, getOverview } from "../../api/admin.api.js";
import Notice from "../../components/home/Notice";
import PageHeader from "../../components/PageHeader";
import Tabs from "../../components/Tabs";
import { UserContext } from "../../context/UserContext";
import { groupOf, openTab, TABS } from "../../lib/adminTabs.js";
import { dropOffRates } from "../../lib/dropOff.js";
import Milestones from "./Milestones.jsx";
import ContestScores from "./ContestScores.jsx";
import DropOff from "./DropOff.jsx";
import ReviewQueue from "./ReviewQueue.jsx";
import Students from "./Students.jsx";
import NeedsHelp from "./NeedsHelp.jsx";
import JuspayReadiness from "./JuspayReadiness.jsx";
import AssignmentProgress from "./AssignmentProgress.jsx";
import ContestDates from "./ContestDates.jsx";
import NewtonScores from "./NewtonScores.jsx";
import Announcements from "./Announcements.jsx";
import BatchReport from "./BatchReport.jsx";
import AuditLog from "./AuditLog.jsx";
import Setup from "./Setup.jsx";
import StudentScores from "./StudentScores.jsx";
import Empty from "./Empty.jsx";
import { card, errMsg, percent } from "./ui.js";

function Tile({ label, value, about, onClick }) {
  return (
    <button onClick={onClick} className="panel min-w-0 cursor-pointer p-5 text-left transition-colors hover:bg-foreground/5 max-sm:p-4">
      <span className="block text-sm text-muted-foreground">{label}</span>
      <span className="mt-1.5 block text-2xl font-extrabold tracking-tight">{value ?? "-"}</span>
      <span className="mt-1 block text-xs text-subtle-foreground">{about}</span>
    </button>
  );
}

// One page for everyone who runs LCC DSA. Faculty get it as their Home; student
// admins keep their own Home and open it from Admin in the menu.
function AdminConsole() {
  const { user } = useContext(UserContext);
  const [params, setParams] = useSearchParams();
  const tab = openTab(params);
  const group = groupOf(tab);
  const [overview, setOverview] = useState(null);
  const [batch, setBatch] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null); // a student's email

  const load = useCallback(() => {
    getOverview().then(setOverview).catch(() => {});
    getDropOff().then((d) => { setBatch(d); setError(""); }).catch((e) => setError(errMsg(e, "Couldn't load the scores")));
  }, []);
  // Again when another section opens, since marks can be added on this page.
  useEffect(() => { load(); }, [load, group.id]);

  const open = (id) => setParams({ tab: id }, { replace: true });
  const rates = batch ? dropOffRates(batch.steps) : {};
  const pending = overview?.pendingReviews;
  const firstName = user.fullname?.split(" ")[0];
  const student = selected && batch?.students.find((s) => s.email === selected);
  const waiting = <div className={card}><Empty>{error || "Loading..."}</Empty></div>;

  return (
    <div className="flex flex-col gap-6 text-foreground">
      <PageHeader title={!user.isFaculty ? "Admin" : firstName ? `Hi, ${firstName}` : "Home"}>
        {user.isFaculty && (
          <Link to="/workspace/calendar" className="flex items-center gap-2 py-1 text-sm font-medium text-muted-foreground hover:text-foreground">
            <CalendarDays className="size-4" aria-hidden="true" />
            Contest calendar
          </Link>
        )}
      </PageHeader>
      {user.isFaculty && <Notice />}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Students joined" value={batch?.joined} about={batch && `of ${batch.total}`} onClick={() => open("milestones")} />
        <Tile label="Average contest score" value={batch && percent(batch.average)} about="Milestone contests and mocks" onClick={() => open("contests")} />
        <Tile label="Average drop-off" value={batch && percent(rates.average)} about="At each step" onClick={() => open("dropoff")} />
        <Tile label="Waiting for review" value={pending} about="Milestone requests" onClick={() => open("reviews")} />
      </div>

      <Tabs
        label="Admin sections"
        value={group.id}
        onChange={(id) => open(TABS.find((t) => t.id === id).tabs?.[0].id ?? id)}
        tabs={TABS.map((t) => (t.id === "reviews" && pending ? { ...t, label: `${t.label} (${pending})` } : t))}
      />
      {group.tabs && <Tabs look="pill" label={group.label} value={tab} onChange={open} tabs={group.tabs} />}

      {tab === "milestones" && <Milestones />}
      {tab === "attention" && (batch ? <NeedsHelp batch={batch} onOpen={setSelected} onOverviewChanged={load} /> : waiting)}
      {tab === "juspay" && (batch ? <JuspayReadiness batch={batch} onOpen={setSelected} /> : waiting)}
      {tab === "contests" && (batch ? <ContestScores batch={batch} onOpen={setSelected} /> : waiting)}
      {tab === "dropoff" && (batch ? <DropOff batch={batch} onOpen={setSelected} /> : waiting)}
      {tab === "reviews" && <ReviewQueue onChanged={load} />}
      {tab === "accounts" && (
        <>
          {overview && (
            <p className="text-sm text-muted-foreground">
              {overview.students} accounts, {overview.onboarded} finished signing up, {overview.verified} verified LeetCode, {overview.notJoined} on the list haven&apos;t joined.
            </p>
          )}
          <Students onOverviewChanged={load} />
        </>
      )}
      {tab === "assignments" && <AssignmentProgress />}
      {tab === "dates" && <ContestDates />}
      {tab === "newton" && <NewtonScores />}
      {tab === "announcements" && <Announcements />}
      {tab === "report" && <BatchReport />}
      {tab === "audit" && <AuditLog />}
      {tab === "setup" && <Setup />}
      {student && <StudentScores student={student} batch={batch} onClose={() => setSelected(null)} onChanged={load} />}
    </div>
  );
}

export default AdminConsole;
