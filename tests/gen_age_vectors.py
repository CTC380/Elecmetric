"""Independent vector generator for tools/age_engine.js (Age Calculator, Mode 01).
Uses Python datetime and calendar only (no code shared with the JavaScript engine), a different algorithm
(descending search for the whole months, birthday by birthday), and cross-checks non-29-February dates
against dateutil.relativedelta. Run: python3 tests/gen_age_vectors.py"""
import calendar, datetime as dt, json, random
from dateutil.relativedelta import relativedelta

D = dt.date

def birthday(dob, y, policy):
    if dob.month == 2 and dob.day == 29 and not calendar.isleap(y):
        return D(y, 3, 1) if policy == 'mar1' else D(y, 2, 28)
    return D(y, dob.month, dob.day)

def add_months(d, n):
    t = d.year * 12 + (d.month - 1) + n
    y, m = divmod(t, 12); m += 1
    if y > 9999: return None  # beyond python's range, so after any reference date
    return D(y, m, min(d.day, calendar.monthrange(y, m)[1]))

def age(dob, asof, policy):
    bdays = [birthday(dob, y, policy) for y in range(dob.year + 1, min(asof.year + 2, 10000))]  # python dates stop at year 9999
    done = [b for b in bdays if b <= asof]
    years = len(done)
    last = done[-1] if done else dob
    months = max(m for m in range(0, 12) if (add_months(last, m) or D.max) <= asof and add_months(last, m) is not None)
    days = (asof - add_months(last, months)).days
    nxt = next((b for b in bdays if b >= asof), None)  # None: the next birthday would fall after year 9999
    return dict(y=years, m=months, d=days, tm=years * 12 + months, td=(asof - dob).days,
                wk=(asof - dob).days // 7, wr=(asof - dob).days % 7,
                bw=(dob.weekday() + 1) % 7,  # 0 = Sunday
                nb=nxt.isoformat() if nxt else None, dn=(nxt - asof).days if nxt else None, turn=(nxt.year - dob.year) if nxt else None,
                today=bool(done) and done[-1] == asof)

cases = []
def add(dob, asof, policy='feb28', tag=''):
    r = age(dob, asof, policy)
    cases.append(dict(dob=dob.isoformat(), asof=asof.isoformat(), p=policy, tag=tag, **r))

rnd = random.Random(20261202)
# the fixed cases of the CEO note
add(D(1990, 6, 15), D(2025, 1, 20), tag='note: basic age 34y 7m 5d')
add(D(2000, 1, 1), D(2000, 1, 1), tag='note: same-day birth')
add(D(2000, 1, 1), D(2001, 1, 1), tag='note: one-year anniversary')
add(D(2020, 1, 1), D(2021, 1, 1), tag='note: leap-year interval 366 days')
add(D(2000, 6, 15), D(2026, 1, 1), tag='note: 25y 6m 17d')
# month-end pairs named in the note, in common and leap years, both policies
for p in ('feb28', 'mar1'):
    for (a, b) in [((2025, 2, 28), (2025, 3, 31)), ((2024, 2, 29), (2024, 3, 31)), ((2025, 4, 30), (2025, 5, 31)),
                   ((2025, 1, 31), (2025, 2, 28)), ((2024, 1, 31), (2024, 2, 29)), ((2025, 1, 31), (2025, 3, 1)),
                   ((2000, 2, 29), (2025, 2, 28)), ((2000, 2, 29), (2025, 3, 1)), ((2000, 2, 29), (2024, 2, 29)),
                   ((2000, 2, 29), (2025, 3, 28)), ((2000, 2, 29), (2025, 12, 31)), ((2000, 2, 29), (2001, 2, 27)),
                   ((2000, 2, 29), (2000, 2, 29)), ((2000, 2, 29), (2000, 3, 1)), ((2004, 2, 29), (2100, 2, 28)),
                   ((2004, 2, 29), (2100, 3, 1)), ((1999, 12, 31), (2000, 2, 29)), ((2001, 3, 31), (2001, 4, 30))]:
        add(D(*a), D(*b), p, 'month-end / leap day')
# every day around a birthday for several kinds of date of birth
for dob in [D(2000, 6, 15), D(1999, 12, 31), D(2001, 1, 31), D(2000, 2, 29), D(1996, 2, 29), D(1900, 2, 28), D(2000, 3, 1), D(1985, 10, 30)]:
    for p in ('feb28', 'mar1'):
        for yr in (dob.year + 1, dob.year + 4, dob.year + 25):
            for off in range(-3, 4):
                try: asof = birthday(dob, yr, p) + dt.timedelta(days=off)
                except ValueError: continue
                add(dob, asof, p, 'around a birthday')
# every date of a leap year and a common year against one date of birth that has a short-month clamp
for dob in (D(1999, 1, 31), D(2000, 2, 29)):
    for p in ('feb28', 'mar1'):
        for yr in (2023, 2024):
            d0 = D(yr, 1, 1)
            for i in range(366 if calendar.isleap(yr) else 365):
                add(dob, d0 + dt.timedelta(days=i), p, 'day-by-day year')
# century and range edges
for a, b in [((1, 1, 1), (9999, 12, 31)), ((1, 1, 1), (1, 1, 1)), ((9998, 2, 28), (9999, 12, 31)), ((1900, 2, 28), (2000, 2, 29)), ((1600, 2, 29), (2000, 2, 29))]:
    for p in ('feb28', 'mar1'):
        add(D(*a), D(*b), p, 'range edges')
# random pairs
for _ in range(2500):
    dob = D.fromordinal(rnd.randint(D(1900, 1, 1).toordinal(), D(2026, 12, 31).toordinal()))
    asof = D.fromordinal(rnd.randint(dob.toordinal(), min(D(2100, 12, 31).toordinal(), dob.toordinal() + 45000)))
    add(dob, asof, rnd.choice(('feb28', 'mar1')), 'random')
for _ in range(500):  # random leap-day births
    y = rnd.choice([y for y in range(1900, 2025) if calendar.isleap(y)]); dob = D(y, 2, 29)
    asof = D.fromordinal(rnd.randint(dob.toordinal(), dob.toordinal() + 40000))
    add(dob, asof, rnd.choice(('feb28', 'mar1')), 'random leap-day birth')

# cross-check: for every date of birth that is not 29 February, relativedelta must agree with the independent algorithm
mism = 0
for c in cases:
    dob, asof = D.fromisoformat(c['dob']), D.fromisoformat(c['asof'])
    if dob.month == 2 and dob.day == 29: continue
    rd = relativedelta(asof, dob)
    if (rd.years, rd.months, rd.days) != (c['y'], c['m'], c['d']): mism += 1
print('cases:', len(cases), ' relativedelta disagreements (non-29-February births):', mism)

bad = [
    ['2030-01-01', '2000-01-01'], ['2000-01-01', '1999-12-31'],  # birth after the reference date
]
json.dump({'cases': cases, 'future': bad}, open('tests/age_vectors.json', 'w'), separators=(',', ':'))
print('wrote tests/age_vectors.json')
