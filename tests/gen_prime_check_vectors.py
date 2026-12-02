"""Independent reference vectors for tools/prime_check_engine.js, generated with sympy (not the engine's own code)."""
import json, random
from sympy import isprime, nextprime, prevprime, factorint
random.seed(20261201)
vals = list(range(-30, 400)) + [561, 1105, 1729, 2047, 3215031751, 999999999989, 1000000007, 1000000009, 600851475143, 18446744073709551557 % 10**18,
  10**18, 10**18 - 11, 10**18 - 1, 999999999999999989, 2**31 - 1, 2**59 - 1]
for _ in range(400): vals.append(random.randint(2, 10**6))
for _ in range(300): vals.append(random.randint(10**6, 10**12))
for _ in range(200): vals.append(random.randint(10**12, 10**18))
for _ in range(60): vals.append(-random.randint(2, 10**12))
out = []
for v in sorted(set(vals)):
    a = abs(v); rec = {'n': str(v)}
    if v == 0: rec['verdict'] = 'zero'
    elif a == 1: rec['verdict'] = 'one'
    else:
        pr = isprime(a); rec['verdict'] = 'prime' if pr else 'composite'; rec['prime'] = bool(pr and v > 0)
        rec['next'] = str(nextprime(a)); rec['prev'] = str(prevprime(a)) if a > 2 else None
        if not pr: f = factorint(a); rec['spf'] = str(min(f)); rec['g'] = sorted([[str(p), e] for p, e in f.items()], key=lambda x: int(x[0]))
    out.append(rec)
json.dump(out, open('tests/prime_check_vectors.json', 'w'), separators=(',', ':'))
print(len(out), 'vectors')
