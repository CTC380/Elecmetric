"""Independent vectors for eligibility() in tools/age_engine.js (Mode 05). Python datetime/calendar only.
Eligible when min <= completed years on the cut-off < U (U = max+relax for 'under', max+relax+1 for 'upto').
The allowed date-of-birth range is found here by scanning a few days around a calendar guess, not by the engine's binary search.
Run: python3 tests/gen_age_eligibility_vectors.py"""
import calendar, datetime as dt, json, random
D = dt.date
def birthday(dob, y, p):
    if dob.month == 2 and dob.day == 29 and not calendar.isleap(y): return D(y, 3, 1) if p == 'mar1' else D(y, 2, 28)
    return D(y, dob.month, dob.day)
def years(dob, cut, p):
    if cut < dob: return -1
    return sum(1 for y in range(dob.year + 1, cut.year + 1) if birthday(dob, y, p) <= cut)
def okv(y, mn, U): return y >= 0 and (mn is None or y >= mn) and (U is None or y < U)
def guess(cut, n):
    try: return D(cut.year - n, cut.month, cut.day)
    except ValueError: return D(cut.year - n, 2, 28)
def rng(cut, mn, U, p):
    lo = None; hi = None
    if U is not None:   # earliest eligible date of birth: first day with years < U (scan around the calendar guess)
        g = guess(cut, U); days = [g + dt.timedelta(days=k) for k in range(-6, 7)]
        flags = [years(d, cut, p) < U for d in days]; assert flags == sorted(flags), 'monotone'; assert (not flags[0]) and flags[-1]
        lo = days[flags.index(True)]
    if mn not in (None, 0):  # latest eligible date of birth: last day with years >= mn
        g = guess(cut, mn); days = [g + dt.timedelta(days=k) for k in range(-6, 7)]
        flags = [years(d, cut, p) >= mn for d in days]; assert flags == sorted(flags, reverse=True); assert flags[0] and not flags[-1]
        hi = days[len(flags) - 1 - flags[::-1].index(True)]
    elif mn == 0: hi = cut
    else: hi = cut
    return lo, hi
cases = []
def add(dob, cut, mn, mx, rule, relax, p, tag):
    U = None if mx is None else mx + relax + (1 if rule == 'upto' else 0)
    y = years(dob, cut, p); other = None
    if mx is not None: other = okv(y, mn, mx + relax + (0 if rule == 'upto' else 1))
    lo, hi = rng(cut, mn, U, p)
    empty = (lo is not None and hi is not None and lo > hi)
    cases.append(dict(dob=dob.isoformat(), cut=cut.isoformat(), min=mn, max=mx, rule=rule, relax=relax, p=p, tag=tag, years=y, elig=okv(y, mn, U), U=U,
                      lo=None if (lo is None or empty) else lo.isoformat(), hi=None if (hi is None or empty) else hi.isoformat(), empty=empty, other=other))
rnd = random.Random(20261205)
# fixed: the shape of a typical notification (limits typed by the user)
for dob in ['1999-01-01', '1999-01-02', '2008-01-01', '2008-01-02', '2000-06-15', '1990-05-05', '2000-02-29']:
    for rule in ('under', 'upto'):
        for relax in (0, 3, 5, 10):
            for p in ('feb28', 'mar1'):
                add(D.fromisoformat(dob), D(2026, 1, 1), 18, 27, rule, relax, p, 'fixed')
for cut in [D(2026, 3, 31), D(2026, 7, 1), D(2025, 2, 28), D(2024, 2, 29), D(2026, 12, 31), D(2028, 2, 29)]:
    for mn, mx in [(18, 27), (21, 30), (5, 6), (0, 17), (18, None), (None, 25), (60, 70)]:
        for rule in ('under', 'upto'):
            for dob in [D(cut.year - 20, cut.month, 1), D(2000, 2, 29), D(1999, 12, 31), D(2004, 2, 29)]:
                if dob <= cut + dt.timedelta(days=0): add(dob, cut, mn, mx, rule, rnd.choice((0, 5)), rnd.choice(('feb28', 'mar1')), 'fixed2')
for _ in range(3000):
    cut = D.fromordinal(rnd.randint(D(1990, 1, 1).toordinal(), D(2060, 12, 31).toordinal()))
    dob = D.fromordinal(rnd.randint((cut - dt.timedelta(days=365 * 80)).toordinal(), cut.toordinal() + 400))
    if dob.year < 1: continue
    mn = rnd.choice([None, 0, 5, 18, 21, 40, 60]); mx = rnd.choice([None, 6, 17, 25, 27, 30, 35, 58]); 
    if mn is None and mx is None: mx = 30
    add(dob, cut, mn, mx, rnd.choice(('under', 'upto')), rnd.choice((0, 0, 3, 5, 10)), rnd.choice(('feb28', 'mar1')), 'random')
json.dump({'cases': cases}, open('tests/age_eligibility_vectors.json', 'w'), separators=(',', ':')); print('cases', len(cases))
