import { useState } from "react";
import { toast } from "react-hot-toast";
import { addNote, removeNote } from "../../api/admin.api.js";
import { noteDay } from "../../lib/notes.js";
import { card, errMsg, input, primary } from "./ui.js";

const MAX = 500;

// Notes on one student that only admins and faculty see.
export default function StudentNotes({ student: { email, notes }, onChanged }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);

  const run = async (action, done, failed) => {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      setText("");
      setRemoving(null);
      onChanged();
    } catch (e) {
      toast.error(errMsg(e, failed));
    } finally {
      setBusy(false);
    }
  };
  const add = (e) => {
    e.preventDefault();
    run(() => addNote({ email, text }), "Note saved", "Couldn't save the note");
  };

  return (
    <section className={card} aria-label="Notes">
      <h3 className="font-semibold">Notes</h3>
      <p className="mt-1 text-xs text-subtle-foreground">Every admin and faculty member sees these. Students never do.</p>
      <form onSubmit={add} className="mt-4 flex flex-col items-start gap-3">
        <textarea aria-label="New note" required rows={2} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Spoke today, coming to the next contest" className={`${input} block w-full resize-y`} />
        <button disabled={busy || !text.trim()} className={primary}>Save note</button>
      </form>
      {notes.length > 0 && (
        <ul className="mt-5 flex flex-col">
          {notes.map((n) => (
            <li key={n._id} className="flex items-start justify-between gap-4 border-t border-border py-3.5 text-sm">
              <div className="min-w-0">
                <p className="whitespace-pre-line break-words">{n.text}</p>
                <p className="mt-0.5 text-xs text-subtle-foreground">{[n.by, noteDay(n.at)].filter(Boolean).join(", ")}</p>
              </div>
              {removing === n._id
                ? <button disabled={busy} onClick={() => run(() => removeNote(n._id), "Note removed", "Couldn't remove the note")} className="shrink-0 cursor-pointer text-xs font-semibold text-destructive">Remove for good?</button>
                : <button onClick={() => setRemoving(n._id)} className="shrink-0 cursor-pointer text-xs text-muted-foreground hover:text-foreground">Remove</button>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
