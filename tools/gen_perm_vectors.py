"""Independent vectors for the Permutation (Mode 01) and Combination (Mode 02) Calculators. Uses Python math.perm / math.comb / math.factorial and a brute-force itertools count,
never reading tools/combo_engine.js. Run: python3 tools/gen_perm_vectors.py > tests/perm_vectors.json"""
import json, math, random, itertools, sys
sys.set_int_max_str_digits(0)
random.seed(20261128)
cases = []
def add(n, r):
    v = math.perm(n, r)
    cases.append([n, r, str(v), len(str(v)), str(math.comb(n, r)), str(n ** r), str(1 if r == 0 else (0 if n == 0 else math.comb(n + r - 1, r))), str(math.factorial(n))])
for n, r in [(10,3),(5,3),(11,2),(8,8),(10,0),(0,0),(1,0),(1,1),(2,1),(2,2),(10,10),(10,9),(26,4),(52,5),(100,10),(200,20),(1000,5),(5000,5000),(5000,1),(5000,2500),(26,26),(30,15),(7,3),(12,4),(9,5),(8,4),(6,6),(26,6)]: add(n, r)
for _ in range(60):
    n = random.randint(0, 300); add(n, random.randint(0, n))
for _ in range(10):
    n = random.randint(300, 5000); add(n, random.randint(0, min(n, 400)))
# brute force on small n
brute = []
for n in range(0, 7):
    for r in range(0, n + 1):
        brute.append([n, r, sum(1 for _ in itertools.permutations(range(n), r))])
brutec = [[n, r, sum(1 for _ in itertools.combinations(range(n), r))] for n in range(0, 9) for r in range(0, n + 1)]
err = [["-1","3"],["3","-1"],["5","6"],["3.5","2"],["2","1.5"],["abc","2"],["10","x"],["1/2","3"],["5001","1"],["999999999999","1"],["--3","2"],["1e3","2"]]
empty = [["",""],["","3"],["10",""]]
print(json.dumps({"cases": cases, "brute": brute, "brutec": brutec, "err": err, "empty": empty}))
