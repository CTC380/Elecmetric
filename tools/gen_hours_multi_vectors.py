"""Independent vectors for Mode 06 (Multiple Duration). Oracle: Python fractions (exact rational arithmetic) and datetime for start-end rows.
Run: python3 tools/gen_hours_multi_vectors.py  -> tests/hours_multi_vectors.json"""
import json, random, sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
from hvec import *
random.seed(20261207)
rs = lambda fr: math.floor(fr + Fraction(1, 2))
def row_dur():
    k = random.choice(['clock', 'clock3', 'units', 'min', 'sec', 'decimal_h', 'hm_words'])
    if k == 'clock': a, b = random.randrange(0, 200), random.randrange(60); return f"{a}:{b:02d}", Fraction(a * 3600 + b * 60)
    if k == 'clock3': a, b, c = random.randrange(0, 200), random.randrange(60), random.randrange(60); return f"{a}:{b:02d}:{c:02d}", Fraction(a * 3600 + b * 60 + c)
    if k == 'units': a, b = random.randrange(0, 50), random.randrange(60); return f"{a}h {b}m", Fraction(a * 3600 + b * 60)
    if k == 'min': a = random.randrange(0, 5000); return f"{a} min", Fraction(a * 60)
    if k == 'sec': a = random.randrange(0, 100000); return f"{a}s", Fraction(a)
    if k == 'decimal_h': v = Fraction(random.randrange(0, 5000), random.choice([10, 100, 1000])); return exact(v, 3) + 'h', v * 3600
    a, b, c = random.randrange(0, 30), random.randrange(60), random.randrange(60); return f"{a} hours {b} minutes {c} seconds", Fraction(a * 3600 + b * 60 + c)
def row_span():
    s, e = random.randrange(86400 // 60) * 60, random.randrange(86400 // 60) * 60; nxt = random.random() < 0.5; raw = (86400 if nxt else 0) + e - s
    def t(x): return f"{x // 3600:02d}:{x % 3600 // 60:02d}"
    return t(s), t(e), nxt, raw
cases = []
for i in range(1500):
    n = random.randrange(1, 12); rows = []; tot = Fraction(0); exp_rows = []; errs = 0; valid = []
    for j in range(n):
        label = random.choice(['', 'Pump test', 'Run ' + str(j), 'CCR-' + str(j)])
        if random.random() < 0.7:
            txt, v = row_dur(); rows.append(dict(label=label, type='dur', dur=txt)); tot += v; valid.append((label or f"Row {j+1}", v))
        elif random.random() < 0.85:
            s, e, nxt, raw = row_span()
            if raw < 0: rows.append(dict(label=label, type='span', start=s, end=e, next=nxt)); errs += 1; exp_rows.append('err'); continue
            rows.append(dict(label=label, type='span', start=s, end=e, next=nxt)); v = Fraction(raw); tot += v; valid.append((label or f"Row {j+1}", v))
        else:
            rows.append(dict(label=label, type='dur', dur='')); continue
        exp_rows.append('ok')
    if not valid and not errs: continue
    places = random.choice([0, 1, 2, 3, 4]); c = dict(rows=rows, places=places, errs=errs)
    if valid:
        n_ok = len(valid); w = rs(tot); avg = tot / n_ok
        lo = valid[0]; hi = valid[0]
        for v in valid:
            if v[1] > hi[1]: hi = v
            if v[1] < lo[1]: lo = v
        c['e'] = dict(count=n_ok, hms=hms(w), hmsFull=hms(w, True), words=words(w), dec=fixed(tot / 3600, places), minutes=exact(tot / 60, 10), seconds=exact(tot, 6), avgHms=hms(rs(avg)), avgDec=fixed(avg / 3600, places), longest=hi[0], shortest=lo[0], rowsHms=[hms(rs(v)) for _, v in valid], rowsDec=[fixed(v / 3600, places) for _, v in valid])
    cases.append(c)
bad = [dict(label='x', type='dur', dur=d) for d in ['5', '2.5', '0:75', '1:2:3:4', 'abc', '-2:30', '2h 2h', '2:30pm']] + [dict(label='s', type='span', start=a, end=b, next=False) for a, b in [('25:00', '10:00'), ('10:00', '09:00'), ('9', '24:00'), ('', '10:00')]]
json.dump(dict(cases=cases, bad=bad), open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'hours_multi_vectors.json'), 'w'))
print(len(cases), 'cases;', sum(1 for c in cases if c['errs']), 'with an invalid row;', len(bad), 'invalid rows')
