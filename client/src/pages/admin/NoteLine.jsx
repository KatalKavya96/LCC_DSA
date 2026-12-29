import { StickyNote } from "lucide-react";
import { noteDay } from "../../lib/notes.js";

// The latest note on a student, under their name in a list.
export default function NoteLine({ notes }) {
  if (!notes?.length) return null;
  const [{ text, by, at }] = notes;
  return (
    <span className="mt-1.5 flex items-start gap-1.5 text-xs text-muted-foreground">
      <StickyNote size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span className="line-clamp-2 min-w-0 break-words"><span className="sr-only">Note: </span>{text} ({[by, noteDay(at)].filter(Boolean).join(", ")})</span>
    </span>
  );
}
