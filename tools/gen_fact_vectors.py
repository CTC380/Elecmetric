"""Independent vectors for Mode 04 (Factorial): Python math.factorial, a loop double factorial, digit/zero counting and sha256 of large values.
Run: python3 tools/gen_fact_vectors.py > tests/fact_vectors.json"""
import json, math, random, hashlib, sys
sys.set_int_max_str_digits(0)
random.seed(20261201)
def dfac(n):
    x = 1
    while n > 1: x *= n; n -= 2
    return x
def row(n):
    s = str(math.factorial(n)); d = str(dfac(n))
    r = [n, len(s), len(s) - len(s.rstrip('0')), hashlib.sha256(s.encode()).hexdigest(), hashlib.sha256(d.encode()).hexdigest(), s if n <= 60 else '', d if n <= 60 else '']
    return r
ns = list(range(0, 61)) + [69, 70, 100, 170, 171, 200, 500, 1000, 2500, 5000, 10000, 20000] + [random.randint(61, 3000) for _ in range(25)]
cases = [row(n) for n in ns]
rcases = []
for _ in range(30):
    n = random.randint(0, 400); r = random.randint(0, n); rcases.append([n, r, str(math.perm(n, r)), str(math.comb(n, r)), str(math.factorial(r)), str(math.factorial(n - r))])
rcases += [[5, 2, '20', '10', '2', '6'], [10, 3, '720', '120', '6', '5040'], [52, 5, str(math.perm(52, 5)), str(math.comb(52, 5)), '120', str(math.factorial(47))]]
err = [["-1",""],["3.5",""],["abc",""],["20001",""],["1/2",""],["5","7"],["5","-1"],["5","x"],["5","2.5"],["--3",""]]
print(json.dumps({"cases": cases, "rcases": rcases, "err": err}))
