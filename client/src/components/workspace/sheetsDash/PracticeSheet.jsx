import SheetBack from "./SheetBack";
import PageHeader from "../../PageHeader";
import SheetLoading from "./SheetLoading";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Play, RefreshCw, Star } from "lucide-react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  getSheetBySlug,
  toggleBookmarkQuestion,
  toggleSheetQuestion,
} from "../../../api/sheets.api";
import { checkLeetcodeSolves, importSolvedList } from "../../../api/assignments.api";
import { readSolvedList, SOLVED_LIST_URL } from "../../../lib/leetcodeImport";
import QuestionCompletionCheckbox from "./QuestionCompletionCheckbox";

const resourceLabels = {
  primary: "Problem",
  leetcode: "LeetCode",
  gfg: "GFG",
  video: "Video",
  article: "Article",
};
const focusClass = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand";

function PracticeQuestion({ question, onChange }) {
  const { _id, sheetId, title, links = {}, completed, bookmarked } = question;
  const [saving, setSaving] = useState(false);
  const resources = Object.entries(resourceLabels).filter(
    ([key]) => links[key] &&
      (key !== "primary" || ![links.leetcode, links.gfg, links.video, links.article].includes(links.primary)),
  );

  async function toggle(field) {
    setSaving(true);
    try {
      const save = field === "completed" ? toggleSheetQuestion : toggleBookmarkQuestion;
      const { data } = await save(sheetId, _id);
      onChange(question.topicId, _id, field, data[field]);
    } catch {
      toast.error(field === "completed" ? "Could not save progress" : "Could not update bookmark");
    } finally {
      setSaving(false);
    }
  }

  return (
    <li className="flex flex-wrap items-center gap-4 py-3.5">
      <QuestionCompletionCheckbox
        title={title}
        completed={completed}
        disabled={saving}
        onToggle={() => toggle("completed")}
      />
      <span className={`min-w-40 flex-1 break-words text-sm ${completed ? "text-muted-foreground line-through" : "text-foreground"}`}>
        {title}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {resources.map(([key, label]) => (
          <a
            key={key}
            href={links[key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${label} for ${title}`}
            className={`inline-flex items-center gap-1 rounded px-1 py-1 text-xs text-foreground/85 hover:text-brand ${focusClass}`}
          >
            {key === "video" && <Play size={15} aria-hidden="true" />}
            {label}
          </a>
        ))}
        <button
          type="button"
          disabled={saving}
          aria-pressed={bookmarked}
          aria-label={`Bookmark ${title}`}
          onClick={() => toggle("bookmarked")}
          className={`rounded p-1 hover:text-warning ${focusClass} ${bookmarked ? "text-warning" : "text-muted-foreground"}`}
        >
          <Star size={17} fill={bookmarked ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

function PracticePart({ part, parentLabel, onChange }) {
  const details = useRef(null);
  const summary = useRef(null);

  function goBack() {
    details.current.open = false;
    summary.current.focus();
  }
  return (
    <details ref={details} className="group/part">
      <summary ref={summary} className={`flex cursor-pointer list-none flex-wrap items-center gap-3 py-5 text-foreground [&::-webkit-details-marker]:hidden ${focusClass}`}>
        <span className="flex-1 font-semibold">{part.code}. {part.name}</span>
        <span className="text-sm text-muted-foreground">{part.solved} / {part.total}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </summary>
      <div className="divide-y divide-border pb-6">
        {part.questions.length > 0 && (
          <ul className="divide-y divide-border">
            {part.questions.map((question) => (
              <PracticeQuestion key={question._id} question={question} onChange={onChange} />
            ))}
          </ul>
        )}
        {part.children.map((child) => (
          <PracticePart
            key={child._id}
            part={child}
            parentLabel={part.name}
            onChange={onChange}
          />
        ))}
        <SheetBack onClick={goBack}>Back to {parentLabel}</SheetBack>
      </div>
    </details>
  );
}

const INTERVIEW_150 = "leetcode-top-interview-150";

const ticked = (count) => `${count} more ${count === 1 ? "problem" : "problems"} ticked from LeetCode`;
const reasonFor = ({ response }, fallback) =>
  (response?.status < 500 && response.data?.message) || fallback;

// Adds everything the student solved before joining, from a page they copy.
function SolvedListImport({ onFound }) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    let list;
    try {
      list = readSolvedList(text);
    } catch (error) {
      toast.error(error.message);
      return;
    }
    setSaving(true);
    try {
      const { added } = await importSolvedList(list);
      setText("");
      if (added) await onFound();
      toast.success(added ? ticked(added) : "Everything on that list was already ticked");
    } catch (error) {
      toast.error(reasonFor(error, "Could not add your solves. Try again shortly."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <details className="group w-full border-t border-border pt-4">
      <summary className={`flex cursor-pointer list-none items-center justify-between gap-3 rounded font-semibold text-foreground [&::-webkit-details-marker]:hidden ${focusClass}`}>
        Add everything you have ever solved
        <ChevronDown size={16} className="group-open:rotate-180" aria-hidden="true" />
      </summary>
      <form onSubmit={submit} className="mt-4 flex flex-col items-start gap-4">
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>On a laptop, sign in to LeetCode in this browser.</li>
          <li>
            Open{" "}
            <a href={SOLVED_LIST_URL} target="_blank" rel="noopener noreferrer" className={`rounded text-brand hover:underline ${focusClass}`}>
              your solved list
            </a>
            . It is a page of plain text from LeetCode.
          </li>
          <li>Select all of it, copy it and paste it here.</li>
        </ol>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={3}
          spellCheck={false}
          aria-label="Your solved list from LeetCode"
          placeholder="Paste here"
          className={`w-full rounded-lg border border-input bg-transparent p-3 font-mono text-xs text-foreground ${focusClass}`}
        />
        <button
          type="submit"
          disabled={saving || !text.trim()}
          className={`rounded font-semibold text-brand hover:underline disabled:opacity-60 ${focusClass}`}
        >
          {saving ? "Adding..." : "Add my solves"}
        </button>
      </form>
    </details>
  );
}

// LeetCode shows other sites only an account's last 20 accepted submissions, so
// anything older comes from the student.
function LeetcodeCheck({ onFound }) {
  const [checking, setChecking] = useState(false);

  async function check() {
    setChecking(true);
    try {
      const { interview150 } = await checkLeetcodeSolves();
      if (interview150) await onFound();
      toast.success(interview150 ? ticked(interview150) : "Nothing new in your last 20 accepted submissions");
    } catch (error) {
      toast.error(reasonFor(error, "LeetCode isn't answering. Try again shortly."));
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="panel mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 text-sm text-muted-foreground">
      <p className="max-w-xl">
        With a verified LeetCode account, new solves are ticked for you from your last 20 accepted
        submissions. Add older ones once, below.
      </p>
      <button
        type="button"
        onClick={check}
        disabled={checking}
        className={`inline-flex items-center gap-2 rounded font-semibold text-brand hover:underline disabled:opacity-60 ${focusClass}`}
      >
        <RefreshCw size={15} className={checking ? "animate-spin" : ""} aria-hidden="true" />
        {checking ? "Checking..." : "Check my LeetCode"}
      </button>
      <SolvedListImport onFound={onFound} />
    </div>
  );
}

function buildParts(topics) {
  const childrenByParent = new Map();
  for (const topic of topics) {
    const parent = topic.parentTopicId ?? null;
    if (!childrenByParent.has(parent)) childrenByParent.set(parent, []);
    childrenByParent.get(parent).push(topic);
  }

  function buildPart(topic) {
    const children = (childrenByParent.get(topic._id) ?? []).map(buildPart);
    return {
      ...topic,
      children,
      total: children.reduce((total, child) => total + child.total, topic.questions.length),
      solved: children.reduce(
        (solved, child) => solved + child.solved,
        topic.questions.filter((question) => question.completed).length,
      ),
    };
  }

  return (childrenByParent.get(null) ?? []).map(buildPart);
}

function SheetContent({ slug }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSheetBySlug(slug)
      .then(({ data }) => { if (active) setData(data); })
      .catch((error) => {
        if (active) setError(error.response?.data?.message || "Could not load this sheet");
      });
    return () => { active = false; };
  }, [slug]);

  function updateQuestion(topicId, questionId, field, value) {
    setData((previous) => ({
      ...previous,
      topics: previous.topics.map((topic) => topic._id === topicId
        ? {
            ...topic,
            questions: topic.questions.map((question) => question._id === questionId
              ? { ...question, [field]: value }
              : question),
          }
        : topic),
    }));
  }

  if (error || !data) {
    return (
      <>
        <SheetBack to="/workspace/sheets">Sheets</SheetBack>
        {error ? <p role="alert">{error}</p> : <SheetLoading />}
      </>
    );
  }

  const { sheet, topics } = data;
  const parts = buildParts(topics);
  const solved = parts.reduce((total, part) => total + part.solved, 0);
  const bookmarked = topics.reduce((total, topic) => (
    total + topic.questions.filter((question) => question.bookmarked).length
  ), 0);

  return (
    <div>
      <SheetBack to="/workspace/sheets">Sheets</SheetBack>
      <PageHeader
        title={sheet.name}
        text={
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            <span>{solved} of {sheet.totalQuestions} solved</span>
            <span>{bookmarked} bookmarked</span>
            {/^https?:\/\//.test(sheet.source) && (
              <a href={sheet.source} target="_blank" rel="noopener noreferrer" className={`rounded text-brand hover:underline ${focusClass}`}>
                Course link
              </a>
            )}
          </span>
        }
      />
      {slug === INTERVIEW_150 && (
        <LeetcodeCheck onFound={() => getSheetBySlug(slug).then(({ data }) => setData(data))} />
      )}
      <div className="panel mt-8 divide-y divide-border py-2">
      {parts.map((part) => <PracticePart
        key={part._id}
        part={part}
        parentLabel="sheet overview"
        onChange={updateQuestion}
      />)}
      </div>
    </div>
  );
}

export default function PracticeSheet() {
  const { slug } = useParams();
  return <SheetContent key={slug} slug={slug} />;
}
