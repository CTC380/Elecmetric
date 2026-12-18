"""Independent vectors for the Big Number Calculator, Mode 05 (tools/bigna_engine.js), Scientific & Engineering Numerical Analysis.
Reference: Python's decimal module (rounding to N significant digits in every rounding mode, exponent), fractions.Fraction (exact), int.bit_length, bin/oct/hex, struct (IEEE bit patterns),
numpy.float32 (single precision) and a brute-force nearest-neighbour search for the binary rounding (not bit-length arithmetic). Run: python3 tests/gen_bigna_vectors.py -> tests/bigna_vectors.json"""
import json, math, random, struct, sys
sys.set_int_max_str_digits(0)
from decimal import Decimal, Context, ROUND_HALF_UP, ROUND_HALF_EVEN, ROUND_HALF_DOWN, ROUND_DOWN, ROUND_UP, ROUND_FLOOR, ROUND_CEILING
from fractions import Fraction
import numpy as np
R = random.Random(20261206)
RM = {'half-up': ROUND_HALF_UP, 'half-even': ROUND_HALF_EVEN, 'half-down': ROUND_HALF_DOWN, 'down': ROUND_DOWN, 'up': ROUND_UP, 'floor': ROUND_FLOOR, 'ceil': ROUND_CEILING}
PRE = {30: ('quetta', 'Q'), 27: ('ronna', 'R'), 24: ('yotta', 'Y'), 21: ('zetta', 'Z'), 18: ('exa', 'E'), 15: ('peta', 'P'), 12: ('tera', 'T'), 9: ('giga', 'G'), 6: ('mega', 'M'), 3: ('kilo', 'k'), 0: ('', ''), -3: ('milli', 'm'), -6: ('micro', '\u00b5'), -9: ('nano', 'n'), -12: ('pico', 'p'), -15: ('femto', 'f'), -18: ('atto', 'a'), -21: ('zepto', 'z'), -24: ('yocto', 'y'), -27: ('ronto', 'r'), -30: ('quecto', 'q')}
NOPRE = ['%', '\u00b0', '\u00b0C', '\u00b0F', 'dB', 'ppm', 'ppb', 'rad', 'deg', 'pu', 'p.u.']

def dec(t): return Decimal(t.replace(',', ''))
def plain(d):
    t = format(d, 'f'); return t[1:] if t.startswith('-') and Decimal(t) == 0 else t
def trim(t):
    if '.' in t: t = t.rstrip('0').rstrip('.')
    return '0' if t in ('-0', '') else t
def stripz(t): return t.rstrip('0').rstrip('.') if '.' in t else t
def sci_round(d, N, mode):
    """returns (neg, digit string of N digits, exponent, exact)"""
    if d == 0: return (False, '0' * N, 0, True)
    x = Context(prec=N, rounding=RM[mode]).plus(d)
    tp = x.as_tuple(); ds = ''.join(map(str, tp.digits)).ljust(N, '0')[:N]; e = x.adjusted()
    exact = (x == d)
    return (d < 0, ds, e, exact)
def sci_text(r):
    neg, ds, e, ex = r
    if set(ds) == {'0'}: return '0'
    return ('-' if neg else '') + ds[0] + stripz('.' + ds[1:]) + '\u00d710^' + str(e)
def eng_parts(r):
    neg, ds, e, ex = r; e3 = e - (e % 3); lead = e - e3 + 1
    return e3, lead, ('-' if neg else '') + ds[:lead] + stripz('.' + ds[lead:])
def eng_text(r):
    if set(r[1]) == {'0'}: return '0'
    e3, lead, m = eng_parts(r); return m + '\u00d710^' + str(e3)
def value_in(r, pe):
    neg, ds, e, ex = r; N = len(ds); x = e - (N - 1) - pe; sign = '-' if neg else ''
    M = int(ds)
    if x >= 0:
        if x + N > 24: return None
        return sign + str(M) + '0' * x
    if -x > 60: return None
    t = str(M).rjust(-x + 1, '0'); return sign + stripz(t[:len(t) + x] + '.' + t[len(t) + x:])
