#!/usr/bin/env python3
"""Independent reference vectors for the Scientific Notation Calculator, Mode 02 (tools/sn_arith_engine.js).
Written from the definitions of the operations, without reading the engine. Every expected value is computed two ways that must agree:
  route A: decimal.Decimal at 400 digits (division, square root and reciprocal by Decimal, exact sums, products and integer powers by Decimal),
           rounded to n significant figures with Context(prec=n, rounding=ROUND_HALF_UP);
  route B: fractions.Fraction (exact rational; integer powers by repeated multiplication; the digits of the result found from the exact rational with integer
           arithmetic, and a square root by math.isqrt on a scaled integer). Exactness is decided on the rational (denominator with only the primes 2 and 5;
           numerator and denominator both perfect squares for a square root).
A vector gives the operation, the typed operands, the significant-figure setting ('auto' is exact where the result terminates, else 15) and the expected scientific text and exact flag.
Run: python3 tests/gen_sn_arith_vectors.py   (writes tests/sn_arith_vectors.json)"""
import json, random, math
from decimal import Decimal, Context, ROUND_HALF_UP
from fractions import Fraction

random.seed(20261127)
CTX = Context(prec=400, Emax=999999, Emin=-999999)

def terminating(fr):
    d = fr.denominator
    for p in (2, 5):
        while d % p == 0: d //= p
    return d == 1

def digits_b(a, n):
    """digits and exponent of positive Fraction a to n significant figures half-up (n None: exact, terminating)"""
    k = 0
    while a >= Fraction(10) ** (k + 1): k += 1
    while a < Fraction(10) ** k: k -= 1
    if n is None:
        scaled = a / Fraction(10) ** k; ds = ''
        for _ in range(2500):
            d = int(scaled); ds += str(d); scaled = (scaled - d) * 10
            if scaled == 0: break
        assert scaled == 0
        return ds.rstrip('0') or '0', k
    q = a / Fraction(10) ** (k - n + 1); m = int(q + Fraction(1, 2))
    if m >= 10 ** n: m //= 10; k += 1
    return str(m), k

def digits_a(x, n):
    """route A from a Decimal"""
    if n is None:
        t = x.normalize(context=CTX).as_tuple(); return ''.join(map(str, t.digits)), x.adjusted()
    r = Context(prec=n, rounding=ROUND_HALF_UP, Emax=999999, Emin=-999999).plus(x)
    t = r.as_tuple(); return ''.join(map(str, t.digits)).ljust(n, '0')[:n], r.adjusted()

def sci(sign, ds, k):
    s = '-' if sign < 0 else ''
    return s + ds[0] + ('.' + ds[1:] if len(ds) > 1 else '') + ' \u00d7 10^' + str(k)

def dec_of(fr):
    return CTX.divide(Decimal(fr.numerator), Decimal(fr.denominator)) if fr.denominator != 1 else Decimal(fr.numerator)

def is_square(fr):
    a, b = fr.numerator, fr.denominator
    return a >= 0 and math.isqrt(a) ** 2 == a and math.isqrt(b) ** 2 == b

