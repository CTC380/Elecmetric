#!/usr/bin/env python3
"""Independent reference values for tools/ratio_eng_engine.js (Ratio Calculator, Mode 05). Run: python3 tests/gen_ratio_eng_vectors.py
Ratios use fractions.Fraction; electrical values use plain float formulas written separately from the engine (different route where one exists:
the current divider is solved by nodal conductance, the gear train by tooth-count products, efficiency in dB by math.log10)."""
import json, math, random
from fractions import Fraction
random.seed(5055)
def simp(a, b):
    f = Fraction(a) / Fraction(b); return f"{f.numerator} : {f.denominator}"
def dec_text(x):  # integers as ints, others as short decimals the engine can parse exactly
    return str(x)
cases = {"ct": [], "pt": [], "turns": [], "vdiv": [], "idiv": [], "power": [], "impedance": [], "gear": [], "scale": []}
def pick(lo, hi, n=2): return round(random.uniform(lo, hi), n)
for _ in range(80):
    ip, is_ = random.choice([5, 10, 25, 50, 75, 100, 150, 200, 300, 400, 600, 800, 1000, 1200, 2000, 3000]), random.choice([1, 5])
    m = pick(1, 3000, 1); k = ip / is_
    cases["ct"].append({"in": {"ip": str(ip), "is": str(is_), "side": "primary", "meas": str(m)}, "ratio": simp(ip, is_), "k": k, "out": m / k})
    cases["ct"].append({"in": {"ip": str(ip), "is": str(is_), "side": "secondary", "meas": str(round(m / 100, 3))}, "ratio": simp(ip, is_), "k": k, "out": round(m / 100, 3) * k})
for _ in range(60):
    vp, vs = random.choice([415, 3300, 6600, 11000, 22000, 33000, 66000, 132000, 220000]), random.choice([100, 110, 115, 120])
    m = pick(1, 250000, 0); k = vp / vs
    cases["pt"].append({"in": {"vp": str(vp), "vs": str(vs), "side": "primary", "meas": str(m)}, "ratio": simp(vp, vs), "k": k, "out": m / k})
for _ in range(60):
    np_, ns = random.randint(1, 5000), random.randint(1, 5000); vin = pick(1, 40000, 1); iin = pick(0.1, 500, 2)
    cases["turns"].append({"in": {"basis": "turns", "p": str(np_), "s": str(ns), "vin": str(vin), "iin": str(iin)}, "ratio": simp(np_, ns), "a": np_ / ns, "vs": vin / (np_ / ns), "is": iin * (np_ / ns)})
for _ in range(80):
    v, r1, r2 = pick(1, 500, 1), random.choice([100, 220, 470, 1000, 2200, 4700, 10000, 47000, 100000]), random.choice([100, 330, 680, 1000, 3300, 4700, 10000, 22000, 100000])
    rl = random.choice([None, 1000, 4700, 10000, 100000])
    c = {"in": {"vin": str(v), "r1": str(r1), "r2": str(r2), "rl": "" if rl is None else str(rl)}, "ratio": simp(r1, r2), "vout": v * r2 / (r1 + r2), "i": v / (r1 + r2)}
    if rl is not None:
        lower = 1 / (1 / r2 + 1 / rl); c["voutL"] = v * lower / (r1 + lower)
    cases["vdiv"].append(c)
for _ in range(80):
    n = random.randint(2, 6); R = [random.choice([1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 100]) for _ in range(n)]; it = pick(0.5, 200, 2)
    # nodal: common voltage across the group, then each branch current
    Req = 1 / sum(Fraction(1, r) for r in R); Req = float(Req); V = it * Req
    g = [Fraction(1, r) for r in R]; L = 1
    for x in g: L = L * x.denominator // math.gcd(L, x.denominator)
    w = [int(x * L) for x in g]; gg = 0
    for x in w: gg = math.gcd(gg, x)
    cases["idiv"].append({"in": {"it": str(it), "r": ", ".join(map(str, R))}, "ratio": " : ".join(str(x // gg) for x in w), "i": [V / r for r in R], "req": Req})
for _ in range(60):
    pin = pick(1, 5000, 1); pout = round(pin * random.uniform(0.2, 1.0), 2) if random.random() < 0.8 else round(pin * random.uniform(1.1, 200), 2)
    cases["power"].append({"in": {"pin": str(pin), "pout": str(pout)}, "ratio": simp(Fraction(str(pout)), Fraction(str(pin))), "eta": pout / pin * 100, "db": 10 * math.log10(pout / pin)})
for _ in range(60):
    z1, z2 = random.choice([8, 16, 50, 75, 100, 300, 600, 625, 1000, 4000]), random.choice([8, 16, 50, 75, 100, 300, 600, 8000])
    gam = (z2 - z1) / (z2 + z1)
    cases["impedance"].append({"in": {"z1": str(z1), "z2": str(z2), "a": ""}, "ratio": simp(z1, z2), "match": math.sqrt(z1 / z2), "gamma": gam, "vswr": (1 + abs(gam)) / (1 - abs(gam))})
for _ in range(80):
    t1, t2 = random.randint(8, 80), random.randint(8, 120); two = random.random() < 0.5; t3, t4 = (random.randint(8, 80), random.randint(8, 120)) if two else (None, None)
    rpm, tq, eff = pick(100, 3000, 0), pick(1, 100, 1), random.choice([90, 95, 96, 98, 100])
    ratio = Fraction(t2, t1) * (Fraction(t4, t3) if two else 1)
    cases["gear"].append({"in": {"t1": str(t1), "t2": str(t2), "t3": "" if not two else str(t3), "t4": "" if not two else str(t4), "rpm": str(rpm), "tq": str(tq), "eff": str(eff)},
                           "ratio": f"{ratio.numerator} : {ratio.denominator}", "r": float(ratio), "speed": rpm / float(ratio), "torque": tq * float(ratio) * eff / 100})
for _ in range(60):
    a, b = random.choice([(1, 5), (1, 10), (1, 20), (1, 50), (1, 100), (1, 200), (1, 500), (2, 1), (5, 1), (1, 25)]), None
    ln = pick(1, 5000, 1); d = random.choice(["real", "drawing"])
    k = a[1] / a[0]
    cases["scale"].append({"in": {"scale": f"{a[0]}:{a[1]}", "dir": d, "len": str(ln)}, "ratio": simp(a[0], a[1]), "k": k, "res": ln * k if d == "real" else ln / k, "area": k * k, "vol": k ** 3})
json.dump(cases, open("tests/ratio_eng_vectors.json", "w"), separators=(",", ":"))
print({k: len(v) for k, v in cases.items()})
