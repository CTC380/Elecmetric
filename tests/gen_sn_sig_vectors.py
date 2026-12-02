#!/usr/bin/env python3
"""Independent reference vectors for the Scientific Notation Calculator, Mode 04 (tools/sn_sig_engine.js).
Written from the definitions of the rounding methods and of significant figures, without reading the engine.
Rounding: every expected value is computed two ways that must agree:
  route A: decimal.Decimal.quantize with the matching rounding constant (ROUND_HALF_UP is half away from zero, ROUND_HALF_DOWN half toward zero, ROUND_HALF_EVEN, ROUND_DOWN truncate,
           ROUND_UP away from zero, ROUND_CEILING, ROUND_FLOOR; half toward +infinity is ROUND_HALF_UP for positive and ROUND_HALF_DOWN for negative numbers);
  route B: fractions.Fraction (q = x / 10^cut, then floor and ceil written out for each method).
The cut is the unit of the last kept digit: first-digit exponent - n + 1 for n significant figures, -n for n decimal places. After a carry in significant-figure mode the result is
renormalised to n digits (9.995 to 3 figures is 10.0). Expected texts: the rounded decimal with the digit count preserved, and its scientific notation.
Significant figures as typed: independent rules (leading zeros never; captive zeros always; trailing zeros after a decimal point always; trailing zeros of a whole number written without a
point ambiguous: not counted by default, counted by the 'yes' setting).
Run: python3 tests/gen_sn_sig_vectors.py   (writes tests/sn_sig_vectors.json)"""
import json, random, math, re
from decimal import Decimal, Context, localcontext, ROUND_HALF_UP, ROUND_HALF_DOWN, ROUND_HALF_EVEN, ROUND_DOWN, ROUND_UP, ROUND_CEILING, ROUND_FLOOR
from fractions import Fraction

random.seed(20261129)
CTX = Context(prec=3000, Emax=999999, Emin=-999999)
METHODS = ['half-away', 'half-up', 'half-down', 'half-even', 'trunc', 'ceil', 'floor', 'away']
DMODE = {'half-away': ROUND_HALF_UP, 'half-down': ROUND_HALF_DOWN, 'half-even': ROUND_HALF_EVEN, 'trunc': ROUND_DOWN, 'away': ROUND_UP, 'ceil': ROUND_CEILING, 'floor': ROUND_FLOOR}

def route_a(x, cut, method):
    with localcontext(CTX) as c:
        c.prec = 3000
        rnd = DMODE.get(method) or (ROUND_HALF_UP if x > 0 else ROUND_HALF_DOWN)
        return x.quantize(Decimal(1).scaleb(cut), rounding=rnd)

def route_b(fr, cut, method):
    unit = Fraction(10) ** cut; q = fr / unit; sgn = 1 if q >= 0 else -1; a = abs(q)
    fl = math.floor(q); ce = math.ceil(q); half = Fraction(1, 2)
    if method == 'half-away': r = sgn * math.floor(a + half)
    elif method == 'half-up': r = math.floor(q + half)
    elif method == 'half-down': r = sgn * (math.ceil(a - half) if a != 0 else 0)
    elif method == 'half-even':
        f = math.floor(a); frac = a - f
        r = sgn * (f + 1 if frac > half else f if frac < half else (f if f % 2 == 0 else f + 1))
    elif method == 'trunc': r = sgn * math.floor(a)
    elif method == 'ceil': r = ce
    elif method == 'floor': r = fl
    elif method == 'away': r = sgn * math.ceil(a)
    return r * unit

def text_forms(q):
    """decimal text (digits preserved) and scientific text of a quantized Decimal"""
    if q == 0:
        t = format(q.copy_abs(), 'f'); return t, '0'
    s = '-' if q < 0 else ''; tup = q.as_tuple(); ds = ''.join(map(str, tup.digits))
    return format(q, 'f'), s + ds[0] + ('.' + ds[1:] if len(ds) > 1 else '') + ' \u00d7 10^' + str(q.adjusted())

