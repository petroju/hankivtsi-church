import sys; sys.stdout.reconfigure(encoding="utf-8")
import sys, re, json
exec(open("pdfx_util.py", encoding="utf-8").read())
# page order via Pages tree
root = [n for n, b in objs.items() if re.search(rb'/Type\s*/Catalog', b[:300])][0]
def kids(n):
    b = objs[n]
    if re.search(rb'/Type\s*/Pages', b[:300]):
        out = []
        for k in re.findall(rb'(\d+)\s+0\s+R', re.search(rb'/Kids\s*\[(.*?)\]', b, re.S).group(1)): out += kids(int(k))
        return out
    return [n]
order = kids(ref(objs[root], b'Pages'))
def unesc(s):
    out = bytearray(); i = 0
    while i < len(s):
        c = s[i]
        if c == 92:
            i += 1
            if i >= len(s): break
            c = s[i]
            if 48 <= c <= 55:
                j = i
                while j < len(s) and j < i + 3 and 48 <= s[j] <= 55: j += 1
                out.append(int(s[i:j], 8) & 255); i = j; continue
            out.append({110: 10, 114: 13, 116: 9, 98: 8, 102: 12}.get(c, c))
        else: out.append(c)
        i += 1
    return bytes(out)
class Tok:
    rest = re.compile(rb'<[0-9A-Fa-f\s]*>|\[|\]|/[^\s/\[\]()<>]+|-?\d*\.?\d+|[A-Za-z\'"*]+|<<|>>|\S')
    def findall(self, d):
        out = []; i = 0; n = len(d)
        while i < n:
            c = d[i]
            if c == 40:  # ( literal string with nesting and escapes
                j = i + 1; depth = 1
                while j < n and depth:
                    if d[j] == 92: j += 2; continue
                    if d[j] == 40: depth += 1
                    elif d[j] == 41: depth -= 1
                    j += 1
                out.append(d[i:j]); i = j; continue
            if c in (32, 9, 10, 13, 12, 0): i += 1; continue
            m = self.rest.match(d, i)
            out.append(m.group(0)); i = m.end()
        return out
tok = Tok()
_old = re.compile(rb'\((?:\.|[^\)])*\)|<[0-9A-Fa-f\s]*>|\[|\]|/[^\s/\[\]()<>]+|-?\d*\.?\d+|[A-Za-z\'"*]+')
def page_text(pn):
    b = objs[pn]
    # resources may be indirect
    res = b
    r = ref(b, b'Resources')
    if r: res = objs[r]
    fm = {}
    fd = re.search(rb'/Font\s*<<(.*?)>>', res, re.S)
    if fd:
        for name, num in re.findall(rb'/([\w.+-]+)\s+(\d+)\s+0\s+R', fd.group(1)): fm[name.decode()] = int(num)
    else:
        fr = ref(res, b'Font')
        if fr:
            for name, num in re.findall(rb'/([\w.+-]+)\s+(\d+)\s+0\s+R', objs[fr]): fm[name.decode()] = int(num)
    cs = re.search(rb'/Contents\s*(\[.*?\]|\d+\s+0\s+R)', b, re.S).group(1)
    data = b''.join(stream_of(objs[int(x)]) or b'' for x in re.findall(rb'(\d+)\s+0\s+R', cs))
    runs = []; stack = []; fill = (); font = None; size = 0; x = y = 0; lx = ly = 0; tl = 0; cm_y = [1,0,0,1,0,0]
    def emit(raw):
        f = fonts.get(fm.get(font), ({}, 1, '?'))
        mp, w, bf = f
        if w == 2: codes = [int.from_bytes(raw[i:i+2], 'big') for i in range(0, len(raw) - 1, 2)]
        else: codes = list(raw)
        t = ''.join(mp.get(c, chr(c) if w == 1 and c < 128 else '') for c in codes)
        runs.append((round(y, 1), round(x, 1), t, bf.split('+')[-1], fill))
    for t in tok.findall(data):
        if t[:1] in b'(<' and t != b'<<':
            if t[:1] == b'(': stack.append(('s', unesc(t[1:-1])))
            else: stack.append(('s', bytes.fromhex(re.sub(rb'\s', b'', t[1:-1]).decode() or '')))
        elif t == b'[': stack.append(('[', None))
        elif t == b']':
            arr = []
            while stack and stack[-1][0] != '[': arr.append(stack.pop())
            if stack: stack.pop()
            stack.append(('a', list(reversed(arr))))
        elif t[:1] == b'/': stack.append(('n', t[1:].decode()))
        elif re.fullmatch(rb'-?\d*\.?\d+', t): stack.append(('f', float(t)))
        else:
            op = t.decode()
            nums = [v for k, v in stack if k == 'f']
            if op == 'Tf': font = [v for k, v in stack if k == 'n'][-1]; size = nums[-1] if nums else 0
            elif op == 'Tm' and len(nums) >= 6: x, y = nums[-2], nums[-1]; lx, ly = x, y; size_scale = nums[-6]
            elif op in ('Td', 'TD') and len(nums) >= 2: lx += nums[-2]; ly += nums[-1]; x, y = lx, ly
            elif op == 'TL' and nums: tl = nums[-1]
            elif op == 'T*': ly -= tl; x, y = lx, ly
            elif op == 'BT': x = y = lx = ly = 0
            elif op in ('rg', 'k', 'sc', 'scn', 'g'): fill = tuple(round(v, 2) for v in nums)
            elif op == 'Tj':
                s = [v for k, v in stack if k == 's']
                if s: emit(s[-1])
            elif op == 'TJ':
                a = [v for k, v in stack if k == 'a']
                if a: emit(b''.join(v for k, v in a[-1] if k == 's'))
            elif op in ("'", '"'):
                ly -= tl; x, y = lx, ly
                s = [v for k, v in stack if k == 's']
                if s: emit(s[-1])
            stack = []
    return runs
if __name__ == '__main__':
    import sys
    print(len(order), 'pages'); print({k: v[2] for k, v in fonts.items()})
    for i in map(int, sys.argv[1:]):
        runs = page_text(order[i - 1])
        print('=== page', i, len(runs))
        for r in runs: print(r)
