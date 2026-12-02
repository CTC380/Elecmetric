#!/usr/bin/env python3
"""Independent reference vectors for the Scientific Notation Calculator, Mode 05 (tools/sn_ena_engine.js).
Written from the formulas and the SI/energy definitions, without reading the engine.
  pi is computed here by Machin's formula (100 digits), not copied from the engine.
  Every expected value is computed two ways that must agree:
    route A: decimal.Decimal at 150 digits (square root by Decimal.sqrt), rounded half-up to 15 significant figures when the result does not terminate;
    route B: fractions.Fraction with pi as a 100-digit rational and the square root by math.isqrt on a scaled integer.
  A result is EXACT when the formula has no pi or square root and the rational result terminates (denominator with only the primes 2 and 5); otherwise it is rounded to 15 figures.
Calculation vectors: formula id, typed inputs (number with prefix and unit as an engineer writes them), expected result (scientific text without the unit) and the exact flag.
Analysis vectors: a typed quantity and the expected unit ladder: the value in every unit of its quantity, each as scientific text (full digits when 15 or fewer, else 15 figures) and an exact flag
(terminating and 15 digits or fewer); 1 Wh = 3600 J and 1 Ah = 3600 C.
Run: python3 tests/gen_sn_ena_vectors.py   (writes tests/sn_ena_vectors.json)"""
import json, random, math
from decimal import Decimal, Context, localcontext, ROUND_HALF_UP
from fractions import Fraction

random.seed(20261130)
CTX = Context(prec=300, Emax=999999, Emin=-999999)

def arctan_inv(x, digits):
    one = 10 ** (digits + 10); s = t = one // x; n = 1; x2 = x * x; sign = -1
    while t: t //= x2; n += 2; s += sign * (t // n); sign = -sign
    return s
PI_INT = 4 * (4 * arctan_inv(5, 110) - arctan_inv(239, 110)); PI_STR = str(PI_INT)
PI_F = Fraction(int(PI_STR[:111]), 10 ** 110)
PI_D = Decimal(PI_STR[0] + '.' + PI_STR[1:111])
TWO_PI_F = 2 * PI_F; TWO_PI_D = 2 * PI_D

def terminating(fr):
    d = fr.denominator
    for p in (2, 5):
        while d % p == 0: d //= p
    return d == 1

def digits_b(a, n):
    k = 0
    while a >= Fraction(10) ** (k + 1): k += 1
    while a < Fraction(10) ** k: k -= 1
    if n is None:
        scaled = a / Fraction(10) ** k; ds = ''
        for _ in range(1100):
            d = int(scaled); ds += str(d); scaled = (scaled - d) * 10
            if scaled == 0: break
        return ds.rstrip('0') or '0', k
    q = a / Fraction(10) ** (k - n + 1); m = int(q + Fraction(1, 2))
    if m >= 10 ** n: m //= 10; k += 1
    return str(m), k
def digits_a(x, n):
    if n is None:
        with localcontext(CTX): t = x.normalize().as_tuple()
        return ''.join(map(str, t.digits)), x.adjusted()
    r = Context(prec=n, rounding=ROUND_HALF_UP, Emax=999999, Emin=-999999).plus(x)
    t = r.as_tuple(); return ''.join(map(str, t.digits)).ljust(n, '0')[:n], r.adjusted()
def dec_of(fr):
    with localcontext(CTX): return Decimal(fr.numerator) / Decimal(fr.denominator) if fr.denominator != 1 else Decimal(fr.numerator)
def sci(sign, ds, k):
    return ('-' if sign < 0 else '') + ds[0] + ('.' + ds[1:] if len(ds) > 1 else '') + ' \u00d7 10^' + str(k)
def isqrt_frac(fr, digits=120):
    """sqrt of a non-negative Fraction as a Fraction approximation with about `digits` digits (floor)"""
    s = int(fr * Fraction(10) ** (2 * digits)); return Fraction(math.isqrt(s), 10 ** digits)

def fmt(val_b, val_a, exact):
    """val_b: Fraction, val_a: Decimal (or None to derive from the Fraction); returns (sci text, exact flag)"""
    if val_b == 0: return '0', True
    sign = -1 if val_b < 0 else 1; ab = abs(val_b); aa = abs(val_a if val_a is not None else dec_of(val_b))
    n = None if exact else 15
    da, ka = digits_a(aa, n); db, kb = digits_b(ab, n)
    assert (da, ka) == (db, kb), (str(val_b)[:40], da, ka, db, kb)
    return sci(sign, da, ka), exact

