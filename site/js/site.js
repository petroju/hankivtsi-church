/* Shared on every page: the same menu (with a big menu sheet on phones) and the winter snowfall.
   The snow can be switched off with the ❄ button; the choice is remembered on this device. */
/* Share a verse: the phone's own share sheet (Viber, Telegram, SMS…); on a computer, copy it */
window.shareText = async (text, btn) => {
  const url = location.origin + "/bible.html";
  if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  if (/Android|iPhone|iPad/i.test(navigator.userAgent)) { location.href = "viber://forward?text=" + encodeURIComponent(text + " " + url); return; }
  try { await navigator.clipboard.writeText(text + " " + url); if (btn) { const t = btn.textContent; btn.textContent = "Скопійовано"; setTimeout(() => btn.textContent = t, 1800); } } catch (e) {}
};

(() => {
  const LINKS = [
    ["donate.html", "Пожертви"],
    ["index.html", "Головна"],
    ["calendar.html", "Календар"],
    ["bible.html", "Біблія"],
    ["gallery.html", "Фото"],
    ["history.html", "Історія"],
  ];
  const here = (location.pathname.split("/").pop() || "index.html").toLowerCase();
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const css = `
  .site-nav { display: none; gap: 6px; }
  .site-nav a[aria-current="page"] { background: var(--snow, #F8FAFB); color: var(--night, #1C2A33); }
  .menu-btn { display: inline-flex; align-items: center; gap: 8px; }
  .menu-btn svg { flex: none; }
  @media (min-width: 1020px) { .site-nav { display: flex; } .menu-btn { display: none !important; } }
  .snow-btn[aria-pressed="false"] { opacity: .6; }
  /* Phones: the page never slides sideways; the snow switch lives in the menu */
  html, body { overflow-x: clip; }
  @supports not (overflow: clip) { body { overflow-x: hidden; } }
  @media (max-width: 1019px) { .bar .snow-btn { display: none !important; } }
  @media (min-width: 1020px) { .sheet .snow-big { display: none; } }
  /* Donations sit first, in warm ember, in the bar on every screen and at the top of the menu */
  .bar .give-btn, .bar.solid .give-btn, .bar .site-nav a.give-btn { background: #E07A3F; border-color: #E07A3F; color: #1a0e06; }
  .bar .give-btn[aria-current="page"] { background: #F8FAFB; border-color: #F8FAFB; color: #1C2A33; }
  @media (min-width: 1020px) { .bar > .wrap > .give-btn { display: none; } }
  .sheet a.big.give { background: #E07A3F; border-color: #E07A3F; color: #1a0e06; }
  .sheet { position: fixed; inset: 0; z-index: 60; display: grid; align-content: start; gap: 6px; padding: calc(env(safe-area-inset-top, 0px) + 18px) 20px 28px;
    background: radial-gradient(70% 40% at 80% 0%, rgb(224 122 63 / .18), transparent 70%), linear-gradient(180deg, #13202a, #0a1116); color: #F8FAFB;
    opacity: 0; visibility: hidden; transform: translateY(-12px); pointer-events: none; transition: opacity .3s ease, transform .5s cubic-bezier(.16,1,.3,1), visibility 0s linear .5s; overflow-y: auto; }
  .sheet.open { opacity: 1; visibility: visible; transform: none; pointer-events: auto; transition-delay: 0s; }
  .sheet-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
  .sheet-top b { font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 1.3rem; }
  .sheet a.big { display: flex; align-items: center; justify-content: space-between; min-height: 64px; padding: 0 20px; border-radius: 18px; text-decoration: none;
    font-family: var(--font-display, Georgia, serif); font-size: 1.6rem; font-weight: 300; letter-spacing: -.02em; background: rgb(248 250 251 / .05);
    border: 1px solid rgb(248 250 251 / .1); transition: transform .2s cubic-bezier(.23,1,.32,1), background-color .3s ease; }
  @media (hover: hover) and (pointer: fine) { .sheet a.big:hover { transform: translateX(4px); background: rgb(248 250 251 / .1); } }
  .sheet a.big:active { transform: scale(.98); }
  .sheet a.big[aria-current="page"] { background: #F8FAFB; color: #1C2A33; }
  .sheet a.big small { font-family: var(--font-body, system-ui); font-size: .85rem; opacity: .7; }
  #snowfall { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 35; pointer-events: none; }
  .brand-photo { width: 42px; height: 42px; border-radius: 50%; object-fit: cover; flex: none; box-shadow: 0 0 0 2px #d2a94e, 0 4px 14px -4px rgb(0 0 0 / .5); transition: transform .2s cubic-bezier(.23,1,.32,1); }
  @media (hover: hover) and (pointer: fine) { .brand:hover .brand-photo { transform: rotate(-6deg) scale(1.06); } }
  @media (max-width: 1019px) { #size-btn { display: none !important; } }
  .sheet button.big { width: 100%; display: flex; align-items: center; justify-content: space-between; min-height: 64px; padding: 0 20px; border-radius: 18px; cursor: pointer; color: inherit;
    font: 600 1.05rem var(--font-body, system-ui); background: rgb(248 250 251 / .05); border: 1px dashed rgb(248 250 251 / .3); margin-top: 10px; }
  .sheet button.big b { padding: 4px 12px; border-radius: 999px; background: rgb(248 250 251 / .12); font-size: .9rem; }
  .sheet button.big[aria-pressed="true"] b { background: #E07A3F; color: #1a0e06; }
  [data-rv] { opacity: 0; transform: translateY(16px); transition: opacity .6s cubic-bezier(.23,1,.32,1), transform .6s cubic-bezier(.23,1,.32,1); transition-delay: var(--rv, 0s); }
  [data-rv].in { opacity: 1; transform: none; }
  .social { display: grid; gap: 12px; padding-top: 18px; border-top: 1px solid rgb(248 250 251 / .15); }
  .social > b { font-family: var(--font-display, Georgia, serif); font-weight: 400; font-size: 1.5rem; }
  .social-row { display: flex; flex-wrap: wrap; gap: 12px; }
  .social a { display: inline-flex; align-items: center; gap: 12px; min-height: 60px; padding: 0 22px 0 14px; border-radius: 999px; text-decoration: none; color: #fff; font-weight: 600;
    transition: transform .2s cubic-bezier(.23,1,.32,1), filter .3s ease; }
  @media (hover: hover) and (pointer: fine) { .social a:hover { transform: translateY(-3px); filter: brightness(1.1); } }
  .social a:active { transform: scale(.97); }
  .social a:focus-visible { outline: 3px solid #E07A3F; outline-offset: 3px; }
  .social a small { display: block; font-weight: 400; font-size: .85rem; opacity: .85; }
  .social a span { display: grid; line-height: 1.25; }
  .social svg { width: 34px; height: 34px; flex: none; }
  .social .yt { background: #c4302b; box-shadow: 0 12px 28px -12px rgb(196 48 43 / .8); }
  .social .fb { background: #1877f2; box-shadow: 0 12px 28px -12px rgb(24 119 242 / .8); }
  `;
  const style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  /* ----- Menu ----- */
  const wrap = document.querySelector(".bar .wrap");
  if (wrap) {
    wrap.querySelectorAll(":scope > a.tool, :scope > .nav").forEach(n => n.remove());
    // The logo is a small photo of our own church
    const brand = wrap.querySelector(".brand");
    if (brand) { const svg = brand.querySelector("svg"); const img = document.createElement("img"); img.src = "img/church/brand.webp"; img.alt = ""; img.className = "brand-photo"; img.width = img.height = 42; svg ? svg.replaceWith(img) : brand.prepend(img); }
    const nav = document.createElement("nav");
    nav.className = "site-nav";
    nav.setAttribute("aria-label", "Розділи сайту");
    nav.innerHTML = LINKS.filter(([h]) => h !== "index.html")
      .map(([h, t]) => `<a class="tool${h === "donate.html" ? " give-btn" : ""}" href="${h}"${h === here ? ' aria-current="page"' : ""}>${t}</a>`).join("");
    const snowBtn = document.createElement("button");
    snowBtn.type = "button";
    snowBtn.className = "tool snow-btn";
    snowBtn.setAttribute("aria-label", "Сніг на сторінці");
    snowBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2.5L15 4M9 20l3-2.5 3 2.5M3.6 10.6l3.8.6-1.4 3.6M20.4 13.4l-3.8-.6 1.4-3.6M3.6 13.4l3.8-.6-1.4-3.6M20.4 10.6l-3.8.6 1.4 3.6"/></svg>`;
    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "tool menu-btn";
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>Меню`;
    const giveBtn = document.createElement("a");
    giveBtn.className = "tool give-btn"; giveBtn.href = "donate.html"; giveBtn.textContent = "Пожертви";
    if (here === "donate.html") giveBtn.setAttribute("aria-current", "page");
    wrap.append(snowBtn, nav, giveBtn, menuBtn);

    const sheet = document.createElement("div");
    sheet.className = "sheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-modal", "true");
    sheet.setAttribute("aria-label", "Меню сайту");
    const hints = { "index.html": "розклад, новини", "calendar.html": "свята і пости", "bible.html": "читати щодня", "gallery.html": "альбоми", "history.html": "з 1832 року", "donate.html": "підтримати храм", "notes.html": "за здоров’я, за упокій" };
    sheet.innerHTML = `<div class="sheet-top"><b>Успіння Пресвятої Богородиці</b><button type="button" class="tool" data-close>Закрити</button></div>` +
      LINKS.map(([h, t]) => `<a class="big${h === "donate.html" && h !== here ? " give" : ""}" href="${h}"${h === here ? ' aria-current="page"' : ""}><span>${t}</span><small>${hints[h]}</small></a>`).join("");
    document.body.appendChild(sheet);
    // Larger text lives in the menu on phones (the Aa button stays in the bar on wide screens)
    const sizeBtn = document.getElementById("size-btn");
    if (sizeBtn) {
      const big = document.createElement("button");
      big.type = "button"; big.className = "big";
      const sync = () => { const on = document.documentElement.classList.contains("big"); big.setAttribute("aria-pressed", on); big.innerHTML = `Великий шрифт <b>${on ? "увімкнено" : "вимкнено"}</b>`; };
      big.onclick = () => { sizeBtn.click(); sync(); };
      sheet.appendChild(big); sync();
    }
    const snowBig = document.createElement("button");
    snowBig.type = "button"; snowBig.className = "big snow-big";
    sheet.appendChild(snowBig);
    const open = on => {
      sheet.classList.toggle("open", on);
      menuBtn.setAttribute("aria-expanded", on);
      document.documentElement.style.overflow = on ? "hidden" : "";
      if (on) sheet.querySelector("[data-close]").focus(); else menuBtn.focus();
    };
    menuBtn.onclick = () => open(true);
    sheet.querySelector("[data-close]").onclick = () => open(false);
    addEventListener("keydown", e => { if (e.key === "Escape" && sheet.classList.contains("open")) open(false); });

    /* ----- Snowfall ----- */
    let snowOn = store.get("church-snow") !== "0" && !reduce;
    snowBtn.setAttribute("aria-pressed", snowOn);
    const canvas = document.createElement("canvas");
    canvas.id = "snowfall";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    let flakes = [], W = 0, H = 0, dpr = 1, raf = 0, last = 0;
    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(150, (W * H) / 9000));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = n;
    }
    function make(anywhere) {
      const z = Math.random(); // 0 far, 1 near
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, z,
        r: .8 + z * 2.6, v: 14 + z * 46, sway: 10 + Math.random() * 26, ph: Math.random() * 6.28, sp: .4 + Math.random() * .8, a: .35 + z * .5 };
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      const wind = Math.sin(now / 7000) * 8;
      for (const f of flakes) {
        f.y += f.v * dt; f.ph += f.sp * dt;
        f.x += (Math.cos(f.ph) * f.sway * .6 + wind * (0.4 + f.z)) * dt;
        if (f.y > H + 10) Object.assign(f, make(false));
        if (f.x < -10) f.x = W + 10; else if (f.x > W + 10) f.x = -10;
        ctx.globalAlpha = f.a;
        ctx.fillStyle = "#fff";
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    function run(on) {
      cancelAnimationFrame(raf); last = 0;
      canvas.hidden = !on;
      if (on) { resize(); raf = requestAnimationFrame(tick); } else ctx.clearRect(0, 0, W, H);
    }
    const syncSnow = () => { snowBtn.setAttribute("aria-pressed", snowOn); snowBig.setAttribute("aria-pressed", snowOn); snowBig.innerHTML = `Сніг на сторінці <b>${snowOn ? "увімкнено" : "вимкнено"}</b>`; };
    snowBtn.onclick = snowBig.onclick = () => { snowOn = !snowOn; syncSnow(); store.set("church-snow", snowOn ? "1" : "0"); run(snowOn); };
    syncSnow();
    addEventListener("resize", () => { if (snowOn) resize(); });
    document.addEventListener("visibilitychange", () => { if (snowOn) document.hidden ? cancelAnimationFrame(raf) : run(true); });
    run(snowOn);
  }

  /* ----- Blocks rise into view while scrolling ----- */
  if (!reduce && "IntersectionObserver" in window) {
    const sel = "main h2, main .shot, main article, main .card, main .plan, main .vitem, main .word, main .today-card, main .today-verse, main .feast-card, main .svc-list li, main .week, main .facts > div, main .info-grid article, main .contacts, main .map, main .stand, main .xmas-svc, main .figure, main .year, main .album, main .event, main .tl li, main details";
    const els = [...document.querySelectorAll(sel)].filter(el => !el.closest(".hero, .sheet") && el.getBoundingClientRect().top > innerHeight * .9);
    els.forEach(el => { const sib = [...el.parentElement.children].indexOf(el); el.style.setProperty("--rv", Math.min(sib, 5) * .08 + "s"); el.dataset.rv = ""; });
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.bottom < 0) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach(el => io.observe(el));
  }

  /* ----- Our channels, under every page. The Facebook link comes from the admin (content/site.json) ----- */
  const foot = document.querySelector("footer .wrap");
  if (foot) {
    const box = document.createElement("div");
    box.className = "social";
    const yt = `<a class="yt" href="https://www.youtube.com/@hankivtsi.cherch" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8z"/><path fill="#c4302b" d="m10 15 5.2-3L10 9z"/></svg><span>YouTube<small>Літургія наживо щонеділі</small></span></a>`;
    box.innerHTML = `<b>Ми в мережі</b><div class="social-row">${yt}</div>`;
    foot.appendChild(box);
    fetch("content/site.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(site => {
      const url = site && site.facebook;
      if (!url || !/^https:\/\/(www\.|m\.)?(facebook|fb)\.com\//.test(url)) return;
      const a = document.createElement("a");
      a.className = "fb"; a.href = url; a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v8h4v-8h3l.5-4h-3.5V9c0-.6.4-1 1-1z"/></svg><span>Facebook<small>новини і фото парафії</small></span>`;
      box.querySelector(".social-row").appendChild(a);
    }).catch(() => {});
  }
})();

