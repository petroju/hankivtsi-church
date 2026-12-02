// Serves this folder at http://localhost:3000 for previews and screenshots.
// It also stands in for the Netlify admin function at /api/admin, saving straight into the local files,
// so the admin can be tried on this computer. Local password: ADMIN_PASSWORD env var, or "local-test".
import { createServer } from "node:http";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { extname, join, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomBytes } from "node:crypto";

const root = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT) || 3000;
const LOCAL_PASSWORD = process.env.ADMIN_PASSWORD || "local-test";
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".mp4": "video/mp4", ".webm": "video/webm",
  ".woff2": "font/woff2", ".ico": "image/x-icon", ".md": "text/plain; charset=utf-8"
};

const tokens = new Set(), blobs = new Map();
const send = (res, status, body) => res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" }).end(JSON.stringify(body));
const allowed = p => /^site\/content\/(services|gallery|site)\.json$/.test(p) || (/^site\/img\/uploads\/[\w\-/]+\.(jpe?g|webp|png)$/i.test(p) && !p.includes(".."));

async function adminApi(req, res) {
  let raw = ""; for await (const c of req) raw += c;
  let b; try { b = JSON.parse(raw); } catch { return send(res, 400, { error: "Неправильний запит" }); }
  if (b.action === "login") {
    if (b.password !== LOCAL_PASSWORD) return send(res, 401, { error: "Пароль не підходить." });
    const t = randomBytes(16).toString("hex"); tokens.add(t); return send(res, 200, { token: t });
  }
  if (!tokens.has(b.token)) return send(res, 401, { error: "Сеанс закінчився. Увійдіть ще раз." });
  if (b.action === "load") {
    const out = {};
    for (const n of ["services", "gallery", "site"]) out[n] = JSON.parse(await readFile(join(root, "site/content", n + ".json"), "utf8"));
    return send(res, 200, out);
  }
  if (b.action === "blob") { const sha = randomBytes(20).toString("hex"); blobs.set(sha, Buffer.from(b.base64, "base64")); return send(res, 200, { sha }); }
  if (b.action === "commit") {
    for (const f of b.files || []) {
      if (!allowed(f.path)) return send(res, 400, { error: "Не можна зберегти ці файли" });
      const target = join(root, f.path); await mkdir(dirname(target), { recursive: true });
      await writeFile(target, f.text !== undefined ? f.text : blobs.get(f.sha));
    }
    console.log("admin saved:", (b.files || []).map(f => f.path).join(", "));
    return send(res, 200, { ok: true, commit: "local" });
  }
  send(res, 400, { error: "Невідома дія" });
}

createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  if (path === "/api/admin" && req.method === "POST") return adminApi(req, res).catch(e => send(res, 500, { error: e.message }));
  if (path === "/") { res.writeHead(302, { Location: "/site/" }).end(); return; }
  const file = normalize(join(root, path));
  if (!file.startsWith(root)) { res.writeHead(403).end("Forbidden"); return; }
  try {
    const target = (await stat(file)).isDirectory() ? join(file, "index.html") : file;
    const body = await readFile(target);
    res.writeHead(200, { "Content-Type": types[extname(target).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end(`Not found: ${path}`);
  }
}).listen(port, "127.0.0.1", () => console.log(`Serving ${root} at http://localhost:${port}`));