# ---------- input generation ----------
UNIT = {'resistance': ('\u03a9', ['', 'k', 'M', 'm'], {'k': 3, 'M': 6, 'm': -3, '': 0}), 'capacitance': ('F', ['', 'm', 'u', '\u00b5', 'n', 'p'], {'m': -3, 'u': -6, '\u00b5': -6, 'n': -9, 'p': -12, '': 0}),
        'inductance': ('H', ['', 'm', 'u', 'n'], {'m': -3, 'u': -6, 'n': -9, '': 0}), 'frequency': ('Hz', ['', 'k', 'M', 'G'], {'k': 3, 'M': 6, 'G': 9, '': 0}),
        'voltage': ('V', ['', 'm', 'k'], {'m': -3, 'k': 3, '': 0}), 'current': ('A', ['', 'm', 'u'], {'m': -3, 'u': -6, '': 0}), 'power': ('W', ['', 'm', 'k', 'M'], {'m': -3, 'k': 3, 'M': 6, '': 0}),
        'time': ('s', ['', 'm', 'u', 'n'], {'m': -3, 'u': -6, 'n': -9, '': 0}), 'distance': ('m', ['m', 'k', 'c'], {'m': -3, 'k': 3, 'c': -2})}
OHM_TYPED = ['\u03a9', 'ohm']
def rnd_input(dim, positive=False):
    unit, prefs, pexp = UNIT[dim]
    nd = random.choice([1, 2, 2, 3, 3, 4, 5]); ds = str(random.randint(1, 9)) + ''.join(random.choice('0123456789') for _ in range(nd - 1))
    if random.random() < .3: ds = ds.rstrip('0') or '1'
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else ''); k = random.randint(-2, 3)
    neg = (not positive) and random.random() < .15
    pf = random.choice(prefs); pe = pexp[pf]
    u = random.choice(OHM_TYPED) if unit == '\u03a9' else unit
    style = random.choice(['unit', 'unit', 'unit', 'bare'])
    if dim == 'distance' and pf == '': pf = 'm' if False else pf
    typed = ('-' if neg else '') + coef + ('e' + str(k) if k else '')
    if style == 'unit' and not (dim == 'distance' and pf == ''): typed += ' ' + pf + u
    elif dim == 'distance': typed += ' m'; pf = ''; pe = 0
    else: pe = 0   # bare number: the base unit
    if style == 'bare' and dim != 'distance': pe = 0
    val = Fraction(int(ds), 10 ** (len(ds) - 1)) * Fraction(10) ** k * Fraction(10) ** pe
    if neg: val = -val
    return typed, val

def solve(fn, x):
    """x: dict of Fractions. returns (route B Fraction, route A Decimal or None, exact)"""
    g = x.get
    if fn == 'ohm-v': v = g('i') * g('r'); return v, None, True
    if fn == 'ohm-i': v = g('v') / g('r'); return v, None, terminating(v)
    if fn == 'ohm-r': v = g('v') / g('i'); return v, None, terminating(v)
    if fn == 'p-vi': v = g('v') * g('i'); return v, None, True
    if fn == 'p-i2r': v = g('i') ** 2 * g('r'); return v, None, True
    if fn == 'p-v2r': v = g('v') ** 2 / g('r'); return v, None, terminating(v)
    if fn == 'energy': v = g('p') * g('t'); return v, None, True
    if fn == 'rc': v = g('r') * g('c'); return v, None, True
    if fn == 'q-it': v = g('i') * g('t'); return v, None, True
    if fn == 'q-cv': v = g('c') * g('v'); return v, None, True
    if fn == 'efield': v = g('v') / g('d'); return v, None, terminating(v)
    if fn in ('rpar', 'cser'): v = g('a') * g('b') / (g('a') + g('b')); return v, None, terminating(v)
    if fn == 'vdiv': v = g('v') * g('b') / (g('a') + g('b')); return v, None, terminating(v)
    with localcontext(CTX) as c:
        c.prec = 300
        if fn == 'xl':
            vb = TWO_PI_F * g('f') * g('l'); va = TWO_PI_D * dec_of(g('f')) * dec_of(g('l')); return vb, va, False
        if fn == 'xc':
            vb = 1 / (TWO_PI_F * g('f') * g('c')); va = Decimal(1) / (TWO_PI_D * dec_of(g('f')) * dec_of(g('c'))); return vb, va, False
        if fn == 'f0':
            lc = g('l') * g('c'); rt = isqrt_frac(lc); vb = 1 / (TWO_PI_F * rt); va = Decimal(1) / (TWO_PI_D * dec_of(lc).sqrt()); return vb, va, False
    raise ValueError(fn)

