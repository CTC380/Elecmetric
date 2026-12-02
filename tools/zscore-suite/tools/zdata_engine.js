/* Elecmetric Z-Score Calculator: engine for Mode 07 (Z-Score Data & Outlier Analysis).
   Reads a whole dataset, standardises every observation, and flags potential outliers.
   Input: values separated by commas, semicolons, spaces, tabs or new lines. Each value is read exactly (decimals, fractions such as 3/2, scientific notation) through ZS.parseNumber;
   an entry that is not a number stops the analysis with a message naming it (nothing is dropped silently). Mixed numbers (1 1/2) and digit grouping (1,250) are not available in a list because the space and the comma separate values.
   Statistics (exact when the data are decimals or fractions with a manageable common denominator, using BigInt integers; otherwise a two-pass floating-point computation):
     mean = sum / n,   population variance = SS / n,   sample variance = SS / (n - 1),   SS = sum of squared deviations = (n S2 - S1^2) / (n D^2)  with S1, S2 the sums of the scaled integers.
   z-score of each observation: z = (x - mean) / sd, with sd the population (divide by n) or sample (divide by n - 1) standard deviation. All-equal data (sd = 0) cannot be standardised and are refused; the sample version needs n >= 2.
   Outlier rule: an observation is a potential outlier when |z| is greater than the threshold (default 3; any value above 0 up to 20). A z-score flag is a screening aid, not proof of an error:
     it assumes roughly normal data and is itself pulled by the outlier (a large value inflates the mean and the standard deviation, which can mask it).
   So two robust cross-checks are reported next to it, never mixed into the z flag:
     Tukey fences: below Q1 - 1.5 IQR or above Q3 + 1.5 IQR, quartiles by linear interpolation (the Excel QUARTILE.INC / R type-7 method);
     modified z-score: 0.6745 (x - median) / MAD, flagged above 3.5 (Iglewicz and Hoaglin); not defined when MAD = 0.
   Also: median, min, max, range, both standard deviations, skewness and excess kurtosis (population moments), a check that the z-scores have mean 0 and standard deviation 1,
   a histogram (histogram()), and CSV / tab-separated export (toCSV(), toTSV()).
   Works in Node (module.exports, requires ./normal_engine.js and ./zscore_engine.js) and in the browser (global ZD, after NORM and ZS). */
