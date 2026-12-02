"""Independent vectors for the LCM Calculator, Mode 05 (tools/lcm_engineering_engine.js), Engineering LCM Applications.
Python Fractions, math.lcm / math.gcd, datetime and calendar only; nothing from the engine.
  timing: periods and frequencies in many units -> exact seconds as Fractions; LCM of fractions found by scaling to integers (common denominator) and math.lcm.
  gears: integer counts -> math.lcm, turns of each wheel, GCD.
  schedule: intervals in h / d / wk / min (LCM in hours as a Fraction) or mo / y (months); dates = start + k x LCM, k = 1..5, with timedelta for fixed units
  and calendar-month addition (day moved to the last day of a short month) for months and years; weekday names from strftime.
Row of V.ok: [scenario, text, default unit, start date or '', LCM text ('n' or 'n/d' in seconds, hours, months or teeth), cycles per entry, dates or null, GCD (gears) or null]
Run: python3 tests/gen_lcm_engineering_vectors.py -> tests/lcm_engineering_vectors.json"""
import json, random, math, calendar
from fractions import Fraction as F
from datetime import datetime, timedelta
R = random.Random(20261129); ok = []
SEC = {'ns': F(1, 10 ** 9), 'us': F(1, 10 ** 6), '\u00b5s': F(1, 10 ** 6), '\u03bcs': F(1, 10 ** 6), 'ms': F(1, 1000), 's': F(1), 'sec': F(1), 'min': F(60), 'h': F(3600), 'hr': F(3600), 'd': F(86400), 'day': F(86400), 'days': F(86400), 'wk': F(604800), 'week': F(604800), 'hours': F(3600)}
HZ = {'Hz': 1, 'hz': 1, 'kHz': 1000, 'khz': 1000, 'MHz': 10 ** 6, 'GHz': 10 ** 9}
def rlcm(ps):
    D = math.lcm(*[p.denominator for p in ps]); return F(math.lcm(*[int(p * D) for p in ps]), D)
def txt(f): return str(f.numerator) if f.denominator == 1 else '%d/%d' % (f.numerator, f.denominator)
def val_str(v):  # a Fraction with a finite decimal expansion -> text such as 2.5 or 4
    s = ('%.3f' % float(v)).rstrip('0').rstrip('.'); assert F(s) == v, v; return s
def timing(entries, default=None):
    ps, toks = [], []
    for v, u in entries:
        vs = val_str(v)
        if u is None: toks.append(vs); u = default
        else: toks.append(vs + R.choice(['', ' ']) + u)
        ps.append(F(1) / (v * HZ[u]) if u in HZ else v * SEC[u])
    L = rlcm(ps); cyc = [L / p for p in ps]; assert all(c.denominator == 1 for c in cyc)
    ok.append(['timing', ', '.join(toks), default or '', '', txt(L), [str(int(c)) for c in cyc], None, None])