INPUTS = {'ohm-v': [('i', 'current'), ('r', 'resistance')], 'ohm-i': [('v', 'voltage'), ('r', 'resistance')], 'ohm-r': [('v', 'voltage'), ('i', 'current')], 'p-vi': [('v', 'voltage'), ('i', 'current')],
          'p-i2r': [('i', 'current'), ('r', 'resistance')], 'p-v2r': [('v', 'voltage'), ('r', 'resistance')], 'energy': [('p', 'power'), ('t', 'time')], 'rc': [('r', 'resistance'), ('c', 'capacitance')],
          'xc': [('f', 'frequency'), ('c', 'capacitance')], 'xl': [('f', 'frequency'), ('l', 'inductance')], 'f0': [('l', 'inductance'), ('c', 'capacitance')], 'q-it': [('i', 'current'), ('t', 'time')],
          'q-cv': [('c', 'capacitance'), ('v', 'voltage')], 'efield': [('v', 'voltage'), ('d', 'distance')], 'rpar': [('a', 'resistance'), ('b', 'resistance')], 'cser': [('a', 'capacitance'), ('b', 'capacitance')],
          'vdiv': [('v', 'voltage'), ('a', 'resistance'), ('b', 'resistance')]}
calc = []
for i in range(340):
    fn = list(INPUTS)[i % len(INPUTS)]; typed = {}; vals = {}
    for key, dim in INPUTS[fn]:
        pos = fn in ('f0',) or (fn in ('xc', 'xl') and key != 'f') or (fn in ('rpar', 'cser', 'vdiv') and key in ('a', 'b')) or key in ('f',)
        t, v = rnd_input(dim, positive=pos); typed[key] = t; vals[key] = v
    if fn in ('rpar', 'cser', 'vdiv') and vals['a'] + vals['b'] == 0: continue
    vb, va, exact = solve(fn, vals)
    text, ex = fmt(vb, va, exact)
    calc.append([fn, typed, text, ex])
named = [('ohm-v', {'i': '25 mA', 'r': '4.7 k\u03a9'}), ('ohm-i', {'v': '12 V', 'r': '3 kohm'}), ('rc', {'r': '4.7 k\u03a9', 'c': '2.2 \u00b5F'}), ('xc', {'f': '1 kHz', 'c': '100 nF'}), ('xl', {'f': '1 MHz', 'l': '10 uH'}), ('f0', {'l': '10 mH', 'c': '100 nF'}), ('rpar', {'a': '1 k\u03a9', 'b': '2.2 k\u03a9'}), ('vdiv', {'v': '12 V', 'a': '10 k\u03a9', 'b': '4.7 k\u03a9'}), ('efield', {'v': '5 kV', 'd': '2 mm'}), ('energy', {'p': '1.5 kW', 't': '3600 s'}), ('p-i2r', {'i': '2 mA', 'r': '1 k\u03a9'}), ('q-cv', {'c': '4.7 \u00b5F', 'v': '12 V'})]
def val_of(t):
    t = t.replace('\u03a9', 'ohm').replace('\u00b5', 'u'); import re
    m = re.match(r'^(-?[0-9.]+(?:e-?\d+)?)\s*([a-zA-Z]*)$', t.strip()); num = Fraction(m.group(1).replace('e', 'e')) if 'e' not in m.group(1) else Fraction(m.group(1).split('e')[0]) * Fraction(10) ** int(m.group(1).split('e')[1]); u = m.group(2)
    pe = 0
    for p, e in [('k', 3), ('M', 6), ('G', 9), ('m', -3), ('u', -6), ('n', -9), ('p', -12), ('c', -2)]:
        if len(u) > 1 and u.startswith(p) and u[1:] in ('ohm', 'F', 'H', 'Hz', 'V', 'A', 'W', 's', 'm'): pe = e; break
    return num * Fraction(10) ** pe
for fn, d in named:
    vals = {k: val_of(t) for k, t in d.items()}; vb, va, exact = solve(fn, vals); text, ex = fmt(vb, va, exact); calc.append([fn, d, text, ex])

