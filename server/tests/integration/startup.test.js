import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { expect, it } from "vitest";

const freePort = () => new Promise((resolve) => {
  const probe = createServer().listen(0, "127.0.0.1", () => {
    const { port } = probe.address();
    probe.close(() => resolve(port));
  });
});
const until = async (check, ms) => {
  const giveUp = Date.now() + ms;
  while (!(await check())) {
    if (Date.now() > giveUp) return false;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  return true;
};

// The server used to exit when its database didn't answer as it started, and
// visitors got the host's 502 page.
it("stays up without its database, and starts properly once the database answers", async () => {
  const [port, dbPort] = [await freePort(), await freePort()];
  const url = `http://127.0.0.1:${port}/api/v1`;
  const mongoUrl = `mongodb://127.0.0.1:${dbPort}/startup`;
  const child = spawn(process.execPath, ["src/index.js"], {
    cwd: fileURLToPath(new URL("../..", import.meta.url)),
    env: {
      ...process.env, NODE_ENV: "production", PORT: String(port), HOST: "127.0.0.1", MONGO_URL: mongoUrl,
      ACCESS_TOKEN_SECRET: "a".repeat(40), REFRESH_TOKEN_SECRET: "b".repeat(40), ACCESS_TOKEN_EXPIRY: "15m", REFRESH_TOKEN_EXPIRY: "7d",
      CORS_ORIGIN: "https://site.example", GOOGLE_CLIENT_ID: "x", GOOGLE_CLIENT_SECRET: "x", NIGHTLY_SYNC: "off",
      GOOGLE_CALLBACK_URL: "https://site.example/cb", CLIENT_URL: "https://site.example", ALLOWED_EMAIL_DOMAINS: "nst.rishihood.edu.in",
    },
  });
  let log = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (text) => { log += text; });
  const status = (path) => fetch(url + path).then((r) => r.status, () => 0);
  let db;
  try {
    expect(await until(async () => (await status("/healthcheck")) === 200, 25_000), log).toBe(true);
    expect(await status("/healthcheck/ready")).toBe(503);
    const refused = await fetch(`${url}/auth/providers`);
    expect(refused.status).toBe(503);
    expect((await refused.json()).message).toContain("can't reach its database");

    db = await MongoMemoryServer.create({ instance: { port: dbPort } });
    expect(await until(async () => (await status("/healthcheck/ready")) === 200 && (await status("/auth/providers")) === 200, 40_000), log).toBe(true);
    const connection = await mongoose.createConnection(mongoUrl).asPromise();
    const claims = await connection.collection("handleclaims").indexes();
    await connection.close();
    expect(claims.some((i) => i.unique && i.key.handleKey === 1)).toBe(true);
    expect(child.exitCode).toBe(null);
  } finally {
    child.kill("SIGKILL");
    await db?.stop();
  }
}, 90_000);
