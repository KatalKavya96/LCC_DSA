// True while the server is up but its database hasn't answered since it started.
let waiting = false;

export function requireStarted(req, res, next) {
  if (!waiting) return next();
  res.set({ "Cache-Control": "no-store", "Retry-After": "15" });
  // Answered here, because the error handler hides the message of server errors.
  return res.status(503).json({
    success: false,
    message: "The site can't reach its database right now. It keeps trying, so refresh in a minute.",
    errors: [],
  });
}

// Runs `prepare` until it works, then `open`. If the first try fails, the site
// opens anyway and its API answers 503 until a later try works. Exiting instead
// would leave the host with no server, and visitors with its bare "502" page.
export async function startWithRetries({ prepare, open, retryMs = 10_000, log = console, stopped = () => false }) {
  let opened = false;
  const openOnce = () => {
    if (!opened) open();
    opened = true;
  };
  for (let attempt = 1; !stopped(); attempt += 1) {
    const error = await prepare().then(() => null, (err) => err ?? new Error("unknown"));
    if (stopped()) return false;
    waiting = Boolean(error);
    openOnce();
    if (!error) {
      if (attempt > 1) log.log(`Startup worked on try ${attempt}`);
      return true;
    }
    log.error(`Startup failed on try ${attempt}, trying again in ${retryMs / 1000} s:`, error);
    await new Promise((resolve) => setTimeout(resolve, retryMs));
  }
  return false;
}
