import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

vi.mock("../../src/services/leetcode.service.js", async (orig) => ({
  ...(await orig()),
  fetchRecentLeetcodeAccepted: vi.fn(async () => []),
}));

const { default: app } = await import("../../src/app.js");
const { fetchRecentLeetcodeAccepted } = await import("../../src/services/leetcode.service.js");
const { syncPlatform } = await import("../../src/services/profileSync.service.js");
const { assignments, requiredKeys } = await import("../../src/config/assignments.js");
const { AssignmentProgress } = await import("../../src/models/assignmentProgress.models.js");
const { PlatformProfile } = await import("../../src/models/user.models.js");
const { Sheet } = await import("../../src/models/sheet.models.js");
const { SheetQuestion } = await import("../../src/models/sheetQuestion.models.js");
const { evaluateUserMilestones } = await import("../../src/services/milestone.service.js");
const { connectTestDb, resetDb, disconnectTestDb, createUser, loginAs } = await import("../helpers.js");

beforeAll(() => connectTestDb("assignments"));
beforeEach(() => resetDb());
afterAll(() => disconnectTestDb());

const API = "/api/v1/assignments";
const LC = "lc-contiguous-array";
const PORTAL = "nst-9q60kmqfqffk"; // in DSA Space 6
const student = (isVerified = true, extra = {}) =>
  createUser({ connectedPlatforms: [{ platform: "leetcode", username: "Asha_LC", isVerified }], ...extra });
const load = async (agent) => (await agent.get(API)).body.data;
const states = (data, key) => data.assignments.flatMap((a) => a.problems.filter((p) => p.key === key).map((p) => [a.slug, p.completed, p.verified]));

describe("assignment list", () => {
  it("matches the tracker's counts and puts every problem in one assignment only", () => {
    expect(Object.fromEntries(assignments.map((a) => [a.slug, a.problems.length]))).toEqual({
      "dsa-space-1": 5, "mock-oa-1": 6, "dsa-space-2": 4, "dsa-space-3": 6, "dsa-space-4": 2, "dsa-space-5": 3,
      "dsa-space-6": 6, "dsa-space-7": 7, "dsa-space-8": 7, "juspay-oa-set": 6, "juspay-hackathon-set": 3, advanced: 7,
    });
    const keys = assignments.flatMap((a) => a.problems.map((p) => p.key));
    expect(new Set(keys).size).toBe(keys.length);
    expect(assignments.find((a) => a.slug === "juspay-oa-set").note).toContain("The other 15");
    expect(requiredKeys.size).toBe(48); // 42 different ones in the tracker without the challenge set + 24 on the portal - 18 in both
  });

  it("shows the mock and the portal sets on the Juspay OA tab", () => {
    const juspay = assignments.filter((a) => a.section === "juspay-oa");
    expect(juspay.map((a) => a.slug)).toEqual(["mock-oa-1", "juspay-oa-set", "juspay-hackathon-set"]);
  });

  it("sends every type, including the ones that are still empty", async () => {
    const { types, assignments: sent } = await load(await loginAs(app, await student()));
    expect(types.map((t) => t.label)).toEqual(["DSA Space", "Practice OA", "Juspay OA", "Contests", "Advanced"]);
    expect(types.filter((t) => !sent.some((a) => a.section === t.id)).map((t) => t.id)).toEqual(["practice-oa", "contest"]);
  });

  it("puts problems asked in a Juspay OA first", () => {
    for (const { problems } of assignments) {
      const order = problems.map((p) => ["direct", "variation", "practice"].indexOf(p.priority));
      expect(order).toEqual([...order].sort());
    }
  });
});

