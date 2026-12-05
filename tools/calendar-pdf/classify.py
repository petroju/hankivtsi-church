import sys, re, json, html
sys.stdout.reconfigure(encoding='utf-8')
raw = json.load(open('raw_days.json', encoding='utf-8'))
def kind(font):
    if 'Light-Oblique' in font: return 'read'
    if 'ExtraBold-Oblique' in font: return 'fast'
    if 'Bold' in font: return 'bold'
    return 'text'
READ_RE = re.compile(r'зач\.|^(Ран\.|Літ\.|Ряд\.|На \d-му|На веч|Ап\.|Єв\.|Заупокійні|Прп\.:|Свт\.:)')
def lines_of(segs):
    lines = [[]]
    i = 0
    while i < len(segs):
        t, f, red = segs[i]
        if t.strip() == '-' and i + 1 < len(segs) and segs[i + 1][0] == '\n':
            i += 2; continue                      # word broken at line end: join
        if t == '\n': lines.append([]); i += 1; continue
        lines[-1].append([t, kind(f), red]); i += 1
    return [L for L in lines if ''.join(r[0] for r in L).strip()]
def text(L): return ''.join(r[0] for r in L)
def joinlines(parts):
    out = ''
    for p in parts:
        if not out: out = p; continue
        if re.search(r'[а-яіїєґ’]-$', out) and re.match(r'^[а-яіїєґ]', p): out = out[:-1] + p
        elif out.endswith((' ', ' ')) or p.startswith(' '): out += p
        else: out += ' ' + p
    return re.sub(r'\s+', ' ', out).strip()
days = {}
for iso, d in raw.items():
    L = lines_of(d['segs'])
    # a line that was broken without the separate '-' run stays separate; merge runs across hyphen soft breaks handled in joinlines
    head, reads, fast = [], [], []
    stage = 'head'
    for ln in L:
        kinds = {r[1] for r in ln if r[0].strip()}
        t = text(ln)
        if kinds <= {'read'} and (READ_RE.search(t.strip()) or stage == 'read' and re.match(r'^[\dIVXLХІ]', t.strip())):
            reads.append(t); stage = 'read'; continue
        if kinds <= {'read'} and stage == 'read':
            reads.append(t); continue
        if kinds <= {'fast'}: fast.append(t); stage = 'fast' if stage == 'head' else stage; continue
        if stage != 'head': continue          # rubrics for the clergy
        head.append(ln)
    # head html with bold/red/italic
    parts = []
    for ln in head:
        h = ''
        for t, k, red in ln:
            e = html.escape(t)
            if k == 'bold': e = f'<b>{e}</b>'
            elif k in ('read', 'fast'): e = f'<i>{e}</i>'
            if red: e = f'<em>{e}</em>'
            h += e
        parts.append(h)
    h = ''
    for p in parts:
        plain_prev = re.sub(r'<[^>]+>', '', h)
        if h and re.search(r'[а-яіїєґ’]-$', plain_prev) and re.match(r'^(<[^>]+>)*[а-яіїєґ]', p):
            h = re.sub(r'-((?:</[^>]+>)*)$', r'\1', h) + p
        elif h and not plain_prev.endswith(' '): h += ' ' + p
        else: h += p
    for tag in ('b', 'em', 'i', 'b', 'em'):
        h = re.sub(rf'</{tag}>(\s*)<{tag}>', r'\1', h)
    h = re.sub(r'\s+', ' ', h).strip()
    # liturgy line(s) out of the head: "Літургія ...", "Вечірня ..."
    lit = re.findall(r'(?:<[^>]+>)*((?:Божественна )?Літургія[^.<]*\.|Літургія Ранішосвячених Дарів\.|Поминання померлих\.)(?:</[^>]+>)*', h)
    days[iso] = {'red': d['red'], 'head': h, 'read': joinlines(reads), 'fast': joinlines(fast)}
if '2026-04-12' in days and not days['2026-04-12']['read']:
    days['2026-04-12']['read'] = 'Літ. – Діян., 1 зач., I, 1 – 8. Ін., 1 зач., I, 1 – 17.'
json.dump(days, open('days.json', 'w', encoding='utf-8'), ensure_ascii=False)
for k in sys.argv[1:]: print(k, json.dumps(days[k], ensure_ascii=False, indent=1))
print('no readings:', [k for k, v in days.items() if not v['read']])
