"""Independent vectors for the Big Number Calculator, Mode 02 (tools/bigdec_engine.js), Big Decimal Calculator.
Written without the engine, with Python's fractions.Fraction (exact rationals) and the decimal module (parsing and notation). Run: python3 tests/gen_bigdec_vectors.py -> tests/bigdec_vectors.json
V.parse rows: [input text, plain text with the entered number of places, entered scale].
V.solve rows: [a, op, b, places, mode, trim text, keep text, exact(bool), analysis{digits,int,frac,sig,sign,sci,eng}, exactFraction|null, order|null, difference|null]
V.err rows: [a, op, b, places, text the error must contain].
Rounding of N/D to places: done on the exact Fraction with floor/ceil and exact comparisons with one half, then cross-checked against decimal with a precision large enough to need no earlier rounding."""
import json, random
from fractions import Fraction
from decimal import Decimal, Context, ROUND_HALF_UP, ROUND_HALF_EVEN, ROUND_HALF_DOWN, ROUND_DOWN, ROUND_UP, ROUND_FLOOR, ROUND_CEILING, localcontext
import math
R = random.Random(20261203)
RM = {'half-up': ROUND_HALF_UP, 'half-even': ROUND_HALF_EVEN, 'half-down': ROUND_HALF_DOWN, 'down': ROUND_DOWN, 'up': ROUND_UP, 'floor': ROUND_FLOOR, 'ceil': ROUND_CEILING}

def dec(t):
    t = t.replace(',', '').replace('\u2212', '-')
    return Decimal(t)
def scale_of(d):
    e = d.as_tuple().exponent
    return -e if e < 0 else 0
def plain(d):
    t = format(d, 'f')
    return t[1:] if t.startswith('-') and Decimal(t) == 0 else t
def trim(t):
    if '.' in t: t = t.rstrip('0').rstrip('.')
    return '0' if t in ('-0', '') else t

def fr(d): return Fraction(d)
def rnd(x, places, mode):
    y = x * 10 ** places
    fl = math.floor(y); ce = math.ceil(y)
    if fl == ce: return fl
    if mode == 'floor': return fl
    if mode == 'ceil': return ce
    if mode == 'down': return fl if y > 0 else ce
    if mode == 'up': return ce if y > 0 else fl
    d_lo, d_hi = y - fl, ce - y
    if d_lo < d_hi: return fl
    if d_hi < d_lo: return ce
    if mode == 'half-up': return ce if y > 0 else fl
    if mode == 'half-down': return fl if y > 0 else ce
    return fl if fl % 2 == 0 else ce
def fmt_int_scale(q, s):
    neg = q < 0; d = str(abs(q)).rjust(s + 1, '0')
    t = (d[:len(d) - s] + ('.' + d[len(d) - s:] if s else ''))
    return ('-' if neg and q != 0 else '') + t
def notation(t):
    d = Decimal(t)
    if d == 0: return ['0', '0']
    c = Context(prec=10, rounding=ROUND_HALF_UP)
    x = c.plus(Decimal(abs(d)))
    tp = x.as_tuple(); m = ''.join(map(str, tp.digits)).rstrip('0') or '0'; exp = x.adjusted()
    sg = '-' if d < 0 else ''
    sci = sg + m[0] + ('.' + m[1:] if len(m) > 1 else '') + '\u00d710^' + str(exp)
    e3 = exp - (exp % 3); lead = exp - e3 + 1
    ip = m[:lead].ljust(lead, '0'); fp = m[lead:]
    eng = sg + ip + ('.' + fp if fp else '') + '\u00d710^' + str(e3)
    return [sci, eng]
def analysis(t):
    tt = trim(t); neg = tt.startswith('-'); u = tt.lstrip('-')
    ip, _, fp = u.partition('.')
    allp = (ip + fp).lstrip('0'); sig = len(allp.rstrip('0'))
    sci, eng = notation(tt)
    return {'digits': len(ip) + len(fp), 'int': len(ip), 'frac': len(fp), 'sig': sig, 'sign': 'negative' if neg else ('zero' if Decimal(tt) == 0 else 'positive'), 'sci': sci, 'eng': eng}
def frac_text(x):
    return str(x.numerator) if x.denominator == 1 else '%d/%d' % (x.numerator, x.denominator)

def rnum(maxint=12, maxfrac=12):
    ip = ''.join(R.choice('0123456789') for _ in range(R.randint(0, maxint))).lstrip('0') or '0'
    fp = ''.join(R.choice('0123456789') for _ in range(R.randint(0, maxfrac)))
    t = ip + ('.' + fp if fp else '')
    if R.random() < 0.15: t = t + 'e' + str(R.randint(-6, 6))
    if R.random() < 0.4: t = '-' + t
    return t

def solve(a, op, b, places, mode):
    da, db = dec(a), dec(b); x, y = fr(da), fr(db)
    sa, sb = scale_of(da), scale_of(db)
    if op == 'add': v = x + y; s = max(sa, sb)
    elif op == 'sub': v = x - y; s = max(sa, sb)
    elif op == 'mul': v = x * y; s = sa + sb
    elif op == 'div':
        q = rnd(x / y, places, mode); s = places
        v = Fraction(q, 10 ** places)
        exact = (x / y) * 10 ** places == q
        keep = fmt_int_scale(q, places); t = trim(keep)
        # cross-check with decimal, precision large enough that no earlier rounding happens
        with localcontext() as ctx:
            ctx.prec = 2 * (len(a) + len(b)) + places + 80 + abs(int(da.adjusted())) + abs(int(db.adjusted()))
            if ctx.prec < 10000:
                z = da / db
                ctx.rounding = RM[mode]
                z = z.quantize(Decimal(1).scaleb(-places))
                zt = format(z, 'f')
                if Decimal(zt) == 0: zt = zt.lstrip('-')
                assert zt == keep, (a, b, places, mode, zt, keep)
        return t, keep, exact, analysis(keep), frac_text(x / y), None, None
    else:
        raise ValueError
    keep = fmt_int_scale(int(v * 10 ** s), s)
    assert Fraction(keep) == v
    return trim(keep), keep, True, analysis(keep), None, None, None

