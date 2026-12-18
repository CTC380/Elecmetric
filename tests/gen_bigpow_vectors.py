"""Independent vectors for the Big Number Calculator, Mode 03 (tools/bigpow_engine.js), Power, Root & Factorial.
Written without the engine: Python ints, fractions.Fraction (exact), math.factorial, and the decimal module for notation. Roots are found by binary search on exact integer comparisons (not Newton) and
rounded by comparing the exact n-th power of the midpoint with the exact radicand. Run: python3 tests/gen_bigpow_vectors.py -> tests/bigpow_vectors.json
V.solve rows: [a, op, b, places, mode, trim text, keep text, exact(bool), analysis{digits,int,frac,sig,sign,sci,eng}, rational|null, exactFraction|null, trailingZeros|null]
V.err rows: [a, op, b, places, text the error must contain]."""
import json, random, math, sys
sys.set_int_max_str_digits(0)
from fractions import Fraction
from decimal import Decimal, Context, ROUND_HALF_UP
R = random.Random(20261204)
MODES = ['half-up', 'half-even', 'half-down', 'down', 'up', 'floor', 'ceil']

def dec(t): return Decimal(t.replace(',', ''))
def scale_of(d):
    e = d.as_tuple().exponent
    return -e if e < 0 else 0
def trim(t):
    if '.' in t: t = t.rstrip('0').rstrip('.')
    return '0' if t in ('-0', '') else t
def fmt_int_scale(q, s):
    neg = q < 0; d = str(abs(q)).rjust(s + 1, '0')
    return ('-' if neg and q != 0 else '') + d[:len(d) - s] + ('.' + d[len(d) - s:] if s else '')
def notation(t):
    d = Decimal(t)
    if d == 0: return ['0', '0']
    c = Context(prec=10, rounding=ROUND_HALF_UP)
    x = c.plus(Decimal(abs(d))); tp = x.as_tuple(); m = ''.join(map(str, tp.digits)).rstrip('0') or '0'; exp = x.adjusted(); sg = '-' if d < 0 else ''
    sci = sg + m[0] + ('.' + m[1:] if len(m) > 1 else '') + '\u00d710^' + str(exp)
    e3 = exp - (exp % 3); lead = exp - e3 + 1
    ip = m[:lead].ljust(lead, '0'); fp = m[lead:]
    return [sci, sg + ip + ('.' + fp if fp else '') + '\u00d710^' + str(e3)]
def analysis(t):
    tt = trim(t); neg = tt.startswith('-'); u = tt.lstrip('-'); ip, _, fp = u.partition('.')
    sig = len((ip + fp).lstrip('0').rstrip('0')); sci, eng = notation(tt)
    return {'digits': len(ip) + len(fp), 'int': len(ip), 'frac': len(fp), 'sig': sig, 'sign': 'negative' if neg else ('zero' if Decimal(tt) == 0 else 'positive'), 'sci': sci, 'eng': eng}
def rnd(x, places, mode):
    y = x * 10 ** places; fl = math.floor(y); ce = math.ceil(y)
    if fl == ce: return fl
    if mode == 'floor': return fl
    if mode == 'ceil': return ce
    if mode == 'down': return fl if y > 0 else ce
    if mode == 'up': return ce if y > 0 else fl
    lo, hi = y - fl, ce - y
    if lo < hi: return fl
    if hi < lo: return ce
    if mode == 'half-up': return ce if y > 0 else fl
    if mode == 'half-down': return fl if y > 0 else ce
    return fl if fl % 2 == 0 else ce

def kth_floor(x, k):
    """largest integer r >= 0 with r**k <= x (x a non-negative int): binary search"""
    lo, hi = 0, 1
    while hi ** k <= x: hi *= 2
    while lo + 1 < hi:
        mid = (lo + hi) // 2
        if mid ** k <= x: lo = mid
        else: hi = mid
    return lo
