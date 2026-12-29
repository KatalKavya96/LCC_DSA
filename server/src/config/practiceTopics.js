// Groups the assignment patterns into topics whose strength LeetCode can tell
// us: `tags` are LeetCode's own names for the topic. It reports how many
// problems a student has solved under each tag. When a new session brings a new
// pattern, add it here; a unit test fails until it is.
const TOPICS = [
  { name: "Graphs", tags: ["Graph", "Graph Theory"], patterns: ["Graphs", "One-exit graphs", "Shortest paths (Dijkstra)", "BFS over lock states", "Topological order + DP", "Multi-source BFS"] },
  { name: "Trees", tags: ["Tree", "Binary Tree"], patterns: [
    "Trees", "Tree DFS carrying state", "Tree DFS (return up)", "Tree path queries", "Tree DP", "Tree DP (3 states)", "Rerooting DP", "Euler tour + Fenwick tree",
  ] },
  { name: "Binary search", tags: ["Binary Search"], patterns: ["Binary search on the answer", "Design + binary search", "Binary search on the answer + backtracking", "Binary search + sliding window"] },
  { name: "Prefix sums", tags: ["Prefix Sum"], patterns: ["Prefix sums", "Prefix sums + hash map", "Prefix sums with remainders"] },
  { name: "Sliding window", tags: ["Sliding Window"], patterns: [
    "Sort + sliding window", "Sliding window (two pointers)", "Window: at most K minus at most K-1",
  ] },
  { name: "Dynamic programming", tags: ["Dynamic Programming"], patterns: ["Dynamic programming", "Dynamic programming (0/1 knapsack)", "DP + binary search"] },
  { name: "Stacks", tags: ["Monotonic Stack", "Stack"], patterns: ["Monotonic stack"] },
  { name: "Strings", tags: ["String"], patterns: ["Strings, greedy"] },
  { name: "Grids", tags: ["Matrix"], patterns: ["Grids"] },
  { name: "Math", tags: ["Math"], patterns: ["Game theory, parity", "Number theory (GCD)", "Largest vs the rest (parity)"] },
  { name: "Design", tags: ["Design"], patterns: ["Implementation / design"] },
];

const TOPIC_BY_PATTERN = new Map(TOPICS.flatMap(({ name, patterns }) => patterns.map((pattern) => [pattern, name])));

export const topicOf = (problem) => TOPIC_BY_PATTERN.get(problem.pattern) ?? problem.pattern;

// { topic name: problems solved } from a synced LeetCode profile's topicAnalysis,
// which leaves out topics with none. A LeetCode problem can carry several of a
// topic's tags, so the largest count is used, never the sum.
export function topicStrengths(topicAnalysis) {
  const solved = new Map(topicAnalysis.map(({ topic, count }) => [topic, count]));
  return Object.fromEntries(TOPICS.map(({ name, tags }) => [name, Math.max(...tags.map((tag) => solved.get(tag) ?? 0))]));
}
