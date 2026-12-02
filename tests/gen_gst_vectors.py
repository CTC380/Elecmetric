# Independent vectors for GST Mode 01 (Python Fraction, not the JS engine). Half-up rounding to paise.
import json, random
from fractions import Fraction
from math import floor
random.seed(20261125)
def case(a, r):
    A, R = Fraction(a), Fraction(r)
    g = A * R / 100
    gp = floor(g * 100 + Fraction(1, 2))          # paise, half-up
    return [a, r, gp, floor(A * 100) + gp, (g * 100).denominator == 1]
rates = ['0', '0.25', '1.5', '3', '5', '18', '40', '7.5', '12.75', '99.9999', '100']
rows = []
for _ in range(1500):
    ip = random.choice([0, random.randint(0, 999), random.randint(0, 99999999), random.randint(0, 10**12)])
    fp = random.choice(['', '.5', '.99', '.05', '.%02d' % random.randint(0, 99)])
    a = str(ip) + fp
    if a in ('', '.'): continue
    rows.append(case(a, random.choice(rates)))
json.dump(rows, open('gst_vectors.json', 'w'))
print(len(rows))
