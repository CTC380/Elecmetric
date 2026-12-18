# Independent oracle for Modes 08 and 09, from Python's base64, binascii, csv, json and math (not from the JS engine). Run: python3 tests/gen_b64_batch_vectors.py
import base64, binascii, json, random, math, os
random.seed(808)
pool = ['Dog','Do','Dogs','f','fo','foo','foob','fooba','foobar','','é','€','नमस्ते','日本語','😀','Hello 🌍','a,b','say "hi"','tab\there','x'*100]
def rnd():
    k = random.randint(0, 12); return ''.join(random.choice('abcXYZ019 +/=-_é€😀नम\t,"') for _ in range(k))
items = pool + [rnd() for _ in range(300)]
def enc(s, url, pad):
    b = s.encode('utf-8'); r = base64.urlsafe_b64encode(b) if url else base64.b64encode(b); r = r.decode()
    return r if pad else r.rstrip('=')
def strict_dec(s, url, pad):
    # strict oracle: decodes only if re-encoding the decoded bytes gives exactly the input (canonical, correct padding, right alphabet), and the bytes are UTF-8
    try:
        t = s if pad else s + '=' * (-len(s) % 4)
        b = (base64.urlsafe_b64decode(t) if url else base64.b64decode(t, validate=True))
        if enc(b.decode('utf-8'), url, pad) != s and not (s == ''): return None
        return b.decode('utf-8')
    except Exception: return None
cases = []
for url in (False, True):
    for pad in (True, False):
        encs = [enc(s, url, pad) for s in items]
        cases.append({'dir': 'enc', 'url': url, 'pad': pad, 'in': items, 'out': encs})
        mixed = encs + [rnd() for _ in range(200)] + ['Zh==', 'Zg=', 'Zg', '====', 'Z m9v']
        cases.append({'dir': 'dec', 'url': url, 'pad': pad, 'in': mixed, 'out': [strict_dec(s, url, pad) for s in mixed]})
binv = [bytes(random.randrange(256) for _ in range(random.randint(0, 80))) for _ in range(100)]
insp = []
for b in binv:
    n = len(b); cnt = [b.count(bytes([i])) for i in range(256)]
    ent = -sum(c / n * math.log2(c / n) for c in cnt if c) if n else 0
    insp.append({'hex': binascii.hexlify(b).decode(), 'len': n, 'distinct': sum(1 for c in cnt if c), 'nul': cnt[0], 'entropy': round(ent, 6),
                 'std': base64.b64encode(b).decode(), 'url': base64.urlsafe_b64encode(b).decode().rstrip('='), 'ascii': ''.join(chr(c) if 32 <= c <= 126 else '.' for c in b)})
json.dump({'cases': cases, 'insp': insp}, open(os.path.join(os.path.dirname(__file__), 'b64_batch_vectors.json'), 'w'), ensure_ascii=False)
print('cases', len(cases), 'items', sum(len(c['in']) for c in cases), 'binary', len(insp))
