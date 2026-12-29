import MilestoneBadge from "./MilestoneBadge";
import { milestoneColor } from "../../lib/milestoneColor";
import "./milestones.css";

const TAGS = { admin: "LCC Admin", faculty: "LCC Faculty" };

export function LccTag({ tag }) {
  return (
    <span className="shrink-0 whitespace-nowrap rounded bg-brand/15 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-brand">{TAGS[tag]}</span>
  );
}

// A student's name the way the whole site shows it. `level` is the approved
// milestone, never the predicted one, which only the student and admins see.
// The badge says the level too, so it doesn't depend on colour or movement.
// `lccTag` ("admin" or "faculty") adds a tag, so people can see who runs LCC DSA.
// `full` wraps a long name instead of cutting it off.
export default function StudentName({ name, level = 0, badge = true, lccTag = null, full = false, className = "" }) {
  const tag = TAGS[lccTag] && <LccTag tag={lccTag} />;
  const fit = full ? "break-words" : "truncate";
  if (!level) {
    if (!tag) return <span className={`${fit} ${className}`}>{name}</span>;
    return (
      <span className={`inline-flex max-w-full min-w-0 items-center gap-1.5 align-bottom ${className}`}>
        <span className={fit}>{name}</span>
        {tag}
      </span>
    );
  }
  return (
    <span className={`inline-flex max-w-full min-w-0 items-center gap-1.5 align-bottom ${className}`}>
      <span className={`ms-name ${full ? "ms-name-full" : ""}`} data-level={level}>
        <span className="ms-name-text" style={{ color: milestoneColor(level) }}>{name}</span>
        <span className="ms-sweep" aria-hidden="true"><span data-name={name} /></span>
      </span>
      {badge && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-bold" style={{ color: milestoneColor(level) }}>
          <MilestoneBadge level={level} size={22} />
          <span aria-hidden="true">M{level}</span>
        </span>
      )}
      {tag}
    </span>
  );
}