rows = []; parse = []; errs = []
def add(a, op, b, places=20, mode='half-up'):
    t, k, ex, an, ef, _, _ = solve(a, op, b, places, mode)
    rows.append([a, op, b, places, mode, t, k, ex, an, ef, None, None])
def add_cmp(a, b):
    da, db = dec(a), dec(b); x, y = fr(da), fr(db)
    order = -1 if x < y else (1 if x > y else 0)
    s = max(scale_of(da), scale_of(db)); diff = abs(x - y)
    keep = fmt_int_scale(int(diff * 10 ** s), s)
    rows.append([a, 'cmp', b, 20, 'half-up', trim(keep), keep, True, analysis(keep), None, order, trim(keep)])

# CEO note vectors
for a, op, b in [('0.1', 'add', '0.2'), ('999999999999999999', 'add', '1'), ('123456789', 'mul', '987654321'), ('100', 'div', '7'), ('0.1', 'mul', '0.1'), ('1', 'sub', '0.9'), ('1e50', 'mul', '1e25'), ('12345678901234567890', 'add', '98765432109876543210'), ('1.50', 'add', '2.50'), ('-0.1', 'add', '0.1'), ('0', 'mul', '-5.5'), ('1e-30', 'add', '1e30')]:
    add(a, op, b)
for a, b, p in [('1', '7', 20), ('1', '3', 10), ('1', '8', 3), ('1', '8', 2), ('2', '3', 0), ('1', '6', 12), ('22', '7', 30), ('1', '1024', 10), ('1', '1024', 5), ('0.5', '0.25', 2), ('-1', '3', 4), ('1', '-3', 4), ('-1', '-3', 4), ('0', '5', 5), ('1', '1e-5', 3), ('1e-5', '1', 3), ('5', '7', 0), ('1', '3000', 2), ('12.345', '0.5', 1), ('2.5', '1', 0), ('3.5', '1', 0), ('-2.5', '1', 0), ('0.125', '1', 2), ('0.375', '1', 2), ('-0.125', '1', 2)]:
    for m in RM: add(a, 'div', b, p, m)
for a, b in [('0.1', '0.1'), ('0.10', '0.1'), ('1e-1', '0.1'), ('-0.5', '0.5'), ('0.30000000000000004', '0.3'), ('123456789.123456789', '123456789.123456788'), ('-0', '0'), ('1e50', '1e49'), ('-1e-50', '-1e-51')]:
    add_cmp(a, b)
for _ in range(220):
    a, b = rnum(), rnum()
    op = R.choice(['add', 'sub', 'mul', 'div', 'div', 'cmp'])
    if op == 'cmp': add_cmp(a, b)
    elif op == 'div':
        if dec(b) == 0: continue
        add(a, op, b, R.randint(0, 40), R.choice(list(RM)))
    else: add(a, op, b)
# long operands
for _ in range(12):
    a = rnum(300, 300); b = rnum(300, 300)
    add(a, R.choice(['add', 'sub', 'mul']), b)
    if dec(b) != 0: add(a, 'div', b, R.randint(0, 200), R.choice(list(RM)))
for t in ['0.1', '.5', '5.', '+7', '-0.0', '1,234,567.89', '1.5e-3', '23E18', '3.5e19', '0.000100', '000012.5', '1e0', '2.50e1', '-1.25E+2', '\u22125.5', '1e-20', '12345678901234567890.12345678901234567890', '0e5', '0.0e-3']:
    d = dec(t); parse.append([t, plain(d), scale_of(d)])
for a, op, b, p, sub in [('abc', 'add', '1', 20, 'not a number'), ('1', 'add', '1.2.3', 20, 'not a number'), ('1,23', 'add', '1', 20, 'commas'), ('1', 'div', '0', 20, 'Division by zero'), ('1', 'div', '0.000', 20, 'Division by zero'), ('1', 'div', '2', 2001, 'from 0 to 2,000'), ('1', 'div', '2', -1, 'from 0 to 2,000'), ('1', 'div', '2', 'x', 'from 0 to 2,000'), ('1' * 5001, 'add', '1', 20, '5,001 digits'), ('1e5000', 'add', '1', 20, '5,001 digits'), ('1e-5000', 'add', '1', 20, 'written out'), ('1e99999999', 'add', '1', 20, 'too large'), ('1', 'add', 'e5', 20, 'not a number'), ('1', 'add', '-', 20, 'not a number')]:
    errs.append([a, op, b, p, sub])
json.dump({'parse': parse, 'solve': rows, 'err': errs, 'empty': [['', 'add', '1'], ['1', 'add', ''], ['', 'cmp', ''], ['  ', 'mul', '2']]}, open('tests/bigdec_vectors.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'solve vectors,', len(parse), 'parse,', len(errs), 'errors')
