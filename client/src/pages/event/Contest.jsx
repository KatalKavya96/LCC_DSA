import { useState, useEffect } from "react";
import { getContests } from "../../api/events.api";
import { getMilestoneContests } from "../../api/milestones.api";
import Calendar from "../../components/Calendar";
import ContestCard, { MilestoneContestCard } from "../../components/ContestCard";
import PageHeader from "../../components/PageHeader";
import { calendarEntries, countdownTo, daysUntil } from "../../lib/contests";

// Visitors see LeetCode's contests only. `withMilestones` adds every milestone
// contest that has a date in Admin > Manage > Contest dates.
export default function Contest({ withMilestones = false }) {
  const [milestones, setMilestones] = useState([]);
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let current = true;
    async function fetchContests() {
      try {
        setLoading(true);
        const now = new Date();
        const monthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const monthEnd = new Date(
          now.getFullYear(),
          now.getMonth() + 2,
          0,
          23,
          59,
          59,
        );

        const [list, ours] = await Promise.all([
          getContests({
            start: monthStart.toISOString(),
            end: monthEnd.toISOString(),
            platforms: "leetcode",
          }),
          withMilestones ? getMilestoneContests() : [],
        ]);
        if (!current) return;
        setMilestones(calendarEntries(ours));
        setContests(list);
        setError(null);
      } catch (err) {
        if (current) setError(err.response?.data?.message || err.message);
      } finally {
        if (current) setLoading(false);
      }
    }

    fetchContests();
    return () => { current = false; };
  }, [withMilestones]);

  // A contest day of ours stays listed until the day is over in India.
  const upcoming = [
    ...milestones.filter((m) => daysUntil(m.heldAt) >= 0).map((m) => ({ at: countdownTo(m), milestone: m })),
    ...contests.filter((c) => new Date(c.end) > new Date()).map((c) => ({ at: new Date(c.start), contest: c })),
  ].sort((a, b) => a.at - b.at);

  return (
    <div className="flex flex-col text-foreground">
      <PageHeader title="Calendar" text={`${withMilestones ? "Milestone and LeetCode contests" : "LeetCode contests"}, in India time`} />

      <div className="mt-4 flex w-full gap-6 items-stretch xl:h-[calc(100vh-240px)] xl:min-h-[600px] max-xl:flex-col-reverse">
        <div className="flex w-full xl:w-[340px] max-xl:max-h-[32rem] rounded-xl border border-(--panel-edge) bg-card flex-shrink-0 flex-col overflow-hidden h-full">
          <div className="px-7 pt-7 pb-2 flex-shrink-0">
            <h2 className="text-base font-semibold text-muted-foreground">
              Upcoming contests
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto px-7 pb-5 divide-y divide-border custom-scrollbar">
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-input"></div>
              </div>
            ) : error ? (
              <div className="text-destructive text-sm text-center py-4">
                {error}
              </div>
            ) : upcoming.length === 0 ? (
              <div className="text-subtle-foreground text-sm text-center py-4">
                No contest announced yet. New ones show up here once they are announced.
              </div>
            ) : (
              upcoming
                .slice(0, 10)
                .map(({ contest, milestone }, index) => (milestone ? (
                  <MilestoneContestCard key={index} {...milestone} />
                ) : (
                  <ContestCard
                    key={index}
                    start={contest.start}
                    end={contest.end}
                    duration={contest.duration}
                    host={contest.host}
                    event={contest.event}
                    href={contest.href}
                  />
                )))
            )}
          </div>
        </div>

        <div className="flex-1 relative h-full max-xl:min-w-0 max-xl:h-[40rem] max-xl:flex-none">
          {loading ? (
            <div className="flex justify-center items-center h-full rounded-xl border border-(--panel-edge) bg-card">
              <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-input"></div>
            </div>
          ) : error ? (
            <div className="flex justify-center items-center h-full rounded-xl border border-(--panel-edge) bg-card text-destructive text-sm">
              Failed to load contests: {error}
            </div>
          ) : (
            <Calendar eventInfo={contests} milestones={milestones} />
          )}
        </div>
      </div>
    </div>
  );
}
