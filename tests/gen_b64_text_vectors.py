#!/usr/bin/env python3
"""Independent vectors for the Base64 engine (tools/base64_engine.js) and Mode 01 (Universal Text Base64 Converter).
Every expected value comes from Python's standard library (base64, codecs / str.encode / bytes.decode), not from the engine.
For malformed input the expected error code and position come from a small separate reference parser written here from RFC 4648.
Run: python3 tests/gen_b64_text_vectors.py   (writes tests/b64_text_vectors.json; seeded, so the output is reproducible)"""
import base64, json, os, random

R = random.Random(20261204)
STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
WS = ' \t\r\n'


def u16(s, idx):
    """UTF-16 code unit offset of character index idx (the engine reports JS string positions)."""
    return len(s[:idx].encode('utf-16-le', 'surrogatepass')) // 2


def ref_decode(s, strict):
    """Reference decoder: returns ('ok', bytes) or ('err', code, pos1). Written independently from RFC 4648 section 4."""
    body, pads, first_pad = [], 0, -1
    last_i = -1
    for i, ch in enumerate(s):
        p = u16(s, i)
        if ch in STD:
            if pads:
                return ('err', 'padding-position', p + 1)
            body.append(STD.index(ch)); last_i = p
        elif ch == '=':
            if not pads:
                first_pad = p
            pads += 1
        elif ch in WS:
            if strict:
                return ('err', 'whitespace', p + 1)
        else:
            return ('err', 'invalid-char', p + 1)
    r = len(body) % 4
    if r == 1:
        return ('err', 'length', last_i + 1)
    need = 0 if r == 0 else 4 - r
    if pads:
        if pads != need:
            return ('err', 'padding-count', first_pad + 1)
    elif need and strict:
        return ('err', 'padding-missing', u16(s, len(s)) + 1)
    if strict and ((r == 2 and body[-1] & 15) or (r == 3 and body[-1] & 3)):
        return ('err', 'trailing-bits', last_i + 1)
    clean = ''.join(STD[v] for v in body) + '=' * need
    return ('ok', base64.b64decode(clean))


def rnd_text():
    pools = [
        [chr(c) for c in range(0x20, 0x7F)],
        [chr(c) for c in range(0xA0, 0x100)],
        [chr(c) for c in range(0x900, 0x97F)],           # Devanagari
        [chr(c) for c in range(0xB80, 0xBFF)],           # Tamil
        [chr(c) for c in range(0x4E00, 0x4E80)],         # CJK
        [chr(c) for c in range(0x1F600, 0x1F650)],       # emoji (astral)
        [chr(c) for c in range(0x0, 0x20)],              # control characters incl. NUL, tab, LF, CR
        [chr(c) for c in range(0x300, 0x370)],           # combining marks
        ['€', '☃', '﻿', '​', ' ', ' '],
    ]
    n = R.choice([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 16, 20, 33, 50, 100, 200])
    pool = R.choice(pools)
    mixed = R.random() < 0.5
    return ''.join(R.choice(R.choice(pools) if mixed else pool) for _ in range(n))


def wrap(s, w):
    return '\n'.join(s[i:i + w] for i in range(0, len(s), w)) if w and len(s) > w else s


V = {'enc': [], 'encErr': [], 'dec': [], 'utf8': [], 'utf16': [], 'sizes': [], 'groups': [], 'sniff': [], 'rfc': []}

# ---- fixed encode cases (text, charset) ----
fixed = ['', 'f', 'fo', 'foo', 'foob', 'fooba', 'foobar', 'Dog', 'Do', 'Dogs', 'Hello, World!', 'é', '€', 'नमस्ते', '日本語', '\U0001F600', 'Hello \U0001F30D',
         'a\nb', 'a\r\nb', '\x00', '\x00\x01\x02', 'tab\there', ' ', '﻿', 'The quick brown fox jumps over the lazy dog', ' ', '   ', '\n']
for t in fixed:
    for cs, py in (('utf-8', 'utf-8'), ('utf-16le', 'utf-16-le')):
        V['enc'].append({'text': t, 'cs': cs, 'nl': 'lf', 'wrap': 0, 'b64': base64.b64encode(t.encode(py)).decode()})
for t in ['', 'abc', 'café', 'ÿþ', 'a\nb']:
    V['enc'].append({'text': t, 'cs': 'iso-8859-1', 'nl': 'lf', 'wrap': 0, 'b64': base64.b64encode(t.encode('latin-1')).decode()})
for t in ['', 'abc', 'A\nB', '~']:
    V['enc'].append({'text': t, 'cs': 'us-ascii', 'nl': 'lf', 'wrap': 0, 'b64': base64.b64encode(t.encode('ascii')).decode()})

