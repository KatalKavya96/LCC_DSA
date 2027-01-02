import { LEETCODE_150_SLUG } from "../config/milestoneDefaults.js";
import { Sheet } from "../models/sheet.models.js";
import { SheetQuestion } from "../models/sheetQuestion.models.js";
import { User } from "../models/user.models.js";
import { UserSheetProgress } from "../models/userSheetProgress.models.js";
import { sameHandle } from "../utils/handles.js";
import { remember } from "../utils/remember.js";
import { confirmAssignments } from "./assignment.service.js";

// LeetCode's name for a problem -> its id in the Interview 150 sheet.
const interview150 = remember(async () => {
  const sheet = await Sheet.findOne({ slug: LEETCODE_150_SLUG }).select("_id").lean();
  const questions = sheet ? await SheetQuestion.find({ sheetId: sheet._id }).select("links.leetcode").lean() : [];
  const ids = new Map(questions.map((q) => [q.links?.leetcode?.match(/\/problems\/([^/?#]+)/)?.[1], q._id]));
  return { sheetId: sheet?._id, ids };
});

// Ticks Interview 150 problems among accepted submissions. It never unticks one:
// LeetCode shows only the last 20, so a missing problem says nothing.
async function tickInterview150(userId, submissions) {
  const { sheetId, ids } = await interview150();
  const solvedAt = new Map(); // question id -> first time seen
  for (const s of submissions) {
    const id = ids.get(s.titleSlug) && String(ids.get(s.titleSlug));
    if (id && !(solvedAt.get(id) <= s.solvedAt)) solvedAt.set(id, s.solvedAt);
  }
  if (!solvedAt.size) return 0;

  const done = await UserSheetProgress.find({ userId, questionId: { $in: [...solvedAt.keys()] }, completed: true })
    .select("questionId").lean();
  for (const { questionId } of done) solvedAt.delete(String(questionId));
  if (!solvedAt.size) return 0;
  await UserSheetProgress.bulkWrite(
    [...solvedAt].map(([questionId, completedAt]) => ({
      updateOne: {
        filter: { userId, questionId },
        update: { $set: { sheetId, completed: true, completedAt } },
        upsert: true,
      },
    })),
    { ordered: false },
  );
  return solvedAt.size;
}

async function ownsAccount(userId, username) {
  const user = await User.findById(userId).select("connectedPlatforms").lean();
  const account = user?.connectedPlatforms?.find((p) => p.platform === "leetcode");
  return Boolean(account?.isVerified) && sameHandle(account.username, username);
}

// Ticks the problems in a list the student copied from LeetCode while signed in
// (client/src/lib/leetcodeImport.js). The list can be edited, so it proves no
// more than a tick by hand and never confirms assignments. Returns how many
// problems were new, or null when the list is from another account.
export async function importInterview150(userId, username, slugs) {
  if (!(await ownsAccount(userId, username))) return null;
  const now = new Date();
  return tickInterview150(userId, slugs.map((titleSlug) => ({ titleSlug, solvedAt: now })));
}

// Records what a LeetCode account's recent accepted submissions prove:
// [{ titleSlug, solvedAt }]. Only a verified account counts, so typing in a
// friend's username confirms nothing. Returns how many problems changed.
export async function recordLeetcodeSolves(userId, username, submissions) {
  if (!submissions.length) return { assignments: 0, interview150: 0 };
  if (!(await ownsAccount(userId, username))) return { assignments: 0, interview150: 0 };
  return {
    assignments: await confirmAssignments(userId, submissions),
    interview150: await tickInterview150(userId, submissions),
  };
}
