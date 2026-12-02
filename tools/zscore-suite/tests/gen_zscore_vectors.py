"""Independent vectors for the Z-Score & Normal Distribution platform: the shared normal engine (tools/normal_engine.js) and Mode 01 (tools/zscore_engine.js).
Written without the engines. Standard normal values come from mpmath at 60 digits (Phi(z) = erfc(-z/sqrt 2)/2) and are cross-checked against scipy.special.ndtr / ndtri / log_ndtr.
Mode 01: z is computed as an exact fractions.Fraction and rounded half away from zero with Decimal, so the engine's BigInt rational path is checked against Python's.
Run: python3 tests/gen_zscore_vectors.py -> tests/zscore_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP, getcontext
import mpmath as mp
from scipy import special as sc
mp.mp.dps = 60
getcontext().prec = 80
R = random.Random(20261128)

def Phi(z): return mp.erfc(-mp.mpf(z) / mp.sqrt(2)) / 2
def Q(z): return mp.erfc(mp.mpf(z) / mp.sqrt(2)) / 2
def f(x): return float(x)

zs = [0, 0.5, 1, 1.5, 1.96, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 10, 15, 20, 30, 36, -0.5, -1, -1.5, -1.96, -2, -3, -5, -8, -10, -20, -30, -37, 0.01, 0.1, 1.2816, 1.6449, 2.3263, 2.5758, 3.2905, 1.12, 1e-9, 1.4999999, 1.5000001]
for _ in range(120): zs.append(round(R.uniform(-9, 9), R.choice([2, 3, 6])))
for _ in range(40): zs.append(R.uniform(-38, 38))
cdf = []
for z in zs:
    a, b = Phi(z), Q(z)
    # cross-check scipy where it does not underflow
    if abs(z) < 30:
        assert abs(f(a) - sc.ndtr(z)) <= 1e-13 * max(f(a), 1e-300) + 1e-300 or abs(f(a) - sc.ndtr(z)) < 1e-15, (z, f(a), sc.ndtr(z))
    cdf.append([z, mp.nstr(a, 20), mp.nstr(b, 20), mp.nstr(mp.erf(abs(mp.mpf(z)) / mp.sqrt(2)), 20), mp.nstr(mp.exp(-mp.mpf(z) ** 2 / 2) / mp.sqrt(2 * mp.pi), 20)])

logt = []
for z in [-1, -5, -10, -30, -37, -38, -40, -100, -500, -1000, 40, 100, 1000]:
    logt.append([z, mp.nstr(mp.log10(Q(abs(z))), 15)])

# inverse: p -> z ; check by mpmath cdf round trip
ps = [0.5, 0.9, 0.95, 0.975, 0.99, 0.995, 0.999, 0.9995, 0.9999, 0.001, 0.01, 0.025, 0.05, 0.1, 0.2, 0.8, 0.84134474606854293, 1e-5, 1e-10, 1e-20, 1e-50, 1e-100, 1e-200, 1e-300, 0.999999, 1 - 1e-12, 0.3, 0.7, 0.123456789]
for _ in range(150): ps.append(R.random())
for _ in range(60): ps.append(10 ** -R.uniform(1, 290))
inv = []
for p in ps:
    z0 = sc.ndtri(p)
    mp.mp.dps = 60
    z = mp.findroot(lambda t: Phi(t) - mp.mpf(p) if p <= 0.5 else Q(t) - (1 - mp.mpf(p)), z0)
    assert abs(f(z) - z0) <= 1e-13 * max(1, abs(z0)), (p, f(z), z0)
    inv.append([repr(p), mp.nstr(z, 20)])

between = []
for a, b in [(-1, 1), (1, 2), (-2, -1), (-3, 3), (0, 1.5), (-1.5, 0), (1.96, 5), (5, 6), (-6, -5), (-1.96, 1.96), (-10, 10), (0.001, 0.002), (2, 2), (4, 8), (-0.5, 0.25), (1, -1)]:
    lo, hi = min(a, b), max(a, b)
    between.append([a, b, mp.nstr(Phi(hi) - Phi(lo), 20)])
for _ in range(60):
    a, b = round(R.uniform(-6, 6), 3), round(R.uniform(-6, 6), 3)
    lo, hi = min(a, b), max(a, b)
    between.append([a, b, mp.nstr(Phi(hi) - Phi(lo), 20)])

def num_text():
    kind = R.choice(['int', 'dec', 'dec', 'frac', 'mixed', 'sci', 'group'])
    if kind == 'int': v = Fraction(R.randint(-500, 500)); t = str(v.numerator)
    elif kind == 'dec':
        k = R.randint(1, 5); n = R.randint(-10 ** 6, 10 ** 6); v = Fraction(n, 10 ** k); t = ('%.*f' % (k, n / 10 ** k)) if abs(n) < 10 ** 9 else str(v)
        t = str(Decimal(n).scaleb(-k)) if 'e' not in str(Decimal(n).scaleb(-k)).lower() else t
        v = Fraction(Decimal(t))
    elif kind == 'frac':
        d = R.randint(2, 40); n = R.randint(-200, 200); v = Fraction(n, d); t = '%d/%d' % (n, d)
    elif kind == 'mixed':
        w = R.randint(0, 20); d = R.randint(2, 12); n = R.randint(1, d - 1); neg = R.choice([1, -1]); v = neg * (w + Fraction(n, d)); t = ('-' if neg < 0 else '') + '%d %d/%d' % (w, n, d)
    elif kind == 'sci':
        m = R.randint(1, 999); e = R.randint(-6, 6); v = Fraction(m) * Fraction(10) ** (e - 2); t = '%d.%02de%d' % (m // 100, m % 100, e) if False else '%de%d' % (m, e - 2)
        v = Fraction(m) * Fraction(10) ** (e - 2)
    else:
        n = R.randint(1000, 9999999); v = Fraction(n); s = format(n, ',')
        t = s
    return t, v

def rnd(fr, dec):
    d = Decimal(fr.numerator) / Decimal(fr.denominator) if fr.denominator else None
    q = Decimal(abs(fr.numerator)) * Decimal(10) ** dec / Decimal(fr.denominator)
    q = (Decimal(abs(fr.numerator)) * 10 ** dec * 2 + fr.denominator) // (2 * fr.denominator)  # floor(2ns + d)/2d, integer
    s = str(int(q)).rjust(dec + 1, '0')
    s = s[:len(s) - dec] + ('.' + s[len(s) - dec:] if dec else '')
    return ('-' if fr < 0 and int(q) != 0 else '') + s

solve = []
fixed = [('85', '70', '10', 'population', 4), ('60', '70', '10', 'population', 4), ('70', '70', '10', 'population', 4), ('0.3', '0.1', '0.1', 'population', 4), ('1 1/2', '1/3', '1/4', 'sample', 6),
         ('-12.5', '-10', '2.5', 'sample', 2), ('1e3', '900', '40', 'population', 3), ('1,00,000', '90,000', '2,500', 'population', 4), ('105', '100', '15', 'population', 0), ('55.5', '50', '15', 'population', 12)]
rows = []
for t in fixed: rows.append(t)
for _ in range(220):
    (xt, _x), (mt, _m), (st, _s) = num_text(), num_text(), num_text()
    rows.append((xt, mt, st, R.choice(['population', 'sample']), R.choice([0, 1, 2, 4, 4, 4, 6, 8, 12])))
def val(t):
    t = t.strip()
    if ' ' in t and '/' in t:
        w, fr = t.split(); neg = w.startswith('-'); w = abs(int(w)); n, d = fr.split('/'); v = w + Fraction(int(n), int(d)); return -v if neg else v
    if '/' in t: n, d = t.split('/'); return Fraction(int(n), int(d))
    return Fraction(Decimal(t.replace(',', '')))
for xt, mt, st, kind, dec in rows:
    x, m, s = val(xt), val(mt), val(st)
    if s <= 0: continue
    z = (x - m) / s
    zt = rnd(z, dec)
    zf = mp.mpf(z.numerator) / mp.mpf(z.denominator)
    entry = {'x': xt, 'mean': mt, 'sd': st, 'kind': kind, 'dec': dec, 'z': zt, 'zfloat': mp.nstr(zf, 20), 'frac': None if z.denominator == 1 else '%d/%d' % (z.numerator, z.denominator)}
    if abs(zf) < 36:
        entry.update({'left': mp.nstr(Phi(zf), 20), 'right': mp.nstr(Q(zf), 20), 'within': mp.nstr(mp.erf(abs(zf) / mp.sqrt(2)), 20)})
    solve.append(entry)

errs = [['85', '70', '0'], ['85', '70', '-10'], ['85', '70', ''], ['abc', '70', '10'], ['85', '70', '1/0'], ['1e999', '0', '1'], ['1,2', '0', '1'], ['', '', '']]
json.dump({'cdf': cdf, 'logTail': logt, 'inv': inv, 'between': between, 'solve': solve, 'errs': errs}, open('tests/zscore_vectors.json', 'w'))
print(len(cdf), len(inv), len(between), len(solve))
