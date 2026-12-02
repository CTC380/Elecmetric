# Independent reference vectors for tools/gcf_lcm_engine.js: Python math.gcd / math.lcm, plus a brute-force search for the smallest common multiple on small inputs.
import json, math, random
random.seed(5)
cases = ["12, 18","24, 36","600, 200","400, 5","11000, 110","60, 24","50, 60, 90","16, 88, 104","17, 19","-24, 36","0, 15","0, 0","0, 0, 9","7, 7","1, 999","-48, -18","2, 4, 6, 8, 10, 12","0, 0, 0","832040, 514229","123456789012345678901234567890, 987654321098765432109876543210"]
for _ in range(70): cases.append(", ".join(str(random.randint(-10**random.randint(1,25), 10**random.randint(1,25))) for _ in range(random.randint(2,6))))
out = []
for t in cases:
    v = [int(x) for x in t.split(",")]
    if all(x == 0 for x in v): out.append([t, None, None, None]); continue
    g = 0
    for x in v: g = math.gcd(g, x)
    l = 0 if any(x == 0 for x in v) else math.lcm(*[abs(x) for x in v])
    if l and max(abs(x) for x in v) < 400 and l < 10**7:
        bf = next(m for m in range(1, l + 1) if all(m % abs(x) == 0 for x in v)); assert bf == l
    out.append([t, str(g), str(l), " : ".join(str(x // g) for x in v)])
json.dump({"solve": out}, open("tests/gcf_lcm_vectors.json", "w"))
print(len(out), "vectors")
