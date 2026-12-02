"""Independent vectors for Mode 03 (with repetition): Python n ** r, math.comb(n + r - 1, r) and itertools.product / combinations_with_replacement brute force.
Run: python3 tools/gen_rep_vectors.py > tests/rep_vectors.json"""
import json, math, random, itertools, sys
sys.set_int_max_str_digits(0)
random.seed(20261129)
def row(n, r):
    c = 1 if r == 0 else (0 if n == 0 else math.comb(n + r - 1, r))
    return [n, r, str(n ** r), str(c)]
cases = [row(n, r) for n, r in [(5,3),(10,3),(0,0),(0,3),(3,0),(1,0),(1,7),(2,8),(2,32),(26,4),(10,4),(100,20),(5000,5000),(5000,1),(1,5000),(2,5000),(7,12),(4,10),(6,2),(3,5)]]
cases += [row(random.randint(0, 200), random.randint(0, 200)) for _ in range(60)]
cases += [row(random.randint(200, 5000), random.randint(0, 60)) for _ in range(10)]
brute = [[n, r, sum(1 for _ in itertools.product(range(n), repeat=r)), sum(1 for _ in itertools.combinations_with_replacement(range(n), r))] for n in range(0, 7) for r in range(0, 6)]
err = [["-1","3"],["3","-1"],["3.5","2"],["2","1.5"],["abc","2"],["x","1"],["5001","1"],["3","5001"],["1/2","3"],["--3","2"]]
empty = [["",""],["","3"],["5",""]]
print(json.dumps({"cases": cases, "brute": brute, "err": err, "empty": empty}))
