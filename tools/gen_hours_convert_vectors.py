"""Independent vectors for Mode 05 (Hours, Minutes & Seconds Converter). Oracle: Python fractions + decimal (exact rational arithmetic).
Run: python3 tools/gen_hours_convert_vectors.py  -> tests/hours_convert_vectors.json"""
import json, random, sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from hvec import *
random.seed(20261206)
F = {'wk': Fraction(604800), 'd': Fraction(86400), 'h': Fraction(3600), 'min': Fraction(60), 's': Fraction(1), 'ms': Fraction(1, 1000)}
def expect(R, places):
    w = math.floor(R + Fraction(1, 2))
    rows = {k: [fixed(R / f, places), exact(R / f, max(places, 6)), exact(R / f, 40) == exact(R / f, max(places, 6)) and _term(R / f)] for k, f in F.items()}
    return dict(rows={k: [v[0], v[1], v[2]] for k, v in rows.items()}, words=words(w), hms=hms(w), hmsFull=hms(w, True), dec=fixed(R / 3600, places), decExact=exact(R / 3600, 10), minutes=exact(R / 60, 10), seconds=exact(R, 6))
def _term(fr):
    d = fr.denominator
    for p in (2, 5):
        while d % p == 0: d //= p
    return d == 1
cases = []
for i in range(3500):
    unit = random.choice(list(F) + ['hms']); places = random.choice([0, 1, 2, 2, 3, 4, 6, 10])
    if unit == 'hms':
        hh = random.choice([0, 1, 8, 30, 100, random.randrange(0, 5000)]); mm = random.randrange(60); ss = random.choice([None, None, random.randrange(60)])
        txt = f"{hh}:{mm:02d}" + (f":{ss:02d}" if ss is not None else ''); R = Fraction(hh * 3600 + mm * 60 + (ss or 0))
    else:
        mag = random.choice([1, 10, 100, 10000, 10 ** 7, 10 ** 12]); den = random.choice([1, 1, 10, 100, 1000, 10 ** 4])
        v = Fraction(random.randrange(0, 1000 * mag), den); txt = exact(v, 4); R = Fraction(txt) * F[unit]
    cases.append(dict(value=txt, unit=unit, places=places, e=expect(R, places)))
for v, u in [('2.5', 'h'), ('150', 'min'), ('7200', 's'), ('3', 'd'), ('1', 'wk'), ('86400000', 'ms'), ('0', 's'), ('8:45', 'hms'), ('24', 'h'), ('1,000', 'min'), ('0.1', 'h')]:
    R = Fraction(v.replace(',', '')) * F[u] if u != 'hms' else Fraction(8 * 3600 + 45 * 60)
    cases.append(dict(value=v, unit=u, places=2, e=expect(R, 2)))
bad = [['', 'h'], ['-5', 'h'], ['abc', 'h'], ['1,5', 'min'], ['1e3', 's'], ['', 'hms'], ['2', 'hms'], ['2.5', 'hms'], ['0:75', 'hms'], ['2:30:75', 'hms'], ['5', 'fortnight'], ['9' * 41, 'h'], ['1..2', 'h'], ['2h', 'h']]
json.dump(dict(cases=cases, bad=bad), open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'hours_convert_vectors.json'), 'w'))
print(len(cases), 'cases;', len(bad), 'invalid')
