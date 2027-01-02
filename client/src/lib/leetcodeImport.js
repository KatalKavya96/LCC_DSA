// LeetCode tells only a signed-in student which problems they have ever solved.
// So the student opens this address in their own browser and pastes the answer
// here. Their password and cookies never leave LeetCode.
const PLAN = "top-interview-150";
const QUERY = `{userStatus{isSignedIn username}studyPlanV2Detail(planSlug:"${PLAN}"){planSubGroups{questions{titleSlug status}}}userProgressQuestionList(filters:{skip:0,limit:5000,questionStatus:SOLVED}){questions{titleSlug}}}`;
export const SOLVED_LIST_URL = `https://leetcode.com/graphql/?query=${encodeURIComponent(QUERY)}`;

// PAST_SOLVED is a problem solved before the student started the study plan.
const SOLVED = ["SOLVED", "PAST_SOLVED"];

// Returns { username, solved: [Interview 150 problems] }, or throws an Error
// whose message can be shown to the student.
export function readSolvedList(text) {
  let data;
  try {
    data = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)).data;
  } catch {
    throw new Error("That isn't the whole page. Select everything on it, copy it and paste it again.");
  }
  if (data?.userStatus && !data.userStatus.isSignedIn) {
    throw new Error("LeetCode says you aren't signed in. Sign in there, reload that page and copy it again.");
  }
  const plan = data?.studyPlanV2Detail?.planSubGroups?.flatMap((group) => group.questions);
  if (!data?.userStatus?.username || !plan?.length) {
    throw new Error("That isn't your solved list. Use the link above and copy the page it opens.");
  }
  // Either list may know of a solve: the plan's own marks, or everything solved.
  const everSolved = new Set(data.userProgressQuestionList?.questions?.map((q) => q.titleSlug));
  return {
    username: data.userStatus.username,
    solved: plan.filter((q) => SOLVED.includes(q.status) || everSolved.has(q.titleSlug)).map((q) => q.titleSlug),
  };
}
