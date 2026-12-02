"""Independent vectors for Z-Score Calculator Mode 07 (tools/zdata_engine.js), Z-Score Data & Outlier Analysis.
Written without the engine, with fractions.Fraction and mpmath at 60 digits: random datasets (integers, decimals, fractions, scientific notation, large offsets) are written as text;
for each one the exact mean and sum of squares, population and sample standard deviations, every z-score (both kinds), median, type-7 quartiles, Tukey fences (exact comparisons), MAD and modified z-scores,
skewness and excess kurtosis (population moments) are computed. z flags at the thresholds 1, 1.5, 2, 2.5, 3, 3.5 are stored only when no |z| is within 1e-9 of the threshold. Run: python3 tests/gen_zdata_vectors.py -> tests/zdata_vectors.json"""
import json, random
from fractions import Fraction
from decimal import Decimal
import mpmath as mp
mp.mp.dps = 60
R = random.Random(20261204)
def mpf(fr): return mp.mpf(fr.numerator) / mp.mpf(fr.denominator)
def q7(srt, q):
    n = len(srt)
    if n == 1: return srt[0]
    h = (n - 1) * q; lo = int(h // 1); hi = lo if h == lo else lo + 1
    return srt[lo] + (h - lo) * (srt[hi] - srt[lo])
def textval():
    k = R.choice(['int', 'dec', 'dec', 'frac', 'sci'])
    if k == 'int': v = R.randint(-500, 1500); return str(v), Fraction(v)
    if k == 'dec': d = R.randint(1, 4); n = R.randint(-10 ** 6, 10 ** 6); t = str(Decimal(n).scaleb(-d)); t = format(Decimal(n).scaleb(-d), 'f'); return t, Fraction(Decimal(t))
    if k == 'frac': a = R.randint(-200, 400); b = R.randint(2, 30); return '%d/%d' % (a, b), Fraction(a, b)
    m = R.randint(1, 999); e = R.randint(-3, 3); return '%de%d' % (m, e), Fraction(m) * Fraction(10) ** e
def analyse(vals, texts):
    n = len(vals); mean = sum(vals) / n; ss = sum((v - mean) ** 2 for v in vals)
    if ss == 0: return None
    popv, sampv = ss / n, ss / (n - 1); sdp, sds = mp.sqrt(mpf(popv)), mp.sqrt(mpf(sampv))
    dev = [mpf(v - mean) for v in vals]
    zp = [d / sdp for d in dev]; zs = [d / sds for d in dev]
    srt = sorted(vals); med = q7(srt, Fraction(1, 2)); q1, q3 = q7(srt, Fraction(1, 4)), q7(srt, Fraction(3, 4)); iqr = q3 - q1; lo, hi = q1 - Fraction(3, 2) * iqr, q3 + Fraction(3, 2) * iqr
    ad = sorted(abs(v - med) for v in vals); mad = q7(ad, Fraction(1, 2))
    mod = [None if mad == 0 else mp.mpf('0.6745') * mpf(v - med) / mpf(mad) for v in vals]
    m2 = sum(d ** 2 for d in dev) / n; m3 = sum(d ** 3 for d in dev) / n; m4 = sum(d ** 4 for d in dev) / n
    e = {'data': ', '.join(texts), 'n': n, 'mean': '%d/%d' % (mean.numerator, mean.denominator), 'meanf': mp.nstr(mpf(mean), 20), 'sdPop': mp.nstr(sdp, 20), 'sdSamp': mp.nstr(sds, 20), 'zPop': [mp.nstr(z, 20) for z in zp], 'zSamp': [mp.nstr(z, 20) for z in zs],
         'median': mp.nstr(mpf(med), 20), 'q1': mp.nstr(mpf(q1), 20), 'q3': mp.nstr(mpf(q3), 20), 'lo': mp.nstr(mpf(lo), 20), 'hi': mp.nstr(mpf(hi), 20), 'mad': mp.nstr(mpf(mad), 20),
         'tukey': [i + 1 for i, v in enumerate(vals) if v < lo or v > hi], 'mod': [None if m is None else mp.nstr(m, 20) for m in mod], 'modFlag': [i + 1 for i, m in enumerate(mod) if m is not None and abs(m) > mp.mpf('3.5')],
         'skew': mp.nstr(m3 / m2 ** mp.mpf(1.5), 20), 'kurt': mp.nstr(m4 / m2 ** 2 - 3, 20), 'min': mp.nstr(mpf(min(vals)), 20), 'max': mp.nstr(mpf(max(vals)), 20), 'flags': {}}
    for T in ['1', '1.5', '2', '2.5', '3', '3.5']:
        t = mp.mpf(T)
        for kind, zl in (('population', zp), ('sample', zs)):
            if all(abs(abs(z) - t) > mp.mpf('1e-9') for z in zl): e['flags'][kind + '|' + T] = [i + 1 for i, z in enumerate(zl) if abs(z) > t]
    return e
rows = []
for _ in range(220):
    n = R.choice([2, 3, 4, 5, 8, 10, 15, 25, 40, 80]); tv = [textval() for _ in range(n)]
    e = analyse([v for _, v in tv], [t for t, _ in tv])
    if e: rows.append(e)
# CEO-note dataset, with an outlier, and special shapes
for data in ['42, 45, 48, 50, 52, 54, 58, 90', '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 100', '1000000000.1 1000000000.2 1000000000.3 1000000000.4', '0.1 0.2 0.3 0.4 0.5', '-5 -3 -1 1 3 5', '1e-9 2e-9 3e-9 10e-9', '7 7 7 7 8']:
    toks = data.replace(',', ' ').split(); vals = []
    for t in toks:
        vals.append(Fraction(Decimal(t)) if '/' not in t else Fraction(int(t.split('/')[0]), int(t.split('/')[1])))
    e = analyse(vals, toks); rows.append(e)
# fallback path: denominators with a huge lcm (primes up to 233)
primes = [p for p in range(3, 240) if all(p % q for q in range(2, int(p ** .5) + 1))]
toks = ['1/%d' % p for p in primes]; vals = [Fraction(1, p) for p in primes]; e = analyse(vals, toks); e['fallback'] = True; rows.append(e)
json.dump({'rows': rows}, open('tests/zdata_vectors.json', 'w')); print(len(rows))