/* ---------- Morning notifications: any element with data-push becomes an on/off switch ---------- */
(() => {
  const KEY = "BPMaYQBuhBvx3YllP5Afute9ml_7TNLpjDultqBqnhNHlWP1UCVy_6PL-onH6DS5HP0CV3Zy-mann8mBTsHPwI8";
  const spots = document.querySelectorAll("[data-push]");
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (!spots.length) return;
  const st = document.createElement("style");
  st.textContent = `
  .push { display: grid; gap: 10px; justify-items: start; }
  .push .push-btn { display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 0 24px; border-radius: 999px; border: 0; cursor: pointer; font: inherit; font-weight: 700; font-size: 1.05rem;
    background: #E07A3F; color: #1a0e06; box-shadow: 0 1px 2px rgb(224 122 63 / .3), 0 12px 28px -10px rgb(224 122 63 / .6); transition: transform .2s cubic-bezier(.23,1,.32,1); }
  @media (hover: hover) and (pointer: fine) { .push .push-btn:hover { transform: translateY(-2px); } }
  .push .push-btn:active { transform: scale(.96); }
  .push .push-btn.off { background: transparent; color: inherit; box-shadow: inset 0 0 0 1.5px currentColor; opacity: .8; min-height: 48px; font-weight: 600; font-size: 1rem; }
  .push .push-on { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; }
  .push .push-on i { width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: #3f8f5a; color: #fff; font-style: normal; font-size: .9rem; }
  .push.push-swap > * { animation: push-in .26s cubic-bezier(.23,1,.32,1) both; }
  .push.push-swap > *:nth-child(2) { animation-delay: 50ms; }
  .push.push-swap > *:nth-child(3) { animation-delay: 90ms; }
  @keyframes push-in { from { opacity: 0; transform: translateY(6px); } }
  /* The one rare, happy moment: notifications turned on. The tick lands with a little overshoot */
  .push.push-swap .push-on i { animation: push-tick .45s cubic-bezier(.34,1.56,.64,1) .08s both; }
  @keyframes push-tick { from { opacity: 0; transform: scale(.6) rotate(-20deg); } }
  .push .push-note { font-size: .98rem; opacity: .82; margin: 0; max-width: 46ch; }
  .push .push-bell { animation: push-ring 2.6s ease-in-out infinite; transform-origin: 50% 10%; }
  @keyframes push-ring { 0%, 70%, 100% { transform: rotate(0); } 75% { transform: rotate(14deg); } 82% { transform: rotate(-11deg); } 89% { transform: rotate(6deg); } }
  @media (prefers-reduced-motion: reduce) { .push .push-bell { animation: none; } .push .push-btn { transition: none; }
    .push.push-swap > *, .push.push-swap .push-on i { animation: push-fade .2s ease both; } @keyframes push-fade { from { opacity: 0; } } }`;
  document.head.appendChild(st);
  const bell = '<svg class="push-bell" width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a1.3 1.3 0 0 1 1.3 1.3v.6A6.5 6.5 0 0 1 18.5 10v4.2l1.8 2.6c.4.6 0 1.2-.7 1.2H4.4c-.7 0-1.1-.6-.7-1.2l1.8-2.6V10a6.5 6.5 0 0 1 5.2-6.1v-.6A1.3 1.3 0 0 1 12 2zm-2.4 17h4.8a2.4 2.4 0 0 1-4.8 0z"/></svg>';
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const toKey = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - s.length % 4) % 4)), c => c.charCodeAt(0));
  async function current() { try { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription(); } catch (e) { return null; } }
  let painted = false;
  function paint(html) {
    spots.forEach(el => {
      el.classList.add("push"); el.innerHTML = html;
      // A change of state (on, off, a hint) settles in; the first paint on page load does not move
      if (painted) { el.classList.remove("push-swap"); void el.offsetWidth; el.classList.add("push-swap"); }
    });
    painted = true;
  }
  async function render(msg) {
    if (!supported) {
      paint(ios && !installed
        ? `<p class="push-note">На iPhone сповіщення працюють у встановленій програмі. Відкрийте сайт у Safari, торкніться «Поділитися», потім «На початковий екран». Відкрийте програму з іконки й увімкніть сповіщення там.</p>`
        : `<p class="push-note">Цей браузер не вміє показувати сповіщення. Відкрийте сайт у Chrome або Safari.</p>`);
      return;
    }
    if (Notification.permission === "denied") { paint(`<p class="push-note">Сповіщення заборонені для цього сайту. Відкрийте налаштування браузера → Сайти → Сповіщення і дозвольте їх для цього сайту.</p>`); return; }
    const sub = await current();
    if (sub) paint(`<span class="push-on"><i>✓</i> Сповіщення увімкнено</span><p class="push-note">${msg || "Щоранку о 7:00: свято дня, Євангеліє дня і час служби в храмі."}</p><button type="button" class="push-btn off" data-push-off>Вимкнути сповіщення</button>`);
    else paint(`<button type="button" class="push-btn" data-push-on>${bell}Увімкнути сповіщення</button><p class="push-note">${msg || "Щоранку о 7:00 на телефон прийде свято дня, Євангеліє дня і час служби в храмі."}</p>`);
  }
  async function turnOn(btn) {
    btn.disabled = true; btn.textContent = "Зачекайте…";
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return render(perm === "denied" ? "" : "Щоб отримувати сповіщення, натисніть «Дозволити».");
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(KEY) });
      const r = await fetch("/api/push/subscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON() }) });
      if (!r.ok) { await sub.unsubscribe().catch(() => {}); const j = await r.json().catch(() => ({})); return render(j.error ? `Не вдалося: ${j.error}.` : "Не вдалося увімкнути. Спробуйте пізніше."); }
      render("Готово! Зараз прийде перше сповіщення, а далі щоранку о 7:00.");
    } catch (e) { render("Не вдалося увімкнути сповіщення. Спробуйте ще раз."); }
  }
  async function turnOff() {
    const sub = await current();
    if (sub) { fetch("/api/push/unsubscribe", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
    render("Сповіщення вимкнено. Увімкнути знову можна будь-коли.");
  }
  document.addEventListener("click", e => {
    const on = e.target.closest("[data-push-on]"), off = e.target.closest("[data-push-off]");
    if (on) turnOn(on); else if (off) turnOff();
  });
  render();
})();