def rounded(xtext_decimal, mode, n, method):
    x = xtext_decimal
    fr = Fraction(x)
    if x == 0:
        cut = -n if mode == 'dp' else 0
        q = Decimal(0).quantize(Decimal(1).scaleb(cut)); return text_forms(q)
    first = x.adjusted()
    cut = first - n + 1 if mode == 'sig' else -n
    qa = route_a(x, cut, method); rb = route_b(fr, cut, method)
    assert Fraction(qa) == rb, (str(x), mode, n, method, qa, rb)
    if mode == 'sig' and qa != 0 and qa.adjusted() > first:
        qa = qa.quantize(Decimal(1).scaleb(cut + 1))   # carry: renormalise to n digits
    return text_forms(qa)

def rnd_number():
    nd = random.choice([1, 2, 3, 4, 5, 6, 7, 8, 10, 14, 20])
    ds = ''.join(random.choice('0123456789') for _ in range(nd)); ds = str(random.randint(1, 9)) + ds[1:]
    k = random.choice([random.randint(-6, 6), random.randint(-30, 30)])
    neg = random.random() < .3
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else '')
    v = Decimal(('-' if neg else '') + coef).scaleb(k, context=CTX)
    form = random.choice(['e', 'e', 'times', 'plain'])
    if form == 'plain' and -12 <= k <= 20:
        with localcontext(CTX): t = format(v, 'f')
    elif form == 'times': t = ('-' if neg else '') + coef + ' x 10^' + str(k)
    else: t = ('-' if neg else '') + coef + 'e' + str(k)
    return t, v

cases = []
for i in range(420):
    t, v = rnd_number()
    mode = random.choice(['sig', 'sig', 'dp']); method = METHODS[i % 8]
    n = random.randint(1, 12) if mode == 'sig' else random.randint(-4, 12)
    d, s = rounded(v, mode, n, method); cases.append([t, mode, n, method, d, s])
# ties and carries, all methods
ties = ['2.5', '3.5', '-2.5', '-3.5', '0.5', '-0.5', '1.25', '1.35', '-1.25', '0.125', '9.995', '-9.995', '99.5', '0.0995', '1.5', '2.5e5', '0.00250', '1234.5', '999.5', '0.0005']
for t in ties:
    for method in METHODS:
        for mode, n in [('sig', 1), ('sig', 2), ('sig', 3), ('dp', 0), ('dp', 1), ('dp', 2), ('dp', -1)]:
            v = Decimal(t.replace('e', 'E'))
            d, s = rounded(v, mode, n, method); cases.append([t, mode, n, method, d, s])
cases.append(['1234567', 'sig', 2, 'half-away', *rounded(Decimal('1234567'), 'sig', 2, 'half-away')])

# significant figures as typed
def classify(t):
    s = t.strip().replace(' ', '').lstrip('+-')
    m = re.split(r'[eE]|x10\^', s)[0]
    point = '.' in m
    digs = m.replace('.', '')
    nz = [i for i, c in enumerate(digs) if c != '0']
    if not nz: return 0, 0
    first, last = nz[0], nz[-1]
    core = last - first + 1
    trailing = len(digs) - 1 - last
    if point: return core + trailing, core + trailing
    return core, core + trailing

typed = []
for t in ['1234567', '1500', '1500.', '1500.0', '1.500e3', '15e2', '1500e0', '0.004050', '0.00450', '0.0045', '100', '100.', '100.0', '0.1', '10.010', '4.70', '4.7e-6', '4.70e-6', '0.000', '1000000', '1.0', '1.', '2500 x 10^3', '2.50 x 10^3', '-0.0300', '300.', '0.300', '120', '1.2e2', '1.20e2', '90210', '0.0090', '5', '50', '5.0']:
    a, b = classify(t); typed.append([t, a, b])
json.dump({'cases': cases, 'typed': typed, 'note': 'cases: typed number, mode (sig or dp), n, method, rounded decimal text with digits preserved, scientific text. typed: number, significant figures (default setting), significant figures (trailing zeros counted)'}, open('tests/sn_sig_vectors.json', 'w'), ensure_ascii=False)
print(len(cases), 'rounding vectors,', len(typed), 'typed-number vectors')
