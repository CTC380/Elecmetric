# Independent vectors for GST Mode 03 (tax-head split), Python Fraction. Total GST as Modes 01/02 (half-up paise); CGST = floor(GST/2), SGST/UTGST = GST - CGST; IGST = GST.
import json, random
from fractions import Fraction
from math import floor
random.seed(20261127)
rates = ['0', '0.25', '1.5', '3', '5', '18', '40', '7.5', '12.75', '99.9999', '100']
rows = []
for _ in range(1500):
    ip = random.choice([0, random.randint(0, 999), random.randint(0, 99999999), random.randint(0, 10**12)])
    fp = random.choice(['', '.5', '.99', '.05', '.%02d' % random.randint(0, 99)])
    a = str(ip) + fp; r = random.choice(rates); kind = random.choice(['add', 'incl']); supply = random.choice(['intra', 'ut', 'inter'])
    A = Fraction(a) * 100
    if kind == 'add': g = floor(A * Fraction(r) / 100 + Fraction(1, 2)); tax = int(A)
    else: tax = floor(A * 100 / (100 + Fraction(r)) + Fraction(1, 2)); g = int(A) - tax
    heads = [g] if supply == 'inter' else [g // 2, g - g // 2]
    rows.append([a, r, kind, supply, tax, g, heads])
json.dump(rows, open('gst_split_vectors.json', 'w')); print(len(rows))
