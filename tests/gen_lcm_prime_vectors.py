"""Independent vectors for the LCM Calculator, Mode 02 (tools/lcm_prime_engine.js), Prime Factorisation LCM.
Written without the engine, with Python integers, math.gcd / math.lcm and sympy only. For every input:
(1) each distinct non-zero absolute value is factorised with sympy.factorint (and, for values below 10^7, by plain trial division, which must agree);
(2) the LCM is the product of the highest prime powers AND math.lcm of the values AND a reverse-order fold; the three must agree;
(3) the GCD is the product of the lowest prime powers AND math.gcd; they must agree;
(4) for small cases a brute-force search finds the smallest positive integer that every number divides.
The input text is built from the integers in several spellings (signs, +, unicode minus, 12.0, 1.2e1, 1200e-2, 005, 5., separators).
Row of V.ok: [text, lcm, gcd, distinct (text, first-seen order), factors ([[p, e], ...] per distinct value, texts),
              table ([[p, highest exponent, first number reaching it, lowest exponent], ...] ascending p), has zero, lcm of the non-zero numbers, has negative]
Run: python3 tests/gen_lcm_prime_vectors.py -> tests/lcm_prime_vectors.json   (needs sympy)"""
import json, random, math
from sympy import factorint, randprime
R = random.Random(20261126)
ok = []

def trial(n):
    f, p = {}, 2
    while p * p <= n:
        while n % p == 0: f[p] = f.get(p, 0) + 1; n //= p
        p += 1 if p == 2 else 2
    if n > 1: f[n] = f.get(n, 0) + 1
    return f

def absd(vals):
    seen, out = set(), []
    for v in vals:
        a = abs(v)
        if a and a not in seen: seen.add(a); out.append(a)
    return out

def spell(v):
    s = R.randrange(9)
    if s == 0 and v >= 0: return '+' + str(v)
    if s == 1 and v < 0: return '\u2212' + str(-v)
    if s == 2 and v >= 0: return str(v) + '.0'
    if s == 3 and v >= 0 and v % 10 == 0 and v: return str(v // 10) + 'e1'
    if s == 4 and v >= 0: return '00' + str(v)
    if s == 5 and v >= 0: return str(v) + '.'
    if s == 6 and v > 0: return str(v * 100) + 'e-2'
    return str(v)

def build(vals):
    seps = [', ', ' ', ',', '; ', '\n', ' , ']
    return seps[R.randrange(len(seps))].join(spell(v) for v in vals)

def vec(vals, text=None):
    d = absd(vals)
    zero = any(v == 0 for v in vals)
    facs = []
    for x in d:
        f = factorint(x)
        if x < 10 ** 7: assert f == trial(x), x
        facs.append(sorted(f.items()))
    primes = sorted({p for f in facs for p, _ in f})
    table = []
    for p in primes:
        ex = [dict(f).get(p, 0) for f in facs]
        mx, mn = max(ex), min(ex)
        table.append([str(p), mx, str(d[ex.index(mx)]), mn])
    if d:
        a = math.lcm(*d); b = 1
        for x in reversed(d): b = b // math.gcd(b, x) * x
        pp = 1
        for p, mx, _, _ in table: pp *= int(p) ** mx
        assert a == b == pp, (vals, a, b, pp)
        g = math.gcd(*d); pg = 1
        for p, _, _, mn in table: pg *= int(p) ** mn
        assert g == pg, (vals, g, pg)
        if len(d) <= 4 and max(d) <= 60 and a <= 200000:
            m = max(d)
            while not all(m % x == 0 for x in d): m += 1
            assert m == a
    else:
        a, g = 1, 0
    lcm = 0 if zero else a
    gg = math.gcd(*[abs(v) for v in vals]) if vals else 0
    assert (not d) or True
    ok.append([text if text is not None else build(vals), str(lcm), str(gg), [str(x) for x in d], [[[str(p), e] for p, e in f] for f in facs], table, zero, (str(a) if zero and d else None), any(v < 0 for v in vals)])

# the CEO note and fixed cases
for t in ([4, 6], [12, 18], [12, 18, 24], [21, 14, 38], [5, 7, 9], [8, 12, 20], [1, 100], [15, 25], [2, 3, 4], [360, 84], [1, 1], [1], [7], [97, 89], [64, 128, 256], [30, 42, 70, 105], [1000, 1500, 2500], [2 ** 59, 3 ** 37], [-4, 6], [0, 5], [0, 5, 10], [0, 0], [12, 12, 12], [6, 6, 9, 9, 12], [10 ** 18], [10 ** 18, 10 ** 18 - 1], [999999999999999989, 999999999999999989]):
    vec(t, ', '.join(str(x) for x in t))
# primorials, factorials, highly composite
pr = 1
for p in [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47]:
    pr *= p; vec([pr, pr * 2 if pr * 2 <= 10 ** 18 else pr])
vec([math.factorial(18), math.factorial(17), 735134400, 963761198400])
# random small
for _ in range(120):
    k = R.randint(1, 7); vec([R.choice([1, -1]) * R.randint(1, 5000) for _ in range(k)])
# random with repeats, ones, zeros, signs
for _ in range(40):
    base = [R.randint(1, 900) for _ in range(R.randint(1, 4))]; vals = base + base[:R.randint(0, len(base))] + [1] * R.randint(0, 2)
    R.shuffle(vals); vec([R.choice([1, -1]) * v for v in vals])
for _ in range(15):
    vals = [R.randint(1, 900) for _ in range(R.randint(1, 4))]; vals.insert(R.randrange(len(vals) + 1), 0); vec(vals)
# powers and smooth numbers
for _ in range(25):
    vals = [2 ** R.randint(0, 59), 3 ** R.randint(0, 37), 5 ** R.randint(0, 25), 7 ** R.randint(0, 21), 2 ** R.randint(0, 20) * 3 ** R.randint(0, 20)]
    vec([v for v in vals if v <= 10 ** 18][:R.randint(1, 5)])
# large: products of two or three primes up to 10^18 (the hard cases for rho)
for _ in range(25):
    p, q = randprime(10 ** 8, 10 ** 9), randprime(10 ** 8, 10 ** 9); vec([p * q, p * p if p * p <= 10 ** 18 else p, q * q, p * randprime(2, 10 ** 6)])
for _ in range(15):
    vec([randprime(10 ** 17, 10 ** 18), randprime(10 ** 16, 10 ** 17) * 2, randprime(10 ** 15, 10 ** 16) * 3])
for _ in range(15):
    vec([R.randint(10 ** 17, 10 ** 18) for _ in range(R.randint(2, 4))])
for _ in range(10):
    p = randprime(10 ** 5, 10 ** 6); vec([p * randprime(10 ** 5, 10 ** 6) * randprime(10 ** 5, 10 ** 6), p ** 3, p * R.randint(2, 900)])
json.dump({'ok': ok, 'err': ['2.5, 4', '4, 1/2', '12, abc', '1,5.5', '1000000000000000001, 3', '12, 100000000000000000000', '-1000000000000000001', '12, 18, x', '1e19', '1' + '0' * 30, '3.14', '1/3',
                              ' '.join(str(i) for i in range(1, 52))], 'empty': ['', '   ', ',', ' , ; ', '\n\n', ',,,']}, open('tests/lcm_prime_vectors.json', 'w'), separators=(',', ':'))
print(len(ok), 'vectors')
