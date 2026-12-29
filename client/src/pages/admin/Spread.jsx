// How many students got each ten percent in one contest.
export default function Spread({ event, passMark = null }) {
  const most = Math.max(...event.bands);
  return (
    <figure>
      <figcaption className="text-sm font-medium">{event.title}</figcaption>
      <div className="relative mt-7 flex h-24 items-end gap-0.5 border-b border-border">
        {passMark !== null && (
          <span className="pointer-events-none absolute inset-y-0 z-10 border-l-2 border-dashed border-foreground/60" style={{ left: `${passMark}%` }}>
            <span className="absolute -top-6 right-1/2 translate-x-1/2 whitespace-nowrap text-xs text-muted-foreground">Pass {passMark}%</span>
          </span>
        )}
        {event.bands.map((count, i) => {
          const range = i === 9 ? "90 to 100%" : `${i * 10} to ${i * 10 + 9}%`;
          return (
            <div key={range} tabIndex={0} role="img" aria-label={`${range}: ${count} students`} className="group relative flex h-full flex-1 items-end outline-none">
              <div className="w-full rounded-t bg-brand group-hover:opacity-80 group-focus-visible:opacity-80" style={{ height: `${(count / most) * 100}%` }} />
              <span className="pointer-events-none absolute -top-6 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap rounded bg-popover px-2 py-1 text-xs text-foreground shadow-lg group-hover:block group-focus-visible:block">
                {range}: <b>{count}</b>
              </span>
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-subtle-foreground"><span>0</span><span>Most in one bar: {most}</span><span>100%</span></div>
    </figure>
  );
}