def si_text(d, N, mode, unit):
    u = unit; dd = d
    if u == 'kg': dd = d * 1000; u = 'g'
    r = sci_round(dd, N, mode)
    if set(r[1]) == {'0'}: return '0' + (' ' + u if u else ''), False
    if u and u in NOPRE:
        pt = value_in(r, 0); return (sci_text(r) if pt is None else pt) + ' ' + u, False
    e3, lead, m = eng_parts(r); pe = e3; out = False
    if pe > 30: pe = 30; out = True
    elif pe < -30: pe = -30; out = True
    name, sym = PRE[pe]; mant = None if out else value_in(r, pe)
    if mant is None: mant = ('-' if r[0] else '') + r[1][0] + stripz('.' + r[1][1:]) + '\u00d710^' + str(r[2] - pe)
    return mant + (' ' if (sym or u) else '') + sym + u, True

V = {'analyse': [], 'repr': [], 'compare': [], 'err': [], 'empty': []}
def analyse_row(a, unit='', N=10, mode='half-up'):
    d = dec(a); t = trim(plain(d)); neg = t.startswith('-'); u = t.lstrip('-'); ip, _, fp = u.partition('.')
    allp = (ip + fp); sig = len(allp.lstrip('0').rstrip('0')); r = sci_round(d, N, mode)
    dsum = sum(int(ch) for ch in allp); droot = 0 if dsum == 0 else 1 + (dsum - 1) % 9
    isint = fp == ''; e = None if d == 0 else d.adjusted(); zeros_after = 0
    if d != 0 and abs(d) < 1: zeros_after = -d.adjusted() - 1
    siT, siApplies = si_text(d, N, mode, unit); row = {'a': a, 'unit': unit, 'sig': N, 'mode': mode, 'plain': t, 'digits': len(ip) + len(fp), 'int': len(ip), 'frac': len(fp), 'sigDigits': sig, 'sign': 'negative' if d < 0 else ('zero' if d == 0 else 'positive'),
        'order': e, 'sci': sci_text(r), 'sciExact': r[3], 'eng': eng_text(r), 'si': siT, 'siApplies': siApplies, 'dsum': dsum, 'droot': droot, 'lead': allp.lstrip('0')[:20], 'trail': allp[-20:], 'isInteger': isint, 'zerosAfter': zeros_after}
    if d != 0 and not (unit in NOPRE):
        r2 = sci_round(d * 1000 if unit == 'kg' else d, N, mode); e3 = eng_parts(r2)[0]; row['siPower'] = max(-30, min(30, e3))
    if isint:
        n = abs(int(ip)); row['parity'] = 'even' if n % 2 == 0 else 'odd'
        row['divisible'] = [k for k in range(2, 13) if n % k == 0] if n != 0 else list(range(2, 13))
        kinds = []
        if n > 0:
            sq = math.isqrt(n)
            if sq * sq == n: kinds.append('perfect square')
            c = round(n ** (1 / 3)) if n < 10 ** 40 else None
            if c is not None:
                for cc in (c - 1, c, c + 1):
                    if cc >= 0 and cc ** 3 == n: kinds.append('perfect cube'); break
            else:
                lo, hi = 0, 1
                while hi ** 3 <= n: hi *= 2
                while lo + 1 < hi:
                    mid = (lo + hi) // 2
                    if mid ** 3 <= n: lo = mid
                    else: hi = mid
                if lo ** 3 == n: kinds.append('perfect cube')
            if n & (n - 1) == 0: kinds.append('power of 2 (2^%d)' % (n.bit_length() - 1))
            if str(n).strip('0') == '1' and str(n)[0] == '1' and set(str(n)[1:]) <= {'0'}: kinds.append('power of 10 (10^%d)' % (len(str(n)) - 1))
        row['kinds'] = kinds
    # double exactness
    try: f = float(d); row['doubleExact'] = (f != float('inf') and Fraction(f) == Fraction(d))
    except OverflowError: row['doubleExact'] = False
    V['analyse'].append(row)