# ---- random encode cases ----
for _ in range(2500):
    t = rnd_text(); cs = R.choice(['utf-8'] * 6 + ['utf-16le', 'iso-8859-1', 'us-ascii'])
    nl = R.choice(['lf', 'lf', 'crlf']); w = R.choice([0, 0, 0, 64, 76])
    tt = t.replace('\r\n', '\n').replace('\n', '\r\n') if nl == 'crlf' else t
    py = {'utf-8': 'utf-8', 'utf-16le': 'utf-16-le', 'iso-8859-1': 'latin-1', 'us-ascii': 'ascii'}[cs]
    try:
        b = tt.encode(py)
    except UnicodeEncodeError as e:
        V['encErr'].append({'text': t, 'cs': cs, 'nl': nl, 'code': 'unmappable', 'pos': u16(tt, e.start) + 1})
        continue
    V['enc'].append({'text': t, 'cs': cs, 'nl': nl, 'wrap': w, 'b64': base64.b64encode(b).decode(), 'wrapped': wrap(base64.b64encode(b).decode(), w)})
# large text
big = ''.join(R.choice('abcé€\U0001F600\n xyz') for _ in range(50000))
V['enc'].append({'text': big, 'cs': 'utf-8', 'nl': 'lf', 'wrap': 76, 'b64': base64.b64encode(big.encode()).decode(), 'wrapped': wrap(base64.b64encode(big.encode()).decode(), 76)})
# lone surrogates must be refused (JSON keeps them as \udXXX escapes)
for t, idx in [('\ud800', 0), ('a\udc00b', 1), ('ab\ud83d', 2), ('\ud83d😀', 0)]:
    for cs in ('utf-8', 'utf-16le'):
        V['encErr'].append({'text': t, 'cs': cs, 'nl': 'lf', 'code': 'surrogate', 'pos': idx + 1})

# ---- RFC 4648 section 10 vectors, FB FF, and the Calculator.net examples ----
for s, e in [('', ''), ('f', 'Zg=='), ('fo', 'Zm8='), ('foo', 'Zm9v'), ('foob', 'Zm9vYg=='), ('fooba', 'Zm9vYmE='), ('foobar', 'Zm9vYmFy'), ('Dog', 'RG9n'), ('Do', 'RG8='), ('Dogs', 'RG9ncw==')]:
    assert base64.b64encode(s.encode()).decode() == e
    V['rfc'].append({'text': s, 'b64': e})

# ---- decode cases ----
def add_dec(s, note=''):
    for prof in ('strict', 'compat'):
        res = ref_decode(s, prof == 'strict')
        if res[0] == 'ok':
            V['dec'].append({'b64': s, 'profile': prof, 'ok': True, 'hex': res[1].hex()})
        else:
            V['dec'].append({'b64': s, 'profile': prof, 'ok': False, 'code': res[1], 'pos': res[2]})

for n in list(range(0, 40)) + [100, 101, 102, 1000, 4096, 12345]:
    b = bytes(R.randrange(256) for _ in range(n)); s = base64.b64encode(b).decode()
    add_dec(s)
    # whitespace somewhere
    if s:
        k = R.randrange(len(s) + 1); ins = ''.join(R.choice(WS) for _ in range(R.randint(1, 3)))
        add_dec(s[:k] + ins + s[k:])
        add_dec(wrap(s, 76) + '\r\n')
    # missing padding
    if s.endswith('='):
        add_dec(s.rstrip('='))
        add_dec(s + '=')                      # too much padding
        add_dec(s[:-1])                       # one padding removed
    # non-canonical last character
    if s.endswith('=') and len(s) >= 4:
        r = 2 if s.endswith('==') else 3
        data = s.rstrip('='); last = STD.index(data[-1]); mask = 15 if r == 2 else 3
        alt = (last & ~mask) | (R.randrange(1, mask + 1))
        add_dec(data[:-1] + STD[alt] + '=' * (4 - r))
    # invalid characters
    if s:
        ch = R.choice(['*', '!', '-', '_', 'é', '\U0001F600', ' ', '\x00', '.', ',', ' ', '﻿', '@'])
        k = R.randrange(len(s) + 1)
        add_dec(s[:k] + ch + s[k:])
        k2 = R.randrange(len(s) + 1)
        add_dec(s[:k2] + '=' + s[k2:])         # padding inside
# hand-picked
for s in ['Z', 'Zm9vZ', 'Zg=', 'Zg===', 'Zm9v=', 'Zm9v==', 'Zg==Zg==', '=', '==', '====', 'Zg==\n', ' Zg==', 'Zg ==', 'Z g = =', 'Zh==', 'Zm9=', 'SGVsbG8', 'SGVsbG8=', 'SGVsbG9=', 'SGVs-G8=', 'RG8=', 'RG8', '  ', '\n', '+/8=', '-_8=', '/+8=', 'AAAA', 'AAA=', 'AA==', 'A', 'AAAAA', '\ud800']:
    add_dec(s)