def sqrt_digits_b(a, n):
    """digits of sqrt(a), a positive Fraction, to n significant figures half-up, by integer square root on a scaled integer; returns (ds, k)"""
    # scale: find integer M = floor(sqrt(a) * 10^s) with enough digits, then round at n using one more digit and the remainder test
    k0 = 0
    while a >= Fraction(10) ** (k0 + 1): k0 += 1
    while a < Fraction(10) ** k0: k0 -= 1
    s = max(0, n + 3 - (k0 // 2))
    # sqrt(a) * 10^s = sqrt(a * 10^(2s)); take floor of the root of floor(a*10^(2s))
    M = math.isqrt(int(a * Fraction(10) ** (2 * s)))
    ds = str(M); k = len(ds) - 1 - s
    # half-up on the truncated digits (digit n+1 >= 5 means at least half)
    head = int(ds[:n]); 
    if len(ds) > n and ds[n] >= '5': head += 1
    h = str(head)
    if len(h) > n: h = h[:n]; k += 1
    return h, k

def typed(fr_coefdigits, k, neg):
    ds = fr_coefdigits
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else '')
    s = '-' if neg else ''
    val = Fraction(int(ds), 10 ** (len(ds) - 1)) * Fraction(10) ** k
    form = random.choice(['e', 'e', 'E', 'times'])
    if neg: val = -val
    if form == 'times': return s + coef + ' x 10^' + str(k), val
    return s + coef + form + str(k), val

def rnd_operand(nonzero=True, positive=False, krange=(-12, 12)):
    nd = random.choice([1, 1, 2, 2, 3, 4, 5, 7, 10])
    ds = str(random.randint(1, 9)) + ''.join(random.choice('0123456789') for _ in range(nd - 1))
    if random.random() < .3: ds = ds.rstrip('0') or '1'
    k = random.randint(*krange)
    return typed(ds, k, (not positive) and random.random() < .3)

cases = []
def expect_value(op, a, b, n, sig):
    """returns (exact, sci text) or None for zero"""
    if op == 'add': v = a + b
    elif op == 'sub': v = a - b
    elif op == 'mul': v = a * b
    elif op == 'div': v = a / b
    elif op == 'recip': v = 1 / a
    elif op == 'square': v = a * a
    elif op == 'pow': v = a ** n if n >= 0 else 1 / (a ** (-n))
    if op == 'sqrt':
        exact = is_square(a); sign = 1
        P = None if (sig == 'auto' and exact) else (15 if sig == 'auto' else int(sig))
        if exact:
            r = Fraction(math.isqrt(a.numerator), math.isqrt(a.denominator))
            if r == 0: return True, '0'
            da, ka = digits_a(dec_of(r), P); db, kb = digits_b(r, P)
        else:
            x = dec_of(a)
            with __import__('decimal').localcontext(CTX) as c:
                c.prec = 400; rt = x.sqrt()
            da, ka = digits_a(rt, P); db, kb = sqrt_digits_b(a, P)
        assert (da, ka) == (db, kb), (op, a, sig, da, ka, db, kb)
        return exact, sci(1, da, ka)
    if v == 0: return True, '0'
    sign = -1 if v < 0 else 1; av = abs(v)
    exact = terminating(av)
    P = None if (sig == 'auto' and exact) else (15 if sig == 'auto' else int(sig))
    da, ka = digits_a(dec_of(av), P); db, kb = digits_b(av, P)
    assert (da, ka) == (db, kb), (op, a, b, sig, da, ka, db, kb)
    return exact, sci(sign, da, ka)

def add(op, ta, va, tb, vb, n, sig):
    r = expect_value(op, va, vb, n, sig)
    cases.append([op, ta, tb, sig, r[1], r[0]])

OPS = ['add', 'sub', 'mul', 'div', 'pow', 'sqrt', 'recip', 'square']
for i in range(330):
    op = OPS[i % 8]
    sig = random.choice(['auto', 'auto', 'auto', '3', '5', '8', '10', '15', '20', '30'])
    if op in ('add', 'sub'):
        ta, va = rnd_operand(krange=(-6, 6)); tb, vb = rnd_operand(krange=(-6, 6))
        if random.random() < .25:
            ta, va = rnd_operand(krange=(0, 30)); tb, vb = rnd_operand(krange=(-30, 0))
        add(op, ta, va, tb, vb, 0, sig)
    elif op in ('mul', 'div'):
        ta, va = rnd_operand(krange=(-40, 40)); tb, vb = rnd_operand(krange=(-40, 40)); add(op, ta, va, tb, vb, 0, sig)
    elif op == 'pow':
        ta, va = rnd_operand(krange=(-8, 8)); n = random.randint(-12, 12)
        if va == 0: continue
        add(op, ta, va, str(n), None, n, sig)
    elif op == 'sqrt':
        ta, va = rnd_operand(positive=True, krange=(-40, 40))
        if random.random() < .35:  # perfect squares
            r = random.randint(1, 99999); e = random.randint(-10, 10); ds = str(r * r); ta, va = typed(ds[0] + ds[1:], e * 2 - (len(ds) - 1) + (len(ds) - 1), False)
            ta = ds + 'e' + str(2 * e); va = Fraction(r * r) * Fraction(10) ** (2 * e)
        add(op, ta, va, '', None, 0, sig)
    else:
        ta, va = rnd_operand(krange=(-40, 40)); add(op, ta, va, '', None, 0, sig)

# named cases from the CEO note and calculator.net
def F(t):
    t = t.replace(' ', '')
    if 'x10^' in t: c, e = t.split('x10^'); return Fraction(c) * Fraction(10) ** int(e)
    if 'e' in t: c, e = t.split('e'); return Fraction(c) * Fraction(10) ** int(e)
    return Fraction(t)
named = [('add', '2e3', '3e2'), ('sub', '5e6', '2e6'), ('mul', '2e3', '3e4'), ('div', '8e6', '2e2'), ('pow', '2e3', '2'), ('sqrt', '9e6', ''), ('recip', '2e3', ''), ('mul', '4.7e3', '2.2e-6'), ('div', '1', '3'), ('sqrt', '2', ''), ('add', '1e20', '1'), ('sub', '1.5e-9', '1.5e-9'), ('mul', '-3e5', '4e-8'), ('div', '6.022e23', '3e8'), ('pow', '3', '-7'), ('sqrt', '2e5', ''), ('square', '1.5e8', ''), ('add', '9.99e5', '1e3'), ('sub', '1e3', '9.99e2')]
for op, ta, tb in named:
    a = F(ta); b = F(tb) if (tb and op != 'pow') else None; n = int(tb) if op == 'pow' else 0
    for sig in ('auto', '4'):
        add(op, ta, a, tb, b, n, sig)

json.dump({'cases': cases, 'note': 'fields: operation, A, B (the exponent n for pow, blank for one-operand operations), significant figures (auto or n), expected scientific text, exact flag'}, open('tests/sn_arith_vectors.json', 'w'), ensure_ascii=False)
print(len(cases), 'vectors')