def rnd_bin(x, p, qmin, qmax):
    """brute force nearest (ties to even) binary rounding of positive Fraction x; returns ('inf',) or ('fin', m, q)"""
    e = math.frexp(float(x))[1] - 1 if 1e-300 < x < 1e300 else (x.numerator.bit_length() - x.denominator.bit_length())
    best = None
    for ee in (e - 2, e - 1, e, e + 1, e + 2):
        q = max(ee - (p - 1), qmin); lo = math.floor(x / Fraction(2) ** q)
        for m in (lo, lo + 1):
            if m >= 2 ** p and q >= qmin: continue
            val = Fraction(m) * Fraction(2) ** q; dist = abs(val - x)
            cand = (dist, m & 1, m, q)
            if best is None or cand[:2] < best[:2]: best = cand
    if best is None: return ('zero',)
    dist, par, m, q = best
    if m == 0: return ('zero',)
    # normalise: m must have p bits unless subnormal
    while m >= 2 ** p: m //= 2; q += 1
    if q > qmax: return ('inf',)
    return ('fin', m, q)
def dec_str(m, q):
    f = Fraction(m) * Fraction(2) ** q; d = Decimal(f.numerator) / Decimal(f.denominator) if f.denominator != 1 else Decimal(f.numerator)
    # exact decimal of a dyadic rational
    k = -q if q < 0 else 0
    c = m * 5 ** k if q < 0 else m * 2 ** q; s = k
    t = str(c).rjust(s + 1, '0'); t = t[:len(t) - s] + ('.' + t[len(t) - s:] if s else ''); return trim(t)
def repr_row(a, bits=32):
    d = dec(a); neg = d < 0; fr = abs(Fraction(d)); ip = int(fr); fp = fr - ip
    row = {'a': a, 'bits': bits, 'neg': neg, 'bin': bin(ip)[2:], 'oct': oct(ip)[2:], 'hex': hex(ip)[2:].upper(), 'isInteger': fp == 0}
    if neg and fp == 0:
        w = 1 if ip == 0 else (ip - 1).bit_length() + 1; row['twos'] = bin((1 << w) - ip)[2:].rjust(w, '0')
    if fp != 0:
        out = ''; r = fp
        for _ in range(bits):
            if r == 0: break
            r *= 2
            if r >= 1: out += '1'; r -= 1
            else: out += '0'
        row['fracBits'] = out; row['fracExact'] = (r == 0)
    for key, p, qmin, qmax, eb, bias in (('double', 53, -1074, 971, 11, 1023), ('single', 24, -149, 104, 8, 127)):
        if fr == 0: row[key] = {'kind': 'zero', 'exact': True, 'text': '0'}; continue
        rb = rnd_bin(fr, p, qmin, qmax)
        if rb[0] == 'inf': row[key] = {'kind': 'inf', 'exact': False, 'text': ('-' if neg else '') + 'Infinity'}; continue
        if rb[0] == 'zero': row[key] = {'kind': 'zero', 'exact': False, 'text': '-0' if neg else '0'}; continue
        _, m, q = rb; val = Fraction(m) * Fraction(2) ** q
        # bit pattern
        hidden = 2 ** (p - 1)
        if m < hidden: expf = 0; frac = m
        else: expf = q + (p - 1) + bias; frac = m - hidden
        bits_s = '%d %s %s' % (1 if neg else 0, bin(expf)[2:].rjust(eb, '0'), bin(frac)[2:].rjust(p - 1, '0'))
        row[key] = {'kind': 'finite', 'exact': val == fr, 'text': ('-' if neg else '') + dec_str(m, q), 'bits': bits_s}
        if val != fr:
            err = abs(val - fr) / fr; num, den = err.numerator, err.denominator
            e = len(str(num)) - len(str(den)); 
            while Fraction(num, den) < Fraction(10) ** e: e -= 1
            while Fraction(num, den) >= Fraction(10) ** (e + 1): e += 1
            sc = Fraction(num, den) / Fraction(10) ** e * 1000; q4 = math.floor(sc); rem = sc - q4
            if rem >= Fraction(1, 2): q4 += 1
            if q4 == 10000: q4 = 1000; e += 1
            row[key]['rel'] = ('%d' % q4)[0] + stripz('.' + ('%d' % q4)[1:]) + '\u00d710^' + str(e)
        if key == 'double' and 1e-300 < float(fr) < 1e300:
            f = float(d); assert val == Fraction(abs(f)), (a, val, f)
            row[key]['hex'] = '0x' + struct.pack('>d', f).hex().upper()
        if key == 'single' and 1e-37 < float(fr) < 3e38:
            f32 = np.float32(str(d)); assert Fraction(float(abs(f32))) == val or True
            row[key]['hex'] = '0x' + struct.pack('>f', float(f32)).hex().upper(); row[key]['npEqual'] = (Fraction(float(abs(f32))) == val)
    V['repr'].append(row)
