"""Independent vectors for Mode 02 (Hours Between Two Dates, timezone-aware). Oracle: Python datetime + zoneinfo (IANA tz database); no JavaScript output is used.
Covers: calendar-only ranges (year 1 to 9999), timezone ranges (1970 to 2099) including every daylight-saving transition day of every listed zone for 2000-2040,
clock times in a spring-forward gap (must be rejected), clock times that occur twice (first / second occurrence), and different start / end zones.
Run: python3 tools/gen_dates_vectors.py  -> tests/dates_vectors.json"""
import json, random, sys, os, re
from datetime import datetime, timedelta, timezone, date
from zoneinfo import ZoneInfo
sys.path.insert(0, os.path.dirname(__file__))
from hvec import *
random.seed(20261203)
src = open(os.path.join(os.path.dirname(__file__), 'hours_engine.js'), encoding='utf8').read()
ZONES = [z for z in re.findall(r"\['([A-Za-z_/]+)', '[^']*\(", src.split('const TZ_LIST')[1].split('];')[0]) if z] + ['UTC']
ZONES = sorted(set(ZONES))
UTC = timezone.utc
def mk(d, secs, tz, fold):
    naive = datetime(d.year, d.month, d.day) + timedelta(seconds=secs)
    if tz is None: return naive, None
    z = ZoneInfo(tz)
    dt0 = naive.replace(tzinfo=z, fold=0); dt1 = naive.replace(tzinfo=z, fold=fold)
    back = dt1.astimezone(UTC).astimezone(z).replace(tzinfo=None)
    gap = back != naive
    amb = (dt0.utcoffset() != naive.replace(tzinfo=z, fold=1).utcoffset()) and not gap
    return dt1, ('gap' if gap else ('amb' if amb else 'ok'))
def row(d1, s1, d2, s2, tz1, tz2, fold=0):
    a, sa = mk(d1, s1, tz1, fold); b, sb = mk(d2, s2, tz2, fold)
    fmt = lambda d, s: (d.isoformat(), f"{s//3600:02d}:{s%3600//60:02d}:{s%60:02d}")
    base = dict(sDate=fmt(d1, s1)[0], sTime=fmt(d1, s1)[1], eDate=fmt(d2, s2)[0], eTime=fmt(d2, s2)[1], tz=tz1 or '', tz2=(tz2 if tz2 else 'same') if tz1 else 'same', fold='second' if fold else 'first')
    if tz1 and tz2 == tz1: base['tz2'] = 'same'
    if sa == 'gap': base['expect'] = dict(err='start'); return base
    if sb == 'gap': base['expect'] = dict(err='end'); return base
    if tz1 is None:
        tot = int((a - b).total_seconds() * -1)
        naive = tot
        offS = offE = 0
    else:
        tot = int((b.astimezone(UTC) - a.astimezone(UTC)).total_seconds())
        naive = int(((datetime(d2.year, d2.month, d2.day) + timedelta(seconds=s2)) - (datetime(d1.year, d1.month, d1.day) + timedelta(seconds=s1))).total_seconds())
        offS = int(a.utcoffset().total_seconds()); offE = int(b.utcoffset().total_seconds())
    if tot < 0: base['expect'] = dict(err='negative', gapSec=-tot); return base
    base['expect'] = dict(sec=tot, words=words(tot), hms=hms(tot), dec=fixed(Fraction(tot, 3600), 2), decDays=fixed(Fraction(tot, 86400), 2), days=tot // 86400, naive=naive, offS=offS, offE=offE, ambS=(sa == 'amb'), ambE=(sb == 'amb'), calDays=(d2 - d1).days)
    return base
cases = []
# 1. calendar-only, wide year range
for i in range(1500):
    y1 = random.choice([1, 100, 1582, 1900, 1969, 1970, 2000, 2024, 2026, 2028, 2099, 2100, 9000, 9998]); 
    try:
        d1 = date(y1, 1, 1) + timedelta(days=random.randrange(0, 365)); d2 = d1 + timedelta(days=random.choice([0, 0, 1, 1, 2, 7, 30, 31, 59, 365, 366, 1461, 5000, 36500]))
    except OverflowError: continue
    if d2.year > 9999: continue
    cases.append(row(d1, random.randrange(86400), d2, random.randrange(86400), None, None))
# 2. random timezone cases, same and different zones, 1970-2099
for i in range(1500):
    d1 = date(random.randrange(1970, 2099), random.randrange(1, 13), random.randrange(1, 29)); d2 = d1 + timedelta(days=random.choice([0, 0, 1, 2, 3, 30, 180, 365, 400]))
    if d2.year > 2099: continue
    t1 = random.choice(ZONES); t2 = t1 if random.random() < 0.6 else random.choice(ZONES)
    cases.append(row(d1, random.randrange(86400), d2, random.randrange(86400), t1, t2, random.choice([0, 1])))
# 3. every DST transition day, every zone, 2000-2040: times around the change
for tz in ZONES:
    z = ZoneInfo(tz); prev = None
    for y in range(2000, 2041):
        d = date(y, 1, 1); prev = datetime(d.year, d.month, d.day, tzinfo=z).utcoffset()
        for k in range(1, 367):
            dd = d + timedelta(days=k)
            if dd.year != y: break
            cur = datetime(dd.year, dd.month, dd.day, tzinfo=z).utcoffset()
            if cur != prev:
                # transition between dd-1 and dd (somewhere); probe whole surrounding days
                for dday in (dd - timedelta(days=1), dd):
                    for hh in (0, 1, 2, 3, 4):
                        for mm in (0, 30):
                            s = hh * 3600 + mm * 60
                            for fold in (0, 1):
                                if random.random() < 0.25:
                                    cases.append(row(dday - timedelta(days=1), 12 * 3600, dday, s, tz, tz, fold))
                                    cases.append(row(dday, s, dday + timedelta(days=2), 12 * 3600, tz, tz, fold))
                cases.append(row(dd - timedelta(days=2), 12 * 3600, dd + timedelta(days=2), 12 * 3600, tz, tz, 0))
            prev = cur
json.dump(cases, open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'dates_vectors.json'), 'w'))
from collections import Counter
print(len(cases), 'cases;', Counter(('err:' + c['expect']['err']) if 'err' in c['expect'] else ('amb' if (c['expect']['ambS'] or c['expect']['ambE']) else ('dst-diff' if c['expect']['naive'] != c['expect']['sec'] else 'plain')) for c in cases))
