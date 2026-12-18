"""Independent vectors for Mode 03 (Overnight Hours). Oracle: Python datetime for intervals, day splits and weekday names; night-window hours by brute-force counting of every minute (or second) in the interval.
Run: python3 tools/gen_night_vectors.py  -> tests/night_vectors.json"""
import json, random, sys, os
from datetime import datetime, timedelta, date
sys.path.insert(0, os.path.dirname(__file__))
from hvec import *
random.seed(20261204)
def long(d): return f"{d.strftime('%A')}, {d.day} {d.strftime('%B')} {d.year}"
def tstr(s): return f"{s//3600:02d}:{s%3600//60:02d}" + (f":{s%60:02d}" if s % 60 else '')
cases = []
for i in range(2500):
    mode = random.choice(['next', 'next', 'same', 'date']); useSec = random.random() < 0.15
    s = random.randrange(86400) // (1 if useSec else 60) * (1 if useSec else 60); e = random.randrange(86400) // (1 if useSec else 60) * (1 if useSec else 60)
    sd = date(2020, 1, 1) + timedelta(days=random.randrange(0, 3000)) if (mode == 'date' or random.random() < 0.5) else None
    if mode == 'date': days = random.choice([0, 1, 1, 1, 2, 3, 5]); ed = sd + timedelta(days=days)
    else: days = 1 if mode == 'next' else 0; ed = None
    a = datetime(2001, 1, 1) + timedelta(seconds=s); b = datetime(2001, 1, 1) + timedelta(days=days, seconds=e)
    raw = int((b - a).total_seconds()); brk = random.choice([0, 0, 1800, 2700, 3600, 600])
    c = dict(start=tstr(s), end=tstr(e), mode=mode, sDate=sd.isoformat() if sd else '', eDate=ed.isoformat() if ed else '', brk=str(brk // 60) if brk else '')
    if raw < 0:
        c['expect'] = dict(err='needNext', totalSec=raw + 86400); cases.append(c); continue
    if brk > raw: continue
    win = random.random() < 0.6
    ws = random.choice([22 * 3600, 21 * 3600, 20 * 3600, 23 * 3600, 0, 6 * 3600, 18 * 3600, random.randrange(0, 86400, 900)]); we = random.choice([6 * 3600, 5 * 3600, 7 * 3600, 22 * 3600, 8 * 3600, random.randrange(0, 86400, 900)])
    if win and ws == we: win = False
    # segments by calendar day via datetime
    segs = []; cur = a
    while cur < b:
        nxt = min(datetime(cur.year, cur.month, cur.day) + timedelta(days=1), b); segs.append(int((nxt - cur).total_seconds())); cur = nxt
    if raw == 0: segs = [0]
    exp = dict(sec=raw, words=words(raw), hms=hms(raw), dec=fixed(Fraction(raw, 3600), 2), crosses=(raw > 0 and (a.hour*3600+a.minute*60+a.second) + raw > 86400), segs=segs,
               segDates=([long(sd + timedelta(days=k)) for k in range(len(segs))] if sd else None), net=(raw - brk if brk else None), startLong=long(sd) if sd else None, endLong=long(sd + timedelta(days=days)) if sd else None)
    if win:
        step = 1 if (useSec or ws % 60 or we % 60) else 60; cnt = 0
        t = s
        while t < s + raw:
            tod = t % 86400
            inside = (ws <= tod < we) if ws < we else (tod >= ws or tod < we)
            if inside: cnt += min(step, s + raw - t)
            t += step
        exp['win'] = cnt; c['win'] = dict(on=True, from_=tstr(ws), to=tstr(we))
    cases.append(dict(c, expect=exp))
json.dump(cases, open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'night_vectors.json'), 'w'))
print(len(cases), 'cases;', sum(1 for c in cases if 'err' in c['expect']), 'refused;', sum(1 for c in cases if 'win' in c), 'with window')