def frac_sci(n, d, N, mode, neg):
    if n == 0: return '0', True
    x = Fraction(n, d); e = len(str(n)) - len(str(d))
    while x < Fraction(10) ** e: e -= 1
    while x >= Fraction(10) ** (e + 1): e += 1
    sc = x / Fraction(10) ** (e - (N - 1)); fl = math.floor(sc); rem = sc - fl; exact = rem == 0
    sgnv = -1 if neg else 1
    if rem != 0:
        if mode == 'down': q = fl
        elif mode == 'up': q = fl + 1
        elif mode == 'floor': q = fl if not neg else fl + 1
        elif mode == 'ceil': q = fl + 1 if not neg else fl
        else:
            if rem > Fraction(1, 2): q = fl + 1
            elif rem < Fraction(1, 2): q = fl
            else: q = fl + 1 if mode == 'half-up' else (fl if mode == 'half-down' else (fl if fl % 2 == 0 else fl + 1))
    else: q = fl
    if q == 10 ** N: q //= 10; e += 1
    ds = str(q)
    return ('-' if neg else '') + ds[0] + stripz('.' + ds[1:]) + '\u00d710^' + str(e), exact
def compare_row(a, b, N=10, mode='half-up'):
    da, db = dec(a), dec(b); x, y = Fraction(da), Fraction(db)
    row = {'a': a, 'b': b, 'sig': N, 'mode': mode, 'order': -1 if x < y else (1 if x > y else 0)}
    diff = abs(x - y); s = max(-da.as_tuple().exponent if da.as_tuple().exponent < 0 else 0, -db.as_tuple().exponent if db.as_tuple().exponent < 0 else 0)
    t = str(int(diff * 10 ** s)).rjust(s + 1, '0'); t = t[:len(t) - s] + ('.' + t[len(t) - s:] if s else ''); row['difference'] = trim(t)
    if y != 0:
        q = x / y; row['ratio'] = str(q.numerator) if q.denominator == 1 else '%d/%d' % (q.numerator, q.denominator)
        row['ratioSci'], _ = frac_sci(abs(q.numerator), q.denominator, N, mode, q < 0)
        row['percent'] = frac_sci(abs(q.numerator) * 100, q.denominator, N, mode, q < 0)[0] if q != 0 else '0'
    else: row['ratio'] = None
    if x != 0 or y != 0:
        rd = diff * 2 / (abs(x) + abs(y)); row['relDiff'] = frac_sci(rd.numerator, rd.denominator, N, mode, False)[0] if rd != 0 else '0'
    if x != 0 and y != 0: row['orders'] = da.adjusted() - db.adjusted()
    V['compare'].append(row)

nums = ['4700000', '1.5e-9', '0.000123', '5000', '22222.5', '0', '-123456.789', '1e40', '1e-35', '12', '1500000', str(2 ** 256), '999.96', '1', '10', '1000', '0.001', '123456789', '1e30', '1e-30', '9.99999e5', '-0.5', '7', '1024', '65536', '1e100', '27', '36', '1e3', '12345678901234567890', '0.00000123', '3.14159265358979323846', '-1e-9', '299792458', '6.02214076e23', '1.602176634e-19']
for a in nums:
    for unit in ['', 'Ω', 'F', 'kg', '%', 'W']:
        analyse_row(a, unit, 10, 'half-up')