(function (root) {
  'use strict';
  var isNode = (typeof require === 'function' && typeof module !== 'undefined' && module.exports);
  var N = isNode ? require('./normal_engine.js') : root.NORM, Z = isNode ? require('./zscore_engine.js') : root.ZS;
  var MAX_VALUES = 20000, MAX_D_DIGITS = 80;
  function babs(a) { return a < 0n ? -a : a; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function fail(msg, field) { return { ok: false, error: msg, field: field || null }; }

  /* readable text for an exact rational: the decimal when it terminates, otherwise a 12-significant-digit approximation (the fraction is reported separately) */
  function shown(r, v) { var d = r.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n ? Z.plain(r) : String(+v.toPrecision(12)); }
  /* ---- parsing ---- */
  function parseDataset(text) {
    var s = String(text === undefined || text === null ? '' : text).replace(/[\u2212\u2013\u2014\u2012]/g, '-').trim();
    if (s === '') return { ok: false, empty: true, error: 'Enter your data.', hint: 'Enter numbers separated by commas, spaces or new lines, for example 42, 45, 48, 50.' };
    var tok = s.split(/[\s,;]+/).filter(function (t) { return t !== ''; });
    if (tok.length > MAX_VALUES) return fail('That is ' + tok.length + ' values; the limit is ' + MAX_VALUES + '.', 'data');
    var vals = [], bad = [], i, p;
    for (i = 0; i < tok.length; i++) { p = Z.parseNumber(tok[i], 'data'); if (p.ok) vals.push({ n: p.n, d: p.d, text: Z.plain({ n: p.n, d: p.d }), pos: i + 1 }); else bad.push('entry ' + (i + 1) + ' \u201c' + tok[i].slice(0, 24) + '\u201d'); }
    if (bad.length) return fail((bad.length === 1 ? 'This entry is not a number: ' : bad.length + ' entries are not numbers: ') + bad.slice(0, 5).join(', ') + (bad.length > 5 ? ', \u2026' : '') + '. Use digits, a decimal point, a fraction such as 3/2, or scientific notation such as 1.2e3.', 'data');
    return { ok: true, values: vals };
  }

  /* ---- order statistics (linear interpolation, type 7) ---- */
  function quantile(sorted, q) { var n = sorted.length; if (n === 1) return sorted[0]; var h = (n - 1) * q, lo = Math.floor(h), hi = Math.ceil(h); return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]); }
  function median(sorted) { return quantile(sorted, 0.5); }

  /* opts: { data (text), kind: 'population'|'sample', threshold (default 3), decimals (default 4) } */
  function analyse(opts) {
    opts = opts || {};
    var kind = opts.kind === 'sample' ? 'sample' : 'population';
    var dec = (opts.decimals === undefined || opts.decimals === null || opts.decimals === '') ? 4 : Math.floor(Number(opts.decimals));
    if (!isFinite(dec) || dec < 0 || dec > 12) return fail('Decimal places must be a whole number from 0 to 12.', 'decimals');
    var th = (opts.threshold === undefined || opts.threshold === null || String(opts.threshold).trim() === '') ? { ok: true, n: 3n, d: 1n } : Z.parseNumber(opts.threshold, 'threshold');
    if (!th.ok) return th.empty ? fail('Enter a z-score threshold, for example 3.', 'threshold') : th;
    var T = Z.ratToDouble(th); if (!(T > 0) || T > 20) return fail('The z-score threshold must be greater than 0 and at most 20 (for example 2, 2.5 or 3).', 'threshold');
    var pd = parseDataset(opts.data); if (!pd.ok) return pd;
    var V = pd.values, n = V.length;
    if (n < 2) return fail('At least 2 values are needed to measure spread. ' + (kind === 'sample' ? 'The sample standard deviation divides by n \u2212 1.' : 'A single value has a standard deviation of 0.'), 'data');
    /* exact path: common denominator D */
    var D = 1n, i, exact = true;
    for (i = 0; i < n; i++) { D = D / gcd(D, V[i].d) * V[i].d; if (D.toString().length > MAX_D_DIGITS) { exact = false; break; } }
    var x = V.map(function (v) { return Z.ratToDouble({ n: v.n, d: v.d }); });
    var Xs = null, mean, sdPop, sdSamp, meanText, meanExact = null, sumText, devs = new Array(n), varPop, varSamp, sumVal;
    var nB = BigInt(n);
    if (exact) {
      var X = V.map(function (v) { return v.n * (D / v.d); }), S1 = 0n, S2 = 0n;
      for (i = 0; i < n; i++) { S1 += X[i]; S2 += X[i] * X[i]; }
      var SSn = nB * S2 - S1 * S1, den = nB * D * D; /* SS = SSn / den */
      var vp = Z.ratToDouble({ n: SSn, d: den * nB }), vs = Z.ratToDouble({ n: SSn, d: den * (nB - 1n) });
      if (SSn === 0n) return fail('All ' + n + ' values are equal, so the standard deviation is 0 and z-scores are undefined (division by zero). Enter data with some spread.', 'data');
      if (!isFinite(vp) || !isFinite(vs) || vp === 0) exact = false;
      else {
        varPop = vp; varSamp = vs; sdPop = Math.sqrt(vp); sdSamp = Math.sqrt(vs);
        var mr = { n: S1, d: nB * D }, g = gcd(mr.n, mr.d); if (g > 1n) { mr.n /= g; mr.d /= g; }
        mean = Z.ratToDouble(mr); meanExact = mr.d === 1n ? null : mr.n + '/' + mr.d; meanText = shown(mr, mean);
        var sr = { n: S1, d: D }, g2 = gcd(sr.n, sr.d); if (g2 > 1n) { sr.n /= g2; sr.d /= g2; } sumVal = Z.ratToDouble(sr); sumText = shown(sr, sumVal);
        var scale = Number(nB * D); for (i = 0; i < n; i++) devs[i] = Number(nB * X[i] - S1) / scale;
        if (!isFinite(scale) || devs.some(function (d) { return !isFinite(d); })) exact = false; else Xs = X;
      }
    }
    if (!exact) { /* two-pass floating point */
      var s = 0; for (i = 0; i < n; i++) s += x[i]; mean = s / n; var c = 0, ss = 0; for (i = 0; i < n; i++) { devs[i] = x[i] - mean; c += devs[i]; } for (i = 0; i < n; i++) { var d2 = devs[i] - c / n; ss += d2 * d2; }
      if (!isFinite(ss) || !isFinite(mean)) return fail('These values are too large to square in floating point (squares above about 10^308). Rescale the data, for example divide every value by 10^100.', 'data');
      if (ss === 0) return fail('All ' + n + ' values are equal, so the standard deviation is 0 and z-scores are undefined (division by zero). Enter data with some spread.', 'data');
      varPop = ss / n; varSamp = ss / (n - 1); sdPop = Math.sqrt(varPop); sdSamp = Math.sqrt(varSamp); meanText = String(+mean.toPrecision(15)); sumVal = s; sumText = String(+s.toPrecision(15));
    }
    var sd = kind === 'sample' ? sdSamp : sdPop;
    /* median, quartiles, MAD, fences and the robust flags: exact (BigInt) when the data are exact, otherwise on sorted doubles */
    var med, q1, q3, iqr, lo, hi, mad, fiArr = new Array(n), mzArr = new Array(n), sortedX = x.slice().sort(function (a, b) { return a - b; });
    if (Xs) {
      var cmpB = function (a, b) { return a < b ? -1 : a > b ? 1 : 0; }, srt = Xs.slice().sort(cmpB);
      var qn = function (arr, a, b) { var hn = BigInt(arr.length - 1) * BigInt(a), bb = BigInt(b), l = hn / bb, rem = hn % bb, h = rem === 0n ? l : l + 1n; return arr[Number(l)] * bb + rem * (arr[Number(h)] - arr[Number(l)]); };
      var N2 = qn(srt, 1, 2), Q1N = qn(srt, 1, 4), Q3N = qn(srt, 3, 4); /* medians over 2D, quartiles over 4D */
      var dv = Xs.map(function (v) { var d = 2n * v - N2; return d < 0n ? -d : d; }).sort(cmpB), MADn = qn(dv, 1, 2); /* MAD over 4D */
      med = Number(N2) / Number(2n * D); q1 = Number(Q1N) / Number(4n * D); q3 = Number(Q3N) / Number(4n * D); iqr = q3 - q1; mad = Number(MADn) / Number(4n * D);
      lo = Number(5n * Q1N - 3n * Q3N) / Number(8n * D); hi = Number(5n * Q3N - 3n * Q1N) / Number(8n * D);
      for (i = 0; i < n; i++) { fiArr[i] = 8n * Xs[i] < 5n * Q1N - 3n * Q3N || 8n * Xs[i] > 5n * Q3N - 3n * Q1N; mzArr[i] = MADn === 0n ? null : 0.6745 * 2 * Number(2n * Xs[i] - N2) / Number(MADn); }
    } else {
      var sd2 = devs.slice().sort(function (a, b) { return a - b; });
      med = median(sortedX); q1 = quantile(sortedX, 0.25); q3 = quantile(sortedX, 0.75); iqr = q3 - q1; lo = q1 - 1.5 * iqr; hi = q3 + 1.5 * iqr;
      var medD = median(sd2), q1d = quantile(sd2, 0.25), q3d = quantile(sd2, 0.75), iqrD = q3d - q1d, loD = q1d - 1.5 * iqrD, hiD = q3d + 1.5 * iqrD;
      mad = median(devs.map(function (d) { return Math.abs(d - medD); }).sort(function (a, b) { return a - b; }));
      for (i = 0; i < n; i++) { fiArr[i] = devs[i] < loD || devs[i] > hiD; mzArr[i] = mad > 0 ? 0.6745 * (devs[i] - medD) / mad : null; }
    }
    var rows = [], m2 = 0, m3 = 0, m4 = 0, sz = 0, sz2 = 0, flagged = [], iqrFlag = [], modFlag = [];
    for (i = 0; i < n; i++) {
      var z = devs[i] / sd, az = Math.abs(z), fz = az > T, fi = fiArr[i], mz = mzArr[i], fm = mz !== null && Math.abs(mz) > 3.5;
      rows.push({ index: i + 1, text: V[i].text, x: x[i], z: z, absZ: az, percentile: N.cdf(z) * 100, flagZ: fz, flagIQR: fi, modZ: mz, flagMod: fm });
      if (fz) flagged.push(i + 1); if (fi) iqrFlag.push(i + 1); if (fm) modFlag.push(i + 1);
      sz += z; sz2 += z * z; m2 += devs[i] * devs[i]; m3 += devs[i] * devs[i] * devs[i]; m4 += Math.pow(devs[i], 4);
    }
    m2 /= n; m3 /= n; m4 /= n;
    var skew = m3 / Math.pow(m2, 1.5), kurt = m4 / (m2 * m2) - 3, maxAz = 0, maxI = 0; rows.forEach(function (r, k) { if (r.absZ > maxAz) { maxAz = r.absZ; maxI = k; } });
    var notes = ['A z-score outlier flag is a screening aid. It assumes roughly normal data, and a large outlier inflates the mean and standard deviation, which can hide it (masking). A flagged value is a candidate to investigate, not proof of an error.'];
    if (kind === 'sample') notes.push('Sample standard deviation (divide by n \u2212 1) was used. Use population (divide by n) when the data are the whole group of interest.');
    if (!flagged.length && (iqrFlag.length || modFlag.length)) notes.push('No observation exceeds |z| > ' + th.n + (th.d === 1n ? '' : '/' + th.d) + ', but the robust checks flag ' + (iqrFlag.length ? 'Tukey fences at entry ' + iqrFlag.join(', ') : '') + (iqrFlag.length && modFlag.length ? ' and ' : '') + (modFlag.length ? 'the modified z-score at entry ' + modFlag.join(', ') : '') + '. This is the masking effect: the outlier itself inflates the standard deviation. Try a lower threshold or compare the robust columns.');
    var maxZ = kind === 'sample' ? (n - 1) / Math.sqrt(n) : Math.sqrt(n - 1);
    if (T >= maxZ) notes.push('With n = ' + n + ' values, no |z| can exceed ' + maxZ.toFixed(3) + ' (' + (kind === 'sample' ? '(n \u2212 1) / \u221an for the sample standard deviation' : '\u221a(n \u2212 1) for the population standard deviation') + ') however extreme a value is, so a threshold of ' + th.n + (th.d === 1n ? '' : '/' + th.d) + ' can never flag anything in a dataset this small. Lower the threshold or add data.');
    var out = {
      ok: true, kind: kind, decimals: dec, n: n, exact: exact, threshold: T, thresholdText: Z.plain(th),
      sum: { value: sumVal, text: sumText }, mean: { value: mean, text: meanText, exact: meanExact }, median: med, min: sortedX[0], max: sortedX[n - 1], range: sortedX[n - 1] - sortedX[0],
      sd: { used: sd, population: sdPop, sample: sdSamp, kind: kind }, variance: { population: varPop, sample: varSamp },
      quartiles: { q1: q1, q3: q3, iqr: iqr, lower: lo, upper: hi }, mad: mad, skewness: skew, excessKurtosis: kurt,
      rows: rows, flagged: flagged, flaggedIQR: iqrFlag, flaggedMod: modFlag, maxAbsZ: maxAz, maxAbsZIndex: maxI + 1, check: { sumZ: sz, sdZ: Math.sqrt(sz2 / (kind === 'sample' ? n - 1 : n)), meanZ: sz / n },
      maxPossibleZ: maxZ, notes: notes
    };
    return out;
  }

  /* ---- histogram: equal-width bins from min to max, the last bin includes the maximum; 'auto' = Sturges, clamped to 4..30 ---- */
  function histogram(res, bins) {
    var n = res.n, k = (bins === undefined || bins === null || bins === 'auto' || bins === '') ? Math.min(30, Math.max(4, Math.ceil(Math.log2(n)) + 1)) : Math.floor(Number(bins));
    if (!isFinite(k) || k < 2 || k > 100) return fail('The number of bins must be a whole number from 2 to 100.', 'bins');
    var lo = res.min, hi = res.max, w = (hi - lo) / k, counts = new Array(k).fill(0), edges = [], i;
    for (i = 0; i <= k; i++) edges.push(i === k ? hi : lo + i * w);
    res.rows.forEach(function (r) { var b = Math.min(k - 1, Math.floor((r.x - lo) / w)); counts[b]++; });
    var mu = res.mean.value, sd = res.sd.used, exp = counts.map(function (c, j) { return n * (N.cdf((edges[j + 1] - mu) / sd) - N.cdf((edges[j] - mu) / sd)); });
    return { ok: true, bins: k, width: w, edges: edges, counts: counts, expected: exp, total: counts.reduce(function (a, b) { return a + b; }, 0) };
  }

  /* ---- export ---- */
  function fx(v, d) { return v.toFixed(d); }
  function sorted(res, order) {
    var r = res.rows.slice();
    if (order === 'zAsc') r.sort(function (a, b) { return a.z - b.z || a.index - b.index; });
    else if (order === 'zDesc') r.sort(function (a, b) { return b.z - a.z || a.index - b.index; });
    else if (order === 'absDesc') r.sort(function (a, b) { return b.absZ - a.absZ || a.index - b.index; });
    return r;
  }
  function toCSV(res, order) {
    var d = res.decimals, lines = ['entry,value,z_score,abs_z,normal_percentile,z_flag_' + res.thresholdText + ',tukey_fence_flag,modified_z,modified_z_flag'];
    sorted(res, order).forEach(function (r) { lines.push([r.index, r.text, fx(r.z, d), fx(r.absZ, d), fx(r.percentile, Math.min(d, 8)), r.flagZ ? 'outlier' : '', r.flagIQR ? 'outlier' : '', r.modZ === null ? '' : fx(r.modZ, d), r.flagMod ? 'outlier' : ''].join(',')); });
    return lines.join('\r\n') + '\r\n';
  }
  function toTSV(res, order) { return toCSV(res, order).replace(/,/g, '\t'); }
  function summaryText(res) {
    var d = res.decimals;
    return ['Z-score data analysis (' + res.kind + ' standard deviation)', 'n = ' + res.n + ', mean = ' + res.mean.text + (res.mean.exact ? ' (' + res.mean.exact + ')' : ''), 'standard deviation = ' + fx(res.sd.used, Math.max(d, 4)) + ' (population ' + fx(res.sd.population, Math.max(d, 4)) + ', sample ' + fx(res.sd.sample, Math.max(d, 4)) + ')', 'threshold |z| > ' + res.thresholdText + ': ' + (res.flagged.length ? res.flagged.length + ' potential outlier(s) at entry ' + res.flagged.join(', ') : 'none'), 'Tukey fences: ' + (res.flaggedIQR.length ? 'entry ' + res.flaggedIQR.join(', ') : 'none'), 'modified z-score: ' + (res.flaggedMod.length ? 'entry ' + res.flaggedMod.join(', ') : 'none')].join('\n');
  }
  root.ZD = { analyse: analyse, parseDataset: parseDataset, histogram: histogram, toCSV: toCSV, toTSV: toTSV, summaryText: summaryText, sorted: sorted, quantile: quantile };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZD;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