# ---- UTF-8 strictness (Python is the reference decoder) ----
bad8 = ['c080', 'c1bf', 'e08080', 'e09fbf', 'eda080', 'edbfbf', 'f0808080', 'f08fbfbf', 'f4908080', 'f5808080', '80', 'bf', 'fe', 'ff', 'e282', 'e2', 'f09f98', 'f09f', 'f0', 'c2', '41c2', '41e282ac42', 'e282ac', 'f09f9880', 'ed9fbf', 'ee8080', 'f48fbfbf', 'f0908080', 'c2a9', 'dfbf', 'e0a080', 'efbfbf', 'c3', 'c328', 'e28228', 'f0289080', '4142ff4344', '00', '7f']
seqs = [bytes.fromhex(h) for h in bad8]
for _ in range(1500):
    n = R.randrange(0, 12); seqs.append(bytes(R.choice([R.randrange(256), R.randrange(0x80, 0xC0), R.randrange(0xC0, 0xF8), R.randrange(0, 0x80)]) for _ in range(n)))
for _ in range(500):
    seqs.append(rnd_text().encode('utf-8'))
for b in seqs:
    try:
        t = b.decode('utf-8'); V['utf8'].append({'hex': b.hex(), 'ok': True, 'text': t, 'lossy': t})
    except UnicodeDecodeError as e:
        V['utf8'].append({'hex': b.hex(), 'ok': False, 'offset': e.start, 'lossy': b.decode('utf-8', 'replace')})

# ---- UTF-16LE ----
s16 = []
for _ in range(600):
    n = R.randrange(0, 10); s16.append(bytes(R.randrange(256) for _ in range(n)))
for _ in range(300):
    s16.append(rnd_text().encode('utf-16-le'))
s16 += [bytes.fromhex(h) for h in ['00d8', '00dc', '00d800dc', '00d84100', '00dc00d8', '41', '4100', '4100 42'.replace(' ', ''), '3dd800de', '3dd8']]
for b in s16:
    try:
        t = b.decode('utf-16-le'); V['utf16'].append({'hex': b.hex(), 'ok': True, 'text': t, 'lossy': t})
    except UnicodeDecodeError as e:
        V['utf16'].append({'hex': b.hex(), 'ok': False, 'offset': e.start, 'lossy': b.decode('utf-16-le', 'replace')})

# ---- sizes ----
for n in list(range(0, 300)) + [999, 1000, 1001, 4095, 4096, 100000, 1000000]:
    full = len(base64.b64encode(bytes(n)))
    unp = len(base64.urlsafe_b64encode(bytes(n)).rstrip(b'='))
    V['sizes'].append({'n': n, 'padded': full, 'unpadded': unp, 'wrap76': full + (full - 1) // 76 if full else 0, 'wrap64': full + (full - 1) // 64 if full else 0})

# ---- bit groups (first group) ----
for _ in range(200):
    n = R.randrange(1, 12); b = bytes(R.randrange(256) for _ in range(n)); enc = base64.b64encode(b).decode()
    V['groups'].append({'hex': b.hex(), 'b64': enc, 'bits': ''.join(format(x, '08b') for x in b[:3])})

# ---- URL-safe variant against urlsafe_b64encode ----
V['url'] = []
for _ in range(400):
    n = R.randrange(0, 40); b = bytes(R.randrange(256) for _ in range(n))
    u = base64.urlsafe_b64encode(b).decode()
    V['url'].append({'hex': b.hex(), 'padded': u, 'unpadded': u.rstrip('=')})
V['url'].append({'hex': 'fbff', 'padded': '-_8=', 'unpadded': '-_8'})

# ---- file signatures ----
for h, name in [('89504e470d0a1a0a0000', 'PNG image'), ('ffd8ffe000104a46', 'JPEG image'), ('474946383961', 'GIF image'), ('255044462d312e34', 'PDF document'), ('504b0304140000', 'ZIP archive (also DOCX, XLSX, JAR)'),
                ('1f8b0800', 'GZIP data'), ('424d3600', 'BMP image'), ('52494646240000005745425056503820', 'WebP image'), ('4d5a9000', 'Windows executable'), ('7f454c46', 'ELF executable'), ('48656c6c6f', None), ('', None)]:
    V['sniff'].append({'hex': h, 'name': name})

here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, 'b64_text_vectors.json'), 'w', encoding='utf-8') as f:
    json.dump(V, f, ensure_ascii=True, separators=(',', ':'))
print({k: len(v) for k, v in V.items()})
