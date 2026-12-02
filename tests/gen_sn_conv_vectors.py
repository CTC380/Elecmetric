#!/usr/bin/env python3
"""Independent reference vectors for the Scientific Notation Calculator, Mode 01 (tools/sn_conv_engine.js).
Written from the definitions of scientific, E and engineering notation, without reading the engine. Every expected value is computed two ways that must agree:
  route A: decimal.Decimal (as_tuple digits and adjusted exponent; rounding to n significant figures with Context(prec=n, rounding=ROUND_HALF_UP));
  route B: fractions.Fraction (exact rational; the exponent is the integer k with 10^k <= |x| < 10^(k+1) found by integer comparison, and the digits are
           floor(|x| / 10^(k-n+1) + 1/2) taken on the exact rational).
Each vector gives the typed text, the significant-figure setting and the unit, and the expected scientific, E-notation, engineering, plain decimal and SI prefix text.
Run: python3 tests/gen_sn_conv_vectors.py   (writes tests/sn_conv_vectors.json)"""
import json, random
from decimal import Decimal, Context, ROUND_HALF_UP
from fractions import Fraction

random.seed(20261126)
CTX = Context(prec=2000, Emax=999999, Emin=-999999)
SYM = {-30: 'q', -27: 'r', -24: 'y', -21: 'z', -18: 'a', -15: 'f', -12: 'p', -9: 'n', -6: '\u00b5', -3: 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T', 15: 'P', 18: 'E', 21: 'Z', 24: 'Y', 27: 'R', 30: 'Q'}
SUF = {'k': 3, 'M': 6, 'G': 9, 'T': 12, 'm': -3, 'u': -6, 'n': -9, 'p': -12}

def digits_exp_a(x, n):
    """(digits string, exponent) of x (Decimal, non-zero) to n significant figures, or the shortest exact digits when n is None."""
    if n is None:
        t = x.normalize(context=CTX).as_tuple()
        return ''.join(map(str, t.digits)), x.adjusted()
    r = Context(prec=n, rounding=ROUND_HALF_UP, Emax=999999, Emin=-999999).plus(x)
    t = r.as_tuple(); ds = ''.join(map(str, t.digits)).ljust(n, '0')[:n]
    return ds, r.adjusted()

def digits_exp_b(fr, n):
    a = abs(fr)
    k = 0
    while a >= Fraction(10) ** (k + 1): k += 1
    while a < Fraction(10) ** k: k -= 1
    if n is None:
        scaled = a / Fraction(10) ** k
        ds = ''
        for _ in range(1100):
            d = int(scaled); ds += str(d); scaled = (scaled - d) * 10
            if scaled == 0: break
        return ds.rstrip('0') or '0', k
    q = a / Fraction(10) ** (k - n + 1)
    m = int(q + Fraction(1, 2))
    if m >= 10 ** n: m //= 10; k += 1
    return str(m), k

def build(sign, ds, k, unit):
    u = ' ' + unit if unit else ''
    s = '-' if sign < 0 else ''
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else '')
    sci = s + coef + ' \u00d7 10^' + str(k) + u
    e = s + coef + 'E' + str(k) + u
    n3 = 3 * (k // 3); sh = k - n3
    ip = ds[:sh + 1].ljust(sh + 1, '0'); fp = ds[sh + 1:]
    ec = ip + ('.' + fp if fp else '')
    eng = s + ec + ' \u00d7 10^' + str(n3) + u
    # plain: digits placed by exponent
    if k >= 0:
        plain = ds + '0' * (k - (len(ds) - 1)) if len(ds) - 1 <= k else ds[:k + 1] + '.' + ds[k + 1:]
    else:
        plain = '0.' + '0' * (-k - 1) + ds
    plain = s + plain + u
    pref = None
    if n3 in SYM:
        pref = s + ec + (' ' if (SYM[n3] or unit) else '') + SYM[n3] + unit
    return sci, e, eng, plain, pref, n3

def make(text, value, sig, unit=''):
    """value: exact Fraction of the typed number"""
    n = None if sig == 'full' else int(sig)
    sign = -1 if value < 0 else 1
    if value == 0: return None
    dx = Decimal(value.numerator) / Decimal(value.denominator) if False else None
    # route A needs the exact Decimal of the typed text, built by the caller; route B uses the Fraction
    return sign, n

def typed_forms(sign, ds, k):
    """text forms of the exact number sign x 0.ds-as-digits: returns list of (text, Fraction)"""
    pass

def rnd_number():
    nd = random.choice([1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 30])
    ds = str(random.randint(1, 9)) + ''.join(random.choice('0123456789') for _ in range(nd - 1))
    if random.random() < 0.25: ds = ds.rstrip('0') or '1'
    k = random.choice([random.randint(-35, 35), random.randint(-8, 8), random.randint(-120, 120)])
    return ds, k

def forms(ds, k, neg):
    """one typed text for the number d.ddd x 10^k (exact) in a random notation; returns (text, Fraction)"""
    s = '-' if neg else ''
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else '')
    val = Fraction(int(ds), 10 ** (len(ds) - 1)) * (Fraction(10) ** k)
    if neg: val = -val
    form = random.choice(['plain', 'e', 'E', 'times', 'times2', 'prefix', 'e'])
    if form == 'plain' and -30 <= k <= 40:
        if k >= 0: p = ds + '0' * (k - (len(ds) - 1)) if len(ds) - 1 <= k else ds[:k + 1] + '.' + ds[k + 1:]
        else: p = '0.' + '0' * (-k - 1) + ds
        return s + p, val
    if form == 'prefix':
        for L, ex in SUF.items():
            pass
        L = random.choice(list(SUF))
        ex = SUF[L]
        # number typed as coef with a letter: value = coef x 10^ex ; choose k = ex
        return s + coef + L, (val / Fraction(10) ** k) * Fraction(10) ** ex
    if form == 'E': return s + coef + 'E' + str(k), val
    if form == 'times': return s + coef + ' \u00d7 10^' + str(k), val
    if form == 'times2': return s + coef + '\u00d710^(' + str(k) + ')', val
    return s + coef + 'e' + (('+' if k >= 0 and random.random() < .3 else '') + str(k)), val

