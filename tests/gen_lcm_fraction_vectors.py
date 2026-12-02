"""Independent vectors for the LCM Calculator, Mode 04 (tools/lcm_fraction_engine.js), Fraction LCM and common denominators.
Written without the engine, with fractions.Fraction, math.lcm and decimal.Decimal. Each input is built from random fractions in several spellings
(a/b, a / b, unicode minus, whole number, mixed number, finite decimal) with the entered numerator and denominator recorded.
Expected per input and operation (sum, difference, order, common) and option (reduce yes: LCD of the reduced denominators; no: LCM of the denominators as entered):
LCD, converted numerators, unsimplified numerator/denominator, simplified result, mixed number, decimal text (12 places, half up) and its exactness, ascending order of indices.
Row of V.ok: [text, op, reduce, lcd, [entered n, entered d]..., converted numerators, [S n, S d] or null, [n, d] or null, mixed or null, decimal or null, exact or null, order or null]
Run: python3 tests/gen_lcm_fraction_vectors.py -> tests/lcm_fraction_vectors.json"""
import json, random, math
from fractions import Fraction as F
from decimal import Decimal, getcontext, ROUND_HALF_UP
getcontext().prec = 400
R = random.Random(20261128); ok = []
Q = Decimal(1).scaleb(-12)
def dec_text(fr):
    d = Decimal(fr.numerator) / Decimal(fr.denominator)
    r = d.quantize(Q, rounding=ROUND_HALF_UP)
    exact = (r == d)
    s = format(r, 'f')
    if '.' in s: s = s.rstrip('0').rstrip('.')
    if s in ('-0', ''): s = '0'
    return s, exact
def mixed(fr):
    if fr.denominator == 1 or abs(fr.numerator) < fr.denominator: return None
    w, r = divmod(abs(fr.numerator), fr.denominator)
    return ('-' if fr.numerator < 0 else '') + str(w) + ('' if r == 0 else ' %d/%d' % (r, fr.denominator))
def spell(n, d):
    """returns (token, entered n, entered d) for the value n/d (d > 0) entered in a random spelling"""
    s = R.randrange(10)
    if d == 1 and s < 4: return (str(n), n, 1)
    if s == 4 and abs(n) > d > 1:
        w, r = divmod(abs(n), d)
        if r: return (('-' if n < 0 else '') + '%d %d/%d' % (w, r, d), n, d)
    if s == 5 and d in (2, 4, 5, 8, 10, 20, 25, 50, 100):
        k = len(str(d - 1)) if d in (10, 100) else {2: 1, 4: 2, 5: 1, 8: 3, 20: 2, 25: 2, 50: 2}[d]
        sc = 10 ** k; num = F(n, d) * sc
        if num.denominator == 1:
            v = int(num); sgn = '-' if v < 0 else ''; v = abs(v)
            t = str(v).zfill(k + 1); t = sgn + t[:-k] + '.' + t[-k:]
            return (t, int(num), sc)
    if s == 6: return ('%d / %d' % (n, d), n, d)
    if s == 7 and n < 0: return ('\u2212%d/%d' % (-n, d), n, d)
    if s == 8 and n < 0: return ('%d/-%d' % (-n, d), n, d)
    return ('%d/%d' % (n, d), n, d)
def vec(vals, op, reduce, sep=None):
    toks, ent = [], []
    for n, d in vals:
        t, en, ed = spell(n, d); toks.append(t); ent.append((en, ed))
    mixedTok = any(' ' in t.replace(' / ', '/') for t in toks)
    sep = sep or (', ' if mixedTok else R.choice([', ', '; ', '\n', ',']))
    text = sep.join(toks) + (',' if len(toks) == 1 and ' ' in toks[0] and '/' in toks[0].replace(' / ', '') and not toks[0].count(' / ') else '')
    fr = [F(a, b) for a, b in ent]
    wd = [(f.denominator if reduce == 'yes' else b) for f, (a, b) in zip(fr, ent)]
    lcd = math.lcm(*wd)
    cn = [(f.numerator if reduce == 'yes' else a) * (lcd // w) for f, (a, b), w in zip(fr, ent, wd)]
    S = None; res = None; mx = dc = ex = None; order = None
    if op in ('sum', 'difference'):
        tot = sum(cn) if op == 'sum' else cn[0] - sum(cn[1:])
        S = [tot, lcd]; r = F(tot, lcd); assert r == (sum(fr) if op == 'sum' else fr[0] - sum(fr[1:]))
        res = [r.numerator, r.denominator]; mx = mixed(r); dc, ex = dec_text(r)
    if op == 'order': order = sorted(range(len(fr)), key=lambda i: (fr[i], i))
    ok.append([text, op, reduce, str(lcd), [[str(a), str(b)] for a, b in ent], [str(x) for x in cn], ([str(S[0]), str(S[1])] if S else None), ([str(res[0]), str(res[1])] if res else None), mx, dc, ex, order])
def rf(maxd=30, maxn=90):
    d = R.randint(1, maxd); n = R.randint(-maxn, maxn)
    return (n, d)
for t in ([(1, 2), (1, 3), (1, 4)], [(1, 2), (1, 3)], [(3, 4), (5, 6)], [(1, 6), (1, 10), (1, 15)], [(5, 1), (1, 2)], [(0, 5), (1, 3)], [(2, 4), (3, 6)], [(7, 12), (7, 12)], [(-1, 2), (1, 3)], [(7, 8)], [(22, 7), (355, 113)]):
    for op in ('sum', 'difference', 'order', 'common'):
        for red in ('yes', 'no'): vec(t, op, red)
for _ in range(220):
    vec([rf() for _ in range(R.randint(1, 6))], R.choice(['sum', 'difference', 'order', 'common']), R.choice(['yes', 'yes', 'no']))
for _ in range(40):
    vec([(R.randint(-10 ** 12, 10 ** 12), R.randint(1, 10 ** 12)) for _ in range(R.randint(2, 4))], R.choice(['sum', 'difference', 'order', 'common']), R.choice(['yes', 'no']))
for _ in range(10):
    vec([(R.randint(-10 ** 50, 10 ** 50), R.randint(1, 10 ** 40)) for _ in range(R.randint(2, 3))], R.choice(['sum', 'order']), 'yes')
vec([(R.randint(1, 50), R.randint(1, 50)) for _ in range(20)], 'sum', 'yes')
json.dump({'ok': ok, 'err': ['1/0, 2', '1/2/3, 4', 'abc, 1/2', '1.2.3, 1/2', '1e3, 1/2', '1/2, 3/', '/3, 1/2', '1/2.5, 1/3', '1.5/2, 1/3', '1/2, x', '1/ 0', '0/0, 1/2', '1' + '0' * 101 + ', 1/2', '1/2, 1/' + '0' * 3, ', '.join(['1/2'] * 21)], 'empty': ['', '   ', ',', ' , ; ', '\n\n', ',,,']}, open('tests/lcm_fraction_vectors.json', 'w'), separators=(',', ':'))
print(len(ok), 'vectors')
