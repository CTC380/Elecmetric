# Independent vectors for GST Mode 05 (multi-item invoice), Python Fraction/integers. Amounts in paise, half-up rounding.
import json, random
from fractions import Fraction
from math import floor
random.seed(20261129)
def hu(x): return floor(Fraction(x) + Fraction(1, 2))
RATES = ['0', '0.25', '1.5', '3', '5', '18', '40', '12.75', '7.5']
def ptxt(p): return '%d.%02d' % (p // 100, p % 100) if p >= 0 else '-%d.%02d' % ((-p) // 100, (-p) % 100)
def dec(x, places): return str(Fraction(x).limit_denominator(10**places) if False else x)
cases = []
for _ in range(700):
    nl = random.randint(1, 8); mode = random.choice(['excl', 'incl']); supply = random.choice(['intra', 'ut', 'inter']); ro = random.choice([True, False]); lines = []; exp = []
    for k in range(nl):
        qty = random.choice(['1', '2', '10', '2.5', '0.125', '3.333', '100', '47', '0.001'])
        price = random.choice(['450', '99.99', '1234.5678', '0.5', '12999', '7.1', '0.0001', '250.25'])
        rate = random.choice(RATES); dtype = random.choice(['pct', 'amt', 'pct']); gross = hu(Fraction(qty) * Fraction(price) * 100)
        dis = random.choice(['', '', '5', '12.5', '100', '0.0001']) if dtype == 'pct' else random.choice(['', '', '0.01', '10', '%d.%02d' % (gross // 100, gross % 100)])
        if dis == '': d = 0
        elif dtype == 'pct': d = hu(Fraction(gross) * Fraction(dis) / 100)
        else:
            d = int(round(Fraction(dis) * 100))
            if d > gross: dis = '0'; d = 0
        net = gross - d; R = Fraction(rate)
        if mode == 'excl': tax = net; g = hu(Fraction(net) * R / 100); tot = net + g
        else: tax = hu(Fraction(net) * 100 / (100 + R)); g = net - tax; tot = net
        lines.append({'desc': 'Item %d' % (k + 1), 'hsn': random.choice(['', '9405', '85444900', '99']), 'qty': qty, 'price': price, 'disc': dis, 'discType': dtype, 'rate': rate}); exp.append([gross, d, tax, g, tot])
    groups = {}
    for ln, e in zip(lines, exp):
        key = int(round(Fraction(ln['rate']) * 10**4)); groups.setdefault(key, [0, 0]); groups[key][0] += e[2]; groups[key][1] += e[3]
    glist = []; hsum = [0, 0]
    for key in sorted(groups):
        t, g = groups[key]; hv = [g] if supply == 'inter' else [g // 2, g - g // 2]
        for j, v in enumerate(hv): hsum[j] += v
        glist.append([key, t, g, hv])
    tt = sum(e[4] for e in exp); pay = hu(Fraction(tt, 100)) * 100 if ro else tt
    cases.append({'in': {'lines': lines, 'mode': mode, 'supply': supply, 'roundOff': ro}, 'lines': exp, 'groups': glist, 'heads': hsum[:1] if supply == 'inter' else hsum,
                  'tot': [sum(e[0] for e in exp), sum(e[1] for e in exp), sum(e[2] for e in exp), sum(e[3] for e in exp), tt, pay - tt, pay]})
json.dump(cases, open('gst_invoice_vectors.json', 'w')); print(len(cases))