def gears(vals):
    L = math.lcm(*vals); ok.append(['gears', R.choice([', ', ' ', '; ']).join(map(str, vals)), '', '', str(L), [str(L // v) for v in vals], None, str(math.gcd(*vals))])
def add_months(y, m, d, k):
    t = y * 12 + (m - 1) + k; ny, nm = divmod(t, 12); nm += 1
    if ny > 9999: return None
    return datetime(ny, nm, min(d, calendar.monthrange(ny, nm)[1]))
def schedule(entries, start='', default=None):
    cal = [u in ('mo', 'y') for _, u in entries]; toks = []
    for (v, u) in entries: toks.append(str(v) + R.choice(['', ' ']) + u)
    dates = None
    if all(cal):
        ms = [v * (12 if u == 'y' else 1) for v, u in entries]; L = math.lcm(*ms); cyc = [L // m for m in ms]; ltext = str(L)
        if start:
            y, m, d = map(int, start.split('-')); dates = []
            for k in range(1, 6):
                dt = add_months(y, m, d, k * L)
                if dt is None: break
                dates.append(dt.strftime('%a %Y-%m-%d'))
    else:
        hs = [F(v) * (SEC[u] / 3600) for v, u in entries]; L = rlcm(hs); cyc = [L / h for h in hs]; ltext = txt(L)
        if start and (L * 60).denominator == 1:
            Lmin = int(L * 60); dateOnly = Lmin % 1440 == 0; dates = []
            for k in range(1, 6):
                try: dt = datetime.strptime(start, '%Y-%m-%d') + timedelta(minutes=Lmin * k)
                except OverflowError: break
                if dt.year > 9999: break
                dates.append(dt.strftime('%a %Y-%m-%d') + ('' if dateOnly else dt.strftime(' %H:%M')))
    ok.append(['schedule', ', '.join(toks), default or '', start, ltext, [str(int(c)) for c in cyc], dates, None])
# the CEO note and standard cases
timing([(F(4), 'ms'), (F(6), 'ms')]); timing([(F(50), 'Hz'), (F(60), 'Hz')]); timing([(F(10), 'ms'), (F(15), 'ms'), (F(25), 'ms')]); timing([(F(5, 2), 'ms'), (F(4), 'ms')]); timing([(F(1), 'MHz'), (F(750), 'kHz')]); timing([(F(1), 's'), (F(250), 'ms')])
timing([(F(4), None), (F(6), None)], 'ms'); timing([(F(3), None), (F(7), 'ms')], 'us')
for _ in range(60):
    k = R.randint(1, 5); es = []
    for _ in range(R.randint(2, 4)):
        u = R.choice(['ns', 'us', '\u00b5s', 'ms', 's', 'sec', 'min', 'h', 'd', 'Hz', 'kHz', 'MHz', 'hz'])
        v = F(R.choice([R.randint(1, 120), R.randint(1, 400) / 8, R.randint(1, 99) / 10]))
        v = F(round(v * 1000), 1000) if v.denominator > 1000 else v
        es.append((v, u))
    timing(es)
for _ in range(25): timing([(F(R.randint(1, 500)), R.choice(['ms', 'us', 'ns'])) for _ in range(R.randint(2, 5))])
gears([12, 18]); gears([20, 45]); gears([17, 24]); gears([12, 18, 24]); gears([1, 1]); gears([7]); gears([10 ** 20 + 7, 10 ** 20 + 9]); gears([2 ** 60, 3 ** 40])
for _ in range(50): gears([R.randint(1, 400) for _ in range(R.randint(2, 5))])
schedule([(7, 'd'), (30, 'd')], '2027-01-04'); schedule([(1, 'wk'), (2, 'wk'), (6, 'wk')], '2026-12-01'); schedule([(500, 'h'), (750, 'h'), (1000, 'h')], '2027-01-01'); schedule([(3, 'mo'), (4, 'mo'), (6, 'mo')], '2027-01-31'); schedule([(1, 'y'), (18, 'mo')], '2028-02-29'); schedule([(7, 'd'), (90, 'd')], '')
schedule([(36, 'h'), (48, 'h')], '2027-03-01'); schedule([(90, 'min'), (4, 'h')], '2027-06-15'); schedule([(10 ** 6, 'd'), (3, 'd')], '2027-01-01'); schedule([(7 * 10 ** 5, 'mo'), (13, 'mo')], '2027-01-31')
for _ in range(45):
    schedule([(R.randint(1, 400), R.choice(['h', 'd', 'wk', 'min'])) for _ in range(R.randint(2, 4))], R.choice(['', '2026-12-31', '2027-02-28', '2024-02-29', '1999-12-31']))
for _ in range(30):
    schedule([(R.randint(1, 60), R.choice(['mo', 'y'])) for _ in range(R.randint(2, 4))], R.choice(['', '2026-01-31', '2027-08-31', '2024-02-29', '2027-05-15']))
err = [('timing', '4 ms, 0 ms', ''), ('timing', '4 ms, -6 ms', ''), ('timing', '4 xx, 6 ms', ''), ('timing', '4 m, 6 ms', ''), ('timing', '4 ms, 3 mo', ''), ('timing', 'abc, 6 ms', ''), ('timing', '4, 6', ''), ('gears', '12, 1.5', ''), ('gears', '12, 0', ''), ('gears', '12, -3', ''), ('gears', '12, abc', ''), ('schedule', '3 mo, 7 d', ''), ('schedule', '3 mo, 4.5 mo', ''), ('schedule', '5 ms, 7 d', ''), ('schedule', '50 Hz, 7 d', ''), ('schedule', '7 d, 30 d', '2027-02-30'), ('schedule', '7 d, 30 d', '04/01/2027'), ('schedule', '7 d, 30 d', '0999-01-01'), ('timing', ', '.join(['1 ms'] * 21), ''), ('gears', ', '.join(['3'] * 21), '')]
json.dump({'ok': ok, 'err': err, 'empty': ['', '   ', ',', ' ; \n']}, open('tests/lcm_engineering_vectors.json', 'w'), separators=(',', ':'))
print(len(ok), 'vectors')
