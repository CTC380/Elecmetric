"""Independent reference vectors for tools/number_properties_engine.js (needs sympy). Run: python3 tests/gen_number_properties_vectors.py"""
import json, random, sympy
from math import isqrt
random.seed(5)
def icbrt(n):
    x = round(n ** (1/3))
    while x**3 > n: x -= 1
    while (x+1)**3 <= n: x += 1
    return x
nums = [1,2,3,4,6,8,9,12,13,16,18,20,24,27,28,36,60,64,97,100,120,360,496,945,1000,8128,33550336,8589869056,137438691328,10**9,10**12,10**18,2**59,3**37,
        1000000007,999999999999999989,897612484786617600,720720,5**25,7**21,2*3*5*7*11*13*17*19*23*29*31*37*41*43*47]
nums += [random.randint(2,10**4) for _ in range(300)] + [random.randint(2,10**12) for _ in range(150)] + [random.randint(2,10**18) for _ in range(80)]
nums += [k**2 for k in random.sample(range(2,10**5),30)] + [k**3 for k in random.sample(range(2,10**5),30)] + [sympy.randprime(10,10**18) for _ in range(20)]
nums = sorted(set(n for n in nums if n <= 10**18))
vec = []
for n in nums:
    for m in (n, -n):
        a = n
        tau = int(sympy.divisor_count(a)); sig = int(sympy.divisor_sigma(a)); proper = sig - a
        vec.append({"n": str(m), "tau": tau, "sigma": str(sig), "proper": str(proper),
          "cls": "neither" if a == 1 else ("prime" if sympy.isprime(a) else "composite"),
          "aliquot": "perfect" if proper == a else ("abundant" if proper > a else "deficient"),
          "square": m > 0 and isqrt(a)**2 == a, "cube": (icbrt(a)**3 == a), "even": a % 2 == 0,
          "squarefree": bool(sympy.ntheory.factor_.core(a) == a) if a > 1 else True})
json.dump(vec, open('tests/number_properties_vectors.json','w'))
print(len(vec), 'vectors')