def root_val(x, k, places, mode):
    """x Fraction (sign allowed for odd k). returns (scaled int result, exact bool)"""
    neg = x < 0; ax = abs(x); y = ax * 10 ** (k * places)          # root of y is the scaled magnitude
    r0 = kth_floor(math.floor(y), k)
    exact = Fraction(r0) ** k == y
    if exact: q = r0
    else:
        mid = Fraction(2 * r0 + 1, 2)
        # candidates on the signed line
        lo_mag, hi_mag = r0, r0 + 1
        if mode == 'floor': mag = hi_mag if neg else lo_mag
        elif mode == 'ceil': mag = lo_mag if neg else hi_mag
        elif mode == 'down': mag = lo_mag
        elif mode == 'up': mag = hi_mag
        else:
            cmpv = mid ** k - y          # >0: root below the midpoint
            if cmpv > 0: mag = lo_mag
            elif cmpv < 0: mag = hi_mag
            else: mag = hi_mag if mode == 'half-up' else (lo_mag if mode == 'half-down' else (lo_mag if lo_mag % 2 == 0 else hi_mag))
        q = mag
    return (-q if neg else q), exact
def perfect(n, k):
    r = kth_floor(n, k); return r if r ** k == n else None

rows = []; errs = []
def row(a, op, b, places, mode, trimt, keept, exact, rational=None, ef=None, tz=None):
    rows.append([a, op, b, places, mode, trimt, keept, exact, analysis(keept), rational, ef, tz])
def add_pow(a, e, places=20, mode='half-up'):
    x = Fraction(dec(a)); s = scale_of(dec(a))
    if e >= 0:
        v = x ** e; sc = s * e; keep = fmt_int_scale(int(v * 10 ** sc), sc); assert Fraction(keep) == v
        row(a, 'pow', str(e), places, mode, trim(keep), keep, True)
    else:
        v = x ** e; q = rnd(v, places, mode); keep = fmt_int_scale(q, places); ex = v * 10 ** places == q
        row(a, 'pow', str(e), places, mode, trim(keep), keep, ex, None, '%d/%d' % (v.numerator, v.denominator) if v.denominator != 1 else str(v.numerator))
def add_sq(a):
    x = Fraction(dec(a)); s = scale_of(dec(a)); v = x * x; sc = 2 * s; keep = fmt_int_scale(int(v * 10 ** sc), sc); row(a, 'sq', '', 20, 'half-up', trim(keep), keep, True)
def add_root(a, k, places, mode):
    op = 'sqrt' if k == 2 else 'cbrt' if k == 3 else 'root'
    x = Fraction(dec(a)); q, ex = root_val(x, k, places, mode); keep = fmt_int_scale(q, places)
    n, d = abs(x).numerator, x.denominator; r1, r2 = perfect(n, k), perfect(d, k); rational = r1 is not None and r2 is not None
    ef = None
    if rational: ef = ('-' if x < 0 else '') + (str(r1) if r2 == 1 else '%d/%d' % (r1, r2))
    if x == 0: rational = True; ef = '0'
    row(a, op, str(k) if op == 'root' else '', places, mode, trim(keep), keep, ex, rational, ef)
def add_fact(n):
    f = math.factorial(n); s = str(f); tz = len(s) - len(s.rstrip('0')); row(str(n), 'fact', '', 20, 'half-up', s, s, True, None, None, tz)

for a, e in [('2', 256), ('2', 100), ('10', 1000), ('1.1', 100), ('-3', 5), ('-3', 4), ('0', 0), ('0', 5), ('1', 999), ('-1', 999), ('0.5', 10), ('1.5', 7), ('12345.6789', 9), ('2', 0), ('7', 1), ('1e3', 4), ('0.001', 3), ('999999999999999999', 3), ('-0.1', 3)]: add_pow(a, e)
for a, e, p in [('2', -10, 20), ('2', -10, 5), ('2', -1, 0), ('3', -2, 10), ('-3', -3, 10), ('1.5', -3, 10), ('0.5', -5, 3), ('10', -5, 8), ('10', -5, 2), ('7', -1, 30), ('-2', -2, 4), ('0.25', -2, 6), ('1e-3', -2, 4)]:
    for m in (MODES if (a, e, p) in [('3', -2, 10), ('-3', -3, 10), ('7', -1, 30)] else ['half-up']): add_pow(a, e, p, m)
