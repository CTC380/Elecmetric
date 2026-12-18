"""Independent vectors for the Age in Days page: days between two dates and the date N days after a date of birth, from Python's datetime.
Usage: python3 tests/gen_age_days_vectors.py"""
import datetime, json, random, pathlib
random.seed(20261214)
D = datetime.date; lo, hi = D(1, 1, 1).toordinal(), D(9999, 12, 31).toordinal()
rows = []
def add(a, b):
    n = random.choice([1000, 5000, 10000, 15000, 20000, 25000, 30000, 36500, random.randint(0, 100000)])
    t = a.toordinal() + n
    rows.append({'dob': a.isoformat(), 'on': b.isoformat(), 'days': (b - a).days, 'n': n, 'milestone': (D.fromordinal(t).isoformat() if t <= hi else None)})
for y in (1900, 2000, 2024, 2100, 1999, 2023):                         # leap and common years, century years
    for m, d in ((1, 1), (2, 28), (3, 1), (12, 31)):
        add(D(y, m, d), D(y + 1, m, d if not (m == 2 and d == 29) else 28))
for _ in range(20000):
    a = D.fromordinal(random.randint(lo, hi - 40000)); b = D.fromordinal(a.toordinal() + random.randint(0, 40000)); add(a, b)
for d in (D(2000, 2, 29), D(1996, 2, 29), D(2004, 2, 29)):
    for k in range(0, 3000, 37): add(d, D.fromordinal(d.toordinal() + k))
pathlib.Path(__file__).with_name('age_days_vectors.json').write_text(json.dumps(rows, separators=(',', ':')))
print(len(rows), 'vectors')