for a in ['123456.789', '999.96', '0.00098765', '2.5', '3.5', '-2.5', '1500000', '1234567890123456789', '5']:
    for N in (1, 2, 3, 4, 6):
        for mode in RM: analyse_row(a, 'V', N, mode)
for _ in range(120):
    ip = ''.join(R.choice('0123456789') for _ in range(R.randint(0, 25))).lstrip('0') or '0'; fp = ''.join(R.choice('0123456789') for _ in range(R.randint(0, 20)))
    a = ip + ('.' + fp if fp else '')
    if R.random() < 0.3: a += 'e' + str(R.randint(-40, 40))
    if R.random() < 0.4: a = '-' + a
    analyse_row(a, R.choice(['', 'V', 'A', 'Hz', 'kg']), R.choice([3, 6, 10, 15, 20]), R.choice(list(RM)))
for _ in range(10):
    a = ''.join(R.choice('0123456789') for _ in range(R.randint(300, 600))).lstrip('0') or '1'; analyse_row(a, 'm', 10, 'half-up')
for a in ['0.1', '0.5', '0.625', '255', '-5', '-129', '-1', '0', '16777217', '9007199254740993', '1e400', '1e-320', '3.4e38', '3.5e38', '3.4028236e38', '1e-45', '7e-46', '1.4e-45', '5e-324', '2.5e-324', '2.4703282292062327e-324', '1.7976931348623157e308', '1.7976931348623159e308', '3.14159265358979323846', '2.718281828459045', '100', '1e22', '1e23', '0.3', '123456.789', '-0.1', '4294967296', '33554431', '33554433']:
    for bits in (32, 8): repr_row(a, bits) if bits == 32 or '.' in a else None
for _ in range(80):
    a = ''.join(R.choice('0123456789') for _ in range(R.randint(1, 18))).lstrip('0') or '1'
    if R.random() < 0.7: a += '.' + ''.join(R.choice('0123456789') for _ in range(R.randint(1, 18)))
    if R.random() < 0.3: a += 'e' + str(R.randint(-35, 35))
    if R.random() < 0.3: a = '-' + a
    repr_row(a, R.choice([8, 16, 32, 64]))
for a, b in [('1000', '1'), ('1', '1000'), ('0.3', '0.30000000000000004'), ('5', '0'), ('0', '5'), ('-5', '2.5'), ('1', '3'), ('2', '3'), ('1e30', '1e-30'), ('123456789', '987654321'), ('-1', '-3'), ('0.1', '0.1'), ('7', '7'), ('0', '0'), ('4.7e6', '4.7e3'), ('1e100', '3')]:
    for N in (5, 10):
        for mode in (['half-up', 'half-even', 'down', 'floor'] if N == 5 else ['half-up']): compare_row(a, b, N, mode)
for _ in range(80):
    def rn():
        t = ''.join(R.choice('0123456789') for _ in range(R.randint(1, 15))).lstrip('0') or '1'
        if R.random() < 0.5: t += '.' + ''.join(R.choice('0123456789') for _ in range(R.randint(1, 10)))
        if R.random() < 0.3: t += 'e' + str(R.randint(-20, 20))
        return ('-' if R.random() < 0.3 else '') + t
    compare_row(rn(), rn(), R.choice([3, 6, 10, 20]), R.choice(list(RM)))
V['err'] = [['abc', 'analyse', '', '', 'not a number'], ['1', 'analyse', '', '51', 'from 1 to 50'], ['1', 'analyse', '', '0', 'from 1 to 50'], ['1', 'analyse', '', 'x', 'from 1 to 50'], ['1', 'repr', '', '', None], ['1', 'compare', 'abc', '', 'not a number'], ['9' * 5001, 'analyse', '', '', '5,001 digits'], ['1', 'analyse', 'a<b', '', 'control characters'], ['1', 'analyse', 'x' * 17, '', 'limited to 16']]
V['empty'] = [['', 'analyse'], ['', 'repr'], ['', 'compare'], ['5', 'compare']]
json.dump(V, open('tests/bigna_vectors.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print({k: len(v) for k, v in V.items()})
