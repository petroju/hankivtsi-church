import sys, re, json, datetime
sys.stdout.reconfigure(encoding='utf-8')
exec(open('pages.py', encoding='utf-8').read().split("if __name__")[0])
RED = lambda f: f == (1.0,)
entries = []  # (month-seq ordered) list of (daynum, red_num, lines)
for pi in range(4, 82):
    runs = page_text(order[pi])
    body_x = min(round(r[1]) for r in runs if len(r[2].strip()) > 20)
    nums = sorted([r for r in runs if r[1] < body_x - 8 and re.fullmatch(r'\d{1,2}', r[2].strip()) and 'Extra' in r[3]], key=lambda r: -r[0])
    body = [r for r in runs if r[1] >= body_x - 3 and r[2].strip() and not ('Kyiv' in r[3])]
    # group body runs into lines by y
    lines = {}; key = None
    for r in sorted(body, key=lambda r: -r[0]):
        if key is None or key - r[0] > 3: key = r[0]
        lines.setdefault(key, []).append(r)
    ys = sorted(lines, reverse=True)
    tops = [n[0] + 12 for n in nums]
    # lines above the first day on this page continue the last day of the previous page
    first_top = tops[0] if tops else 1e9
    cont = [sorted(lines[y], key=lambda r: r[1]) for y in ys if y > first_top and y < 800]
    if cont and entries: entries[-1][2].extend(cont)
    for k, n in enumerate(nums):
        top = tops[k]; bottom = tops[k + 1] if k + 1 < len(nums) else -1e9
        L = [sorted(lines[y], key=lambda r: r[1]) for y in ys if bottom < y <= top]
        entries.append((int(n[2].strip()), RED(n[4]), L, pi + 1))
# assign dates
d = datetime.date(2026, 1, 1); out = {}; prev = 0; month = 1
for num, red, L, page in entries:
    if num < prev: month += 1
    prev = num
    date = datetime.date(2026, month, num)
    # flatten to segments
    segs = []
    for line in L:
        for r in line:
            t = r[2]
            segs.append([t, r[3], RED(r[4])])
        segs.append(['\n', '', False])
    out[date.isoformat()] = {'red': red, 'segs': segs, 'page': page}
print(len(out), min(out), max(out))
missing = [str(datetime.date(2026,1,1) + datetime.timedelta(i)) for i in range(365) if str(datetime.date(2026,1,1) + datetime.timedelta(i)) not in out]
print('missing', missing)
json.dump(out, open('raw_days.json', 'w', encoding='utf-8'), ensure_ascii=False)
