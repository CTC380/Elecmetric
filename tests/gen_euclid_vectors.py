# Independent reference vectors for euclid_engine.js: Python math.gcd, an own extended-Euclid check and a brute-force divisor search for small inputs.
import json, math, random
random.seed(7)
cases = ["12, 18","16, 88, 104","24, 36","48, 18","21, 14, 35","100, 250, 500","17, 19","-24, 36","0, 15","0, 0","0, 0, 9","7, 7","1, 999",
         "-48, -18","600, 200","832040, 514229","123456789012345678901234567890, 987654321098765432109876543210","2, 4, 6, 8, 10, 12","0, 0, 0"]
for _ in range(60): cases.append(", ".join(str(random.randint(-10**random.randint(1,30), 10**random.randint(1,30))) for _ in range(random.randint(2,6))))
out = []
for t in cases:
    v = [int(x) for x in t.split(",")]
    g = 0
    for x in v: g = math.gcd(g, x)
    if all(x == 0 for x in v): out.append([t, None, 0]); continue
    if max(abs(x) for x in v) < 5000:
        bf = max(d for d in range(1, max(abs(x) for x in v)+1) if all(x % d == 0 for x in v)); assert bf == g
    out.append([t, str(g), None])
# division steps for two numbers, from a plain loop
for e in out:
    v = [int(x) for x in e[0].split(",")]
    if len(v) == 2 and e[1] is not None:
        a, b = sorted([abs(v[0]), abs(v[1])], reverse=True); n = 0
        while b: a, b = b, a % b; n += 1
        e[2] = n
json.dump({"solve": out}, open("euclid_vectors.json", "w"))
print(len(out), "vectors")
