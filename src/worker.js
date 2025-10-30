let cachedSnapshot = null;
let cachedAt = 0;

function etagFor(body) {
  const enc = new TextEncoder();
  let h = 0;
  for (const b of enc.encode(body)) h = (h * 31 + b) >>> 0;
  return `W/"${h.toString(16)}"`;
}

async function getSnapshot(env) {
  const now = Date.now();
  if (cachedSnapshot && now - cachedAt < 60000) return cachedSnapshot; // 60 s en mémoire
  const snapStr = await env.STATUS_KV.get("snapshot");
  cachedSnapshot = snapStr ?? "{}";
  cachedAt = now;
  return cachedSnapshot;
}

async function saveReport(env, report) {
  // 1) Historique en D1
  await env.DB.prepare(
    `INSERT INTO reports (service, url, from_agent, status, at)
     VALUES (?, ?, ?, ?, ?)`
  ).bind(
    report.service, report.url, report.from, report.status, report.time
  ).run();

  // 2) Snapshot KV (clé unique)
  const snapStr = await env.STATUS_KV.get("snapshot");
  const snap = snapStr ? JSON.parse(snapStr) : {};
  const prev = snap[report.service];

  const changed = !prev || prev.status !== report.status;
  const tooOld  = !prev || (Date.now() - new Date(prev.time).getTime() > 10 * 60 * 1000); // 10 min

  if (changed || tooOld) {
    snap[report.service] = {
      url: report.url,
      from: report.from,
      status: report.status,
      time: report.time
    };
    const body = JSON.stringify(snap);
    await env.STATUS_KV.put("snapshot", body);
    cachedSnapshot = body;
    cachedAt = Date.now();
  }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);

    // POST /api/agent/report
    if (req.method === "POST" && url.pathname === "/api/agent/report") {
      const report = await req.json();
      if (!report?.service || !report?.status || !report?.time) {
        return new Response("Bad payload", { status: 400 });
      }
      await saveReport(env, report);
      return new Response("OK", { status: 200 });
    }

    // GET /api/snapshot
    if (req.method === "GET" && url.pathname === "/api/snapshot") {
      const cache = caches.default;
      const cacheKey = new Request(req.url, req);
      let res = await cache.match(cacheKey);

      if (!res) {
        const body = await getSnapshot(env);
        const etag = etagFor(body);
        res = new Response(body, {
          headers: {
            "content-type": "application/json",
            "cache-control": "public, max-age=60",
            "etag": etag
          }
        });
        ctx.waitUntil(cache.put(cacheKey, res.clone()));
      }

      const inm = req.headers.get("if-none-match");
      if (inm && inm === res.headers.get("etag")) {
        return new Response(null, { status: 304, headers: res.headers });
      }
      return res;
    }

    return new Response("OK"); // fallback
  },

  async scheduled(event, env, ctx) {
    // ex: purge > 90 jours
    // await env.DB.prepare(`DELETE FROM reports WHERE datetime(at) < datetime('now', '-90 day')`).run();
  }
};
