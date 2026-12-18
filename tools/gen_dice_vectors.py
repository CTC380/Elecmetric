"""Independent reference vectors for tools/dice_engine.js. Uses only Python (itertools brute force, integer polynomial
multiplication, scipy for chi-square). Run: python3 tools/gen_dice_vectors.py > tests/dice_vectors.json"""
import itertools, json, sys
from collections import Counter
from fractions import Fraction

def sum_poly(n, s):                      # integer polynomial multiplication, independent of the JS sliding window
    poly = [1]
    for _ in range(n):
        new = [0] * (len(poly) + s)
        for i, c in enumerate(poly):
            for f in range(1, s + 1):
                new[i + f] += c
        poly = new
    # poly index = total; trim leading zeros
    lo = next(i for i, c in enumerate(poly) if c)
    return lo, poly[lo:]

def brute(n, s, op=None, k=None):
    cnt = Counter()
    for roll in itertools.product(range(1, s + 1), repeat=n):
        r = sorted(roll)
        if op is None: v = sum(r)
        elif op == 'kh': v = sum(r[-k:])
        elif op == 'kl': v = sum(r[:k])
        elif op == 'dh': v = sum(r[:n - k])
        elif op == 'dl': v = sum(r[k:])
        cnt[v] += 1
    lo, hi = min(cnt), max(cnt)
    return lo, [cnt.get(t, 0) for t in range(lo, hi + 1)]

def conv(a, b):
    (la, ca), (lb, cb) = a, b
    out = [0] * (len(ca) + len(cb) - 1)
    for i, x in enumerate(ca):
        for j, y in enumerate(cb):
            out[i + j] += x * y
    return la + lb, out

def neg(a):
    lo, c = a; return -(lo + len(c) - 1), c[::-1]

out = {'sums': [], 'keeps': [], 'exprs': [], 'chi': []}
for n, s in [(1, 2), (1, 6), (2, 6), (3, 6), (4, 6), (2, 4), (3, 8), (2, 10), (2, 20), (1, 20), (5, 4), (6, 3), (10, 2), (7, 5), (2, 12), (3, 7), (1, 100)]:
    lo, c = sum_poly(n, s)
    if s ** n <= 300000:
        assert brute(n, s) == (lo, c), (n, s)
    out['sums'].append({'n': n, 's': s, 'min': lo, 'counts': [str(x) for x in c]})
# larger sums by polynomial method only
for n, s in [(10, 6), (20, 6), (50, 6), (100, 6), (30, 20), (5, 100), (100, 20), (12, 100), (1, 1000), (2, 1000)]:
    lo, c = sum_poly(n, s)
    out['sums'].append({'n': n, 's': s, 'min': lo, 'counts': [str(x) for x in c]})

for n, s in [(2, 6), (3, 6), (4, 6), (5, 6), (2, 20), (3, 10), (4, 8), (5, 4), (6, 3), (3, 12), (4, 10), (7, 4), (2, 100)]:
    for op in ('kh', 'kl', 'dh', 'dl'):
        ks = range(1, n + 1) if op in ('kh', 'kl') else range(1, n)
        for k in ks:
            if s ** n > 120000: continue
            lo, c = brute(n, s, op, k)
            out['keeps'].append({'n': n, 's': s, 'op': op, 'k': k, 'min': lo, 'counts': [str(x) for x in c]})

def term_dist(t):
    if 'const' in t: d = (t['const'], [1])
    elif t.get('op'): d = brute(t['n'], t['s'], t['op'], t['k'])
    else: d = brute(t['n'], t['s'])
    return neg(d) if t['sign'] < 0 else d

EXPRS = [
    ('2d6+3', [dict(sign=1, n=2, s=6), dict(sign=1, const=3)]),
    ('4d6-2', [dict(sign=1, n=4, s=6), dict(sign=-1, const=2)]),
    ('1d20+5', [dict(sign=1, n=1, s=20), dict(sign=1, const=5)]),
    ('4d6dl1', [dict(sign=1, n=4, s=6, op='dl', k=1)]),
    ('4d6kh3+2', [dict(sign=1, n=4, s=6, op='kh', k=3), dict(sign=1, const=2)]),
    ('2d20kh1', [dict(sign=1, n=2, s=20, op='kh', k=1)]),
    ('2d20kl1-1d4', [dict(sign=1, n=2, s=20, op='kl', k=1), dict(sign=-1, n=1, s=4)]),
    ('1d8+1d6+2', [dict(sign=1, n=1, s=8), dict(sign=1, n=1, s=6), dict(sign=1, const=2)]),
    ('-1d6', [dict(sign=-1, n=1, s=6), dict(sign=1, const=0)]),
    ('3d6-1d6', [dict(sign=1, n=3, s=6), dict(sign=-1, n=1, s=6)]),
    ('5d6dh2', [dict(sign=1, n=5, s=6, op='dh', k=2)]),
    ('2d10+1d12+4', [dict(sign=1, n=2, s=10), dict(sign=1, n=1, s=12), dict(sign=1, const=4)]),
]
for text, terms in EXPRS:
    acc = (0, [1])
    for t in terms: acc = conv(acc, term_dist(t))
    out['exprs'].append({'expr': text, 'min': acc[0], 'counts': [str(x) for x in acc[1]]})

try:
    from scipy.stats import chi2
    for x, df in [(0.5, 1), (3.84, 1), (11.07, 5), (5, 5), (20, 5), (30, 19), (99.9, 99), (120, 99), (1.0, 2), (300, 99), (45.0, 30), (0.01, 3), (60, 10)]:
        out['chi'].append({'x': x, 'df': df, 'sf': float(chi2.sf(x, df))})
except Exception as e:
    print('scipy missing', e, file=sys.stderr); sys.exit(1)

json.dump(out, sys.stdout)
