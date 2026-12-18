#!/usr/bin/env python3
"""Independent oracle for Mode 07 (Base64 validator). Writes tests/b64_validate_vectors.json.
Validity is decided with Python's base64 module plus a re-encode round trip (canonical), not with the page's code."""
import base64, json, random, re, binascii
R = random.Random(20261206)
WS = ' \t\r\n'
def strict(text, alt):
    try:
        t = text
        if alt: t = t.replace('-', '+').replace('_', '/') if '+' not in t and '/' not in t else None
        if t is None: return None
        raw = base64.b64decode(t, validate=True)
    except (binascii.Error, ValueError):
        return None
    if base64.b64encode(raw).decode() != t: return None
    return raw
def std_valid(text):
    if re.search(r'[-_]', text): return None
    return strict(text, False)
def url_valid(text, allow_nopad=True):
    if re.search(r'[+/]', text): return None
    t = text
    if allow_nopad and '=' not in t: t += '=' * (-len(t) % 4)
    if re.search(r'[+/]', t): return None
    t2 = t.replace('-', '+').replace('_', '/')
    try: raw = base64.b64decode(t2, validate=True)
    except (binascii.Error, ValueError): return None
    enc = base64.b64encode(raw).decode().replace('+', '-').replace('/', '_')
    return raw if enc == t else None
def nows(t): return re.sub(r'[ \t\r\n]', '', t)
def lenient_valid(text):
    t = nows(text)
    has_s = bool(re.search(r'[+/]', t)); has_u = bool(re.search(r'[-_]', t))
    if has_s and has_u: return None
    t2 = t.replace('-', '+').replace('_', '/')
    if '=' in t2.rstrip('='): return None
    body = t2.rstrip('=')
    if not re.fullmatch(r'[A-Za-z0-9+/]*', body): return None
    if len(body) % 4 == 1: return None
    pads = len(t2) - len(body)
    need = (-len(body)) % 4
    if pads and pads != need: return None
    try: return base64.b64decode(body + '=' * need)  # canonical bits ignored (non-validate decoding drops them)
    except (binascii.Error, ValueError): return None
cases = []
def mutate(s):
    k = R.randrange(14)
    if not s: return s + R.choice(['=', 'A', ' ', '!'])
    p = R.randrange(len(s) + 1)
    if k == 0: return s[:p] + R.choice(WS) + s[p:]
    if k == 1: return s[:p] + R.choice('!@#$%^&*()."\'<>,:;? ​é') + s[p:]
    if k == 2: return s[:-1] if len(s) else s
    if k == 3: return s + '='
    if k == 4: return s.rstrip('=')
    if k == 5: return s.replace('+', '-').replace('/', '_')
    if k == 6: return s.replace('-', '+').replace('_', '/')
    if k == 7: return s[:p] + '=' + s[p:]
    if k == 8: return s + R.choice(['A', 'Q', 'AA'])
    if k == 9: return s[:-3] + R.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ') + s[-2:] if len(s) > 3 else s
    if k == 10: return s + '\n'
    if k == 11: return '\n'.join(s[i:i + R.choice([4, 8, 16, 76])] for i in range(0, len(s), 8)) if R.random() < .5 else s
    if k == 12: return s[:p] + s[p:p + 1].swapcase() + s[p + 1:]
    return s[:p]
seen = set()
for prof in ['std', 'url', 'mime', 'lenient']:
    for _ in range(3000):
        n = R.choice([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20, 33, 57, 100, 250])
        raw = bytes(R.randrange(256) for _ in range(n))
        if R.random() < .3: raw = bytes([R.choice([0xfb, 0xff, 0xfe, 0xfa, 0x3e, 0x3f]) for _ in range(n)])
        s = base64.b64encode(raw).decode()
        if prof in ('url', 'lenient') and R.random() < .6: s = s.replace('+', '-').replace('/', '_')
        if prof in ('url', 'lenient') and R.random() < .4: s = s.rstrip('=')
        for _m in range(R.choice([0, 0, 1, 1, 2, 3])): s = mutate(s)
        if (prof, s) in seen: continue
        seen.add((prof, s))
        if prof == 'std': raw2 = std_valid(s)
        elif prof == 'url': raw2 = url_valid(s)
        elif prof == 'mime': raw2 = std_valid(nows(s)) if not re.search(r'[^A-Za-z0-9+/=\s]', s) and not re.search(r'[\v\f\x85]', s) else None
        else: raw2 = lenient_valid(s) if not re.search(r'[^A-Za-z0-9+/=\-_ \t\r\n]', s) else None
        if prof in ('std', 'url') and s == '': continue
        cases.append({'p': prof, 's': s, 'valid': raw2 is not None, 'hex': raw2.hex() if raw2 is not None else None})
# fixed spec cases
for s, p in [('Zg==', 'std'), ('Zm8=', 'std'), ('Zm9v', 'std'), ('Zm9vYg==', 'std'), ('Zm9vYmE=', 'std'), ('Zm9vYmFy', 'std'), ('RG9n', 'std'), ('+/8=', 'std'), ('-_8=', 'url'), ('-_8', 'url'), ('Zg', 'url'), ('Zh==', 'std'), ('Zg=', 'std'), ('Zg', 'std'), ('Zg==Zg==', 'std'), ('Z', 'lenient'), ('Zg ==', 'std'), ('Zg ==', 'lenient'), ('+/8=', 'url'), ('-_8=', 'std')]:
    raw = {'std': std_valid, 'url': url_valid, 'lenient': lenient_valid}[p](s)
    cases.append({'p': p, 's': s, 'valid': raw is not None, 'hex': raw.hex() if raw is not None else None})
json.dump(cases, open('tests/b64_validate_vectors.json', 'w'), ensure_ascii=True)
print(len(cases), 'cases;', sum(c['valid'] for c in cases), 'valid')
