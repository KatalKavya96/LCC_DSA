import { useRef } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";

import { dayOf } from "../lib/contests";
import { indiaIso, indiaTime } from "../lib/indiaTime";

function EventContent({ event }) {
  const { time, names } = event.extendedProps;
  return (
    <div className={`w-full overflow-hidden whitespace-normal px-1.5 py-1 text-xs leading-tight max-sm:px-0 max-sm:text-[9px] max-sm:tracking-tight ${names ? "text-white" : "text-foreground"}`}>
      {time && <div className={names ? "" : "text-muted-foreground"}>{time}</div>}
      {(names ?? [event.title]).map((name) => <div key={name} className="font-medium break-words">{name}</div>)}
    </div>
  );
}

// Newton's blue, as on Home, so our own contests stand out from LeetCode's.
const milestoneEvent = ({ heldAt, hasStartTime, names }) => ({
  title: names.join(", "),
  // A contest without a start time takes the whole day.
  ...(hasStartTime ? { start: indiaIso(heldAt) } : { start: dayOf({ heldAt }), allDay: true }),
  classNames: ["milestone-contest"],
  backgroundColor: "#0673f9",
  borderColor: "#0673f9",
  extendedProps: { names, time: hasStartTime ? indiaTime(heldAt) : "" },
});

// `eventInfo` are LeetCode's contests, `milestones` ours from calendarEntries.
export default function Calendar({ eventInfo, milestones = [] }) {
  const positionedAtToday = useRef(false);

  function scrollToToday({ el, isToday }) {
    if (!isToday || positionedAtToday.current) return;

    requestAnimationFrame(() => {
      // Wait for FullCalendar to lay out the month grid and its scroll area.
      if (!el.isConnected || positionedAtToday.current) return;
      el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      positionedAtToday.current = true;
    });
  }

  const leetcode = (eventInfo || []).map((c) => ({
    title: c.event,
    start: indiaIso(c.start),
    end: indiaIso(c.end),
    url: c.href,
    backgroundColor: "var(--border)",
    borderColor: "var(--border)",
    extendedProps: { time: indiaTime(c.start) },
  }));
  const events = [...milestones.map(milestoneEvent), ...leetcode];

  return (
    <div className="w-full h-full relative z-10">
      <style>{`
        .fc {
          --fc-page-bg-color: transparent;
          --fc-neutral-bg-color: transparent;
          --fc-border-color: var(--border);
          
          --fc-button-text-color: var(--muted-foreground);
          --fc-button-bg-color: transparent;
          --fc-button-border-color: var(--border);
          --fc-button-hover-bg-color: var(--muted);
          --fc-button-hover-border-color: var(--border);
          --fc-button-active-bg-color: var(--muted);
          --fc-button-active-border-color: var(--border);
          
          --fc-today-bg-color: var(--accent); /* subtle dark blue/grey for today */
          font-family: inherit;
        }
        
        .fc-theme-standard .fc-scrollgrid {
          border-color: var(--border);
          border-radius: 4px;
        }

        .fc-theme-standard th {
          border-color: var(--border);
          padding: 8px 0;
        }

        .fc-theme-standard td {
          border-color: var(--border);
        }

        /* Toolbar adjustments */
        .fc .fc-toolbar {
          margin-bottom: 1.5rem !important;
        }
        
        .fc .fc-toolbar-title {
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--foreground);
        }

        @media (width < 640px) {
          .fc .fc-daygrid-event { margin-inline: 1px !important; }
          .fc .fc-toolbar-title { font-size: 1rem; }
          .fc .fc-toolbar { margin-bottom: 0.75rem !important; }
          .fc .fc-col-header-cell { font-size: 0.7rem; }
        }

        .fc .fc-button {
          border-radius: 4px;
          padding: 0.3rem 0.5rem;
          font-weight: 500;
          text-transform: capitalize;
          box-shadow: none;
          transition: all 0.2s;
        }
        
        .fc .fc-button-primary:not(:disabled):hover {
          color: var(--foreground);
        }

        .fc .fc-button-primary:not(:disabled).fc-button-active, 
        .fc .fc-button-primary:not(:disabled):active {
          color: var(--foreground);
        }

        .fc .fc-icon {
          font-size: 1.2em;
        }

        /* Header cells (Sun, Mon...) */
        .fc .fc-col-header-cell-cushion {
          color: var(--muted-foreground);
          font-weight: 500;
          font-size: 0.85rem;
        }

        /* Day cells */
        .fc .fc-day-today {
          scroll-margin-top: 88px;
        }

        .fc .fc-daygrid-day-number {
          color: var(--subtle-foreground);
          font-size: 0.8rem;
          padding: 6px 8px;
        }

        /* Events */
        .fc .fc-event {
          border-radius: 8px;
          margin: 1px 4px;
          box-shadow: none;
          transition: background-color 0.2s, border-color 0.2s;
        }
        
        .fc .fc-event:not(.milestone-contest):hover {
          background-color: var(--border) !important;
          border-color: var(--subtle-foreground) !important;
          cursor: pointer;
          transform: none;
          z-index: 5;
        }

        .fc-h-event {
          background-color: var(--border);
          border: 1px solid var(--border);
        }
      `}</style>

      <div className="panel max-sm:p-3 h-full flex flex-col">
        <FullCalendar
          plugins={[dayGridPlugin]}
          initialView="dayGridMonth"
          // Without FullCalendar's time zone add-on, a named zone means "show the
          // clock time in the string as it is", so events and now are given in India time.
          timeZone="Asia/Kolkata"
          now={() => indiaIso(new Date())}
          eventDisplay="block"
          dayCellDidMount={scrollToToday}
          headerToolbar={{
            left: "title",
            center: "",
            right: "prev,next",
          }}
          events={events}
          eventContent={(info) => <EventContent event={info.event} />}
          height="100%"
          eventClick={(info) => {
            info.jsEvent.preventDefault();
            if (info.event.url) {
              window.open(info.event.url, "_blank", "noopener,noreferrer");
            }
          }}
        />
      </div>
    </div>
  );
}
