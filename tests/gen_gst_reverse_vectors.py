# Independent vectors for GST Mode 04 (reverse GST), Python Fraction/integers. Amounts in paise; half-up rounding.
import json, random
from fractions import Fraction
from math import floor
random.seed(20261128)
PRE = ['0', '0.25', '1.5', '3', '5', '18', '40']
def hu(x): return floor(Fraction(x) + Fraction(1, 2))
def pct6(g, t):
    v = hu(Fraction(g * 100, t) * 10**6); s = str(v).rjust(7, '0'); i, f = s[:-6], s[-6:].rstrip('0')
    exact = (g * 100 * 10**6) % t == 0
    return (i + ('.' + f if f else '')), exact
def grp(i):  # not needed: rates here stay below 1000 except edge; handled by comparing digits only
    return i
rows = []
def pr(p): return int(round(Fraction(p) * 10**4))
for _ in range(1200):
    T = random.choice([random.randint(1, 999), random.randint(1, 10**7), random.randint(1, 10**12)])
    rate = random.choice(PRE + ['7.5', '12.75', '0.1234'])
    G = hu(Fraction(T) * Fraction(rate) / 100)
    kind = random.choice(['tax_gst', 'incl_gst', 'tax_incl'])
    if kind == 'tax_gst': a, b = T, G
    elif kind == 'incl_gst': a, b = T + G, G
    else: a, b = T, T + G
    rt, ex = pct6(G, T)
    matches = [p for p in PRE if hu(Fraction(T) * Fraction(p) / 100) == G]
    rows.append([kind, '%d.%02d' % (a // 100, a % 100), '%d.%02d' % (b // 100, b % 100), T, G, T + G, rt, ex, matches])
rr = []
for _ in range(1000):
    G = random.choice([random.randint(1, 999), random.randint(1, 10**7), random.randint(1, 10**11)])
    rate = random.choice(PRE[1:] + ['7.5', '12.75', '99.9999', '100', '0.0001'])
    R = pr(rate); T = hu(Fraction(G * 10**6, R))
    lo = -(-((2 * G - 1) * 10**6) // (2 * R)); hi = -(-((2 * G + 1) * 10**6) // (2 * R)) - 1
    rr.append(['%d.%02d' % (G // 100, G % 100), rate, T, G, T + G, lo, hi])
json.dump({'pair': rows, 'gstrate': rr, 'presets': PRE}, open('gst_reverse_vectors.json', 'w')); print(len(rows), len(rr))
