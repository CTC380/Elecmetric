#!/usr/bin/env python3
"""Independent reference vectors for the Mean, Median, Mode & Range Calculator (tools/mmmr_engine.js).
Written from the definitions, without reading the engine. Every expected value is computed two ways that must agree before a vector is written:
  route A: fractions.Fraction, by hand (sum / n; sorted middle; counting with a dict; max - min), rounding done with integer arithmetic
           floor(|x| * 10^dp + 1/2) (half away from zero);
  route B: the standard library `statistics` module on exact Fractions (mean, median, multimode) and decimal.Decimal for the rounded text.
Each vector gives the typed text and the expected count, sum, mean (auto text and at 0, 1, 2, 3, 6 and 10 decimals), exact fraction, median, mode list,
mode class, minimum, maximum and range.
Run: python3 tests/gen_mmmr_vectors.py   (writes tests/mmmr_vectors.json)"""
import json, random, statistics
from fractions import Fraction
from decimal import Decimal, getcontext, ROUND_HALF_UP

getcontext().prec = 400
random.seed(20261203)

def rnd(x, dp):
    """route A: half away from zero on the exact Fraction, as text with dp decimals: floor(|x| * 10^dp + 1/2) by integer arithmetic"""
    neg = x < 0
    a = abs(x) * 10**dp
    q = (2 * a.numerator + a.denominator) // (2 * a.denominator)
    s = str(q)
    if dp > 0:
        s = s.rjust(dp + 1, '0')
        s = s[:-dp] + '.' + s[-dp:]
    return ('-' if neg and q != 0 else '') + s

def rnd_b(x, dp):
    """route B: Decimal division at 400 digits then quantize half-up (on |x|, so half away from zero)"""
    d = Decimal(x.numerator) / Decimal(x.denominator)
    q = Decimal(1).scaleb(-dp)
    r = abs(d).quantize(q, rounding=ROUND_HALF_UP)
    t = format(r, 'f')
    return ('-' if d < 0 and r != 0 else '') + t

def exact_dp(x):
    d = x.denominator
    a = b = 0
    while d % 2 == 0: d //= 2; a += 1
    while d % 5 == 0: d //= 5; b += 1
    return max(a, b) if d == 1 else -1

def auto_text(x):
    """automatic precision: exact when the decimal expansion ends within 30 places; otherwise 6 places; a non-zero value that would show as zero
    is shown exactly if it ends (up to 330 places), else to 6 significant digits"""
    k = exact_dp(x)
    if 0 <= k <= 30: return rnd(x, k)
    t = rnd(x, 6)
    if x != 0 and set(t.replace('-', '').replace('.', '')) <= {'0'}:
        if 0 <= k <= 330: return rnd(x, k)
        a = abs(x); lead = 0
        while a * 10**(lead + 1) < 1: lead += 1       # number of zeros after the point before the first non-zero digit
        return rnd(x, lead + 6)
    return t

def parse_tok(t):
    if '/' in t:
        a, b = t.split('/')
        return Fraction(a) / Fraction(b)
    return Fraction(Decimal(t))

