"""Independent vectors for the LCM Calculator, Mode 03 (tools/lcm_gcd_engine.js), Combined LCM & GCD.
Python integers only: math.gcd, math.lcm, a reverse-order fold, brute force for small cases, and sympy.factorint (min exponents give the GCD, max exponents the LCM).
Row of V.ok: [text, gcd, lcm, distinct (text, first-seen order), has zero, lcm without zeros or null, has negative, coprime (2+ distinct, GCD 1)]
Run: python3 tests/gen_lcm_gcd_vectors.py -> tests/lcm_gcd_vectors.json   (needs sympy)"""
import json, random, math
from sympy import factorint
R = random.Random(20261127); ok = []
def vec(vals, text=None):
    d = []
    for v in vals:
        a = abs(v)
        if a and a not in d: d.append(a)
    zero = any(v == 0 for v in vals)
    g = math.gcd(*[abs(v) for v in vals]); l = math.lcm(*d) if d else 0
    if d:
        b = 1
        for x in reversed(d): b = b // math.gcd(b, x) * x
        assert b == l
        if max(d) < 10 ** 12:
            fs = [factorint(x) for x in d]; ps = set().union(*fs)
            pg = pl = 1
            for p in ps: pg *= p ** min(f.get(p, 0) for f in fs); pl *= p ** max(f.get(p, 0) for f in fs)
            assert pg == math.gcd(*d) and pl == l
        if len(d) <= 3 and max(d) <= 50:
            m = max(d)
            while not all(m % x == 0 for x in d): m += 1
            assert m == l
    ok.append([text if text is not None else ', '.join(map(str, vals)), str(g), str(0 if zero else l), [str(x) for x in d], zero, (str(l) if zero and d else None), any(v < 0 for v in vals), len(d) >= 2 and math.gcd(*d) == 1])
for t in ([4, 6], [12, 18], [12, 18, 24], [21, 14, 38], [5, 7, 9], [8, 12, 20], [1, 100], [15, 25], [2, 3, 4], [-4, 6], [0, 5], [0, 5, 10], [0, 0], [7], [12, 12, 12], [48, 180], [17, 5], [1071, 462], [10 ** 18, 10 ** 12], [2 ** 40, 6 ** 20]): vec(t)
for _ in range(150): vec([R.choice([1, -1]) * R.randint(1, 100000) for _ in range(R.randint(1, 7))])
for _ in range(30):
    g = R.randint(2, 10 ** 6); vec([g * R.randint(1, 5000) for _ in range(R.randint(2, 5))])
for _ in range(20):
    v = [R.randint(1, 900) for _ in range(R.randint(1, 4))]; v.insert(R.randrange(len(v) + 1), 0); vec(v)
for _ in range(25): vec([R.randint(10 ** 20, 10 ** 60) for _ in range(R.randint(2, 4))])
for _ in range(15):
    g = R.randint(10 ** 15, 10 ** 30); vec([g * R.randint(2, 10 ** 12) for _ in range(3)])
vec([int('9' * 100), int('1' + '0' * 99)])
json.dump({'ok': ok, 'err': ['2.5, 4', '4, 1/2', '12, abc', '1' + '0' * 100, ' '.join(str(i) for i in range(1, 52))], 'empty': ['', '   ', ',', '\n']}, open('tests/lcm_gcd_vectors.json', 'w'), separators=(',', ':'))
print(len(ok))