# ---------- analysis ----------
FAM = {'resistance': [('G', 9, 1, '\u03a9'), ('M', 6, 1, '\u03a9'), ('k', 3, 1, '\u03a9'), ('', 0, 1, '\u03a9'), ('m', -3, 1, '\u03a9')], 'capacitance': [('', 0, 1, 'F'), ('m', -3, 1, 'F'), ('\u00b5', -6, 1, 'F'), ('n', -9, 1, 'F'), ('p', -12, 1, 'F')],
       'inductance': [('', 0, 1, 'H'), ('m', -3, 1, 'H'), ('\u00b5', -6, 1, 'H'), ('n', -9, 1, 'H')], 'frequency': [('G', 9, 1, 'Hz'), ('M', 6, 1, 'Hz'), ('k', 3, 1, 'Hz'), ('', 0, 1, 'Hz')],
       'power': [('G', 9, 1, 'W'), ('M', 6, 1, 'W'), ('k', 3, 1, 'W'), ('', 0, 1, 'W'), ('m', -3, 1, 'W')], 'current': [('k', 3, 1, 'A'), ('', 0, 1, 'A'), ('m', -3, 1, 'A'), ('\u00b5', -6, 1, 'A'), ('n', -9, 1, 'A')],
       'voltage': [('M', 6, 1, 'V'), ('k', 3, 1, 'V'), ('', 0, 1, 'V'), ('m', -3, 1, 'V'), ('\u00b5', -6, 1, 'V')], 'time': [('', 0, 1, 's'), ('m', -3, 1, 's'), ('\u00b5', -6, 1, 's'), ('n', -9, 1, 's'), ('p', -12, 1, 's')],
       'efield': [('M', 6, 1, 'V/m'), ('k', 3, 1, 'V/m'), ('', 0, 1, 'V/m'), ('m', -3, 1, 'V/m')],
       'energy': [('M', 6, 1, 'J'), ('k', 3, 1, 'J'), ('', 0, 1, 'J'), ('m', -3, 1, 'J'), ('M', 6, 3600, 'Wh'), ('k', 3, 3600, 'Wh'), ('', 0, 3600, 'Wh'), ('m', -3, 3600, 'Wh')],
       'charge': [('k', 3, 1, 'C'), ('', 0, 1, 'C'), ('m', -3, 1, 'C'), ('\u00b5', -6, 1, 'C'), ('n', -9, 1, 'C'), ('', 0, 3600, 'Ah'), ('m', -3, 3600, 'Ah')]}
TYPEDU = {'resistance': [('\u03a9', 1), ('ohm', 1)], 'capacitance': [('F', 1)], 'inductance': [('H', 1)], 'frequency': [('Hz', 1)], 'power': [('W', 1)], 'current': [('A', 1)], 'voltage': [('V', 1)], 'time': [('s', 1)], 'efield': [('V/m', 1)],
          'energy': [('J', 1), ('Wh', 3600)], 'charge': [('C', 1), ('Ah', 3600)]}
PFX = {'': 0, 'k': 3, 'M': 6, 'G': 9, 'm': -3, 'u': -6, '\u00b5': -6, 'n': -9, 'p': -12}
analysis = []
for i in range(220):
    dim = list(FAM)[i % len(FAM)]
    unit, scale = random.choice(TYPEDU[dim]); pf = random.choice(list(PFX))
    if dim in ('resistance', 'power', 'frequency', 'voltage', 'efield') and pf in ('u', '\u00b5', 'n', 'p') and random.random() < .7: pf = 'k'
    nd = random.choice([1, 2, 3, 4, 6, 9]); ds = str(random.randint(1, 9)) + ''.join(random.choice('0123456789') for _ in range(nd - 1))
    if random.random() < .3: ds = ds.rstrip('0') or '1'
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else ''); k = random.randint(-3, 3)
    neg = random.random() < .15
    typed = ('-' if neg else '') + coef + ('e' + str(k) if k else '') + ' ' + pf + unit
    if unit in ('s', 'W', 'A', 'V', 'H', 'F', 'C', 'J', 'Wh', 'Ah', 'Hz', 'V/m', '\u03a9', 'ohm') and pf == 'm' and unit == 's': pass
    val = Fraction(int(ds), 10 ** (len(ds) - 1)) * Fraction(10) ** k * Fraction(10) ** PFX[pf]
    if neg: val = -val
    si = val * scale
    rows = []
    for (pfx, pe, div, ut) in FAM[dim]:
        v = si / (Fraction(10) ** pe) / div
        if v == 0: rows.append([pfx + ut, '0', True]); continue
        term = terminating(abs(v)); ab = abs(v)
        da, ka = digits_a(dec_of(ab), None if term else 15) if True else (None, None)
        nd2 = len(digits_b(ab, None)[0]) if term else None
        if term and nd2 > 15: term_flag = False; db_ = digits_b(ab, 15); da_ = digits_a(dec_of(ab), 15); assert db_ == da_; ds2, k2 = db_
        elif term: ds2, k2 = digits_b(ab, None); assert (ds2, k2) == digits_a(dec_of(ab), None); term_flag = True
        else: ds2, k2 = digits_b(ab, 15); assert (ds2, k2) == digits_a(dec_of(ab), 15); term_flag = False
        rows.append([pfx + ut, sci(1 if v > 0 else -1, ds2, k2), term_flag])
    analysis.append([typed, dim, rows])

json.dump({'calc': calc, 'analysis': analysis, 'note': 'calc: formula, typed inputs, expected scientific text (no unit), exact flag. analysis: typed quantity, quantity, ladder [unit, scientific text, exact flag]'}, open('tests/sn_ena_vectors.json', 'w'), ensure_ascii=False)
print(len(calc), 'calculation vectors,', len(analysis), 'analysis vectors')
