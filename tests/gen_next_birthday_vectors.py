"""Independent vectors for the Mode 03 helpers of tools/age_engine.js (next birthdays, countdown, life-day milestones).
Python datetime/calendar only. Run: python3 tests/gen_next_birthday_vectors.py"""
import calendar, datetime as dt, json, random
D = dt.date
def birthday(dob, y, policy):
    if dob.month == 2 and dob.day == 29 and not calendar.isleap(y): return D(y, 3, 1) if policy == 'mar1' else D(y, 2, 28)
    return D(y, dob.month, dob.day)
def add_months(d, n):
    t = d.year * 12 + d.month - 1 + n; y, m = divmod(t, 12); m += 1
    return None if y > 9999 else D(y, m, min(d.day, calendar.monthrange(y, m)[1]))
def case(dob, asof, p, tag):
    ups = []
    for y in range(max(dob.year + 1, asof.year), 10000):
        b = birthday(dob, y, p)
        if b >= asof: ups.append(b)
        if len(ups) == 12: break
    first = ups[0] if ups else None
    cd = None
    if first:
        m = 0
        while True:
            nx = add_months(asof, m + 1)
            if nx is None or nx > first: break
            m += 1
        cd = dict(m=m, d=(first - add_months(asof, m)).days, t=(first - asof).days, w=(first - asof).days // 7, wr=(first - asof).days % 7)
    life = {str(n): (dob + dt.timedelta(days=n)).isoformat() for n in (1000, 5000, 10000, 15000, 20000, 25000, 30000) if (dob + dt.timedelta(days=n)).year <= 9999}
    return dict(dob=dob.isoformat(), asof=asof.isoformat(), p=p, tag=tag,
                nb=[dict(d=b.isoformat(), wd=(b.weekday() + 1) % 7, turn=b.year - dob.year, away=(b - asof).days) for b in ups], cd=cd, life=life)
rnd = random.Random(20261203); cases = []
for dob in [D(2000, 6, 15), D(2000, 2, 29), D(1996, 2, 29), D(2001, 1, 31), D(1999, 12, 31), D(1900, 2, 28), D(2000, 3, 1)]:
    for p in ('feb28', 'mar1'):
        for asof in [D(2026, 12, 2), D(2024, 2, 28), D(2024, 2, 29), D(2025, 2, 28), D(2025, 3, 1), D(2026, 6, 14), D(2026, 6, 15), D(2026, 6, 16), D(2100, 2, 28), D(2100, 3, 1), D(9999, 12, 31), D(dob.year, dob.month, dob.day)]:
            if asof >= dob: cases.append(case(dob, asof, p, 'fixed'))
for _ in range(1500):
    dob = D.fromordinal(rnd.randint(D(1900, 1, 1).toordinal(), D(2026, 12, 31).toordinal()))
    asof = D.fromordinal(rnd.randint(dob.toordinal(), min(D(2150, 12, 31).toordinal(), dob.toordinal() + 45000)))
    cases.append(case(dob, asof, rnd.choice(('feb28', 'mar1')), 'random'))
for _ in range(400):
    dob = D(rnd.choice([y for y in range(1900, 2025) if calendar.isleap(y)]), 2, 29)
    asof = D.fromordinal(rnd.randint(dob.toordinal(), dob.toordinal() + 40000)); cases.append(case(dob, asof, rnd.choice(('feb28', 'mar1')), 'random leap-day'))
json.dump({'cases': cases}, open('tests/next_birthday_vectors.json', 'w'), separators=(',', ':')); print('cases', len(cases))
