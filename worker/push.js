// Phone notifications for the church site (Web Push, no outside services).
//  - POST /api/push/subscribe    a phone turns notifications on; it gets a "turned on" message at once
//  - POST /api/push/unsubscribe  a phone turns them off
//  - GET  /api/push/status       is everything set up (no personal data in the answer)
//  - every morning (cron in wrangler.jsonc): today's feast or saint, the Gospel of the day,
//    and today's service time from the pult, sent to every phone that turned notifications on.
// Needs: the KV binding PUSH (the list of phones) and the secret VAPID_PRIVATE_KEY in Cloudflare.

// The public half of the key; the private half lives only in Cloudflare as VAPID_PRIVATE_KEY
export const VAPID_PUBLIC = "BPMaYQBuhBvx3YllP5Afute9ml_7TNLpjDultqBqnhNHlWP1UCVy_6PL-onH6DS5HP0CV3Zy-mann8mBTsHPwI8";
const VAPID_X = "8xphAG6EG_HdiWU_kB-6172aX_tM0umMO6W2oGqeE0c";
const VAPID_Y = "lWP1UCVy_6PL-onH6DS5HP0CV3Zy-mann8mBTsHPwI8";
const SUBJECT = "https://hankivtsi-church.vlad83makov.workers.dev";
// Only the browsers' own push services may be called (never an address a visitor made up)
const PUSH_HOSTS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[\w.-]+\.notify\.windows\.com|[\w.-]+\.push\.apple\.com)\//;

const enc = new TextEncoder();
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

async function hkdf(salt, ikm, info, bytes) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

// VAPID: a short signed note that says the message comes from this site
async function vapidHeader(env, endpoint) {
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: VAPID_X, y: VAPID_Y, d: env.VAPID_PRIVATE_KEY.trim(), ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: SUBJECT })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(`${head}.${body}`));
  return `vapid t=${head}.${body}.${b64u(sig)}, k=${VAPID_PUBLIC}`;
}

// The message is encrypted for that one phone (RFC 8291, aes128gcm)
export async function encrypt(sub, text) {
  const uaPub = unb64u(sub.keys.p256dh), auth = unb64u(sub.keys.auth);
  const local = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", local.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(auth, shared, concat(enc.encode("WebPush: info\0"), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(enc.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // record size 4096
  return concat(salt, rs, new Uint8Array([asPub.length]), asPub, data);
}

async function send(env, sub, message) {
  const body = await encrypt(sub, JSON.stringify(message));
  const r = await fetch(sub.endpoint, {
    method: "POST",
    headers: { authorization: await vapidHeader(env, sub.endpoint), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: "43200", urgency: "normal" },
    body,
  });
  return r.status;
}

const idOf = async endpoint => b64u(await crypto.subtle.digest("SHA-256", enc.encode(endpoint))).slice(0, 32);
const ready = env => env.PUSH && env.VAPID_PRIVATE_KEY;

function validSub(s) {
  return s && typeof s.endpoint === "string" && s.endpoint.length < 1000 && PUSH_HOSTS.test(s.endpoint) &&
    s.keys && typeof s.keys.p256dh === "string" && typeof s.keys.auth === "string" && s.keys.p256dh.length < 200 && s.keys.auth.length < 60;
}

export async function handlePush(request, env, ctx) {
  const path = new URL(request.url).pathname;
  if (path === "/api/push/status") return json(200, { store: !!env.PUSH, key: !!env.VAPID_PRIVATE_KEY, publicKey: VAPID_PUBLIC });
  if (request.method !== "POST") return json(405, { error: "Лише POST" });
  if (!ready(env)) return json(503, { error: "Сповіщення ще не налаштовано" });
  let b; try { b = await request.json(); } catch { return json(400, { error: "Неправильний запит" }); }
  if (path === "/api/push/subscribe") {
    const sub = b && b.subscription;
    if (!validSub(sub)) return json(400, { error: "Цей браузер не підтримує сповіщення" });
    const clean = { endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } };
    await env.PUSH.put(await idOf(sub.endpoint), JSON.stringify(clean));
    const status = await send(env, clean, { title: "Сповіщення увімкнено", body: "Щоранку о 7:00 тут буде свято дня і Євангеліє, яке сьогодні читає Церква.", url: "/calendar.html" }).catch(() => 0);
    return json(200, { ok: true, test: status });
  }
  if (path === "/api/push/unsubscribe") {
    if (typeof b.endpoint === "string") await env.PUSH.delete(await idOf(b.endpoint));
    return json(200, { ok: true });
  }
  return json(404, { error: "Невідома дія" });
}

