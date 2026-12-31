import "./config/load-env.js";
import mongoose from "mongoose";
import app from "./app.js";
import connectDB from "./db/index.js";
import { checkEnv } from "./config/env.js";
import { addBadgeRequirements } from "./services/milestone.service.js";
import { fetchAndStoreContests } from "./services/contestEvent.service.js";
import { scheduleContestSync } from "./jobs/contestSync.job.js";
import { indexReport } from "./scripts/db-indexes.js";
import { startWithRetries } from "./utils/startup.js";
import { scheduleNightlyProfileSync, scheduleSyncCatchUp } from "./jobs/profileSync.job.js";

const PORT = process.env.PORT || 8000;

const problems = checkEnv();
if (problems.length) {
  console.error("LCC DSA can't start until these settings are fixed:\n- " + problems.join("\n- "));
  process.exit(1);
}

let server;
const tasks = [];
let stopping = false;

async function prepare() {
  await connectDB();
  // Building an index that already exists does nothing. The unique ones stop
  // double claims and double awards, so the API stays closed until they're built.
  if (process.env.NODE_ENV === "production") await indexReport({ apply: true });
  const added = await addBadgeRequirements();
  if (added.length) console.log(`Added the LeetCode badge to milestones ${added.join(" and ")}`);
}

function open() {
  server = app.listen({ port: PORT, host: process.env.HOST || undefined }, () => console.log(`Server running on port: ${PORT}`));
  // Slow clients can't hold connections open forever.
  server.requestTimeout = 30_000;
  server.headersTimeout = 35_000;
  // Longer than the host's proxy keeps an idle connection. With Node's default of
  // 5 seconds the proxy sometimes picks one we are just closing, and that
  // student gets an error page.
  server.keepAliveTimeout = 120_000;
}

async function start() {
  if (!(await startWithRetries({ prepare, open, stopped: () => stopping }))) return;
  fetchAndStoreContests().catch((err) => console.error("Initial contest sync failed:", err));
  tasks.push(scheduleContestSync(), scheduleNightlyProfileSync(), scheduleSyncCatchUp());
}

// On deploy or restart the platform sends SIGTERM: stop taking requests,
// let in-flight ones finish, stop the jobs, then close the database.
async function shutdown(signal) {
  if (stopping) return;
  stopping = true;
  console.log(`${signal} received, shutting down`);
  const force = setTimeout(() => process.exit(1), 15_000);
  force.unref();
  for (const t of tasks) t?.stop?.();
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => console.error("Unhandled promise rejection:", reason));

start().catch((error) => {
  console.error("Startup failed:", error);
  process.exit(1);
});
