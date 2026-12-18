# Independent reference for tests/date_bulk_test.js: Python datetime + dateutil, one calendar day at a time. Run: python3 tests/gen_date_bulk_vectors.py
import json, random
from datetime import date, timedelta
from dateutil.relativedelta import relativedelta
random.seed(20261214)
def rnd_date(a=1950, b=2080):
    return date(a, 1, 1) + timedelta(days=random.randrange((date(b, 12, 31) - date(a, 1, 1)).days))
WE = [[0, 6], [5, 6], [0], [6], [1, 2, 3, 4, 5], [0, 1, 6]]
def py_wd(w): return (w + 6) % 7           # engine Sunday=0 -> python Monday=0
def is_work(d, we, hs): return ((d.weekday()) not in [py_wd(w) for w in we]) and d not in hs
diff, add = [], []
for _ in range(500):
    lo = rnd_date(); span = random.choice([0, 1, 2, 6, 7, 30, 31, 59, 90, 365, 366, 800, 4000]); hi = lo + timedelta(days=random.randrange(span + 1))
    a, b = (hi, lo) if random.random() < 0.1 else (lo, hi)
    we = random.choice(WE); inc = random.random() < 0.5
    hs = sorted({lo + timedelta(days=random.randrange((hi - lo).days + 3) - 1) for _ in range(random.randrange(0, 6))})
    l, h = min(a, b), max(a, b); elapsed = (h - l).days; N = elapsed + 1 if inc else elapsed
    win0 = l if inc else l + timedelta(days=1); days = [win0 + timedelta(days=i) for i in range((h - win0).days + 1)] if h >= win0 else []
    wkend = sum(1 for d in days if d.weekday() in [py_wd(w) for w in we])
    onwork = sum(1 for d in set(hs) if win0 <= d <= h and d.weekday() not in [py_wd(w) for w in we])
    rd = relativedelta(h + timedelta(days=1) if inc else h, l)
    diff.append({'start': a.isoformat(), 'end': b.isoformat(), 'inc': inc, 'we': we, 'hols': [x.isoformat() for x in hs], 'elapsed': elapsed, 'days': N,
                 'ymd': [rd.years, rd.months, rd.days], 'weeks': N // 7, 'rest': N % 7, 'weekdays': N - wkend, 'weekend': wkend, 'business': N - wkend - onwork, 'hol': onwork})
for _ in range(600):
    d0 = rnd_date(1960, 2060); unit = random.choice(['days', 'weeks', 'months', 'years', 'bdays']); n = random.choice([0, 1, 2, 5, 7, 12, 30, 31, 90, 365, 1000]) * random.choice([1, -1]); we = random.choice(WE)
    hs = sorted({d0 + timedelta(days=random.randrange(-60, 60)) for _ in range(random.randrange(0, 8))}); sign = 1 if n >= 0 else -1; k = abs(n)
    if unit == 'bdays':
        cur, got = d0, 0
        while got < k:
            cur += timedelta(days=sign)
            if is_work(cur, we, set(hs)): got += 1
        res = cur
    elif unit == 'days': res = d0 + timedelta(days=n)
    elif unit == 'weeks': res = d0 + timedelta(days=7 * n)
    elif unit == 'months': res = d0 + relativedelta(months=n)
    else: res = d0 + relativedelta(years=n)
    add.append({'date': d0.isoformat(), 'n': n, 'unit': unit, 'we': we, 'hols': [x.isoformat() for x in hs], 'result': res.isoformat(), 'wd': (res.weekday() + 1) % 7, 'doy': res.timetuple().tm_yday, 'iso': list(res.isocalendar())[:2][::-1]})
json.dump({'note': 'Independent Python datetime/dateutil; Sunday=0 weekend numbering', 'diff': diff, 'add': add}, open('tests/date_bulk_vectors.json', 'w'))
print(len(diff), len(add))
