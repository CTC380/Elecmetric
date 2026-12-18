"""Shared helpers for the Hours Calculator vector generators (independent of the JavaScript engine).
Uses only Python's datetime, fractions and decimal modules as the oracle."""
from fractions import Fraction
from decimal import Decimal, ROUND_HALF_UP, ROUND_UP, ROUND_DOWN, getcontext
import datetime as dt
getcontext().prec = 80

def group(n):
    s = str(n); neg = s.startswith('-'); s = s.lstrip('-')
    i, _, f = s.partition('.')
    out = f"{int(i):,}" + ('.' + f if f else '')
    return ('-' if neg else '') + out

def plural(n, w):
    return f"{group(n)} {w}{'' if n == 1 else 's'}"

def words(sec):
    sec = int(sec); h, r = divmod(sec, 3600); m, s = divmod(r, 60); p = []
    if h: p.append(plural(h, 'hour'))
    if m: p.append(plural(m, 'minute'))
    if s: p.append(plural(s, 'second'))
    return ' '.join(p) if p else '0 hours'

def hms(sec, force=False):
    sec = int(sec); h, r = divmod(sec, 3600); m, s = divmod(r, 60)
    return f"{h}:{m:02d}" + (f":{s:02d}" if (s or force) else '')

def fixed(frac, places, mode='nearest'):
    """Fraction -> decimal string with 'places' places (half-up by default)."""
    d = Decimal(frac.numerator) / Decimal(frac.denominator)
    q = Decimal(1).scaleb(-places)
    rm = {'nearest': ROUND_HALF_UP, 'up': ROUND_UP, 'down': ROUND_DOWN}[mode]
    return format(d.quantize(q, rounding=rm), 'f') if places else format(d.quantize(Decimal(1), rounding=rm), 'f')

def exact(frac, maxp=10):
    """Shortest exact decimal if it terminates, else rounded to maxp places; trailing zeros trimmed."""
    den = frac.denominator
    for p in (2, 5):
        while den % p == 0: den //= p
    if den == 1:
        # terminating: find places
        places = 0
        while (frac * 10 ** places).denominator != 1: places += 1
        s = fixed(frac, places)
    else:
        s = fixed(frac, maxp)
    if '.' in s: s = s.rstrip('0').rstrip('.')
    return s

def minutes_str(sec):
    if sec % 60 == 0: return group(sec // 60)
    return group(exact(Fraction(sec, 60), 4))

def clock24(sec):
    sec %= 86400; h, r = divmod(sec, 3600); m, s = divmod(r, 60)
    return f"{h:02d}:{m:02d}" + (f":{s:02d}" if s else '')

def clock12(sec):
    sec %= 86400; h, r = divmod(sec, 3600); m, s = divmod(r, 60)
    return f"{(h % 12) or 12}:{m:02d}" + (f":{s:02d}" if s else '') + (' AM' if h < 12 else ' PM')

def elapsed_via_datetime(s1, s2, days):
    """Independent path: two datetime objects, subtract."""
    base = dt.datetime(2001, 1, 1)
    a = base + dt.timedelta(seconds=s1)
    b = base + dt.timedelta(days=days, seconds=s2)
    return int((b - a).total_seconds())
