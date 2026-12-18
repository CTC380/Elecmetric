"""Independent vectors for Mode 01 (Hours Between Two Times). Python datetime / fractions / decimal only; no JavaScript engine output is used.
Run: python3 tools/gen_times_vectors.py  -> tests/times_vectors.json"""
import json, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from hvec import *
random.seed(20261202)
cases = []
def add(h1, m1, s1, h2, m2, s2, days, brk_sec, fmt, places):
    s = h1*3600 + m1*60 + s1; e = h2*3600 + m2*60 + s2
    raw = elapsed_via_datetime(s, e, days)
    if raw < 0: return
    if brk_sec > raw: return
    if fmt == '24':
        st, en, sap, eap = f"{h1:02d}:{m1:02d}" + (f":{s1:02d}" if s1 else ''), f"{h2:02d}:{m2:02d}" + (f":{s2:02d}" if s2 else ''), None, None
    else:
        st = clock12(s).rsplit(' ', 1)[0]; en = clock12(e).rsplit(' ', 1)[0]; sap = clock12(s).rsplit(' ', 1)[1].lower(); eap = clock12(e).rsplit(' ', 1)[1].lower()
    net = raw - brk_sec
    brk_txt = '' if brk_sec == 0 else (str(brk_sec // 60) if brk_sec % 60 == 0 else exact(Fraction(brk_sec, 60), 6))
    cases.append(dict(start=st, end=en, fmt=fmt, sAp=sap, eAp=eap, days=days, brk=brk_txt, places=places,
        sec=raw, words=words(raw), hms=hms(raw), dec=fixed(Fraction(raw, 3600), places), decExact=exact(Fraction(raw, 3600), 8), minutes=minutes_str(raw), totalSeconds=group(raw),
        net=(net if brk_sec else None), netWords=(words(net) if brk_sec else None), netDec=(fixed(Fraction(net, 3600), places) if brk_sec else None)))
# 1. spec table
for args in [(9,0,0,17,0,0,0,0,'24',2),(9,30,0,10,15,0,0,0,'24',2),(22,0,0,6,0,0,1,0,'24',2),(8,0,0,16,0,0,1,0,'24',2),(10,0,0,10,0,0,0,0,'24',2),(10,0,0,10,0,0,1,0,'24',2),(23,0,0,1,0,0,1,0,'24',2),(9,30,0,18,15,0,0,0,'12',2),(0,0,0,12,0,0,0,0,'12',2)]:
    add(*args)
# 2. random, both formats, with seconds, days, breaks, places
for i in range(1500):
    fmt = random.choice(['12', '24']); sec_on = random.random() < 0.3
    h1, h2 = random.randrange(24), random.randrange(24); m1, m2 = random.randrange(60), random.randrange(60)
    s1, s2 = (random.randrange(60), random.randrange(60)) if sec_on else (0, 0)
    days = random.choice([0, 0, 0, 1, 1, 2, 3, 7, 30, 365, 1000]); brk = random.choice([0, 0, 15*60, 30*60, 45*60, 60*60, 90, 450, 3600*5])
    add(h1, m1, s1, h2, m2, s2, days, brk, fmt, random.choice([0, 1, 2, 3, 4, 5, 6]))
# 3. exhaustive 24-hour minute grid on a fixed start (every end time, same day) to exercise the formatter
for h in range(24):
    for m in range(0, 60, 7):
        add(6, 5, 0, h, m, 0, 0, 0, '24', 2)
# 4. clock parse vectors: every valid HH:MM in 24h, every 12-hour h:MM AM/PM, with expected seconds from datetime
parse = []
for h in range(24):
    for m in range(60):
        parse.append(['24', f"{h:02d}:{m:02d}", None, h*3600 + m*60])
        parse.append(['24', f"{h}:{m:02d}", None, h*3600 + m*60])
        parse.append(['24', f"{h:02d}{m:02d}", None, h*3600 + m*60])
for h in range(1, 13):
    for m in range(0, 60, 1):
        for ap in ('am', 'pm'):
            h24 = (h % 12) + (12 if ap == 'pm' else 0)
            parse.append(['12', f"{h}:{m:02d}", ap, h24*3600 + m*60])
            if m % 10 == 0: parse.append(['24', f"{h}:{m:02d} {ap.upper()}", None, h24*3600 + m*60])
bad = [['24', x] for x in ['24:00', '25:00', '25:75', '12:60', '12:75', '99:99', '9:5', 'abc', '', '12:3:4', '1:2:3:4', '-1:00', '12.30', '23:59:60', '24:00:00', '2575', '1260', '9:30:75']] + [['12', x] for x in ['0:30', '13:00', '00:00', '12:60', '9:75', '15:30']]
json.dump(dict(cases=cases, parse=parse, bad=bad), open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'times_vectors.json'), 'w'))
print(len(cases), 'interval cases;', len(parse), 'valid clock parses;', len(bad), 'invalid')
