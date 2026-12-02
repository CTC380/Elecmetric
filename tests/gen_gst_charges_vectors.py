# Independent vectors for GST Mode 06 (discount and additional charges), Python Fraction/integers. Amounts in paise, half-up rounding.
import json, random
from fractions import Fraction
from math import floor
random.seed(20261130)
def hu(x): return floor(Fraction(x) + Fraction(1, 2))
RATES = ['0', '0.25', '1.5', '3', '5', '18', '40', '12.75']
def p(x): return int(round(Fraction(x) * 100))
cases = []
for _ in range(900):
    val = random.choice(['100', '999.99', '50000', '1234567.89', '0.01', '75250.5', '10000'])
    rate = random.choice(RATES); dt = random.choice(['pct', 'amt']); V = p(val)
    if dt == 'pct': dis = random.choice(['', '5', '12.5', '100', '0.0001', '33.3333']); D = hu(Fraction(V) * Fraction(dis) / 100) if dis else 0
    else:
        dis = random.choice(['', '0.01', '250', val]); D = p(dis) if dis else 0
        if D > V: dis = ''; D = 0
    treat = random.choice(['before', 'after']); supply = random.choice(['intra', 'ut', 'inter']); ro = random.choice([True, False])
    Tg = V - D if treat == 'before' else V; Gg = hu(Fraction(Tg) * Fraction(rate) / 100)
    comps = [[V, Tg, Gg, int(Fraction(rate) * 10**4)]]; charges = []; ctax = cnon = 0
    for k in range(random.randint(0, 5)):
        amt = random.choice(['0.01', '1500', '500.5', '99.99', '25000']); tx = random.choice([True, True, False]); crate = random.choice(['same', 'same'] + RATES)
        A = p(amt); charges.append({'label': random.choice(['Freight', 'Packing', 'Handling', '']), 'amount': amt, 'taxable': tx, 'rate': crate})
        if tx:
            R = Fraction(rate) if crate == 'same' else Fraction(crate); g = hu(Fraction(A) * R / 100); comps.append([A, A, g, int(R * 10**4)]); ctax += A
        else: comps.append([A, 0, 0, None]); cnon += A
    taxable = Tg + ctax; gst = sum(c[2] for c in comps); invoice = taxable + gst + cnon; dafter = D if treat == 'after' else 0; total = invoice - dafter
    pay = hu(Fraction(total, 100)) * 100 if ro else total
    groups = {}
    for c in comps:
        if c[3] is None: continue
        g = groups.setdefault(c[3], [0, 0]); g[0] += c[1]; g[1] += c[2]
    gl = []; hsum = [0, 0]
    for key in sorted(groups):
        t, g = groups[key]; hv = [g] if supply == 'inter' else [g // 2, g - g // 2]
        for j, x in enumerate(hv): hsum[j] += x
        gl.append([key, t, g, hv])
    cases.append({'in': {'value': val, 'rate': rate, 'disc': dis, 'discType': dt, 'treat': treat, 'supply': supply, 'roundOff': ro, 'charges': charges}, 'comps': comps, 'groups': gl, 'heads': hsum[:1] if supply == 'inter' else hsum, 'tot': [V, D, taxable, gst, cnon, invoice, dafter, total, pay - total, pay]})
json.dump(cases, open('gst_charges_vectors.json', 'w')); print(len(cases))
