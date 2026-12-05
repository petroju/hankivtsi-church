import re, zlib, pickle
objs = pickle.load(open('objs.pkl', 'rb'))
def stream_of(body):
    m = re.search(rb'stream\r?\n', body)
    if not m: return None
    data = body[m.end():]; data = data[:data.rfind(b'endstream')]
    if b'FlateDecode' in body[:m.start()]:
        try: return zlib.decompress(data)
        except Exception: return zlib.decompressobj().decompress(data)
    return data
def ref(body, key):
    m = re.search(rb'/' + key + rb'\s+(\d+)\s+0\s+R', body)
    return int(m.group(1)) if m else None
def cmap(n):
    s = stream_of(objs[n]); mp = {}
    for blk in re.findall(rb'beginbfchar(.*?)endbfchar', s, re.S):
        for a, c in re.findall(rb'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk):
            mp[int(a, 16)] = bytes.fromhex(c.decode()).decode('utf-16-be', 'replace')
    for blk in re.findall(rb'beginbfrange(.*?)endbfrange', s, re.S):
        for a, z, c in re.findall(rb'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>', blk):
            a, z, c0 = int(a, 16), int(z, 16), int(c, 16)
            for i in range(a, z + 1): mp[i] = chr(c0 + i - a)
    return mp
fonts = {}
for n, body in objs.items():
    if re.search(rb'/Type\s*/Font', body[:300]):
        tu = ref(body, b'ToUnicode')
        two = b'Type0' in body[:500] or b'Identity-H' in body
        fonts[n] = (cmap(tu) if tu else {}, 2 if two else 1, (re.findall(rb'/BaseFont\s*/([^\s/<>\[\]]+)', body) or [b'?'])[0].decode('latin1'))
