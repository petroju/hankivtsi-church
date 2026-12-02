---
tags: [project, church]
---

# ⛪ Church website — Храм Успіння, с. Ганьківці

**Outcome:** a phone-first site that older parishioners find easy, and that the admin and photographer can update without code.

**Live concept:** [Church Site Concept](https://claude.ai/artifact/DRkBZFftVUpk5sEg1tVYLu)
**YouTube:** https://www.youtube.com/@hankivtsi.cherch

## Steps (spiral)
1. ✅ Home page: photo, next Liturgy, four big buttons, schedule. *Reviewing changes now.*
2. Online prayer notes (записки): replaces the Google Form.
3. Support the church: the church's own card and PayPal (still needed).
4. Broadcasts and feasts.
5. Admin app: Creator (all) + Photographer (photos, events). Visitors never sign in.

## Decisions
- Colors: oak and gilt. Church name in Old Slavonic-style lettering (Ruslan Display).
- For older people: 18px+ text, an **Aa** button for larger text, buttons 48px+, calm motion only.
- No data about people. The 3D church was dropped (unrealistic).
- Design follows Anthropic's *frontend-design* skill.

## Waiting on
- Real service times
- The church's card and PayPal
- The parishioners in the photos agreeing to be shown

## Cinematic version (10.11.2026)
`site/index.html` is a single long page. Scrolling sinks from painted Carpathian peaks at dusk to night, the fog parts, and the church appears on the hill with its windows lighting. Below that come the story (193 videos), services beside a painted window, Christmas and the Dormition, a candle room, the way here, a prayer-note form with a live list, and a night footer.
Preview: run `node serve.mjs` in this folder, then open http://localhost:3000.

Placeholders to fill (shown in orange brackets on the page):
- Year the church was built
- Parish priest's name
- Service times: feasts [09:00], Sunday [10:00], Saturday Vespers [17:00]
- Christmas and Dormition: time and programme
- Exact address
- Directions by car and from the bus stop
- The church's card number and PayPal

## Changes 10.11.2026
- Ukrainian only (English removed). Menu: Історія, Записки.
- Facts: built 1865, parish priest прот. Василь Семенюк (Vlad confirmed; the eparchy site spells it Семотюк). Vespers removed (not served).
- Christmas, the candle room and the routes were removed. Patronal feast 15 August with the church's age, counted automatically (162 in 2027).
- The church now stands on a levelled hilltop with a fence, bushes and a path. The map is a real Google map of Hankivtsi.
- New pages: `site/notes.html` (only "for health" and "for repose", the note fills in as you type) and `site/history.html` (age, facts, a timeline from 1865, a placeholder for the story).

## Next steps
1. Hero: a Higgsfield painting of Christ on the road with Jerusalem behind, replacing the peaks (waiting for OK on cost).
2. Sunday photos from the church and yard.
3. Orthodox calendar (OCU, new style): feast of the day, the day's readings in Ukrainian, a daily Bible verse.
4. Admin app: services for the week, photos, galleries by feast and year (since 2013, e.g. Easter 2013).

## Files
- `site/home.src.html` is the page source. Photos are inserted as `{{IMG_HERO}}`, `{{IMG_INSIDE}}`, `{{IMG_EASTER}}`.
- `site/home.html` is the finished page with the photos embedded (what's published).
- `site/img/` holds the cropped photos. `brand_assets/` holds the original photos and `palette.md`.
- `CLAUDE.md` holds the frontend rules for this project. `serve.mjs` serves this folder at http://localhost:3000 for previews.

## Sources (verified 10.11.2026)
- Parish page on the eparchy site: https://pravoslavie.if.ua/eparchy/blagochinnja/snyatynske-blagochynnya/s-gankivczi/ (1865, iconostasis 1872 by Viennese artists, new altar 2002 by Bishop Ioasaf, previous priests, the priest (Семенюк) appointed 29.05.2018, 18 km to Snyatyn)
- Snyatyn deanery, dean прот. Михаїл Миколайович Марусяк: https://pravoslavie.if.ua/eparchy/blagochinnja/snyatynske-blagochynnya/
- Quotes: Paschal messages of Metropolitan Epiphanius and Metropolitan Ioasaf on pravoslavie.if.ua
- The eparchy site also lists daily feasts ("Найближчі свята"), a possible source for the church calendar.
- Reference design: https://sobor-kolomyya.org/ (logo links home; 360° tour with a strip of scenes; church and eparchy blocks; contacts)

## Hero painting (10.11.2026)
- `brand_assets/generated/christ-road-v1.png`: Christ on a stone road, Jerusalem behind at dusk. Higgsfield Seedream 5.0 Flash, 2k, 0.5 credits. The page uses `site/img/christ-road.webp` and `site/img/christ-road-960.webp`.
- On scroll the painting drifts closer and fades into night, then the church rises.
- The free plan allows only Seedream 5.0 Flash; other models need a paid plan. Credits left: 9.0 (0.5 was spent by mistake on a test job).
- The "Нагору" button was removed from the footer.

## Admin part (10.11.2026)
- Sveltia CMS 0.251.0 at `site/admin/` (config.yml; repo is still OWNER/REPO). It edits `site/content/services.json` (regular schedule and this week), `gallery.json` (albums by date and kind with photos) and `site.json` (street, email, phone). Uploads go to `site/img/uploads`.
- `index.html` reads services and contacts from the data files and keeps the static version as a fallback. `gallery.html` groups albums by year and has an album viewer and a full-screen photo view.
- Hosting: GitHub repo petroju/hankivtsi-church plus Netlify at https://hankivstichurch.netlify.app (`netlify.toml` publishes `site`). Admin login uses GitHub OAuth through Netlify. Setup steps are in [[Як запустити сайт]].
- A git repo is initialised in this folder (nothing committed yet). Old concept files were moved to `old/` (gitignored).
- Next: Bible page with reading plans (love, 30 days; Great Lent; Nativity Fast) that links to YouVersion, since modern translations are copyrighted. Then the OCU calendar.

## Зима і нові розділи (02.12.2026)
- **Зима**: сніг на всіх сторінках (кнопка ❄ вимикає), сніг на дахах храму в нічній сцені, блок «Різдво Христове» з 3D-зіркою (three.js), відліком днів, прогресом Різдвяного посту і різдвяними службами з адмінки. Блок видно з 15 листопада до 6 січня. Український орнамент-вишивка над ним.
- **Меню** спільне для всіх сторінок (`site/js/site.js`): на телефоні кнопка «Меню» з великими пунктами.
- **Біблія** (`site/bible.html`): 3D-книга, що гортається на наступний вірш; вірш дня; «Вірші про…» за темами; плани читання (Про любов 30 днів, Різдвяний піст 40, Великий піст 48) з галочками; книги Біблії. Тексти — Огієнко (UBIO), звірені з bible.com; посилання ведуть у YouVersion.
- **Календар** (`site/calendar.html`): відривний листок дня, сітка місяця (великі свята червоним, пости, служби храму), найближчі свята, пости. Логіка в `site/js/orthodox.js` (новий стиль, Пасха за юліанською пасхалією).
- **Фото храму**: 18 фото в `site/img/church/` (webp), альбом «Наш храм» у галереї, стрічка фото на головній.
- **Адмінка** переписана: вхід одним паролем, Netlify Function `netlify/functions/admin.mjs`. Налаштування — у [[Як запустити сайт]].
- Чекає: GITHUB_TOKEN і ADMIN_PASSWORD у Netlify, фото владик, вулиця й пошта храму, час різдвяних служб.

## Правки другого кола (02.12.2026)
- **Заставка** головної: замість картини і намальованого храму тепер справжнє фото нашого храму (повільне наближення, золоте сяйво над банею), назва храму і найближча служба з дзвоником.
- **Логотип** угорі: кругле фото храму (`site/img/church/brand.webp`) на всіх сторінках.
- **Розклад**: вітраж прибрано, замість нього дзвін і картки служб. Новий блок «Запаліть свічку»: свічник, свічки запалюються по одній.
- **Шрифт**: кнопка Aa лишилась тільки на комп’ютері; на телефоні «Великий шрифт» у меню.
- **Анімації**: плавна поява блоків під час гортання на всіх сторінках (`site/js/site.js`).
- **Календар**: короткі назви свят у клітинках («Миколая», «Водохреще») і пояснення до свята на листку дня (`site/js/orthodox.js`).
- **Біблія**: 8 планів (Про любов, Розрада в смутку, Різдвяний піст, Новий рік з Богом 18–31.12, Святки 25.12–6.01, Великий піст, Петрів піст (Дії), Успенський піст). Додано 11 неканонічних книг (Товита, Юдити, Премудрості Соломона, Сираха, Варуха, Послання Єремії, 1–3 Маккавейські, 2–3 Ездри) з посиланням на переклад Турконяка (УТТ, bible.com 1755), бо в Огієнка їх немає.
- **Адмінка → Пульт**: перенесено на таємну адресу `/pult-9a69g537px/`, посилання з сайту прибрано, встановлюється на телефон як застосунок (іконка храму). Див. [[Як запустити сайт]].
- Фото митрополита Епіфанія: офіційний портрет із pomisna.info (`me-new-1500.jpg`), обрізано до кола 320 px → `site/img/bishops/epifaniy.jpg`.
- Чекає: фото митрополита Іоасафа (`site/img/bishops/ioasaf.jpg`) — Влад надішле сам; поки його немає, цитата показується без фото.

## Третє коло правок (02.12.2026)
- Заставка: розмите прев’ю фото храму вшите в сторінку, фото проявляється поверх нього, золоте сяйво чекає, поки фото завантажиться. Перший кадр уже храм. Старі картини `christ-road*.webp` перенесено в `archive/old-hero/` (на сайт не публікуються).
- Із заставки прибрано «Подати записку»: лишились найближча Літургія з часом і «Дивитися Літургію». Прибрано заглушку «[час і програма свята]».
- Свічник перемальовано: латунний кануник із піском, 11 тонких воскових свічок у два ряди, полум’я з ореолом, світло зростає з кожною свічкою.
- Календар на телефоні показує назви свят у клітинках (дрібно, з переносами).
- Біблія встановлюється як окрема програма «Біблія» (`site/bible.webmanifest`, іконка `site/img/app/bible-*.png`, `site/sw.js` — вірш і плани відкриваються й без інтернету). Віджет на екран телефона сайт зробити не може.
- Унизу кожної сторінки блок «Ми в мережі»: YouTube; Facebook з’являється, щойно його адресу впишуть у пульті (Контакти → Сторінка у Facebook, поле `facebook` у `site/content/site.json`).

## Переїзд на Cloudflare Pages (02.12.2026)
- Netlify: закінчився безкоштовний ліміт. Сайт переїжджає на Cloudflare Pages (вихідна папка `site`, без збірки). Функція пульта — `functions/api/admin.js` (Web Crypto), заголовки — `site/_headers`. Інструкція — [[Як запустити сайт]].
- Фактично сайт працює як Cloudflare Worker (не Pages): https://hankivtsi-church.vlad83makov.workers.dev, конфіг `wrangler.jsonc` + `worker/index.js`; секрети GITHUB_TOKEN і ADMIN_PASSWORD додано 02.12.2026.
