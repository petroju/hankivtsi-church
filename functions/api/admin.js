// Pult back end for the church site on Cloudflare Pages (free plan). Served at /api/admin.
// The pult signs in with one password; this function saves files to GitHub,
// and Cloudflare Pages republishes the site within about a minute.
//
// Set in Cloudflare → Workers & Pages → the project → Settings → Variables and Secrets:
//   ADMIN_PASSWORD  the password the helper types in the pult
//   GITHUB_TOKEN    a fine-grained GitHub token with "Contents: Read and write" on this repository only
//   GITHUB_REPO     optional, defaults to petroju/hankivtsi-church
//   GITHUB_BRANCH   optional, defaults to main
// Uses only Web APIs (crypto.subtle, atob), so no Node compatibility flag is needed.

const DAY = 864e5;
const CONTENT = ["services", "gallery", "site"];
const enc = new TextEncoder();

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

async function hmacHex(secret, msg) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
  return [...sig].map(b => b.toString(16).padStart(2, "0")).join("");
}
// Constant-time compare of two strings (via their HMACs, so lengths never leak)
async function same(a, b) {
  const k = "cmp";
  const [x, y] = await Promise.all([hmacHex(k, String(a)), hmacHex(k, String(b))]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return d === 0;
}
const sign = (env, exp) => hmacHex(env.ADMIN_PASSWORD + "|church-admin", String(exp));
async function makeToken(env) { const exp = Date.now() + 30 * DAY; return `${exp}.${await sign(env, exp)}`; }
async function tokenOk(env, t) {
  if (typeof t !== "string" || !t.includes(".")) return false;
  const [exp, sig] = t.split(".");
  if (!(+exp > Date.now())) return false;
  return same(sig, await sign(env, exp));
}
const passwordOk = (env, p) => env.ADMIN_PASSWORD ? same(String(p || ""), env.ADMIN_PASSWORD) : false;

function b64ToUtf8(b64) {
  const bin = atob(b64.replace(/\n/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

// Only data files and uploaded photos may be written
const allowedPath = p => typeof p === "string" && (/^site\/content\/(services|gallery|site)\.json$/.test(p) || /^site\/img\/uploads\/[\w\-/]+\.(jpe?g|webp|png)$/i.test(p)) && !p.includes("..");

async function handle({ request, env }) {
  const REPO = env.GITHUB_REPO || "petroju/hankivtsi-church";
  const BRANCH = env.GITHUB_BRANCH || "main";
  async function gh(path, opts = {}) {
    const r = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
      ...opts,
      headers: { authorization: `Bearer ${env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "church-pult", ...(opts.body ? { "content-type": "application/json" } : {}) },
    });
    const body = r.status === 204 ? null : await r.json().catch(() => null);
    if (!r.ok) { const e = new Error(body?.message || `GitHub ${r.status}`); e.status = r.status; throw e; }
    return body;
  }

  if (!env.ADMIN_PASSWORD || !env.GITHUB_TOKEN) return json(500, { error: "Пульт ще не налаштовано: у Cloudflare немає ADMIN_PASSWORD або GITHUB_TOKEN." });
  let b;
  try { b = await request.json(); } catch { return json(400, { error: "Неправильний запит" }); }

  if (b.action === "login") {
    if (!(await passwordOk(env, b.password))) { await new Promise(r => setTimeout(r, 800)); return json(401, { error: "Пароль не підходить. Перевірте розкладку клавіатури і великі літери." }); }
    return json(200, { token: await makeToken(env) });
  }
  if (!(await tokenOk(env, b.token))) return json(401, { error: "Сеанс закінчився. Увійдіть ще раз." });

  try {
    if (b.action === "load") {
      const out = {};
      for (const name of CONTENT) {
        const f = await gh(`/contents/site/content/${name}.json?ref=${BRANCH}`);
        out[name] = JSON.parse(b64ToUtf8(f.content));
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
      const commit = await gh(`/git/commits`, { method: "POST", body: JSON.stringify({ message: String(b.message || "Зміни з пульта").slice(0, 120), tree: tree.sha, parents: [ref.object.sha] }) });
      await gh(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: commit.sha }) });
      return json(200, { ok: true, commit: commit.sha.slice(0, 7) });
    }
    return json(400, { error: "Невідома дія" });
  } catch (e) {
    const msg = e.status === 401 || e.status === 403 ? "GitHub не дозволив зберегти: перевірте GITHUB_TOKEN у Cloudflare (потрібен доступ Contents: Read and write)." : e.status === 409 || e.status === 422 ? "Хтось щойно зберіг зміни. Оновіть сторінку і спробуйте ще раз." : "Не вдалося зберегти: " + e.message;
    return json(502, { error: msg });
  }
}

export const onRequest = ctx => ctx.request.method === "POST" ? handle(ctx) : json(405, { error: "Лише POST" });
