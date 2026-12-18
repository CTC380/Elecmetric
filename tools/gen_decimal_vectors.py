"""Independent vectors for Mode 04 (Decimal Hours). Oracle: Python fractions + decimal (exact rational arithmetic), not the JavaScript engine.
Run: python3 tools/gen_decimal_vectors.py  -> tests/decimal_vectors.json"""
import json, random, sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from hvec import *
random.seed(20261205)
def dstr(fr, maxp=3):
    """random exact decimal string with up to maxp places"""
    return exact(fr, maxp)
def rnd_sec(fr): return math.floor(fr + Fraction(1, 2))
def inc_round(fr, inc, mode):
    u = Fraction(inc * 60); q = fr / u; k = math.floor(q); rem = q - k
    if mode == 'up' and rem > 0: k += 1
    elif mode == 'nearest' and rem * 2 >= 1: k += 1
    return k * u
def expect(R, places, inc, mode):
    w = rnd_sec(R)
    e = dict(words=words(w), hms=hms(w), hmsFull=hms(w, True), dec=fixed(R / 3600, places), decExact=exact(R / 3600, 10), decIsExact=_term(R / 3600), minutes=exact(R / 60, 10), seconds=exact(R, 6), sec=w, exactWhole=(R.denominator == 1))
    if inc:
        B = inc_round(R, inc, mode); bw = rnd_sec(B)
        e['billed'] = dict(hms=hms(bw), words=words(bw), dec=fixed(B / 3600, places), sec=bw)
    return e
def _term(fr):
    d = fr.denominator
    for p in (2, 5):
        while d % p == 0: d //= p
    return d == 1
cases = []
for i in range(3000):
    places = random.choice([0, 1, 2, 2, 2, 3, 4, 6]); inc = random.choice([0, 0, 0, 1, 5, 6, 10, 15, 30, 60]); mode = random.choice(['nearest', 'up', 'down'])
    if random.random() < 0.5:
        H_ = random.choice([0, 0, 1, 7, 8, 12, 24, 100, 999]) if random.random() < .85 else random.randrange(0, 5000); M_ = random.choice([0, 15, 30, 45, 59, 60, 90, 150, 999, random.randrange(60)]); S_ = random.choice([0, 0, 30, 59, 60, 3600, random.randrange(60)])
        h = Fraction(H_); m = Fraction(M_); s = Fraction(S_)
        if random.random() < 0.25: h += Fraction(random.randrange(0, 1000), 10 ** random.choice([1, 2, 3]))
        if random.random() < 0.25: m += Fraction(random.randrange(0, 1000), 10 ** random.choice([1, 2, 3]))
        if random.random() < 0.15: s += Fraction(random.randrange(0, 1000), 10 ** random.choice([1, 2, 3]))
        hs, ms, ss = (dstr(h) if h else ''), (dstr(m) if m else ''), (dstr(s) if s else '')
        if not (hs or ms or ss): continue
        R = Fraction(hs or 0) * 3600 + Fraction(ms or 0) * 60 + Fraction(ss or 0)
        cases.append(dict(dir='hms2dec', h=hs, m=ms, s=ss, dec='', places=places, inc=inc, rmode=mode, e=expect(R, places, inc, mode), carryM=(Fraction(ms or 0) >= 60), carryS=(Fraction(ss or 0) >= 60)))
    else:
        dfr = Fraction(random.randrange(0, 200000), 10 ** random.choice([0, 1, 2, 3, 4])); ds = dstr(dfr, 4)
        R = Fraction(ds) * 3600
        cases.append(dict(dir='dec2hms', h='', m='', s='', dec=ds, places=places, inc=inc, rmode=mode, e=expect(R, places, inc, mode)))
# spec reference table
for hh, mm in [(0, 15), (0, 30), (0, 45), (1, 15), (1, 30), (1, 45), (2, 30), (8, 30), (8, 45), (12, 30), (24, 0)]:
    R = Fraction(hh * 3600 + mm * 60); cases.append(dict(dir='hms2dec', h=str(hh), m=str(mm), s='', dec='', places=2, inc=0, rmode='nearest', e=expect(R, 2, 0, 'nearest')))
# lists
lists = []
for i in range(300):
    lines = []; tot = Fraction(0)
    for k in range(random.randrange(1, 8)):
        kind = random.choice(['clock', 'clock3', 'units', 'dec'])
        if kind == 'clock': a, b = random.randrange(0, 40), random.randrange(60); lines.append(f"{a}:{b:02d}"); tot += a * 3600 + b * 60
        elif kind == 'clock3': a, b, c = random.randrange(0, 40), random.randrange(60), random.randrange(60); lines.append(f"{a}:{b:02d}:{c:02d}"); tot += a * 3600 + b * 60 + c
        elif kind == 'units': a, b = random.randrange(0, 20), random.randrange(60); lines.append(f"{a}h {b}m"); tot += a * 3600 + b * 60
        else: d = Fraction(random.randrange(0, 4000), 100); lines.append(exact(d, 2)); tot += d * 3600
    pl = random.choice([0, 2, 3])
    lists.append(dict(text='\n'.join(lines), places=pl, dec=fixed(tot / 3600, pl), hms=hms(rnd_sec(tot)), n=len(lines)))
bad = [dict(dir='hms2dec', h=x[0], m=x[1], s=x[2], dec='') for x in [('-1', '', ''), ('abc', '', ''), ('', '', ''), ('1,5', '', ''), ('', '1e3', ''), ('1', 'x', ''), ('', '', '-5'), ('1..5', '', ''), ('9' * 41, '', '')]] + [dict(dir='dec2hms', h='', m='', s='', dec=x) for x in ['', '-8.5', '8,75', 'abc', '8.5h', '1e2']]
json.dump(dict(cases=cases, lists=lists, bad=bad), open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'decimal_vectors.json'), 'w'))
print(len(cases), 'cases;', len(lists), 'lists;', len(bad), 'invalid')