describe("assignment progress", () => {
  it("needs a signed-in, onboarded student", async () => {
    expect((await request(app).get(API)).status).toBe(401);
    const agent = await loginAs(app, await createUser({ onboardingCompletedAt: null }));
    expect((await agent.get(API)).status).toBe(403);
  });

  it("lets a student tick and untick a portal problem, as self-reported", async () => {
    const agent = await loginAs(app, await student());
    const res = await agent.put(`${API}/problems/${PORTAL}`).send({ completed: true });
    expect(res.body.data).toEqual({ completed: true, verified: false });
    const data = await load(agent);
    expect(states(data, PORTAL)).toEqual([["dsa-space-6", true, false]]);
    expect(data.summary.all).toEqual({ done: 1, verified: 0, total: 48 });
    await agent.put(`${API}/problems/${PORTAL}`).send({ completed: false });
    expect((await load(agent)).summary.all.done).toBe(0);
  });

  it("rejects unknown problems and bad values", async () => {
    const agent = await loginAs(app, await student());
    expect((await agent.put(`${API}/problems/lc-two-sum`).send({ completed: true })).status).toBe(404);
    expect((await agent.put(`${API}/problems/${LC}`).send({ completed: "yes" })).status).toBe(400);
  });

  it("confirms LeetCode solves, upgrades a self-reported one and keeps it confirmed", async () => {
    const agent = await loginAs(app, await student());
    await agent.put(`${API}/problems/${LC}`).send({ completed: true });
    fetchRecentLeetcodeAccepted.mockResolvedValueOnce([
      { id: "1", titleSlug: "contiguous-array", timestamp: "1766600000" },
      { id: "2", titleSlug: "two-sum", timestamp: "1766600000" },
    ]);
    const check = await agent.post(`${API}/check`);
    expect(check.body.data).toEqual({ confirmed: 1, interview150: 0 });
    expect(fetchRecentLeetcodeAccepted).toHaveBeenCalledWith("Asha_LC", 20);
    for (const completed of [false, true]) {
      const res = await agent.put(`${API}/problems/${LC}`).send({ completed });
      expect(res.body.data).toEqual({ completed: true, verified: true });
    }
  });

  it("doesn't check an unverified account", async () => {
    const agent = await loginAs(app, await student(false));
    expect((await agent.post(`${API}/check`)).status).toBe(403);
  });

  it.each([[true, 1], [false, 0]])("a profile sync with verified=%s confirms %i", async (isVerified, verified) => {
    const user = await student(isVerified);
    await syncPlatform({
      userId: user._id, platform: "leetcode", username: "asha_lc", fetchRaw: async () => ({}),
      transform: () => ({ peakRating: null, stats: { totalQuestions: 1 }, recentAcSubmissions: [{ id: "1", titleSlug: "contiguous-array", solvedAt: new Date() }] }),
    });
    const agent = await loginAs(app, user);
    expect((await load(agent)).summary.all.verified).toBe(verified);
  });

  it("gives admins a report with the furthest behind first, and nobody else", async () => {
    const ahead = await student(true, { fullname: "Ahead" });
    await createUser({ fullname: "Behind" });
    const agent = await loginAs(app, ahead);
    await agent.put(`${API}/problems/${PORTAL}`).send({ completed: true });
    expect((await agent.get("/api/v1/admin/assignments")).status).toBe(403);
    const admin = await loginAs(app, await createUser({ role: "admin" }));
    const { students } = (await admin.get("/api/v1/admin/assignments")).body.data;
    expect(students.map((s) => [s.name, s.all.done, s.direct.done])).toEqual([["Behind", 0, 0], ["Ahead", 1, 1]]);
    expect(students[1].assignments["dsa-space-6"]).toEqual({ done: 1, verified: 0, total: 6 });
  });
});

