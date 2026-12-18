"""Independent vectors for ageDifference in tools/age_engine.js (Mode 04). Python datetime/calendar only. Run: python3 tests/gen_age_difference_vectors.py"""
import calendar, datetime as dt, json, random
D = dt.date
def birthday(dob, y, p):
    if dob.month == 2 and dob.day == 29 and not calendar.isleap(y): return D(y, 3, 1) if p == 'mar1' else D(y, 2, 28)
    return D(y, dob.month, dob.day)
def add_months(d, n):
    t = d.year * 12 + d.month - 1 + n; y, m = divmod(t, 12); m += 1
    return None if y > 9999 else D(y, m, min(d.day, calendar.monthrange(y, m)[1]))
def age(dob, asof, p):
    done = [birthday(dob, y, p) for y in range(dob.year + 1, min(asof.year + 1, 10000)) if birthday(dob, y, p) <= asof]
    last = done[-1] if done else dob
    m = max(k for k in range(12) if add_months(last, k) is not None and add_months(last, k) <= asof)
    return dict(y=len(done), m=m, d=(asof - add_months(last, m)).days, td=(asof - dob).days)
def case(a, b, asof, p, tag):
    older, young = (a, b) if a <= b else (b, a)
    g = age(older, young, p); tm = g['y'] * 12 + g['m']
    out = dict(a=a.isoformat(), b=b.isoformat(), asof=asof.isoformat() if asof else None, p=p, tag=tag,
               older='same' if a == b else ('a' if a < b else 'b'), gy=g['y'], gm=g['m'], gd=g['d'], gtd=g['td'], gwk=g['td'] // 7, gwr=g['td'] % 7)
    if asof:
        A = age(a, asof, p) if asof >= a else None; B = age(b, asof, p) if asof >= b else None
        out['A'] = A and [A['y'], A['m'], A['d'], A['td']]; out['B'] = B and [B['y'], B['m'], B['d'], B['td']]
        out['apart'] = abs(A['y'] - B['y']) if A and B else None
        if A and B and a != b:
            n = A['y'] if a < b else B['y']; yd = young
            out['reachAge'] = n
            try: out['reach'] = birthday(yd, yd.year + n, p).isoformat() if n > 0 else yd.isoformat()
            except ValueError: out['reach'] = None
    return out
rnd = random.Random(20261204); cases = []
base = [D(2000, 6, 15), D(2000, 2, 29), D(1996, 2, 29), D(2001, 1, 31), D(2003, 3, 31), D(1999, 12, 31), D(2000, 3, 1), D(2002, 2, 28)]
for a in base:
    for b in base:
        for p in ('feb28', 'mar1'):
            for asof in (D(2026, 12, 2), max(a, b), D(2030, 2, 28), D(2031, 3, 1)):
                if asof >= min(a, b): cases.append(case(a, b, asof, p, 'fixed'))
            cases.append(case(a, b, None, p, 'no reference date'))
for _ in range(2500):
    a = D.fromordinal(rnd.randint(D(1900, 1, 1).toordinal(), D(2026, 12, 31).toordinal())); b = D.fromordinal(rnd.randint(D(1900, 1, 1).toordinal(), D(2026, 12, 31).toordinal()))
    asof = D.fromordinal(rnd.randint(min(a, b).toordinal(), D(2100, 12, 31).toordinal()))
    cases.append(case(a, b, asof, rnd.choice(('feb28', 'mar1')), 'random'))
for _ in range(400):
    y = rnd.choice([y for y in range(1900, 2025) if calendar.isleap(y)]); a = D(y, 2, 29)
    b = D.fromordinal(rnd.randint(D(1900, 1, 1).toordinal(), D(2026, 12, 31).toordinal())); asof = D.fromordinal(rnd.randint(min(a, b).toordinal(), D(2100, 12, 31).toordinal()))
    cases.append(case(a, b, asof, rnd.choice(('feb28', 'mar1')), 'random leap-day'))
json.dump({'cases': cases}, open('tests/age_difference_vectors.json', 'w'), separators=(',', ':')); print('cases', len(cases))
