"""Independent check of the calendar files: python-dateutil reads each file's VTIMEZONE and must resolve DTSTART/DTEND to the same UTC instant the engine used.
Run after: node tests/timezone_planner_test.js     python3 tests/verify_ics.py"""
import json, os, re, io, datetime as dt
from dateutil import tz
d = os.path.join(os.path.dirname(__file__), 'ics_samples'); bad = 0; n = 0
for m in json.load(open(os.path.join(d, 'manifest.json'))):
    raw = open(os.path.join(d, m['file']), newline='').read()
    unfolded = raw.replace('\r\n ', '')
    vt = re.search(r'BEGIN:VTIMEZONE.*?END:VTIMEZONE', unfolded, re.S).group(0)
    zone = tz.tzical(io.StringIO(vt.replace('\r\n', '\n'))).get(m['zone'])
    for key, add in (('DTSTART', 0), ('DTEND', m['duration'] * 60)):
        s = re.search(key + r';TZID=[^:]+:(\d{8}T\d{6})', unfolded).group(1)
        local = dt.datetime.strptime(s, '%Y%m%dT%H%M%S').replace(tzinfo=zone)
        got = int(local.astimezone(dt.timezone.utc).timestamp()); want = m['utc'] + add; n += 1
        if got != want: bad += 1; print('MISMATCH', m['file'], m['zone'], key, got, want)
print('ics checks:', n, 'mismatches:', bad); raise SystemExit(1 if bad else 0)