cases = []
def add(text, value, sig, unit=''):
    n = None if sig == 'full' else int(sig)
    sign = -1 if value < 0 else 1
    # route A from the exact Decimal of the value (exact: the value is a finite decimal)
    num, den = abs(value).numerator, abs(value).denominator
    # den is of the form 2^a 5^b
    dec = Decimal(num) / Decimal(den) if False else None
    from decimal import localcontext
    with localcontext(CTX) as c:
        c.prec = 2000
        dv = Decimal(num) / Decimal(den)
    da, ka = digits_exp_a(dv, n)
    db, kb = digits_exp_b(value, n)
    if n is None:
        da = da.rstrip('0') or '0'
    assert (da, ka) == (db, kb), (text, sig, da, ka, db, kb)
    sci, e, eng, plain, pref, n3 = build(sign, da, ka, unit)
    if len(plain) > 395: plain = None
    cases.append([text, sig, unit, sci, e, eng, plain, pref])

for _ in range(260):
    ds, k = rnd_number(); neg = random.random() < 0.3
    text, val = forms(ds, k, neg)
    sig = random.choice(['full', 'full', '1', '2', '3', '4', '5', '6', '8', '10', '12', '15', '20'])
    unit = random.choice(['', '', '', 'F', 'Hz', 'V', '\u03a9', 'A', 'W'])
    add(text, val, sig, unit)

# named cases
named = [('1500000', '1500000', 'full', ''), ('0.0000047', '0.0000047', 'full', 'F'), ('4.7e-6', '47/10000000', 'full', 'F'), ('1234567', '1234567', '4', ''),
         ('1234567', '1234567', '2', ''), ('1234567', '1234567', '6', ''), ('9.995', '9995/1000', '3', ''), ('99999', '99999', '3', ''), ('0.000999', '999/1000000', '2', ''),
         ('-250', '-250', 'full', 'W'), ('10000', '10000', 'full', ''), ('100000', '100000', 'full', ''), ('0.001', '1/1000', 'full', ''), ('0.000001', '1/1000000', 'full', ''),
         ('3672.2', '36722/10', 'full', ''), ('2.3e11', '230000000000', 'full', ''), ('3.5 x 10^-12', '35/10/10**12', 'full', ''), ('1', '1', 'full', ''), ('999.5', '9995/10', '3', ''),
         ('12.5 x 10^3', '12500', 'full', ''), ('0.5', '1/2', 'full', ''), ('1.6e-19', '16/10/10**19', 'full', 'C'), ('299792458', '299792458', '3', 'm/s')]
for t, v, sg, u in named:
    if '**' in v:
        a, b = v.split('/10/10**'); val = Fraction(int(a), 10) / Fraction(10) ** int(b)
    else: val = Fraction(v)
    add(t, val, sg, u)

json.dump({'cases': cases, 'note': 'fields: typed text, significant figures, unit, scientific, E-notation, engineering, plain decimal (null when over 395 characters), SI prefix (null when none)'}, open('tests/sn_conv_vectors.json' if __import__('os').path.isdir('tests') else 'sn_conv_vectors.json', 'w'), ensure_ascii=False)
print(len(cases), 'vectors')
