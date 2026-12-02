# Independent reference vectors for tools/common_factors_engine.js: brute-force divisor search (and math.gcd + sympy.divisors when sympy is installed).
import json, math, random
random.seed(11)
try:
    from sympy import divisors as sdiv
except Exception:
    sdiv = None
def brute(n):
    n = abs(n); out = []; i = 1
    while i * i <= n:
        if n % i == 0: out.append(i); out.append(n // i) if i != n // i else None
        i += 1
    return sorted(out)
def common(v):
    nz = [abs(x) for x in v if x != 0]
    if not nz: return None
    s = None
    for x in nz:
        d = set(brute(x)); s = d if s is None else s & d
    return sorted(s)
cases = ["12, 18","16, 88, 104","24, 36","48, 180","100, 250, 500","17, 19","-24, 36","0, 15","0, 0","0, 0, 9","7, 7","1, 999","360, 840","600, 200","60, 24","600, 450","50, 60, 90","1, 1","2, 4, 6, 8, 10, 12","0, 0, 0","720720, 360360","97, 9409"]
for _ in range(60): cases.append(", ".join(str(random.randint(-10**random.randint(1,7), 10**random.randint(1,7))) for _ in range(random.randint(2,5))))
out = []
for t in cases:
    v = [int(x) for x in t.split(",")]
    c = common(v)
    if c is None: out.append([t, None, None]); continue
    g = 0
    for x in v: g = math.gcd(g, x)
    assert c[-1] == g
    if sdiv: assert c == [int(d) for d in sdiv(g)]
    out.append([t, c, str(g)])
json.dump({"solve": out}, open("tests/common_factors_vectors.json", "w"))
print(len(out), "vectors; sympy cross-check:", bool(sdiv))
