"""Independent vectors for Mode 05 (circular permutations). Small cases are counted by brute force with itertools: distinct r-permutations up to rotation (and reflection for bracelets),
and n-item circles in which items 0..k-1 stay cyclically adjacent. Larger cases use Python integer formulas. Never reads tools/combo_engine.js.
Run: python3 tools/gen_circ_vectors.py > tests/circ_vectors.json"""
import json, math, random, itertools, sys
sys.set_int_max_str_digits(0)
random.seed(20261202)
def canon(t, flip):
    best = None
    seqs = [t] + ([t[::-1]] if flip else [])
    for u in seqs:
        for i in range(len(u)):
            v = u[i:] + u[:i]
            if best is None or v < best: best = v
    return best
def brute(n, r, flip):
    if r == 0: return 1
    return len({canon(t, flip) for t in itertools.permutations(range(n), r)})
def together(n, k, flip):
    seen = set()
    for t in itertools.permutations(range(n)):
        pos = sorted(t.index(i) for i in range(k))
        # items 0..k-1 occupy a cyclic arc iff the gaps between sorted positions contain exactly one gap > 1 (or k == n)
        gaps = sum(1 for a, b in zip(pos, pos[1:] + [pos[0] + n]) if b - a > 1)
        if k == n or gaps <= 1: seen.add(canon(t, flip))
    return len(seen)
bf = []
for n in range(0, 8):
    for r in range(0, n + 1):
        bf.append([n, r, brute(n, r, False), brute(n, r, True)])
tg = [[n, k, together(n, k, False), together(n, k, True)] for n in range(1, 8) for k in range(1, n + 1)]
def formula(n, r, flip):
    if r == 0: return 1
    c = math.perm(n, r) // r
    return c // 2 if (flip and r >= 3) else c
def tform(n, k, flip):
    c = math.factorial(n - 1) if k == n else math.factorial(n - k) * math.factorial(k)
    return c // 2 if (flip and n >= 3) else c
cases = []
for n, r in [(5, 5), (6, 6), (10, 4), (10, 10), (52, 52), (100, 7), (200, 20), (1000, 5), (5000, 5000), (5000, 2500), (26, 26), (12, 12)]:
    cases.append([n, r, str(formula(n, r, False)), str(formula(n, r, True))])
for _ in range(60):
    n = random.randint(0, 300); r = random.randint(0, n); cases.append([n, r, str(formula(n, r, False)), str(formula(n, r, True))])
tcases = [[n, k, str(tform(n, k, False)), str(tform(n, k, True))] for n, k in [(8, 3), (10, 2), (10, 5), (20, 4), (100, 10), (6, 6), (5, 1), (500, 40)]]
for _ in range(30):
    n = random.randint(1, 300); k = random.randint(1, n); tcases.append([n, k, str(tform(n, k, False)), str(tform(n, k, True))])
err = [["-1","","",""],["5","6","",""],["5","3","2",""],["5","","0",""],["5","","6",""],["3.5","","",""],["abc","","",""],["5001","","",""],["5","x","",""],["5","","y",""],["1/2","","",""]]
print(json.dumps({"brute": bf, "tbrute": tg, "cases": cases, "tcases": tcases, "err": err}))