describe("Interview 150", () => {
  const SLUG = "leetcode-top-interview-150";
  let sheet;
  beforeEach(async () => {
    sheet = await Sheet.create({ name: "Interview 150", slug: SLUG, totalQuestions: 3 });
    const topicId = sheet._id;
    await SheetQuestion.create(["two-sum", "3sum", "candy"].map((slug, order) => ({
      sheetId: sheet._id, topicId, title: slug, difficulty: "easy", order, links: { leetcode: `https://leetcode.com/problems/${slug}/` },
    })));
  });
  const sync = (user, slugs, username = "asha_lc") => syncPlatform({
    userId: user._id, platform: "leetcode", username, fetchRaw: async () => ({}),
    transform: () => ({
      peakRating: null, stats: { totalQuestions: 9 },
      recentAcSubmissions: slugs.map((titleSlug, i) => ({ id: String(i), titleSlug, solvedAt: new Date(1766600000000 + i) })),
    }),
  });
  const solved = async (agent) => (await agent.get("/api/v1/sheets")).body.data.find((s) => s.slug === SLUG).solvedCount;

  it("ticks solves at each sync, keeps older ones and counts them for Milestone 3", async () => {
    const user = await student();
    const agent = await loginAs(app, user);
    await sync(user, ["two-sum", "two-sum", "contiguous-array", "not-on-the-sheet"]);
    expect(await solved(agent)).toBe(1);
    await sync(user, ["3sum"]); // two-sum is no longer among the last 20
    expect(await solved(agent)).toBe(2);
    const { levels } = await evaluateUserMilestones(user._id);
    expect(levels[2].criteria.find((c) => c.type === "sheet_complete")).toMatchObject({ current: 2, target: 3, met: false });
  });

  it("keeps a student's own ticks and bookmarks", async () => {
    const user = await student();
    const agent = await loginAs(app, user);
    const [own, starred] = await SheetQuestion.find().sort({ order: 1 }).lean();
    await agent.patch(`/api/v1/sheets/${sheet._id}/questions/${own._id}/toggle`);
    await agent.patch(`/api/v1/sheets/${sheet._id}/questions/${starred._id}/bookmark`);
    fetchRecentLeetcodeAccepted.mockResolvedValueOnce([
      { id: "1", titleSlug: "two-sum", timestamp: "1766600000" },
      { id: "2", titleSlug: "3sum", timestamp: "1766600000" },
    ]);
    expect((await agent.post(`${API}/check`)).body.data).toEqual({ confirmed: 0, interview150: 1 });
    expect(await solved(agent)).toBe(2);
    expect((await agent.get("/api/v1/sheets/bookmarks")).body.data[0].questions).toMatchObject([{ title: "3sum", completed: true }]);
  });

  it("adds a pasted list once, without confirming assignments", async () => {
    const agent = await loginAs(app, await student());
    const add = (body) => agent.post(`${API}/interview-150`).send(body);
    const list = { username: "asha_lc", solved: ["two-sum", "candy", "contiguous-array"] };
    expect((await add(list)).body.data).toEqual({ added: 2 });
    expect((await add(list)).body.data).toEqual({ added: 0 });
    expect(await solved(agent)).toBe(2);
    expect((await load(agent)).summary.all.done).toBe(0);
    for (const bad of [{}, { username: "asha_lc" }, { username: "asha_lc", solved: [{ $ne: 1 }] }, { username: "asha_lc", solved: Array(151).fill("x") }]) {
      expect((await add(bad)).status).toBe(400);
    }
  });

  it("refuses a pasted list from another or an unverified account", async () => {
    const list = { username: "Ravi_LC", solved: ["two-sum"] };
    const agent = await loginAs(app, await student());
    const res = await agent.post(`${API}/interview-150`).send(list);
    expect([res.status, res.body.message]).toEqual([409, expect.stringContaining("Asha_LC")]);
    const unverified = await loginAs(app, await student(false));
    expect((await unverified.post(`${API}/interview-150`).send({ ...list, username: "Asha_LC" })).status).toBe(403);
    expect(await solved(agent)).toBe(0);
  });

  it("ticks nothing from an unverified or different account", async () => {
    const unverified = await student(false);
    await sync(unverified, ["two-sum"]);
    expect(await solved(await loginAs(app, unverified))).toBe(0);
    const other = await createUser({ connectedPlatforms: [{ platform: "leetcode", username: "Ravi_LC", isVerified: true }] });
    await sync(other, ["two-sum"], "someone_else");
    expect(await solved(await loginAs(app, other))).toBe(0);
  });
});

