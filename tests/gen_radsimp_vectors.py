"""Independent vectors for the Root Calculator, Mode 04 (tools/radsimp_engine.js), Root Simplification: c * root_k(x).
Written without the engine. The expected exact form is NOT built from the engine's route (simplify the radical of x, then multiply the coefficient). It comes from the
other direction: the whole expression is put under one root, W = |c|^k * |x|, and W is simplified from sympy.factorint of its numerator and denominator (helpers
`exact_form`, `dec_text` of tests/gen_nthroot_vectors.py, each exact form confirmed against sympy's sp.root to 120 digits and its radicand checked to be in simplest form).
c * root_k(x) = sign * root_k(W), so the two routes must agree. The decimal comes from mpmath at 300 digits cross-checked against Python's decimal module, rounded half up.
Row of V.solve: [coefficient typed ('' for 1), radicand typed, index k, places, exact text, perfect (bool), decimal text, entire-radical text or '' , radicand as signed fraction text,
 reduced index text or '', coefficient as fraction text]
V.powers: [radicand typed, [indices 2..12 for which |x| is a perfect power, as text of the root of |x|], largest e (0 when none, -1 for 1), base text]
V.noreal: [coefficient typed, radicand typed, index] negative radicand, even index. V.badcoeff: unreadable coefficient texts. V.empty: blank radicands.
Run: python3 tests/gen_radsimp_vectors.py -> tests/radsimp_vectors.json"""
import json, random, math, re
from fractions import Fraction as Fr
from decimal import Decimal
import sympy as sp

_src = open('tests/gen_nthroot_vectors.py', encoding='utf-8').read().split('def row(')[0]
exec(compile(_src, 'gen_nthroot_vectors_helpers', 'exec'))   # imports, R, sup, sym, txt, exact_form, fixed, true_root, dec_text
R = random.Random(20261128)

def parse(t):
    t = t.strip()
    if t == '': return Fr(1)
    if '/' in t:
        a, b = t.split('/'); return Fr(Decimal(a)) / Fr(Decimal(b))
    return Fr(Decimal(t))

def expect(ct, xt, k, p):
    c, x = parse(ct), parse(xt)
    neg_x = x < 0
    if neg_x and k % 2 == 0: return None
    if len(str(abs(x.numerator))) > 60 or len(str(x.denominator)) > 60: return None
    if abs(c) > 0 and len(str(abs(c.numerator))) * k > 20000: return None
    if c == 0 or x == 0: return [ct, xt, k, p, '0', True, '0', '', txt(x), '', txt(c)]
    W = abs(c) ** k * abs(x)
    if len(str(W.numerator)) > 3000: return None
    neg = (c < 0) != neg_x
    sW = -W if (neg and k % 2 == 1) else W
    ex, perf, red = exact_form(sW, k)
    if neg and k % 2 == 0:
        ex = '-' + ex if not ex.startswith('-') else ex
    dec = dec_text(sW, k, p, perf)
    if neg and k % 2 == 0 and not dec.startswith('-') and re.search('[1-9]', dec): dec = '-' + dec
    entire = ''
    if not perf and not (abs(c) == 1) and len(str(W.numerator)) + len(str(W.denominator)) <= 40:
        entire = ('-' if neg else '') + sym(k) + (txt(W) if W.denominator == 1 else '(' + txt(W) + ')')
    return [ct, xt, k, p, ex, perf, dec, entire, txt(x), red, txt(c)]

solve, seen = [], set()
def add(ct, xt, k, p=8):
    key = (ct, xt, k, p)
    if key in seen: return
    r = expect(ct, xt, k, p)
    if r is None: return
    seen.add(key); solve.append(r)

# 1. the CEO note
for t, k in [('144', 2), ('81', 2), ('2', 2), ('27', 3), ('-27', 3), ('81', 4), ('32', 5), ('64', 6), ('128', 7), ('256', 8), ('48', 4), ('72', 2), ('0.125', 3), ('25', 1), ('-8', 3), ('1024', 10)]:
    add('', t, k)
# 2. worked cases with a coefficient
for ct, xt, k in [('3', '72', 2), ('-3', '12', 2), ('2', '48', 4), ('-2', '-96', 5), ('1/2', '8', 2), ('5', '-32', 5), ('0', '5', 3), ('2', '0.0625', 4), ('3/4', '50', 2), ('0.5', '18', 2),
                  ('-1', '8', 3), ('-1', '-8', 3), ('1', '200', 2), ('7', '1', 5), ('10', '0.001', 3), ('2/3', '27/8', 3), ('4', '9', 4), ('2', '8', 6), ('-5', '0', 2), ('100', '2', 2)]:
    add(ct, xt, k)
