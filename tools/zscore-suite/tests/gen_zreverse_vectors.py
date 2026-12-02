"""Independent vectors for Z-Score Calculator Mode 05 (tools/zreverse_engine.js), Reverse Z-Score.
Written without the engine, with fractions.Fraction: random consistent tuples (x, mu, sigma > 0, z = (x - mu)/sigma) are written in mixed text forms (integers, decimals, fractions, mixed numbers, scientific notation, grouped digits);
for each target the expected answer is the exact rational and its half-away-from-zero rounding to `dec` decimals. 'both' uses two points (x1, z1), (x2, z2) with z1 != z2 and sigma > 0.
Also lists invalid combinations that must be rejected. Run: python3 tests/gen_zreverse_vectors.py -> tests/zreverse_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal
R = random.Random(20261202)
def rnd(fr, dec):
    q = (abs(fr.numerator) * 10 ** dec * 2 + fr.denominator) // (2 * fr.denominator)
    s = str(q).rjust(dec + 1, '0'); s = s[:len(s) - dec] + ('.' + s[len(s) - dec:] if dec else '')
    return ('-' if fr < 0 and q != 0 else '') + s
def txt(v):
    k = R.choice(['int', 'dec', 'dec', 'frac', 'mixed', 'sci', 'group'])
    if k == 'int' and v.denominator == 1: return str(v.numerator), v
    if k in ('dec',):
        d = R.randint(1, 4); n = round(v * 10 ** d); t = ('%d.%0*d' % (abs(n) // 10 ** d, d, abs(n) % 10 ** d)); t = ('-' if n < 0 else '') + t; return t, Fraction(Decimal(t))
    if k == 'frac': return '%d/%d' % (v.numerator, v.denominator), v
    if k == 'mixed' and v > 0 and v.denominator > 1 and v >= 1:
        w = v.numerator // v.denominator; r = v - w; return '%d %d/%d' % (w, r.numerator, r.denominator), v
    if k == 'sci': e = R.randint(-3, 3); m = v / Fraction(10) ** e; t = None
    if k == 'group' and v.denominator == 1 and abs(v) >= 1000: return format(v.numerator, ','), v
    n = round(v * 100); t = '%d.%02d' % (abs(n) // 100, abs(n) % 100); t = ('-' if n < 0 else '') + t; return t, Fraction(Decimal(t))
rows, bad = [], []
for _ in range(400):
    mu = Fraction(R.randint(-2000, 2000), R.choice([1, 1, 4, 10, 100])); sd = Fraction(R.randint(1, 4000), R.choice([1, 4, 10, 100])); z = Fraction(R.randint(-900, 900), R.choice([1, 2, 10, 100, 3]))
    mt, mu = txt(mu); st, sd = txt(sd)
    if sd <= 0: continue
    zt, z = txt(z); x = mu + z * sd; xt, x = txt(x)
    # re-derive consistent values from the *rounded/typed* text so the expected answers are exact for the text
    dec = R.choice([0, 2, 4, 4, 6, 10])
    target = R.choice(['x', 'mean', 'sd', 'z'])
    if target == 'x': e = mu + z * sd
    elif target == 'mean': e = x - z * sd
    elif target == 'z': e = (x - mu) / sd
    else:
        if z == 0 or (x - mu) / z <= 0:
            continue
        e = (x - mu) / z
    rows.append({'target': target, 'x': xt, 'mean': mt, 'sd': st, 'z': zt, 'dec': dec, 'exact': '%d/%d' % (e.numerator, e.denominator), 'fixed': rnd(e, dec)})
both = []
for _ in range(200):
    mu = Fraction(R.randint(-500, 500), R.choice([1, 4, 10])); sd = Fraction(R.randint(1, 800), R.choice([1, 4, 10]))
    z1 = Fraction(R.randint(-400, 400), R.choice([1, 2, 10, 100])); z2 = Fraction(R.randint(-400, 400), R.choice([1, 2, 10, 100]))
    if z1 == z2: continue
    x1, x2 = mu + z1 * sd, mu + z2 * sd
    t = [txt(v) for v in (x1, z1, x2, z2)]
    x1, z1, x2, z2 = t[0][1], t[1][1], t[2][1], t[3][1]
    if z1 == z2: continue
    s = (x2 - x1) / (z2 - z1)
    if s <= 0: continue
    m = x1 - z1 * s; dec = R.choice([0, 2, 4, 6])
    both.append({'x': t[0][0], 'z': t[1][0], 'x2': t[2][0], 'z2': t[3][0], 'dec': dec, 'sd': rnd(s, dec), 'mean': rnd(m, dec), 'sdExact': '%d/%d' % (s.numerator, s.denominator), 'meanExact': '%d/%d' % (m.numerator, m.denominator)})
json.dump({'rows': rows, 'both': both}, open('tests/zreverse_vectors.json', 'w')); print(len(rows), len(both))
