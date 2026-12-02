# Independent vectors for GST Mode 02 (remove GST), Python Fraction. Taxable = G*100/(100+R) rounded half-up to paise; GST = G - taxable.
import json, random
from fractions import Fraction
from math import floor
random.seed(20261126)
rates = ['0', '0.25', '1.5', '3', '5', '18', '40', '7.5', '12.75', '99.9999', '100']
rows = []
for _ in range(1500):
    ip = random.choice([0, random.randint(0, 999), random.randint(0, 99999999), random.randint(0, 10**12)])
    fp = random.choice(['', '.5', '.99', '.05', '.%02d' % random.randint(0, 99)])
    a = str(ip) + fp; r = random.choice(rates)
    G = Fraction(a) * 100
    t = G * 100 / (100 + Fraction(r))
    tp = floor(t + Fraction(1, 2))
    rows.append([a, r, tp, int(G) - tp, t.denominator == 1])
json.dump(rows, open('gst_incl_vectors.json', 'w')); print(len(rows))
