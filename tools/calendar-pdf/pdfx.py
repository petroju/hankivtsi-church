# Tiny PDF reader: decompress every object (incl. object streams), for text extraction without libraries
import sys, re, zlib, pickle
b = open(sys.argv[1], 'rb').read()
objs = {}
for m in re.finditer(rb'(\d+)\s+0\s+obj(.*?)endobj', b, re.S):
    objs[int(m.group(1))] = m.group(2)
def stream_of(body):
    m = re.search(rb'stream\r?\n', body)
    if not m: return None
    data = body[m.end():]
    data = data[:data.rfind(b'endstream')]
    d = body[:m.start()]
    if b'FlateDecode' in d:
        try: return zlib.decompress(data)
        except Exception:
            try: return zlib.decompressobj().decompress(data)
            except Exception: return None
    return data
# expand object streams
for n, body in list(objs.items()):
    if b'/ObjStm' in body[:400]:
        s = stream_of(body)
        first = int(re.search(rb'/First\s+(\d+)', body).group(1))
        nums = list(map(int, s[:first].split()))
        pairs = list(zip(nums[::2], nums[1::2]))
        for i, (on, off) in enumerate(pairs):
            end = pairs[i+1][1] if i+1 < len(pairs) else len(s) - first
            objs[on] = s[first+off:first+end]
print(len(objs))
pickle.dump(objs, open('objs.pkl', 'wb'))
kinds = {}
for n, body in objs.items():
    t = re.search(rb'/Type\s*/(\w+)', body[:300])
    k = t.group(1) if t else b'?'
    kinds[k] = kinds.get(k, 0) + 1
print(kinds)
print('tounicode', sum(1 for v in objs.values() if b'/ToUnicode' in v[:2000]))
