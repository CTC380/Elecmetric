#!/usr/bin/env python3
"""Independent reference vectors for the Scientific Notation Calculator, Mode 03 (tools/sn_eng_engine.js).
Written from the definition of engineering notation (coefficient at least 1 and below 1000, exponent a multiple of three) and the SI prefix table, without reading the engine.
Each expected value is computed two ways that must agree: route A Decimal (as_tuple digits and adjusted exponent, Context(prec=n, rounding=ROUND_HALF_UP)),
route B exact Fraction (integer comparison for the exponent, floor(x / 10^(k-n+1) + 1/2) for the digits).
A vector gives the typed number, the unit box, the significant figures, the target prefix, and the expected engineering text, SI-prefix text, scientific text, plain base-unit text and
target-prefix text (null when no target). Scenarios: number plus unit box; prefix and unit typed together (4.7uF, 2.2 kohm, 5 MHz); prefix and unit in the unit box (mA); centi, deci, deca, hecto.
Run: python3 tests/gen_sn_eng_vectors.py   (writes tests/sn_eng_vectors.json)"""
import json, random
from decimal import Decimal, Context, ROUND_HALF_UP, localcontext
from fractions import Fraction

random.seed(20261128)
CTX = Context(prec=2000, Emax=999999, Emin=-999999)
SYM = {-30: 'q', -27: 'r', -24: 'y', -21: 'z', -18: 'a', -15: 'f', -12: 'p', -9: 'n', -6: '\u00b5', -3: 'm', 0: '', 3: 'k', 6: 'M', 9: 'G', 12: 'T', 15: 'P', 18: 'E', 21: 'Z', 24: 'Y', 27: 'R', 30: 'Q'}
TYPED = {3: ['k'], 6: ['M'], 9: ['G'], 12: ['T'], -3: ['m'], -6: ['u', '\u00b5'], -9: ['n'], -12: ['p'], -15: ['f'], 15: ['P'], -2: ['c'], -1: ['d'], 1: ['da'], 2: ['h']}
UNITS = ['V', 'A', 'W', 'F', 'H', 'Hz', '\u03a9', 'S', 'J', 'C', 'Pa', 'N', 'Wh', 'VA']
TARGETS = ['auto', 'base', 'q', 'r', 'y', 'z', 'a', 'f', 'p', 'n', '\u00b5', 'm', 'k', 'M', 'G', 'T', 'P', 'E', 'Z', 'Y', 'R', 'Q']
TEXP = {'base': 0, 'q': -30, 'r': -27, 'y': -24, 'z': -21, 'a': -18, 'f': -15, 'p': -12, 'n': -9, '\u00b5': -6, 'm': -3, 'k': 3, 'M': 6, 'G': 9, 'T': 12, 'P': 15, 'E': 18, 'Z': 21, 'Y': 24, 'R': 27, 'Q': 30}

def dec_of(fr): return CTX.divide(Decimal(fr.numerator), Decimal(fr.denominator)) if fr.denominator != 1 else Decimal(fr.numerator)
def digits_a(x, n):
    if n is None:
        t = x.normalize(context=CTX).as_tuple(); return ''.join(map(str, t.digits)), x.adjusted()
    r = Context(prec=n, rounding=ROUND_HALF_UP, Emax=999999, Emin=-999999).plus(x)
    t = r.as_tuple(); return ''.join(map(str, t.digits)).ljust(n, '0')[:n], r.adjusted()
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

def plain_of(s, ds, k):
    if k >= 0: p = ds + '0' * (k - (len(ds) - 1)) if len(ds) - 1 <= k else ds[:k + 1] + '.' + ds[k + 1:]
    else: p = '0.' + '0' * (-k - 1) + ds
    return s + p