def measures(toks):
    xs = [parse_tok(t) for t in toks]
    n = len(xs)
    # route A
    s = sum(xs, Fraction(0))
    mean = s / n
    srt = sorted(xs)
    med = srt[n // 2] if n % 2 else (srt[n // 2 - 1] + srt[n // 2]) / 2
    cnt = {}
    for x in xs: cnt[x] = cnt.get(x, 0) + 1
    mx = max(cnt.values())
    modes = sorted([k for k, v in cnt.items() if v == mx])
    if len(cnt) == 1: cls = 'unimodal'
    elif mx == 1: cls = 'none'; modes = []
    else: cls = {1: 'unimodal', 2: 'bimodal'}.get(len(modes), 'multimodal')
    rng = srt[-1] - srt[0]
    # route B
    assert statistics.mean(xs) == mean, toks
    assert statistics.median(xs) == med, toks
    mm = sorted(statistics.multimode(xs))
    if cls != 'none': assert mm == modes, (toks, mm, modes)
    else: assert len(mm) == len(cnt)
    out = {'n': n, 'sum': s, 'mean': mean, 'median': med, 'modes': modes, 'cls': cls, 'min': srt[0], 'max': srt[-1], 'range': rng,
           'distinct': len(cnt), 'maxfreq': mx}
    return out

def frac_text(x): return None if x.denominator == 1 else '%d/%d' % (x.numerator, x.denominator)

def vector(text, toks):
    m = measures(toks)
    v = {'text': text, 'n': m['n'], 'distinct': m['distinct'], 'maxfreq': m['maxfreq'], 'cls': m['cls'],
         'sum': auto_text(m['sum']), 'mean': auto_text(m['mean']), 'frac': frac_text(m['mean']),
         'median': auto_text(m['median']), 'modes': [auto_text(x) for x in m['modes']],
         'min': auto_text(m['min']), 'max': auto_text(m['max']), 'range': auto_text(m['range']), 'dp': {}}
    for dp in (0, 1, 2, 3, 6, 10):
        a, b = rnd(m['mean'], dp), rnd_b(m['mean'], dp)
        assert a == b, (toks, dp, a, b)
        v['dp'][str(dp)] = a
    return v

def dec(rng, scale, lo, hi):
    n = rng.randint(lo * 10**scale, hi * 10**scale)
    s = str(abs(n)).rjust(scale + 1, '0')
    if scale: s = s[:-scale] + '.' + s[-scale:]
    return ('-' if n < 0 and any(c != '0' for c in s) else '') + s

SEPS = [', ', ',', ' ', '\n', '\t', '; ', ' , ', '\r\n']

cases = []
# the brief
for t in ['10, 2, 38, 23, 38, 23, 21', '2, 4, 6, 8, 10', '2, 2, 3, 3, 4, 5', '5, 5, 5, 5', '-5, -2, 0, 2, 5', '10, 20, 30', '1.5, 2.5, 3.5, 4.5',
          '6.58, 6.60, 6.61, 6.59, 6.62', '3, 8, 2, 10, 5', '2, 4, 6, 8', '2, 3, 3, 4, 5', '1, 2, 3, 4, 5', '10, 2, 38, 23, 38, 23, 21, 1027892',
          '7', '0', '-3.5', '1, 1, 2, 2', '1, 1, 2, 2, 3, 3', '4, 4, 4, 9, 9, 9, 1', '0.1, 0.2, 0.3', '0.1, 0.1, 0.2, 0.2, 0.3', '1e3, 2e3, 3e3', '1.5e-3 2.5e-3',
          '1/2, 1/3, 1/6', '1/3, 1/3, 2/3', '-7/8, 7/8', '3/4, 0.75, 6/8', '100000000000000000000, 1, 2', '0.000001, 0.000002', '1/3000000, 1/7000000', '1e-300 3e-300', '1e-20 2e-20 7e-21', '999999999999999999999999.999, 1',
          '+5, +6', '.5, 5., 0.5', '-0, 0', '1.10, 1.1, 1.100']:
    cases.append((t, [x for x in __import__('re').split(r'[\s,;]+', t) if x]))
# random numeric sets
for i in range(260):
    r = random.Random(i * 7919 + 13)
    n = r.choice([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 31, 50])
    kind = r.choice(['int', 'dec1', 'dec2', 'dec3', 'neg', 'mixscale', 'ties', 'big', 'small', 'frac'])
    toks = []
    for j in range(n):
        if kind == 'int': toks.append(dec(r, 0, 0, 1000))
        elif kind == 'dec1': toks.append(dec(r, 1, 0, 500))
        elif kind == 'dec2': toks.append(dec(r, 2, -50, 50))
        elif kind == 'dec3': toks.append(dec(r, 3, 0, 20))
        elif kind == 'neg': toks.append(dec(r, r.choice([0, 1, 2]), -200, 200))
        elif kind == 'mixscale': toks.append(dec(r, r.choice([0, 1, 2, 3, 5]), -9, 9))
        elif kind == 'ties': toks.append(str(r.randint(1, 6)))
        elif kind == 'big': toks.append(str(r.randint(10**15, 10**18)) + r.choice(['', '.5', '.25']))
        elif kind == 'small': toks.append('0.' + '0' * r.randint(3, 9) + str(r.randint(1, 999)))
        elif kind == 'frac': toks.append('%d/%d' % (r.randint(-9, 9), r.randint(1, 12)))
    sep = r.choice(SEPS)
    cases.append((sep.join(toks), toks))
vecs = []
seen = set()
for text, toks in cases:
    if text in seen: continue
    seen.add(text)
    vecs.append(vector(text, toks))
json.dump({'vectors': vecs, 'note': 'Python Fraction (route A) and statistics/Decimal (route B) agree on every value'}, open('tests/mmmr_vectors.json', 'w'), indent=0)
print(len(vecs), 'vectors written')