# 3. every index 2..16 and larger ones, coefficient 1 and a small coefficient
for k in list(range(2, 17)) + [20, 24, 25, 30, 48, 50, 64, 96, 100, 192, 500, 999, 1000]:
    for xt in ['12', '72', '128', '1000', '5', '0.5', '3/8', '-12', '-1000', '4096', '1e6']:
        add('', xt, k); add('2', xt, k); add('-3/2', xt, k)
# 4. random whole numbers, decimals and fractions
def rnd_x():
    t = R.random()
    if t < 0.55:
        v = R.choice([R.randint(1, 100), R.randint(1, 5000), R.randint(1, 10 ** 7)])
        if R.random() < 0.25: v = v ** R.choice([2, 3, 4]) * R.choice([1, 1, 2, 3, 5])
        return str(v) if R.random() < 0.85 else '-' + str(v)
    if t < 0.75: return '%d.%d' % (R.randint(0, 99), R.randint(1, 999))
    a, b = R.randint(1, 60), R.randint(2, 60)
    if R.random() < 0.3: a, b = a * a * R.choice([1, 2, 3]), b * b
    return '%d/%d' % (a, b)
def rnd_c():
    t = R.random()
    if t < 0.3: return ''
    if t < 0.7: return str(R.choice([1, -1, 2, -2, 3, -3, 4, 5, -5, 6, 7, 10, 12, -12]))
    if t < 0.85: return '%d/%d' % (R.randint(1, 9), R.randint(2, 9))
    return '%d.%d' % (R.randint(0, 9), R.randint(1, 99))
while len(solve) < 2200:
    k = R.choice([2, 2, 2, 3, 3, 3, 4, 4, 5, 5, 6, 7, 8, 9, 10, 12, R.randint(13, 40)])
    add(rnd_c(), rnd_x(), k, R.choice([0, 2, 4, 6, 8, 8, 8, 10, 15, 20]))

powers = []
for xt in ['1', '4', '8', '16', '27', '32', '64', '81', '125', '128', '256', '729', '1024', '4096', '65536', '12', '72', '48', '1/4', '1/8', '27/64', '16/81', '0.0625', '0.125', '0.25', '2', '-8', '-32', '-64', '64/729', '2/9', '100']:
    x = abs(parse(xt)); n, d = x.numerator, x.denominator
    ks = []
    for k in range(2, 13):
        rn, pn = sp.integer_nthroot(n, k); rd, pd = sp.integer_nthroot(d, k)
        if pn and pd and (parse(xt) > 0 or k % 2 == 1): ks.append([k, ('-' if parse(xt) < 0 else '') + txt(Fr(rn, rd))])
    if x == 1: e, base = -1, '1'
    else:
        ex = {}
        for p_, e_ in sp.factorint(n).items(): ex[p_] = ex.get(p_, 0) + e_
        for p_, e_ in sp.factorint(d).items(): ex[p_] = ex.get(p_, 0) + e_
        g = 0
        for e_ in ex.values(): g = math.gcd(g, e_)
        if g < 2: e, base = 0, ''
        else:
            e = g; bn = 1; bd = 1
            for p_, e_ in sp.factorint(n).items(): bn *= p_ ** (e_ // g)
            for p_, e_ in sp.factorint(d).items(): bd *= p_ ** (e_ // g)
            base = txt(Fr(bn, bd))
    powers.append([xt, ks, e, base])

noreal = [[ct, xt, k] for ct in ['', '2', '-3'] for xt, k in [('-9', 2), ('-16', 4), ('-1', 2), ('-0.25', 2), ('-1/4', 2), ('-72', 2), ('-1296', 4), ('-64', 6), ('-2', 10)]]
badcoeff = ['abc', '1/0', '1//2', '2^3', '--2', '1.2.3', '3x', '1 2 3', 'e', '∞']
empty = ['', '   ']
json.dump({'solve': solve, 'powers': powers, 'noreal': noreal, 'badcoeff': badcoeff, 'empty': empty}, open('tests/radsimp_vectors.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(len(solve), 'solve vectors,', len(powers), 'power rows')