def forms(sign, ds, k, unit, target):
    s = '-' if sign < 0 else ''; u = ' ' + unit if unit else ''
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else '')
    sci = s + coef + ' \u00d7 10^' + str(k) + u
    n3 = 3 * (k // 3); sh = k - n3
    ip = ds[:sh + 1].ljust(sh + 1, '0'); fp = ds[sh + 1:]; ec = ip + ('.' + fp if fp else '')
    eng = s + ec + ' \u00d7 10^' + str(n3) + u
    pref = (s + ec + (' ' if (SYM[n3] or unit) else '') + SYM[n3] + unit) if n3 in SYM else None
    plain = plain_of(s, ds, k) + u
    tt = None
    if target not in ('auto',):
        te = TEXP[target]; sym = '' if target == 'base' else target
        tt = plain_of(s, ds, k - te) + (' ' if (sym or unit) else '') + sym + unit
    return eng, pref, sci, plain, tt

def exact_digits(sign, ds, k, sig):
    n = None if sig == 'full' else int(sig)
    val = Fraction(int(ds), 10 ** (len(ds) - 1)) * Fraction(10) ** k
    da, ka = digits_a(dec_of(val), n); db, kb = digits_b(val, n)
    assert (da, ka) == (db, kb), (ds, k, sig, da, ka, db, kb)
    return da, ka

cases = []
def rnd_base():
    nd = random.choice([1, 2, 3, 4, 5, 6, 8, 12])
    ds = str(random.randint(1, 9)) + ''.join(random.choice('0123456789') for _ in range(nd - 1))
    if random.random() < .3: ds = ds.rstrip('0') or '1'
    return ds

for i in range(300):
    scenario = random.choice(['box', 'box', 'combined', 'combined', 'unitbox', 'small'])
    ds = rnd_base(); neg = random.random() < .25; sign = -1 if neg else 1
    sig = random.choice(['full', 'full', '2', '3', '4', '6', '10'])
    target = random.choice(TARGETS)
    s = '-' if neg else ''
    coef = ds[0] + ('.' + ds[1:] if len(ds) > 1 else '')
    unit_exp_shift = 0
    if scenario == 'box':
        k = random.randint(-14, 14); unit = random.choice(UNITS + ['']); form = random.choice(['e', 'E', 'times'])
        text = s + coef + ('e' + str(k) if form == 'e' else 'E' + str(k) if form == 'E' else ' x 10^' + str(k)); ubox = unit; base_k = k
        if random.random() < .5 and unit:
            text += ' ' + unit; ubox = ''
    elif scenario == 'combined':
        pe = random.choice([3, 6, 9, 12, -3, -6, -9, -12, -15, 15]); letter = random.choice(TYPED[pe]); unit = random.choice(UNITS)
        if letter in ('m', 'M') and unit == 'm': pass
        sp = random.choice(['', ' ']); shown = 'ohm' if unit == '\u03a9' and random.random() < .4 else unit
        text = s + coef + sp + letter + shown; ubox = ''; base_k = pe
    elif scenario == 'unitbox':
        pe = random.choice([3, 6, 9, -3, -6, -9, -12]); letter = random.choice(TYPED[pe]); unit = random.choice(['V', 'A', 'W', 'F', 'H', 'Hz', 'S'])
        k = random.randint(-3, 3); text = s + coef + 'e' + str(k); ubox = letter + unit; base_k = k + pe
    else:  # centi, deci, deca, hecto in front of a unit
        pe = random.choice([-2, -1, 1, 2]); letter = random.choice(TYPED[pe]); unit = random.choice(['m', 'g', 's', 'Hz', 'W', 'V'])
        text = s + coef + ' ' + letter + unit; ubox = ''; base_k = pe
    # value: sign x coef x 10^base_k with the unit text 'unit'
    k0 = base_k  # exponent of the first digit of the coefficient 'ds[0].ds[1:]' is 0, so the value's exponent is k0
    if abs(k0) > 60: continue
    da, ka = exact_digits(sign, ds, k0, sig)
    tgt = target
    if tgt != 'auto' and abs(ka - TEXP.get(tgt, 0)) > 60: tgt = 'auto'
    unit_out = unit if scenario != 'unitbox' else unit
    if unit_out == 'ohm': unit_out = '\u03a9'
    eng, pref, sci, plain, tt = forms(sign, da, ka, unit_out, tgt)
    cases.append([text, ubox, sig, tgt, eng, pref, sci, plain, tt])

named = [('4.7uF', '', 'full', 'auto'), ('4.7 \u00b5F', '', 'full', 'n'), ('2.2 kohm', '', 'full', 'auto'), ('0.0025', 'A', 'full', '\u00b5'), ('5 MHz', '', 'full', 'k'), ('25 mA', '', 'full', 'base'), ('3 cm', '', 'full', 'm'), ('100 nF', '', 'full', 'p'), ('1500000', '', 'full', 'auto'), ('0.000001', '', 'full', 'auto')]
def val_of(text, ubox):
    import re
    t = text.replace(' ', '')
    m = re.match(r'^(-?)([0-9.]+(?:[eE]-?\d+)?)(.*)$', t)
    num, rest = m.group(2), m.group(3) or ubox
    if 'e' in num.lower(): c, e = num.lower().split('e'); v = Fraction(c) * Fraction(10) ** int(e)
    else: v = Fraction(num)
    unit = rest; pe = 0
    for p in ['da', 'k', 'M', 'G', 'T', 'm', 'u', '\u00b5', 'n', 'p', 'f', 'c', 'd', 'h']:
        base_units = ['V', 'A', 'W', 'F', 'H', 'Hz', '\u03a9', 'ohm', 'S', 'm', 'g', 's']
        if rest.startswith(p) and rest[len(p):] in base_units and not (rest in base_units):
            pe = {'da': 1, 'k': 3, 'M': 6, 'G': 9, 'T': 12, 'm': -3, 'u': -6, '\u00b5': -6, 'n': -9, 'p': -12, 'f': -15, 'c': -2, 'd': -1, 'h': 2}[p]; unit = rest[len(p):]; break
    if unit == 'ohm': unit = '\u03a9'
    if m.group(1) == '-': v = -v
    return v * Fraction(10) ** pe, unit
for text, ubox, sig, target in named:
    v, unit = val_of(text, ubox)
    if v == 0: continue
    sign = -1 if v < 0 else 1; av = abs(v)
    n = None if sig == 'full' else int(sig)
    da, ka = digits_a(dec_of(av), n); db, kb = digits_b(av, n); assert (da, ka) == (db, kb)
    eng, pref, sci, plain, tt = forms(sign, da, ka, unit, target)
    cases.append([text, ubox, sig, target, eng, pref, sci, plain, tt])

json.dump({'cases': cases, 'note': 'fields: number text, unit box, significant figures, target prefix, engineering, SI prefix, scientific, plain value, target-prefix value'}, open('tests/sn_eng_vectors.json', 'w'), ensure_ascii=False)
print(len(cases), 'vectors')
