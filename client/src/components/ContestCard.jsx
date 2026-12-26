import PlatformLogo from "./Profile/stats/PlatformLogo";
import { indiaDay, indiaTime } from "../lib/indiaTime";

const blinkStyle = (
  <style>{`
    @keyframes blink-on-off {
      0%, 100% { opacity: 1; }
      50% { opacity: 0; }
    }
    .dot-blink {
      animation: blink-on-off 1.5s step-start infinite;
    }
  `}</style>
);

const ROW = "flex flex-col py-5 gap-2.5";

// A day of milestone contests. Nothing to open, so it isn't a link.
export function MilestoneContestCard({ heldAt, hasStartTime, names }) {
  return (
    <div className={ROW}>
      <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-muted-foreground">
        <span className="size-2.5 shrink-0 rounded-full bg-[#0673f9]" />
        <span>{indiaDay(heldAt).split("-").reverse().join("-")}</span>
        <span>{hasStartTime ? indiaTime(heldAt) : "Time to be announced"}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {names.map((name) => (
          <span key={name} className="rounded-md bg-[#0673f9] px-2 py-0.5 text-sm font-semibold text-white">{name}</span>
        ))}
      </div>
    </div>
  );
}

function ContestCard({ start, end, host, event, href }) {
  const startDay = indiaDay(start);
  const endDay = indiaDay(end);
  const isToday = startDay === indiaDay(new Date());
  const formatDay = (day) => day.split("-").reverse().join("-"); // DD-MM-YYYY

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className={`${ROW} transition-colors cursor-pointer group`}
    >
      <div className="flex flex-wrap items-center text-muted-foreground text-sm font-medium gap-3">
        <div className="flex items-center gap-3">
          {isToday ? (
            <>
              {blinkStyle}
              <span
                className="dot-blink w-2.5 h-2.5 rounded-full bg-success flex-shrink-0 shadow-[0_0_8px_var(--success)]"
              />
            </>
          ) : (
            <div className="w-2.5 h-2.5 rounded-full bg-primary flex-shrink-0"></div>
          )}
          {isToday ? (
            <span className="text-success font-bold tracking-wide">
              Today
            </span>
          ) : (
            <span>{formatDay(startDay)}</span>
          )}
        </div>
        <span>
          {startDay === endDay
            ? `${indiaTime(start)} - ${indiaTime(end)}`
            : `${indiaTime(start)} - ${formatDay(endDay)} ${indiaTime(end)}`}
        </span>
      </div>

      <div className="flex items-center gap-3 pl-1">
        {host === "leetcode.com" && <PlatformLogo platform="leetcode" className="h-4 w-4" />}
        <span className="text-foreground font-semibold text-base leading-snug line-clamp-2">
          {event}
        </span>
      </div>
    </a>
  );
}

export default ContestCard;