/* ---------- The morning message ---------- */
const BOOK = { "Мф": "від Матвія", "Мк": "від Марка", "Лк": "від Луки", "Ін": "від Івана" };
const roman = s => { let n = 0, p = 0; for (const c of s.replace(/Х/g, "X").replace(/І/g, "I").split("").reverse()) { const v = { I: 1, V: 5, X: 10, L: 50, C: 100 }[c] || 0; n += v < p ? -v : v; p = Math.max(p, v); } return n; };
const REF = /((?:[1-3] )?[А-ЯІЄЇ][а-яіїє]{0,5})\.,?((?: \d+ зач\.(?: \([^)]*\))?,)?) ([IVXLХІ]+)((?:,? ?\d+(?: – \d+)?)+)/g;
function gospelOf(str) {
  if (!str) return "";
  const part = (str.match(/Ряд\.:(.*?)(?=Під час|$)/) || str.match(/Літ\. –(.*?)(?=Ряд\.:|Під час|$)/) || [null, str])[1];
  for (const m of part.matchAll(REF)) {
    const b = BOOK[m[1].trim()];
    if (b) return `${b}, ${roman(m[3])}:${m[4].trim().replace(/^,\s*/, "").replace(/\s*–\s*/g, "–").replace(/,\s*$/, "")}`;
  }
  return "";
}
// The feast or saint of the day: the first bold name that is not just "N-та неділя після…"
function feastOf(h) {
  const bolds = [...(h || "").matchAll(/<b>(.*?)<\/b>/g)].map(m => m[1].replace(/<[^>]+>/g, "").trim());
  const plain = (h || "").replace(/<[^>]+>/g, "");
  // Drop "27-ма неділя після П’ятдесятниці. Глас 2-й." and "Літургія …" from the bold parts
  const tidy = b => b.replace(/^.*?Глас \d+-й\.\s*/, "").replace(/^\d+-\S+ (неділя|тиждень|седмиця)[^.]*\.\s*/i, "").replace(/^(Літургія|Поминання)[^.]*\.?\s*/, "").trim();
  let pick = bolds.map(tidy).find(b => b.length > 3) || plain.split(/\.\s/)[0];
  const cut = pick.replace(/\s*\(.*$/, "");
  if (cut.length >= 12) pick = cut;
  return pick.replace(/[.:]$/, "").replace(/&#x27;|&#39;/g, "’").replace(/&quot;/g, "\"").replace(/&amp;/g, "&").trim();
}
const MONTHS_OF = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];

export async function morningMessage(env, ctx, getJSON) {
  // Today in Kyiv
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date()).map(p => [p.type, p.value]));
  const iso = `${parts.year}-${parts.month}-${parts.day}`;
  const month = await getJSON(`/data/days/${parts.year}-${parts.month}.json`);
  const rec = month && month.days && month.days[parts.day];
  const svc = await getJSON("/content/services.json");
  const weekday = new Date(iso + "T12:00:00Z").getUTCDay();
  let today = ((svc && svc.week) || []).filter(s => s.date === iso && s.time).sort((a, b) => a.time.localeCompare(b.time));
  if (!today.length && svc && svc.regular) {
    const reg = weekday === 0 ? svc.regular.find(r => /неділ/i.test(r.day)) : rec && rec.red ? svc.regular.find(r => /свят/i.test(r.day)) : null;
    if (reg) today = [reg];
  }
  const feast = rec ? feastOf(rec.h) : "";
  const gospel = rec ? gospelOf(rec.r) : "";
  const lines = [];
  if (gospel) lines.push(`Євангеліє дня: ${gospel}`);
  if (today.length) lines.push(`У храмі: ${today.map(s => `${s.time} ${s.title}`).join(", ")}`);
  if (!lines.length) lines.push("Торкніться, щоб відкрити календар дня.");
  return { title: `${+parts.day} ${MONTHS_OF[+parts.month - 1]}${feast ? " · " + feast : ""}`, body: lines.join("\n"), url: "/calendar.html", tag: iso };
}

export async function sendMorning(env, ctx, getJSON) {
  if (!ready(env)) return { sent: 0, reason: "not set up" };
  const message = await morningMessage(env, ctx, getJSON);
  let cursor, sent = 0, gone = 0;
  do {
    const page = await env.PUSH.list({ cursor });
    for (const k of page.keys) {
      const sub = await env.PUSH.get(k.name, "json");
      if (!sub) continue;
      const status = await send(env, sub, message).catch(() => 0);
      if (status === 404 || status === 410) { await env.PUSH.delete(k.name); gone++; } else if (status >= 200 && status < 300) sent++;
    }
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return { sent, gone, message };
}
