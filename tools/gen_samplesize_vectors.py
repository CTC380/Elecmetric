"""Independent reference values for tools/samplesize_test.js, from scipy (not from the engine).
Run: python3 tools/gen_samplesize_vectors.py > tools/samplesize_vectors.json"""
import json, math
from scipy.stats import norm
out = {'z': {}, 'proportion': []}
for cl in [50, 80, 90, 95, 98, 99, 99.9, 99.99, 99.999]:
    out['z'][str(cl)] = float(norm.ppf(1 - (1 - cl / 100) / 2))
def n_prop(cl, e, p, N=None):
    z = norm.ppf(1 - (1 - cl / 100) / 2); n0 = z * z * p * (1 - p) / (e * e)
    n = n0 if N is None else n0 / (1 + (n0 - 1) / N)
    return n0, n, math.ceil(n - 1e-9)
for cl in [80, 90, 95, 99]:
    for e in [0.01, 0.02, 0.03, 0.05, 0.1]:
        for p in [0.05, 0.1, 0.3, 0.5, 0.9]:
            for N in [None, 50, 200, 1000, 10000, 1000000]:
                n0, n, nc = n_prop(cl, e, p, N)
                out['proportion'].append({'cl': cl, 'e': e, 'p': p, 'N': N, 'n0': n0, 'n': n, 'ceil': nc})
print(json.dumps(out))
# Mode 02 vectors (t critical values and iterative mean sample sizes) were produced by the same approach with scipy.stats.t.ppf; see samplesize_vectors_mean.json.
