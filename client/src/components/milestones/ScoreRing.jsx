import { useEffect, useId, useRef, useState } from "react";
import { short } from "../../lib/scores";

const RADIUS = 48;
const LENGTH = 2 * Math.PI * RADIUS;

const attemptPercent = ({ score, maxScore }) => `${Math.round((score / maxScore) * 10000) / 100}%`;

// With a badge, the ring goes around it and the number is written elsewhere.
function Ring({ average, passMark = null, color, badge }) {
  const text = average == null ? "NA" : `${short(average)}%`;
  const ring = (
    <svg viewBox="0 0 116 116" className={badge ? "size-28 max-sm:size-[60px]" : "size-28"} aria-hidden="true">
      <circle cx="58" cy="58" r={RADIUS} fill="none" stroke="var(--border)" strokeWidth="8" />
      <circle
        cx="58" cy="58" r={RADIUS} fill="none" stroke={color} strokeWidth="8" transform="rotate(-90 58 58)"
        strokeDasharray={`${((average ?? 0) / 100) * LENGTH} ${LENGTH}`}
        className="transition-[stroke-dasharray] duration-500 motion-reduce:transition-none"
      />
      {passMark != null && (
        <line
          x1="58" x2="58" y1="2" y2="18" stroke="var(--foreground)" strokeWidth="2.5"
          transform={`rotate(${passMark * 3.6} 58 58)`}
        />
      )}
      {!badge && <text x="58" y="52" textAnchor="middle" dominantBaseline="central" fill="var(--foreground)" fontSize={text.length > 4 ? 20 : 24} fontWeight="700">{text}</text>}
      {!badge && <text x="58" y="73" textAnchor="middle" dominantBaseline="central" fill="var(--muted-foreground)" fontSize="11">Average</text>}
    </svg>
  );
  if (!badge) return ring;
  return <span className="relative block">{ring}<span className="absolute inset-0 flex items-center justify-center">{badge}</span></span>;
}

// An average without the scores behind it, as classmates see it.
export function AverageRing({ label, average, color, badge }) {
  return (
    <div role="img" aria-label={`${label} average: ${average}%`} className="shrink-0">
      <Ring average={average} color={color} badge={badge} />
    </div>
  );
}

// An average as a ring, with the pass mark as a line across it. Hovering,
// focusing or tapping it shows the scores behind the average.
export default function ScoreRing({ label, average, passMark = null, color, events, badge }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const tipId = useId();
  const taken = events.filter((e) => e.status === "scored");

  // A tap has no "leave", so a tap elsewhere closes it.
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className={badge ? "shrink-0 sm:relative" : "relative shrink-0"}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={(e) => { if (e.pointerType === "mouse") setOpen(false); }}
    >
      <button
        type="button"
        aria-label={`${label} average: ${average == null ? "no score yet" : `${average}%`}`}
        aria-describedby={open ? tipId : undefined}
        onClick={() => setOpen(true)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="block cursor-pointer rounded-full"
      >
        <Ring average={average} passMark={passMark} color={color} badge={badge} />
      </button>
      {open && (
        <div id={tipId} role="tooltip" className={`absolute z-20 mt-2 rounded-lg text-left ${badge ? "inset-x-4 top-28 sm:inset-x-auto sm:left-1/2 sm:top-full sm:w-64 sm:-translate-x-1/2" : "left-0 top-full w-64 max-w-[70vw]"} border border-border bg-popover px-4 py-3 text-xs text-popover-foreground shadow-lg`}>
          {taken.length ? (
            <>
              <ul className="flex flex-col gap-1.5">
                {taken.map((e) => (
                  <li key={e._id} className="flex justify-between gap-3">
                    <span className="min-w-0 truncate text-muted-foreground">{e.title}</span>
                    <span className="font-semibold">{attemptPercent(e)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 flex justify-between gap-3 border-t border-border pt-2"><span>Average</span><span className="font-semibold">{average}%</span></p>
              {taken.length < events.length && <p className="mt-1 text-subtle-foreground">Only scores that count are listed.</p>}
            </>
          ) : (
            <p className="text-muted-foreground">{events.length ? "No score yet, so there is no average." : "None held yet."}</p>
          )}
          {passMark != null && <p className="mt-1 text-subtle-foreground">The line on the ring is the {passMark}% pass mark. The highest score decides the pass.</p>}
        </div>
      )}
    </div>
  );
}