describe("do this today", () => {
  const today = async (agent) => (await agent.get(`${API}/today`)).body.data;
  const DAY = 24 * 60 * 60 * 1000;
  const solveDaysAgo = (user, key, days, verified) =>
    AssignmentProgress.create({ _id: user._id, solved: { [key]: { at: new Date(Date.now() - days * DAY), verified } } });

  it("keeps the day's three when one is solved, and shows it as done", async () => {
    const agent = await loginAs(app, await student());
    const before = await today(agent);
    expect(before.problems).toHaveLength(3);
    expect(before.leetcodeVerified).toBe(true);
    await agent.put(`${API}/problems/${before.problems[0].key}`).send({ completed: true });
    const after = await today(agent);
    expect(after.problems.map((p) => p.key)).toEqual(before.problems.map((p) => p.key));
    expect(after.problems.map((p) => p.done)).toEqual([true, false, false]);
  });

  it("starts from the weakest LeetCode topic", async () => {
    const user = await student();
    const strong = ["Graph", "Tree", "Binary Search", "Prefix Sum", "Sliding Window", "Dynamic Programming", "Stack", "String", "Matrix", "Math"];
    await PlatformProfile.create({
      userId: user._id, platform: "leetcode", handle: "Asha_LC", lastSyncedAt: new Date(),
      topicAnalysis: [...strong.map((topic) => ({ topic, count: 50 })), { topic: "Design", count: 2 }],
    });
    const { problems } = await today(await loginAs(app, user));
    expect(problems[0]).toMatchObject({ topic: "Design", topicSolved: 2, kind: "new", assignment: { title: "DSA Space 4", section: "dsa-space" } });
  });

  it("brings a solved problem back, and lets the student tick and untick the revision", async () => {
    const user = await student();
    await solveDaysAgo(user, PORTAL, 4, false);
    const agent = await loginAs(app, user);
    const revision = async () => (await today(agent)).problems.find((p) => p.kind === "revise");
    expect(await revision()).toMatchObject({ key: PORTAL, done: false, revision: { number: 1, of: 3, daysAgo: 4 } });
    const url = `${API}/problems/${PORTAL}/revision`;
    expect((await agent.put(url).send({ done: true })).body.data).toEqual({ done: true });
    expect(await revision()).toMatchObject({ done: true, revision: { number: 1, daysAgo: 4 } });
    expect((await agent.put(url).send({ done: false })).body.data).toEqual({ done: false });
    expect((await agent.put(url).send({ done: "yes" })).status).toBe(400);
    expect((await agent.put(`${API}/problems/lc-two-sum/revision`).send({ done: true })).status).toBe(404);
  });

  it("marks a revision done when the problem is solved on LeetCode again", async () => {
    const user = await student();
    await solveDaysAgo(user, LC, 3, true);
    const agent = await loginAs(app, user);
    expect((await today(agent)).problems[2]).toMatchObject({ key: LC, done: false });
    const again = [{ id: "3", titleSlug: "contiguous-array", timestamp: String(Math.floor(Date.now() / 1000)) }];
    fetchRecentLeetcodeAccepted.mockResolvedValueOnce(again).mockResolvedValueOnce(again);
    expect((await agent.post(`${API}/check`)).body.data).toEqual({ confirmed: 1, interview150: 0 });
    expect((await today(agent)).problems[2]).toMatchObject({ key: LC, done: true });
    expect((await agent.post(`${API}/check`)).body.data).toEqual({ confirmed: 0, interview150: 0 });
  });
});
