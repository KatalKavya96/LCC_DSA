import { describe, expect, it } from "vitest";
import { readSolvedList, SOLVED_LIST_URL } from "../src/lib/leetcodeImport.js";

const answer = ({ signedIn = true, all = [] } = {}) => JSON.stringify({
  data: {
    userStatus: { isSignedIn: signedIn, username: signedIn ? "Asha_LC" : "" },
    studyPlanV2Detail: {
      planSubGroups: [
        { questions: [{ titleSlug: "two-sum", status: "SOLVED" }, { titleSlug: "3sum", status: "PAST_SOLVED" }] },
        { questions: [{ titleSlug: "candy", status: "TO_DO" }, { titleSlug: "h-index", status: "ATTEMPTED" }] },
      ],
    },
    userProgressQuestionList: signedIn ? { questions: all.map((titleSlug) => ({ titleSlug })) } : null,
  },
});

describe("the solved list a student pastes", () => {
  it("counts solves from either list, and not problems only tried", () => {
    expect(readSolvedList(answer())).toEqual({ username: "Asha_LC", solved: ["two-sum", "3sum"] });
    expect(readSolvedList(answer({ all: ["candy", "not-in-the-plan"] })).solved).toEqual(["two-sum", "3sum", "candy"]);
  });

  it("puts up with text around it", () => {
    expect(readSolvedList(`Pretty-print\n${answer()}\n`).solved).toHaveLength(2);
  });

  it("says what went wrong", () => {
    expect(() => readSolvedList(answer({ signedIn: false }))).toThrow("aren't signed in");
    expect(() => readSolvedList(answer().slice(0, 90))).toThrow("isn't the whole page");
    expect(() => readSolvedList("hello")).toThrow("isn't the whole page");
    expect(() => readSolvedList('{"data":{}}')).toThrow("isn't your solved list");
  });

  it("asks LeetCode itself", () => {
    expect(new URL(SOLVED_LIST_URL).origin).toBe("https://leetcode.com");
  });
});
