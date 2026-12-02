"""Independent reference vectors for tools/prime_factor_engine.js (needs sympy). Run: python3 tests/gen_prime_factor_vectors.py"""
import json, random, sympy
random.seed(7)
nums = [1,2,3,4,12,36,60,97,120,360,1001,1000000,999999999989,1000000007,600851475143,10**18,10**18-1,2**59,3**37,999999999999999989,
        (10**9+7)*(10**9+9),(2**31-1)*(2**31-1),1000000007*998244353]
nums += [random.randint(2,10**18) for _ in range(300)] + [random.randint(2,10**9) for _ in range(300)]
for _ in range(60):
    nums.append(sympy.randprime(10**8,10**9)*sympy.randprime(10**8,10**9))
nums = [n for n in nums if n <= 10**18]
vec = [{"n": str(n), "f": [[str(p), e] for p, e in sorted(sympy.factorint(n).items())]} for n in nums]
json.dump(vec, open('tests/prime_factor_vectors.json','w'))
print(len(vec), 'vectors')
