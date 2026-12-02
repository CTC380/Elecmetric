"""Independent vectors for Mode 06 (permutations of a multiset: repeated letters). Small words are counted by brute force (distinct itertools.permutations, and distinct r-length
sequences from the multiset); larger ones use Python math.factorial. Never reads tools/combo_engine.js. Run: python3 tools/gen_multi_vectors.py > tests/multi_vectors.json"""
import json, math, random, itertools, hashlib, sys
from collections import Counter
sys.set_int_max_str_digits(0)
random.seed(20261203)
def multinom(counts):
    n = sum(counts); d = 1
    for c in counts: d *= math.factorial(c)
    return math.factorial(n) // d
words = ["MISSISSIPPI", "BANANA", "LETTER", "APPLE", "ENGINEERING", "AAB", "AB", "A", "AAAA", "ABCD", "COMMITTEE", "SUCCESS", "BOOKKEEPER", "STATISTICS", "ELEVEN", "TOMATO", "RADAR", "ABCABC", "AABBCC", "PEPPER"]
brute = []
for w in words:
    c = Counter(w); n = len(w)
    val = len(set(itertools.permutations(w))) if n <= 9 else None
    f = multinom(list(c.values()))
    rl = {}
    if n <= 7:
        for r in range(0, n + 1): rl[str(r)] = len(set(itertools.permutations(w, r)))
    brute.append([w, val if val is not None else f, f, rl, len(c)])
counts = [[[4, 4, 2, 1]], [[1, 1, 1, 1]], [[5]], [[3, 2, 1]], [[2, 2, 2, 2]], [[10, 10, 10]], [[100, 50, 25, 25]], [[1] * 20], [[2000, 1500, 1000, 500]], [[1, 2, 3, 4, 5, 6, 7, 8, 9]], [[300] * 16]]
ccases = []
for (c,) in counts:
    n = sum(c); ccases.append([c, n, str(multinom(c)), hashlib.sha256(str(multinom(c)).encode()).hexdigest()])
for _ in range(40):
    k = random.randint(1, 8); c = [random.randint(1, 12) for _ in range(k)]
    ccases.append([c, sum(c), str(multinom(c)), hashlib.sha256(str(multinom(c)).encode()).hexdigest()])
# r-length: brute force on random small multisets, compared with the engine's group-by-group method
rcases = []
for _ in range(25):
    k = random.randint(1, 4); c = [random.randint(1, 3) for _ in range(k)]; items = [i for i, m in enumerate(c) for _ in range(m)]
    for r in range(0, len(items) + 1): rcases.append([c, r, len(set(itertools.permutations(items, r)))])
text = [["Hello World", False, False, str(multinom(list(Counter("HELLOWORLD").values()))), 10], ["Hello World", False, True, str(multinom(list(Counter("HELLO WORLD").values()))), 11],
        ["mississippi", True, False, str(multinom(list(Counter("mississippi").values()))), 11], ["Aa", False, False, "1", 2], ["Aa", True, False, "2", 2], ["a b  c", False, False, "6", 3], ["a b  c", False, True, str(multinom(list(Counter("A B  C").values()))), 6], ["Straße", False, False, str(multinom(list(Counter("STRAßE").values()))), 6]]
err = [["", "word", ""], ["!!!", "word", ""], ["ABC", "word", "4"], ["ABC", "word", "-1"], ["ABC", "word", "x"], ["3,x", "counts", ""], ["0,0", "counts", ""], ["-2,3", "counts", ""], ["2.5,3", "counts", ""], ["5001", "counts", ""], ["3000,3000", "counts", ""]]
print(json.dumps({"brute": brute, "ccases": ccases, "rcases": rcases, "text": text, "err": err}))
