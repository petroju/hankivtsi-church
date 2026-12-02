// Admin back end for the church site (Netlify Function, free plan).
// The admin page signs in with one password; this function then saves files to GitHub,
// and Netlify republishes the site within about a minute.
//
// Set these in Netlify → Site configuration → Environment variables:
//   ADMIN_PASSWORD  the password the church admin types on /admin
//   GITHUB_TOKEN    a fine-grained GitHub token with "Contents: Read and write" on this repository only
//   GITHUB_REPO     optional, defaults to petroju/hankivtsi-church
//   GITHUB_BRANCH   optional, defaults to main
import { createHmac, timingSafeEqual } from "node:crypto";

const REPO = process.env.GITHUB_REPO || "petroju/hankivtsi-church";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const DAY = 864e5;
const CONTENT = ["services", "gallery", "site"];

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const sign = exp => createHmac("sha256", process.env.ADMIN_PASSWORD + "|church-admin").update(String(exp)).digest("hex");
const makeToken = () => { const exp = Date.now() + 30 * DAY; return `${exp}.${sign(exp)}`; };
function tokenOk(t) {
  if (typeof t !== "string" || !t.includes(".")) return false;
  const [exp, sig] = t.split(".");
  if (!(+exp > Date.now())) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}
function passwordOk(p) {
  const a = Buffer.from(String(p || "")), b = Buffer.from(process.env.ADMIN_PASSWORD || "");
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

async function gh(path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    ...opts,
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "church-admin", ...(opts.body ? { "content-type": "application/json" } : {}) },
  });
  const body = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) { const e = new Error(body?.message || `GitHub ${r.status}`); e.status = r.status; throw e; }
  return body;
}

// Only data files and uploaded photos may be written
const allowedPath = p => typeof p === "string" && (/^site\/content\/(services|gallery|site)\.json$/.test(p) || /^site\/img\/uploads\/[\w\-/]+\.(jpe?g|webp|png)$/i.test(p)) && !p.includes("..");

export default async req => {
  if (req.method !== "POST") return json(405, { error: "Лише POST" });
  if (!process.env.ADMIN_PASSWORD || !process.env.GITHUB_TOKEN) return json(500, { error: "Адмінку ще не налаштовано: у Netlify немає ADMIN_PASSWORD або GITHUB_TOKEN." });
  let b;
  try { b = await req.json(); } catch { return json(400, { error: "Неправильний запит" }); }

  if (b.action === "login") {
    if (!passwordOk(b.password)) { await new Promise(r => setTimeout(r, 800)); return json(401, { error: "Пароль не підходить. Перевірте розкладку клавіатури і великі літери." }); }
    return json(200, { token: makeToken() });
  }
  if (!tokenOk(b.token)) return json(401, { error: "Сеанс закінчився. Увійдіть ще раз." });

  try {
    if (b.action === "load") {
      const out = {};
      for (const name of CONTENT) {
        const f = await gh(`/contents/site/content/${name}.json?ref=${BRANCH}`);
        out[name] = JSON.parse(Buffer.from(f.content, "base64").toString("utf8"));
      }
      return json(200, out);
    }
    if (b.action === "blob") {
      if (typeof b.base64 !== "string" || b.base64.length > 5.5e6) return json(413, { error: "Фото завелике" });
      const r = await gh(`/git/blobs`, { method: "POST", body: JSON.stringify({ content: b.base64, encoding: "base64" }) });
      return json(200, { sha: r.sha });
    }
    if (b.action === "commit") {
      const files = Array.isArray(b.files) ? b.files : [];
      if (!files.length || files.length > 60 || !files.every(f => allowedPath(f.path))) return json(400, { error: "Не можна зберегти ці файли" });
      for (const f of files) if (f.text !== undefined) { try { JSON.parse(f.text); } catch { return json(400, { error: "Дані пошкоджені, спробуйте ще раз" }); } }
      const ref = await gh(`/git/ref/heads/${BRANCH}`);
      const parent = await gh(`/git/commits/${ref.object.sha}`);
      const tree = await gh(`/git/trees`, { method: "POST", body: JSON.stringify({
        base_tree: parent.tree.sha,
        tree: files.map(f => f.text !== undefined ? { path: f.path, mode: "100644", type: "blob", content: f.text } : { path: f.path, mode: "100644", type: "blob", sha: f.sha }),
      }) });
      const commit = await gh(`/git/commits`, { method: "POST", body: JSON.stringify({ message: String(b.message || "Зміни з адмінки").slice(0, 120), tree: tree.sha, parents: [ref.object.sha] }) });
      await gh(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
      return json(200, { ok: true, commit: commit.sha.slice(0, 7) });
    }
    return json(400, { error: "Невідома дія" });
  } catch (e) {
    const msg = e.status === 401 || e.status === 403 ? "GitHub не дозволив зберегти: перевірте GITHUB_TOKEN у Netlify (потрібен доступ Contents: Read and write)." : e.status === 409 || e.status === 422 ? "Хтось щойно зберіг зміни. Оновіть сторінку і спробуйте ще раз." : "Не вдалося зберегти: " + e.message;
    return json(502, { error: msg });
  }
};

export const config = { path: "/api/admin" };
