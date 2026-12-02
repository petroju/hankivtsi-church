// Cloudflare Worker for the church site.
//  - /api/admin: the pult's save function.
//  - /content/*.json and new /img/uploads/* photos: read straight from GitHub, so what the pult saves
//    shows on the site within seconds instead of after the 3-4 minute rebuild.
//  - everything else: the static files of the "site" folder.
import { onRequest } from "../functions/api/admin.js";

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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/admin") return onRequest({ request, env });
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
};
