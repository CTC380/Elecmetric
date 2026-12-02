"""Independent reference vectors for tools/factor_pairs_engine.js (needs sympy). Run: python3 tests/gen_factor_pairs_vectors.py"""
import json, random, sympy
from math import isqrt
random.seed(11)
nums = [1,2,4,12,13,28,36,48,60,72,97,120,360,1000,1001,1000000,10**12,10**18,2**59,720720,963761198400,
        999999999999999989, 897612484786617600]
nums += [random.randint(2,10**6) for _ in range(250)] + [random.randint(2,10**12) for _ in range(120)] + [random.randint(2,10**18) for _ in range(60)]
nums += [k*k for k in random.sample(range(2,10**6),40)]
nums = [n for n in nums if n <= 10**18]
vec = []
for n in nums:
    d = sorted(sympy.divisors(n))
    pairs = [[x, n//x] for x in d if x*x <= n]
    for sign in (1, -1):
        m = n*sign
        if sign == 1: signed = [[-a,-b] for a,b in pairs]
        else:
            signed = []
            for a,b in pairs:
                signed.append([a,-b])
                if a != b: signed.append([-a,b])
        vec.append({"n": str(m), "pairs": [[str(a),str(b)] for a,b in pairs], "equal": (str(isqrt(n)) if isqrt(n)**2 == n else None),
                    "signed": [[str(a),str(b)] for a,b in signed], "tau": len(d)})
json.dump(vec, open('tests/factor_pairs_vectors.json','w'))
print(len(vec), 'vectors')
