#!/usr/bin/env python3
"""Independent vectors for Mode 02 (Base64URL). Expected values come from Python's base64.urlsafe_b64encode / bytes.fromhex and a separate RFC 4648 section 5 reference parser.
Run: python3 tests/gen_b64_url_vectors.py   (writes tests/b64_url_vectors.json; seeded)"""
import base64, json, os, random
R = random.Random(20261205)
URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
WS = ' \t\r\n'
def u16(s, i): return len(s[:i].encode('utf-16-le', 'surrogatepass')) // 2

def ref(s, ws_ignore, padding, canon):
    body, pads, fp, last = [], 0, -1, -1
    for i, ch in enumerate(s):
        p = u16(s, i)
        if ch in URL:
            if pads: return ('err', 'padding-position', p + 1)
            body.append(URL.index(ch)); last = p
        elif ch == '=':
            if not pads: fp = p
            pads += 1
        elif ch in WS:
            if not ws_ignore: return ('err', 'whitespace', p + 1)
        else: return ('err', 'invalid-char', p + 1)
    r = len(body) % 4
    if r == 1: return ('err', 'length', last + 1)
    need = 0 if r == 0 else 4 - r
    if pads and padding == 'forbidden': return ('err', 'padding-forbidden', fp + 1)
    if pads:
        if pads != need: return ('err', 'padding-count', fp + 1)
    elif need and padding == 'required': return ('err', 'padding-missing', u16(s, len(s)) + 1)
    if canon and ((r == 2 and body[-1] & 15) or (r == 3 and body[-1] & 3)): return ('err', 'trailing-bits', last + 1)
    return ('ok', base64.urlsafe_b64decode(''.join(URL[v] for v in body) + '=' * need))

V = {'enc': [], 'dec': [], 'hex': [], 'hexErr': []}
for n in list(range(0, 40)) + [100, 1000, 4097]:
    for _ in range(3):
        b = bytes(R.randrange(256) for _ in range(n)); u = base64.urlsafe_b64encode(b).decode()
        V['enc'].append({'hex': b.hex(), 'padded': u, 'unpadded': u.rstrip('='), 'std': base64.b64encode(b).decode()})
for t in ['>>>???', 'subjects?_d', '€ 100 \U0001F600', 'नमस्ते', 'a~b', '']:
    b = t.encode(); u = base64.urlsafe_b64encode(b).decode(); V['enc'].append({'hex': b.hex(), 'text': t, 'padded': u, 'unpadded': u.rstrip('='), 'std': base64.b64encode(b).decode()})
V['enc'].append({'hex': 'fbff', 'padded': '-_8=', 'unpadded': '-_8', 'std': '+/8='})

def add(s):
    for ws in (False, True):
        for pad in ('optional', 'required', 'forbidden'):
            for canon in (True, False):
                r = ref(s, ws, pad, canon)
                e = {'b64': s, 'ws': ws, 'pad': pad, 'canon': canon}
                if r[0] == 'ok': e.update(ok=True, hex=r[1].hex())
                else: e.update(ok=False, code=r[1], pos=r[2])
                V['dec'].append(e)
for n in list(range(0, 24)) + [100, 101, 102]:
    b = bytes(R.randrange(256) for _ in range(n)); s = base64.urlsafe_b64encode(b).decode()
    add(s); add(s.rstrip('='))
    if s:
        k = R.randrange(len(s) + 1); add(s[:k] + R.choice(WS) + s[k:])
        add(s[:k] + R.choice(['+', '/', '*', '.', 'é', '\U0001F600']) + s[k:])
        add(s[:R.randrange(len(s) + 1)] + '=' + s[R.randrange(len(s) + 1):])
    if s.endswith('=') or len(s) % 4:
        d = s.rstrip('='); r = len(d) % 4
        if r in (2, 3):
            last = URL.index(d[-1]); mask = 15 if r == 2 else 3
            alt = (last & ~mask) | R.randrange(1, mask + 1); add(d[:-1] + URL[alt]); add(d[:-1] + URL[alt] + '=' * (4 - r))
for s in ['', 'Z', 'Zg', 'Zg=', 'Zg==', 'Zg===', 'Zm9v', 'Zm9v=', '-_8', '-_8=', '+/8=', '+/8', 'Zh', 'Zh==', 'Zm9=', 'a.b', 'eyJhbGciOiJIUzI1NiJ9', ' -_8 ', '-_ 8', 'AAAA', 'AAA', 'AA', 'A']: add(s)

for h, b in [('FB FF', 'fbff'), ('fb ff', 'fbff'), ('FBFF', 'fbff'), ('fb,ff', 'fbff'), ('fb:ff', 'fbff'), ('fb-ff', 'fbff'), ('0xfb 0xFF', 'fbff'), ('0xfb,0xff', 'fbff'), ('  FB\n FF\t', 'fbff'), ('', ''), ('00', '00'), ('0x00', '00'), ('DEADBEEF', 'deadbeef'), ('de ad be ef', 'deadbeef')]:
    assert bytes.fromhex(b).hex() == b; V['hex'].append({'text': h, 'hex': b})
for _ in range(200):
    n = R.randrange(0, 30); b = bytes(R.randrange(256) for _ in range(n)); sep = R.choice(['', ' ', ',', ':', '-', '\n', ' 0x']); pre = '0x' if sep == ' 0x' and n else ''
    t = pre + sep.join(format(x, R.choice(['02x', '02X'])) for x in b); V['hex'].append({'text': t, 'hex': b.hex()})
for t, code, pos in [('zz', 'hex-char', 1), ('FB FG', 'hex-char', 5), ('fb;ff', 'hex-char', 3), ('abc', 'hex-odd', None), ('F', 'hex-odd', None), ('0xf', 'hex-odd', None), ('fb ff!', 'hex-char', 6), ('é', 'hex-char', 1), ('12 3x', 'hex-char', 5)]:
    V['hexErr'].append({'text': t, 'code': code, 'pos': pos})
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'b64_url_vectors.json'), 'w', encoding='utf-8') as f: json.dump(V, f, ensure_ascii=True, separators=(',', ':'))
print({k: len(v) for k, v in V.items()})
