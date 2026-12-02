"""Independent reference vectors for tools/croot_engine.js (Root Calculator, Mode 06, Complex Root Calculator).
Every n-th root of a + b i is computed with Python's cmath (polar form, double precision) and a second route, De Moivre by repeated complex exponentiation of
the principal root times the n-th roots of unity, never with the JavaScript engine. Writes tests/croot_vectors.json. Run: python3 tools/gen_croot_vectors.py"""
import cmath, json, math, random
random.seed(20261201)
cases = []
base = [(0, 1), (1, 0), (-1, 0), (3, 4), (-9, 0), (-16, 0), (-27, 0), (1, 1), (-5, -12), (8, 0), (0, -8), (2.5, -1.5), (-0.125, 0), (100, 0), (1e-6, 0), (0, 0), (7, -24), (1000, 1000), (-3, 4), (0.5, 0.25)]
for a, b in base:
    for n in (1, 2, 3, 4, 5, 6, 8):
        cases.append((a, b, n))
for _ in range(60):
    a = random.randint(-50, 50); b = random.randint(-50, 50); n = random.choice([2, 3, 4, 5, 7, 9, 10, 12, 16, 20, 36, 50, 100])
    cases.append((a, b, n))
out = []
for a, b, n in cases:
    z = complex(a, b)
    if z == 0:
        roots = [[0.0, 0.0]]
    else:
        r, t = cmath.polar(z)
        w0 = cmath.rect(r ** (1.0 / n), t / n)
        roots = []
        for k in range(n):
            w = w0 * cmath.exp(2j * math.pi * k / n)
            roots.append([w.real, w.imag])
        # De Moivre self-check of this reference
        for w in roots:
            assert abs(complex(*w) ** n - z) <= 1e-6 * max(1, abs(z)), (a, b, n)
    out.append([repr(a), repr(b), n, roots])
json.dump(out, open('tests/croot_vectors.json', 'w'))
print(len(out), 'cases')