for a in ['999999', '0', '-5', '1.5', '0.1', '12345678901234567890', '-0.25', '1e10', '2.50']: add_sq(a)
for a, k, p in [('144', 2, 20), ('2', 2, 8), ('2', 2, 30), ('123456789', 2, 10), ('123456789', 3, 10), ('0.0001', 2, 2), ('0.0001', 2, 1), ('0.25', 2, 0), ('0', 2, 5), ('1', 3, 5), ('-8', 3, 5), ('-9', 3, 6), ('27', 3, 0), ('2', 3, 40), ('1e6', 2, 3), ('625', 4, 5), ('2', 10, 15), ('1024', 10, 0), ('-32', 5, 5), ('0.008', 3, 2), ('0.008', 3, 1), ('7', 7, 12), ('3.5', 2, 12), ('1e-7', 2, 12)]:
    for m in MODES: add_root(a, k, p, m)
for n in [0, 1, 2, 3, 5, 10, 20, 25, 50, 69, 70, 99, 100, 101, 170, 171, 500, 1000, 2000, 5000]: add_fact(n)
for _ in range(150):
    k = R.choice([2, 2, 3, 4, 5, 7])
    ip = ''.join(R.choice('0123456789') for _ in range(R.randint(0, 14))).lstrip('0') or '0'; fp = ''.join(R.choice('0123456789') for _ in range(R.randint(0, 8)))
    a = ip + ('.' + fp if fp else '')
    if k % 2 == 1 and R.random() < 0.3: a = '-' + a
    add_root(a, k, R.randint(0, 25), R.choice(MODES))
for _ in range(60):
    ip = ''.join(R.choice('0123456789') for _ in range(R.randint(1, 6))).lstrip('0') or '1'; fp = ''.join(R.choice('0123456789') for _ in range(R.randint(0, 4))); a = ip + ('.' + fp if fp else '')
    if R.random() < 0.4: a = '-' + a
    if Decimal(a) == 0: continue
    e = R.randint(-12, 25); add_pow(a, e, R.randint(0, 30), R.choice(MODES))
# perfect powers: random k-th powers and their reciprocals
for _ in range(25):
    k = R.choice([2, 3, 4, 5]); r = R.randint(1, 10 ** 6); sc = R.randint(0, 3)
    a = fmt_int_scale(r ** k * (10 ** (sc * (k - 1)) if False else 1), 0)
    add_root(a, k, R.randint(0, 6), 'half-up')
    d = Decimal(r) / (10 ** sc); aa = format(d ** k, 'f') if sc else a
    add_root(aa, k, sc + 2, 'half-up')
errs = [['-4', 'sqrt', '', 20, 'not a real number'], ['-16', 'root', '4', 20, 'not a real number'], ['-3', 'fact', '', 20, 'negative'], ['2.5', 'fact', '', 20, 'whole numbers'], ['5001', 'fact', '', 20, '5,000'], ['0', 'pow', '-1', 20, 'division by zero'], ['2', 'pow', '0.5', 20, 'root operation'], ['2', 'pow', '1000001', 20, '1,000,000'], ['2', 'pow', '100000', 20, '30,103 digits'], ['2', 'root', '1', 20, 'from 2 to 1,000'], ['2', 'root', '1001', 20, 'from 2 to 1,000'], ['2', 'root', '2.5', 20, 'not a whole number'], ['2', 'sqrt', '', 2001, 'from 0 to 2,000'], ['abc', 'sqrt', '', 20, 'not a number'], ['2', 'pow', 'x', 20, 'not a number'], ['7', 'root', '1000', 2000, 'The limit is 60,000'], ['9' * 5001, 'sq', '', 20, '5,001 digits'], ['1e-4999', 'pow', '-5', 20, 'limits results']]
json.dump({'solve': rows, 'err': errs, 'empty': [['', 'sqrt', ''], ['', 'fact', ''], ['2', 'pow', ''], ['2', 'root', ''], ['  ', 'sq', '']]}, open('tests/bigpow_vectors.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'solve vectors,', len(errs), 'errors')
