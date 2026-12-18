"""Reference vectors for the Mode 04 extension (correlation, one-way ANOVA, chi-square power). Independent implementation with scipy
(scipy.stats.ncf for ANOVA, scipy.stats.ncx2 for chi-square, Fisher z formula with scipy.stats.norm for correlation). Seeded and reproducible.
Run:  python3 tools/gen_samplesize_power_ext_vectors.py   -> tests/samplesize_vectors_power_ext.json"""
import json, math, random
from scipy import stats, optimize
random.seed(20261213)
def pw_corr(r, n, a, tails):
    zr = math.atanh(abs(r)) * math.sqrt(n - 3)
    if tails == 1: return stats.norm.cdf(zr - stats.norm.ppf(1 - a))
    zc = stats.norm.ppf(1 - a / 2); return stats.norm.cdf(zr - zc) + stats.norm.cdf(-zr - zc)
def pw_anova(f, n, k, a):
    N = k * n; d1, d2 = k - 1, N - k; crit = stats.f.ppf(1 - a, d1, d2); return stats.ncf.sf(crit, d1, d2, f * f * N)
def pw_chi(w, N, df, a):
    crit = stats.chi2.ppf(1 - a, df); return stats.ncx2.sf(crit, df, w * w * N)
def smallest_n(fn, target, lo):
    n = lo
    while fn(n) < target: n += 1 if n < 400 else max(1, n // 200)
    # refine downward then upward to the exact smallest integer
    while n > lo and fn(n - 1) >= target: n -= 1
    return n
out = {'corr': [], 'anova': [], 'chisq': []}
for _ in range(120):
    a = random.choice([0.1, 0.05, 0.01, 0.001]); tg = random.choice([0.7, 0.8, 0.85, 0.9, 0.95]); tails = random.choice([1, 2])
    r = round(random.uniform(0.05, 0.8), 3); n0 = random.randint(10, 300)
    n = smallest_n(lambda m: pw_corr(r, m, a, tails), tg, 4)
    mde = optimize.brentq(lambda e: pw_corr(e, n0, a, tails) - tg, 1e-6, 1 - 1e-9) if pw_corr(1 - 1e-9, n0, a, tails) > tg else None
    out['corr'].append({'alpha': a, 'tails': tails, 'target': tg, 'r': r, 'n_for_target': n, 'power_at_n0': pw_corr(r, n0, a, tails), 'n0': n0, 'mde_at_n0': mde})
for _ in range(120):
    a = random.choice([0.1, 0.05, 0.01]); tg = random.choice([0.7, 0.8, 0.9, 0.95]); k = random.randint(2, 12)
    f = round(random.uniform(0.08, 0.6), 3); n0 = random.randint(3, 80)
    n = smallest_n(lambda m: pw_anova(f, m, k, a), tg, 2)
    mde = optimize.brentq(lambda e: pw_anova(e, n0, k, a) - tg, 1e-6, 10)
    out['anova'].append({'alpha': a, 'k': k, 'target': tg, 'f': f, 'n_for_target': n, 'power_at_n0': pw_anova(f, n0, k, a), 'n0': n0, 'mde_at_n0': mde})
for _ in range(120):
    a = random.choice([0.1, 0.05, 0.01]); tg = random.choice([0.7, 0.8, 0.9, 0.95]); df = random.choice([1, 1, 2, 3, 4, 5, 8, 12, 20])
    w = round(random.uniform(0.05, 0.7), 3); n0 = random.randint(df + 1, 800)
    n = smallest_n(lambda m: pw_chi(w, m, df, a), tg, max(2, df + 1))
    mde = optimize.brentq(lambda e: pw_chi(e, n0, df, a) - tg, 1e-6, 10)
    out['chisq'].append({'alpha': a, 'df': df, 'target': tg, 'w': w, 'n_for_target': n, 'power_at_n0': pw_chi(w, n0, df, a), 'n0': n0, 'mde_at_n0': mde})
# published cross-checks (G*Power 3.1 / Cohen tables)
out['known'] = {'anova_f025_k3_n': 53, 'chisq_w03_df1_N': 88}
json.dump(out, open('tests/samplesize_vectors_power_ext.json', 'w'))
print({k: len(v) for k, v in out.items() if isinstance(v, list)})
