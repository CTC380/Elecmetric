"""Independent reference vectors for tools/number_theory_engine.js (needs sympy). Run: python3 tests/gen_number_theory_vectors.py"""
import json, random, math, sympy
from fractions import Fraction
random.seed(21)
def row(n):
    a = abs(n)
    if a == 0: return {"n": str(n), "zero": True}
    return {"n": str(n), "zero": False, "tau": int(sympy.divisor_count(a)), "sigma": str(int(sympy.divisor_sigma(a))), "phi": str(int(sympy.totient(a))),
            "f": [[str(p), e] for p, e in sorted(sympy.factorint(a).items())]}
def case(lst):
    g = 0
    for x in lst: g = math.gcd(g, x)
    l = 1
    for x in lst: l = 0 if (x == 0 or l == 0) else abs(l * x) // math.gcd(l, x)
    d = {"in": " ".join(str(x) for x in lst), "rows": [row(x) for x in lst], "gcf": (str(g) if g else None), "lcm": str(l) if g else None}
    if len(lst) == 2:
        a, b = lst
        if g and b != 0:
            f = Fraction(a, b); d["frac"] = [str(f.numerator), str(f.denominator)]
        if g: d["ratio"] = [str(abs(a)//g), str(abs(b)//g)]
        if g == 1 and abs(b) > 1: d["invA"] = str(pow(abs(a), -1, abs(b)))
        if g == 1 and abs(a) > 1: d["invB"] = str(pow(abs(b), -1, abs(a)))
    return d
cases = [[360,84],[12,18,30],[1071,462],[17,31],[0,12],[12,0],[0,0],[0,0,0],[-24,36],[360],[1],[1,1],[1,97],[1000000007,998244353],[897612484786617600,360],
         [10**18,10**18-1],[2**59,3**37],[6,28,496,8128],[48,180,300,420]]
for _ in range(200): cases.append([random.randint(-10**4,10**4) for _ in range(random.randint(2,5))])
for _ in range(150): cases.append([random.randint(1,10**12) for _ in range(random.randint(2,4))])
for _ in range(80):
    k = random.randint(1,10**6); cases.append([k*random.randint(1,10**5), k*random.randint(1,10**5)])
for _ in range(60): cases.append([random.randint(1,10**18) for _ in range(random.randint(2,6))])
for _ in range(40): cases.append([sympy.randprime(10,10**9), sympy.randprime(10,10**9)])
cases = [c for c in cases if all(abs(x) <= 10**18 for x in c)]
json.dump([case(c) for c in cases], open('tests/number_theory_vectors.json','w'))
print(len(cases), 'vectors')
