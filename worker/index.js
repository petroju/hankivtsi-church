// Cloudflare Worker for the church site.
//  - /api/admin: the pult's save function.
//  - /content/*.json and new /img/uploads/* photos: read straight from GitHub, so what the pult saves
//    shows on the site within seconds instead of after the 3-4 minute rebuild.
//  - everything else: the static files of the "site" folder.
//  - /api/push/*: phone notifications; every morning at 7:00 Kyiv time the scheduled() part sends them.
import { onRequest } from "../functions/api/admin.js";
import { handlePush, sendMorning } from "./push.js";

const LIVE_JSON = /^\/content\/(services|gallery|site)\.json$/;
const UPLOAD = /^\/img\/uploads\/[\w\-/]+\.(jpe?g|webp|png)$/i;

async function fromGitHub(env, path, ctx) {
  if (!env.GITHUB_TOKEN) return null;
  const repo = env.GITHUB_REPO || "petroju/hankivtsi-church", branch = env.GITHUB_BRANCH || "main";
  const cache = caches.default, key = new Request(`https://cache.local/${branch}/${path}`);
  const hit = await cache.match(key);
  if (hit) return browserCopy(hit, path);
  const r = await fetch(`https://api.github.com/repos/${repo}/contents/site${path}?ref=${branch}`, {
    headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github.raw+json", "user-agent": "church-site" },
  });
  if (!r.ok) return null;
  const type = path.endsWith(".json") ? "application/json; charset=utf-8" : path.endsWith(".png") ? "image/png" : path.endsWith(".webp") ? "image/webp" : "image/jpeg";
  // JSON is kept 15 s at the edge (fresh enough, and GitHub is not asked on every visit); photos a day
  const res = new Response(r.body, { headers: { "content-type": type, "cache-control": path.endsWith(".json") ? "public, max-age=15" : "public, max-age=86400" } });
  ctx.waitUntil(cache.put(key, res.clone()));
  return browserCopy(res, path);
}
// Phones must always ask again for the schedule, so a change in the pult is never hidden by their cache
function browserCopy(res, path) {
  const out = new Response(res.body, res);
  if (path.endsWith(".json")) out.headers.set("cache-control", "no-cache");
  return out;
}

// Read a JSON file of the site: the pult's files live from GitHub, the rest from the static files
async function getJSON(env, ctx, path) {
  try {
    if (LIVE_JSON.test(path)) { const live = await fromGitHub(env, path, ctx); if (live) return await live.json(); }
    const r = await env.ASSETS.fetch(new Request("https://assets.local" + path));
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/admin") return onRequest({ request, env });
    if (url.pathname.startsWith("/api/push/")) return handlePush(request, env, ctx);
    if (request.method === "GET" && LIVE_JSON.test(url.pathname)) {
      const live = await fromGitHub(env, url.pathname, ctx).catch(() => null);
      if (live) return live;
    }
    const res = await env.ASSETS.fetch(request);
    if (res.status === 404 && request.method === "GET" && UPLOAD.test(url.pathname)) {
      const live = await fromGitHub(env, url.pathname, ctx).catch(() => null);
      if (live) return live;
    }
    return res;
  },
  // Every morning (see "triggers" in wrangler.jsonc): the feast and the Gospel of the day to every phone
  async scheduled(event, env, ctx) {
    ctx.waitUntil(sendMorning(env, ctx, path => getJSON(env, ctx, path)).then(r => console.log("morning push", JSON.stringify(r))));
  },
};
