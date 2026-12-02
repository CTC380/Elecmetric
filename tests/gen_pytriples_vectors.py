"""Independent vectors for the Right Triangle & Engineering Geometry Calculator, Mode 07 (tools/pytriples_engine.js), the Pythagorean Triples Generator.
Written without the engine and without Euclid's formula for the enumeration. Lists and counts come from brute force: for every a < b the hypotenuse is tested with math.isqrt
(pure Python for hypotenuse <= 600; numpy over b for the counts up to 20000). Searches by a side come from brute force over the other leg (side <= 400) or over a for the hypotenuse
(side <= 1,000,000, numpy), and, for sides up to 10^12, from sympy: the divisor pairs of x^2 (or (x/2)^2) for a leg, and sympy.factorint with the product (2e + 1) over the primes
4k + 1 for the hypotenuse count. Euclid parameters m, n are recovered from the primitive triple by math.isqrt. Row: {a, b, c, primitive, k, base, m, n}.
Run: python3 tests/gen_pytriples_vectors.py -> tests/pytriples_vectors.json"""
import json, random, math
import numpy as np
import sympy as sp
R = random.Random(20261203)
def row(a, b, c):
    a, b = min(a, b), max(a, b); g = math.gcd(math.gcd(a, b), c); pa, pb, pc = a // g, b // g, c // g; o = pa if pa % 2 else pb
    return {'a': str(a), 'b': str(b), 'c': str(c), 'primitive': g == 1, 'k': str(g), 'base': [str(pa), str(pb), str(pc)], 'm': str(math.isqrt((pc + o) // 2)), 'n': str(math.isqrt((pc - o) // 2))}
# ---- brute-force master list up to 600
brute = []
for a in range(1, 600):
    for b in range(a + 1, 600):
        c2 = a * a + b * b; c = math.isqrt(c2)
        if c > 600: break
        if c * c == c2: brute.append((c, a, b))
brute.sort()
def sel(maxC, minC, kind):
    out = []
    for c, a, b in brute:
        if c > maxC or c < minC: continue
        g = math.gcd(math.gcd(a, b), c)
        if kind == 'primitive' and g != 1: continue
        if kind == 'nonprimitive' and g == 1: continue
        out.append((c, a, b))
    return out
lists = []
for i in range(60):
    maxC = R.choice([5, 13, 25, 50, 65, 100, 150, 200, 300, 450, 600, R.randint(5, 600)]); minC = R.choice([1, 1, 1, R.randint(1, maxC)]); kind = R.choice(['all', 'primitive', 'nonprimitive'])
    rows = sel(maxC, minC, kind); limit = R.choice([1, 5, 10, 25, 50, 100, 500]); offset = R.choice([0, 0, 0, R.randint(0, max(0, len(rows) - 1))]) if rows else 0
    allr = sel(maxC, minC, 'all'); prim = sum(1 for c, a, b in allr if math.gcd(math.gcd(a, b), c) == 1)
    lists.append({'in': {'maxC': str(maxC), 'minC': str(minC) if minC > 1 else '', 'kind': kind, 'limit': str(limit), 'offset': str(offset)}, 'counts': {'total': len(rows), 'primitive': prim, 'nonprimitive': len(allr) - prim, 'all': len(allr)}, 'rows': [row(a, b, c) for c, a, b in rows[offset:offset + limit]]})
# ---- counts for larger maxC by numpy brute force
def counts(N):
    allc = prim = 0
    for a in range(3, int(N / math.sqrt(2)) + 1):
        hi = math.isqrt(N * N - a * a)
        if hi <= a: break
        b = np.arange(a + 1, hi + 1, dtype=np.int64); c2 = a * a + b * b; c = np.sqrt(c2.astype(np.float64)).round().astype(np.int64); ok = (c * c == c2) & (c <= N)
        if ok.any(): bb = b[ok]; cc = c[ok]; allc += int(ok.sum()); prim += int((np.gcd(np.gcd(a, bb), cc) == 1).sum())
    return {'all': allc, 'primitive': prim, 'nonprimitive': allc - prim}
big = []
for N in (1000, 3000, 7000, 20000):
    cn = counts(N); big.append({'maxC': str(N), 'counts': cn})
# page deep into a long list: brute force with numpy up to 6000, sorted
def all_triples(N):
    out = []
    for a in range(3, int(N / math.sqrt(2)) + 1):
        hi = math.isqrt(N * N - a * a)
        if hi <= a: break
        b = np.arange(a + 1, hi + 1, dtype=np.int64); c2 = a * a + b * b; c = np.sqrt(c2.astype(np.float64)).round().astype(np.int64); ok = (c * c == c2) & (c <= N)
        for bb, cc in zip(b[ok].tolist(), c[ok].tolist()): out.append((cc, a, bb))
    out.sort(); return out
T6 = all_triples(6000); deep = []
for off, lim, kind in ((0, 30, 'all'), (1000, 20, 'all'), (len(T6) - 15, 15, 'all'), (50, 25, 'primitive')):
    rows = [t for t in T6 if kind == 'all' or math.gcd(math.gcd(t[1], t[2]), t[0]) == 1]
    deep.append({'in': {'maxC': '6000', 'kind': kind, 'limit': str(lim), 'offset': str(off)}, 'total': len(rows), 'rows': [row(a, b, c) for c, a, b in rows[off:off + lim]]})
# ---- search by side
def search_small(x):
    legs = []
    for b in range(1, x * x // 2 + 2):
        c2 = x * x + b * b; c = math.isqrt(c2)
        if c * c == c2: legs.append((c, min(x, b), max(x, b)))
    legs.sort(); hyp = []
    for a in range(1, x):
        b2 = x * x - a * a; b = math.isqrt(b2)
        if b * b == b2 and a < b: hyp.append((a, b))
    hyp.sort(); return legs, hyp
searches = []
for x in list(range(1, 61)) + [65, 85, 100, 120, 125, 169, 205, 221, 300, 325, 400]:
    legs, hyp = search_small(x)
    searches.append({'side': str(x), 'legCount': len(legs), 'hypCount': len(hyp), 'legRows': [row(a, b, c) for c, a, b in legs[:300]], 'hypRows': [row(a, b, x) for a, b in hyp[:300]]})
def hyp_count_big(x):
    f = sp.factorint(x); p = 1
    for q, e in f.items():
        if q % 4 == 1: p *= 2 * e + 1
    return (p - 1) // 2
def leg_rows_sympy(x):
    y = x // 2 if x % 2 == 0 else x; rows = []
    for d in sp.divisors(y * y):
        if d < y:
            e = y * y // d
            b, c = ((e - d) // 2, (e + d) // 2) if x % 2 else (e - d, e + d)
            rows.append((c, min(x, b), max(x, b)))
    rows.sort(); return rows
bigsearch = []
for x in [1000, 4096, 5040, 12345, 65535, 99999, 720720, 999983, 2 * 3 * 5 * 7 * 11 * 13 * 17 * 19 * 23, 5 * 13 * 17 * 29 * 37 * 41 * 53, 10 ** 9, 123456789012, 10 ** 12 - 1, 10 ** 12, 963761198400]:
    legs = leg_rows_sympy(x); hc = hyp_count_big(x)
    if x <= 10 ** 6:
        hyp = []
        a = np.arange(1, x, dtype=np.int64); b2 = x * x - a * a; b = np.sqrt(b2.astype(np.float64)).round().astype(np.int64); ok = (b * b == b2) & (a < b)
        hyp = sorted((int(p), int(q)) for p, q in zip(a[ok], b[ok])); assert len(hyp) == hc, (x, len(hyp), hc)
    else: hyp = None
    bigsearch.append({'side': str(x), 'legCount': len(legs), 'hypCount': hc, 'legRows': [row(a, b, c) for c, a, b in legs[:300]], 'hypRows': [row(a, b, x) for a, b in hyp[:300]] if hyp is not None else None})
# ---- Euclid and check
euc = []
for i in range(80):
    m = R.randint(2, 400); n = R.randint(1, m - 1); maxC = R.choice([100, 500, 1000, 5000, 20000]); x, y, z = m * m - n * n, 2 * m * n, m * m + n * n
    d = row(x, y, z); base = [int(t) for t in d['base']]; cnt = maxC // base[2]
    euc.append({'in': {'m': str(m), 'n': str(n), 'maxC': str(maxC)}, 'triple': d, 'primitive': math.gcd(m, n) == 1 and (m - n) % 2 == 1, 'count': cnt, 'multiples': [row(base[0] * k, base[1] * k, base[2] * k) for k in range(1, min(cnt, 300) + 1)]})
chk = []
for i in range(120):
    kind = R.choice(['triple', 'triple', 'bad', 'big'])
    if kind == 'triple':
        m = R.randint(2, 60); n = R.randint(1, m - 1); k = R.randint(1, 9); t = [k * (m * m - n * n), k * 2 * m * n, k * (m * m + n * n)]
    elif kind == 'big':
        m = R.randint(10 ** 4, 7 * 10 ** 5); n = R.randint(1, m - 1); t = [m * m - n * n, 2 * m * n, m * m + n * n]
        if max(t) > 10 ** 12: t = [m * m - n * n, 2 * m * n, m * m + n * n]; t = [v for v in t]
        if max(t) > 10 ** 12: continue
    else: t = [R.randint(1, 100), R.randint(1, 100), R.randint(1, 150)]
    R.shuffle(t); s = sorted(t); isT = s[0] ** 2 + s[1] ** 2 == s[2] ** 2; maxC = R.choice([100, 1000, 20000]); e = {'in': {'a': str(t[0]), 'b': str(t[1]), 'c': str(t[2]), 'maxC': str(maxC)}, 'isTriple': isT}
    if isT:
        d = row(*s); base = [int(v) for v in d['base']]; cnt = maxC // base[2]; e.update({'triple': d, 'count': cnt, 'multiples': [row(base[0] * k, base[1] * k, base[2] * k) for k in range(1, min(cnt, 300) + 1)]})
    else: e.update({'lhs': str(s[0] ** 2 + s[1] ** 2), 'rhs': str(s[2] ** 2)})
    chk.append(e)
json.dump({'lists': lists, 'big': big, 'deep': deep, 'searches': searches, 'bigsearch': bigsearch, 'euclid': euc, 'check': chk}, open('pytriples_vectors.json', 'w'))
print(len(lists), 'lists;', len(big), 'big counts', [b['counts']['all'] for b in big], ';', len(searches), 'small searches;', len(bigsearch), 'big searches;', len(euc), 'euclid;', len(chk), 'check;', sum(1 for c in chk if c['isTriple']), 'valid triples')
