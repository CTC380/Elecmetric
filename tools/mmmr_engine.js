/* Elecmetric Mean, Median, Mode & Range Calculator: the shared central-tendency engine. One file, no DOM, no other engine needed.
   Required by tests/mmmr_test.js and inlined into every page of the suite (Mode 01 Mean, 02 Median, 03 Mode, 04 Range, 05 Four-Measure Analysis).
   The CEO brief says the four measures must come from ONE validated engine so that no two pages can disagree; this is that engine, and the
   full Statistics Calculator should call it rather than carry its own copy.

   Numerical policy
     Every observation is held EXACTLY as a rational number (BigInt numerator and denominator), so 0.1 + 0.2 style errors cannot occur and
     the mean of 6.58, 6.60, 6.61, 6.59, 6.62 is exactly 33/5. Nothing is rounded until display, and then once, half away from zero, on the
     exact value. The number of decimals only changes the display, never the calculation ("configurable precision without changing internal
     accuracy"). Outliers are never removed.
   What you can type
     Values separated by commas, spaces, tabs, new lines or semicolons (so a column pasted from Excel works): integers, decimals, negatives,
     +5, .5, 5., E-notation (1.5e3), and fractions (3/4, -7/8). A thousands separator cannot be used, because a comma separates values;
     the page warns when 1,000 looks like one number.
   Mode rule (brief, section 5 and decision 3 and 4)
     Every value tied for the highest frequency is returned. One distinct value = unimodal. If the highest frequency is 1 and there are
     two or more distinct values, the answer is "no repeated mode". Otherwise 1 mode = unimodal, 2 = bimodal, 3 or more = multimodal.
   Limits: 100000 values, 400 characters per value, exponent within +-300. */
(function (root) {
  'use strict';
  var MAXN = 100000, MAXTOK = 400, MAXEXP = 300, SIX = 6;

  /* ---------- exact rational arithmetic ---------- */
  function babs(x) { return x < 0n ? -x : x; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function mk(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
  function add(a, b) { return a.d === b.d ? mk(a.n + b.n, a.d) : mk(a.n * b.d + b.n * a.d, a.d * b.d); }
  function sub(a, b) { return add(a, { n: -b.n, d: b.d }); }
  function mulInt(a, k) { return mk(a.n * BigInt(k), a.d); }
  function divInt(a, k) { return mk(a.n, a.d * BigInt(k)); }
  function cmp(a, b) {
    if (a.d === b.d) return a.n < b.n ? -1 : a.n > b.n ? 1 : 0;
    var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0;
  }
  function eq(a, b) { return a.n === b.n && a.d === b.d; }
  function isZero(a) { return a.n === 0n; }
  function isInt(a) { return a.d === 1n; }
  function p10(k) { return 10n ** BigInt(k); }

  /* number of decimals of the exact decimal expansion, or -1 when it does not terminate (denominator has a prime other than 2 and 5) */
  function exactDp(v) {
    var d = v.d, a = 0, b = 0;
    while (d % 2n === 0n) { d /= 2n; a++; }
    while (d % 5n === 0n) { d /= 5n; b++; }
    return d === 1n ? Math.max(a, b) : -1;
  }
  /* v rounded half away from zero to dp decimals, as text (trailing zeros kept) */
  function fixed(v, dp) {
    var neg = v.n < 0n, a = babs(v.n), scale = p10(dp);
    var q = (a * scale * 2n + v.d) / (2n * v.d);
    var s = q.toString();
    if (dp > 0) { while (s.length < dp + 1) s = '0' + s; s = s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp); }
    return (neg && q !== 0n ? '-' : '') + s;
  }
  function group(t) { /* 1234567.891 -> 1,234,567.891 */
    var m = /^(-?)(\d+)(\.\d+)?$/.exec(t); if (!m) return t;
    return m[1] + m[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (m[3] || '');
  }
  /* dp: 'auto' (exact when it terminates within 30 decimals, otherwise 6 decimals) or an integer 0..15. Returns {text, exact, rounded, grouped, sci} */
  function fmt(v, dp) {
    var k = exactDp(v), text, rounded, auto = (dp === undefined || dp === null || dp === '' || dp === 'auto');
    if (auto) {
      if (k >= 0 && k <= 30) { text = fixed(v, k); rounded = false; }
      else {
        text = fixed(v, SIX); rounded = true;
        if (v.n !== 0n && !/[1-9]/.test(text)) { /* a non-zero value that rounds to zero: show it exactly when it terminates, otherwise keep 6 significant digits */
          var z = fixed(v, 330).replace(/^-?0\./, ''), lead = z.length - z.replace(/^0+/, '').length, dd = (k >= 0 && k <= 330) ? k : Math.min(330, lead + SIX);
          text = fixed(v, dd); rounded = !(k >= 0 && k <= dd);
        }
      }
    } else {
      var n = Math.max(0, Math.min(15, parseInt(dp, 10) || 0));
      text = fixed(v, n); rounded = !(k >= 0 && k <= n);
    }
    var ip = text.replace('-', '').split('.')[0], g = ip.length > 4 ? group(text) : null;
    var sci = null, dg;
    if (ip.length > 15) sci = text.replace(/^(-?)(\d)(\d{0,6}).*$/, function (m, s, a, b) { return s + a + (b ? '.' + b.replace(/0+$/, '') : '') + ' x 10^' + (ip.length - 1); }).replace(/\.( x)/, '$1');
    else if (/^-?0\.0{5}/.test(text) && /[1-9]/.test(text)) { dg = text.replace(/^-?0\./, ''); var lz = dg.length - dg.replace(/^0+/, '').length, sig = dg.slice(lz, lz + 7).replace(/0+$/, ''); sci = (text.charAt(0) === '-' ? '-' : '') + sig.charAt(0) + (sig.length > 1 ? '.' + sig.slice(1) : '') + ' x 10^-' + (lz + 1); }
    return { text: text, exact: !rounded, rounded: rounded, grouped: g, sci: sci };
  }
  /* exact value as a fraction text ("155/7"), or null for an integer */
  function fracText(v) { return v.d === 1n ? null : v.n.toString() + '/' + v.d.toString(); }

  /* ---------- parsing ---------- */
  var RX_DEC = /^([+\-\u2212]?)(\d*)(?:\.(\d*))?(?:[eE]([+\-\u2212]?\d+))?$/;
  function decTok(s, noExp) {
    var m = RX_DEC.exec(s); if (!m) return null;
    var ip = m[2] || '', fp = m[3] || '';
    if (!ip && !fp) return null;
    if (noExp && m[4] !== undefined) return null;
    var neg = m[1] === '-' || m[1] === '\u2212', ex = m[4] === undefined ? 0 : parseInt(m[4].replace('\u2212', '-'), 10);
    if (isNaN(ex) || Math.abs(ex) > MAXEXP) return { err: 'exponent' };
    var n = BigInt((ip + fp) || '0'), sc = fp.length - ex;
    if (neg) n = -n;
    return sc >= 0 ? mk(n, p10(sc)) : mk(n * p10(-sc), 1n);
  }
  function parseToken(t) {
    var s = t.replace(/\u2212/g, '-'), i = s.indexOf('/');
    if (t.length > MAXTOK) return { err: 'long' };
    if (i > 0) {
      var a = decTok(s.slice(0, i), true), b = decTok(s.slice(i + 1), true);
      if (!a || !b || a.err || b.err) return null;
      if (/^[+\-]/.test(s.slice(i + 1))) return null;
      if (b.n === 0n) return { err: 'zero' };
      var r = mk(a.n * b.d, a.d * b.n); r.f = parseFloat(s.slice(0, i)) / parseFloat(s.slice(i + 1)); return r;
    }
    var v = decTok(s, false); if (!v || v.err) return v;
    v.f = parseFloat(s); return v;
  }
  /* parse(text) -> {ok, values:[{txt,n,d,f}], count} | {ok:false, empty, error, invalid:[{pos,txt,why}], notices:[...]} */
  function parse(text) {
    var raw = String(text === undefined || text === null ? '' : text), toks = raw.split(/[\s,;]+/).filter(function (x) { return x.length; });
    if (!toks.length) return { ok: false, empty: true, error: 'Enter some numbers.', invalid: [] };
    if (toks.length > MAXN) return { ok: false, error: 'Too many values: ' + toks.length + '. The limit is ' + MAXN + '.', invalid: [], count: toks.length };
    var vals = [], bad = [], i, p;
    for (i = 0; i < toks.length; i++) {
      p = parseToken(toks[i]);
      if (p && !p.err) { vals.push({ txt: toks[i].replace(/\u2212/g, '-'), n: p.n, d: p.d, f: p.f }); continue; }
      bad.push({ pos: i + 1, txt: toks[i].length > 24 ? toks[i].slice(0, 24) + '...' : toks[i], why: p && p.err ? p.err : 'nan' });
    }
    var notices = [];
    if (/(^|[^\d.,])\d{1,3}(,\d{3})+(?![\d,])/.test(raw)) notices.push('A comma separates values, so an entry such as 1,000 is read as two values, 1 and 000. Remove thousands separators if you meant one thousand.');
    if (bad.length) {
      var b0 = bad[0], why = b0.why === 'zero' ? 'has a zero denominator' : b0.why === 'exponent' ? 'has an exponent outside +-' + MAXEXP : b0.why === 'long' ? 'is too long' : 'is not a number';
      var msg = '\u201c' + b0.txt + '\u201d (value ' + b0.pos + ') ' + why + '.' + (bad.length > 1 ? ' ' + (bad.length - 1) + ' more value' + (bad.length > 2 ? 's' : '') + ' could not be read.' : '');
      return { ok: false, error: msg, invalid: bad, notices: notices, count: toks.length };
    }
    return { ok: true, values: vals, count: vals.length, notices: notices };
  }

  /* ---------- the four measures, exact ---------- */
  function sortVals(vals) { return vals.slice().sort(function (a, b) { return cmp(a, b); }); }
  function sumVals(vals) {
    var m = {}, k, i, t = { n: 0n, d: 1n };
    for (i = 0; i < vals.length; i++) { k = vals[i].d.toString(); if (m[k]) m[k].n += vals[i].n; else m[k] = { n: vals[i].n, d: vals[i].d }; }
    for (k in m) if (Object.prototype.hasOwnProperty.call(m, k)) t = add(t, m[k]);
    return t;
  }
  function sumDev(vals, mean) { /* sum of (x - mean), taken value by value (an independent route to the identity: it must be exactly 0) */
    var m = {}, k, i, t = { n: 0n, d: 1n }, x;
    for (i = 0; i < vals.length; i++) { x = sub(vals[i], mean); k = x.d.toString(); if (m[k]) m[k].n += x.n; else m[k] = { n: x.n, d: x.d }; }
    for (k in m) if (Object.prototype.hasOwnProperty.call(m, k)) t = add(t, m[k]);
    return t;
  }
  function median(sorted) {
    var n = sorted.length, h = Math.floor(n / 2);
    if (n % 2) return { value: { n: sorted[h].n, d: sorted[h].d }, lo: h, hi: h, even: false };
    return { value: divInt(add(sorted[h - 1], sorted[h]), 2), lo: h - 1, hi: h, even: true };
  }
  function freqTable(sorted) {
    var rows = [], i, n = sorted.length;
    for (i = 0; i < n; i++) {
      if (rows.length && eq(rows[rows.length - 1].v, sorted[i])) rows[rows.length - 1].count++;
      else rows.push({ v: { n: sorted[i].n, d: sorted[i].d }, count: 1, txt: sorted[i].txt });
    }
    var cum = 0; rows.forEach(function (r) { cum += r.count; r.cum = cum; r.pct = mk(BigInt(r.count) * 100n, BigInt(n)); r.cumPct = mk(BigInt(cum) * 100n, BigInt(n)); });
    return rows;
  }
  function modeOf(freq) {
    var mx = 0; freq.forEach(function (r) { if (r.count > mx) mx = r.count; });
    var modes = freq.filter(function (r) { return r.count === mx; });
    var cls;
    if (freq.length === 1) cls = 'unimodal';
    else if (mx === 1) cls = 'none';
    else cls = modes.length === 1 ? 'unimodal' : modes.length === 2 ? 'bimodal' : 'multimodal';
    return { max: mx, modes: cls === 'none' ? [] : modes, cls: cls, distinct: freq.length };
  }
  /* core(values) -> every measure at once, exact */
  function core(vals) {
    var n = vals.length, sorted = sortVals(vals), sum = sumVals(vals), mean = divInt(sum, n), med = median(sorted), fr = freqTable(sorted), mo = modeOf(fr);
    var mn = sorted[0], mx = sorted[n - 1];
    return { count: n, sorted: sorted, sum: sum, mean: mean, median: med, freq: fr, mode: mo, min: mn, max: mx, range: sub(mx, mn) };
  }

  /* Neumaier compensated sum of the floating-point copies, for the independent floating-point cross-check */
  function floatMean(vals) {
    var s = 0, c = 0, t, i, a = 0;
    for (i = 0; i < vals.length; i++) { var x = vals[i].f; a += Math.abs(x); t = s + x; if (Math.abs(s) >= Math.abs(x)) c += (s - t) + x; else c += (x - t) + s; s = t; }
    return { mean: (s + c) / vals.length, scale: a / vals.length };
  }

  /* ---------- Mode 01: Mean ---------- */
  function listSum(vals, max) { /* "a + b + (-c) + d", shortened for long lists */
    var p = function (v) { return v.txt.charAt(0) === '-' ? '(' + v.txt + ')' : v.txt; };
    if (vals.length <= max) return vals.map(p).join(' + ');
    return vals.slice(0, max - 2).map(p).join(' + ') + ' + ... + ' + vals.slice(-2).map(p).join(' + ');
  }
  function pctText(v, base) { /* change as a percentage of base, 1 decimal, or null if base is 0 */
    if (isZero(base)) return null;
    var r = mk(v.n * base.d * 100n, v.d * base.n), t = fixed(r, 1);
    if ((t === '-100.0' || t === '100.0') && !(r.d === 1n && babs(r.n) === 100n)) t = fixed(r, 2); /* do not show a rounded 100% for something that is not 100% */
    return t + '%';
  }
  function mean(text, o) {
    o = o || {}; var dp = o.dp === undefined ? 'auto' : o.dp;
    var P = typeof text === 'string' ? parse(text) : text;
    if (!P.ok) return { ok: false, empty: !!P.empty, error: P.error, invalid: P.invalid || [], notices: P.notices || [] };
    var vals = P.values, C = core(vals), n = C.count;
    var F = function (v) { return fmt(v, dp); }, FA = function (v) { return fmt(v, 'auto'); };
    var sumF = FA(C.sum), meanA = FA(C.mean), meanF = F(C.mean), minF = FA(C.min), maxF = FA(C.max), medF = F(C.median.value);
    var frac = fracText(C.mean);
    /* the working */
    var steps = [];
    steps.push('Formula: mean = (x1 + x2 + ... + xn) / n, the sum of the values divided by how many there are.');
    steps.push('Count the values: n = ' + n + '.');
    var sumShow = sumF.rounded ? fracText(C.sum) : sumF.text;
    steps.push('Add them: ' + listSum(vals, 12) + ' = ' + sumShow + '.');
    steps.push('Divide the sum by the count: ' + sumShow + ' / ' + n + ' = ' + (meanA.rounded ? frac + ' = ' : '') + meanA.text + (meanA.rounded ? ' (to 6 decimal places)' : '') + '.');
    if (frac) steps.push('As an exact fraction the mean is ' + frac + (meanA.rounded ? '; it does not end as a decimal, so the decimal is rounded.' : '.'));
    if (String(dp) !== 'auto' && meanF.text !== meanA.text) steps.push('Shown to ' + dp + ' decimal place' + (+dp === 1 ? '' : 's') + ': ' + meanF.text + '.');
    /* the extreme-value panel (3 or more values) */
    var ex = null;
    if (n >= 3) {
      var s = C.sorted, noMax = divInt(sub(C.sum, s[n - 1]), n - 1), noMin = divInt(sub(C.sum, s[0]), n - 1);
      var diff = sub(C.mean, C.median.value), rngZero = isZero(C.range), rel = rngZero ? null : cmp({ n: babs(diff.n) * 10n, d: diff.d }, C.range) >= 0;
      var sign = diff.n === 0n ? 0 : diff.n > 0n ? 1 : -1;
      ex = {
        withoutMax: { v: noMax, f: F(noMax), change: pctText(sub(noMax, C.mean), C.mean), removed: s[n - 1].txt },
        withoutMin: { v: noMin, f: F(noMin), change: pctText(sub(noMin, C.mean), C.mean), removed: s[0].txt },
        median: { v: C.median.value, f: medF }, diff: F(diff), sign: sign, skewed: rel === true,
        verdict: rngZero ? 'All the values are equal, so the mean and the median are the same.' : sign === 0 ? 'The mean equals the median.' : rel ? 'The mean is ' + (sign > 0 ? 'above' : 'below') + ' the median by more than a tenth of the range, so the extreme values at the ' + (sign > 0 ? 'high' : 'low') + ' end are pulling it. The median may describe a typical value better.' : 'The mean and the median are close (within a tenth of the range), so no single value is dominating.'
      };
    }
    /* deviations, capped for display */
    var dev = vals.slice(0, 50).map(function (v) { var d = sub(v, C.mean); return { x: v.txt, d: F(d).text, pos: d.n > 0n, neg: d.n < 0n }; });
    /* checks */
    var verify = [], zeroSum = sumDev(vals, C.mean);
    verify.push({ text: 'The deviations from the mean add up to exactly 0', ok: isZero(zeroSum) });
    verify.push({ text: 'Mean x count equals the sum (' + sumF.text + ')', ok: eq(mulInt(C.mean, n), C.sum) });
    verify.push({ text: 'The mean lies between the smallest (' + minF.text + ') and the largest (' + maxF.text + ') value', ok: cmp(C.mean, C.min) >= 0 && cmp(C.mean, C.max) <= 0 });
    var fl = floatMean(vals), okF = true;
    if (isFinite(fl.mean) && isFinite(fl.scale)) { var ef = parseFloat(fixed(C.mean, 330)); if (isFinite(ef)) { okF = Math.abs(fl.mean - ef) <= 1e-9 * Math.max(fl.scale, 1e-300) + 1e-300; } verify.push({ text: 'An independent floating-point sum agrees to 9 significant digits', ok: okF }); }
    var verifyOk = verify.every(function (v) { return v.ok; });
    var rows = [
      { key: 'mean', label: 'Mean', text: meanF.text, copy: meanF.text, exact: meanF.exact },
      { key: 'sum', label: 'Sum', text: sumF.text, copy: sumF.text },
      { key: 'count', label: 'Count', text: String(n), copy: String(n) },
      { key: 'min', label: 'Minimum', text: minF.text, copy: minF.text },
      { key: 'max', label: 'Maximum', text: maxF.text, copy: maxF.text }
    ];
    var summary = 'Mean (arithmetic average)\nValues: ' + n + '\nSum: ' + sumF.text + '\nMean: ' + meanF.text + (frac ? '\nExact fraction: ' + frac : '') + '\nMinimum: ' + minF.text + '\nMaximum: ' + maxF.text;
    var q = function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; };
    var csv = 'Parameter,Result\n' + rows.map(function (r) { return q(r.label) + ',' + q(r.copy); }).join('\n') + (frac ? '\n"Mean (exact fraction)",' + q(frac) : '') + '\n\nValue,Deviation from mean\n' + dev.map(function (d) { return q(d.x) + ',' + q(d.d); }).join('\n') + (n > 50 ? '\n"(first 50 of ' + n + ' values)",""' : '') + '\n';
    return {
      ok: true, mode: 'mean', count: n, notices: P.notices || [], dp: dp,
      sum: sumF, mean: meanF, meanExact: C.mean, fraction: frac, min: minF, max: maxF, median: { f: medF },
      headline: 'Mean = ' + meanF.text, rows: rows, steps: steps, extreme: ex, dev: dev, devCapped: n > 50,
      verify: verify, verifyOk: verifyOk, summary: summary, csv: csv, sig: null,
      single: n === 1
    };
  }

  /* ---------- Mode 02: Median ---------- */
  function joinVals(arr, head, tail) { /* "a, b, c", shortened to the first head and last tail values for long lists */
    var t = arr.map(function (v) { return v.txt; });
    return t.length <= head + tail + 1 ? t.join(', ') : t.slice(0, head).join(', ') + ', ..., ' + t.slice(-tail).join(', ');
  }
  function runMedian(text, o) {
    o = o || {}; var dp = o.dp === undefined ? 'auto' : o.dp;
    var P = typeof text === 'string' ? parse(text) : text;
    if (!P.ok) return { ok: false, empty: !!P.empty, error: P.error, invalid: P.invalid || [], notices: P.notices || [] };
    var vals = P.values, C = core(vals), n = C.count, s = C.sorted, md = C.median, F = function (v) { return fmt(v, dp); }, FA = function (v) { return fmt(v, 'auto'); };
    var medF = F(md.value), medA = FA(md.value), frac = fracText(md.value), lo = md.lo + 1, hi = md.hi + 1;
    var steps = [];
    steps.push('Rule: put the values in ascending order. With an odd count the median is the middle value, x((n + 1) / 2). With an even count it is the average of the two middle values, (x(n/2) + x(n/2 + 1)) / 2.');
    steps.push('Sort the values: ' + joinVals(s, 10, 3) + '.');
    steps.push('Count the values: n = ' + n + ', which is ' + (md.even ? 'even' : 'odd') + '.');
    if (!md.even) steps.push('Middle position: (' + n + ' + 1) / 2 = ' + lo + '. The value in position ' + lo + ' is ' + s[md.lo].txt + '.');
    else {
      steps.push('Middle positions: ' + n + ' / 2 = ' + lo + ' and ' + hi + '. The values there are ' + s[md.lo].txt + ' and ' + s[md.hi].txt + '.');
      steps.push('Average them: (' + s[md.lo].txt + ' + ' + s[md.hi].txt + ') / 2 = ' + (eq(s[md.lo], s[md.hi]) ? 'the same value, ' : '') + medA.text + (medA.rounded ? ' (to 6 decimal places; exactly ' + frac + ')' : '') + '.');
    }
    if (String(dp) !== 'auto' && medF.text !== medA.text) steps.push('Shown to ' + dp + ' decimal place' + (+dp === 1 ? '' : 's') + ': ' + medF.text + '.');
    /* sorted display with the middle value(s) marked; a window around the middle for long lists */
    var from = 0, to = n - 1, capped = n > 200;
    if (capped) { from = Math.max(0, md.lo - 20); to = Math.min(n - 1, md.hi + 20); }
    var shown = []; for (var i = from; i <= to; i++) shown.push({ t: s[i].txt, pos: i + 1, mid: i === md.lo || i === md.hi });
    /* extreme values: the median without the largest and without the smallest value */
    var ex = null;
    if (n >= 3) {
      var mx = median(s.slice(0, n - 1)).value, mnv = median(s.slice(1)).value, me = C.mean;
      ex = { withoutMax: { f: F(mx), removed: s[n - 1].txt, change: pctText(sub(mx, md.value), md.value) }, withoutMin: { f: F(mnv), removed: s[0].txt, change: pctText(sub(mnv, md.value), md.value) }, mean: { f: F(me) }, unchanged: eq(mx, md.value) && eq(mnv, md.value) };
    }
    /* checks, by a route that does not use the sorted order: count the values below and above the median */
    var below = 0, above = 0, k, c; for (k = 0; k < n; k++) { c = cmp(vals[k], md.value); if (c < 0) below++; else if (c > 0) above++; }
    var sortedOk = true; for (k = 1; k < n; k++) if (cmp(s[k - 1], s[k]) > 0) sortedOk = false;
    var verify = [
      { text: 'The sorted list is in ascending order and holds all ' + n + ' values', ok: sortedOk && s.length === n },
      { text: 'No more than half of the values are below the median (' + below + ' of ' + n + ')', ok: below * 2 <= n },
      { text: 'No more than half of the values are above the median (' + above + ' of ' + n + ')', ok: above * 2 <= n },
      { text: 'The median lies between the smallest (' + FA(C.min).text + ') and the largest (' + FA(C.max).text + ') value', ok: cmp(md.value, C.min) >= 0 && cmp(md.value, C.max) <= 0 }
    ];
    if (md.even) verify.push({ text: 'The median lies between the two middle values', ok: cmp(md.value, s[md.lo]) >= 0 && cmp(md.value, s[md.hi]) <= 0 });
    var verifyOk = verify.every(function (v) { return v.ok; });
    var rows = [{ key: 'median', label: 'Median', text: medF.text, copy: medF.text }, { key: 'count', label: 'Count', text: String(n), copy: String(n) },
      { key: 'pos', label: md.even ? 'Middle positions' : 'Middle position', text: md.even ? lo + ' and ' + hi : String(lo), copy: md.even ? lo + ' and ' + hi : String(lo) },
      { key: 'min', label: 'Minimum', text: FA(C.min).text, copy: FA(C.min).text }, { key: 'max', label: 'Maximum', text: FA(C.max).text, copy: FA(C.max).text }];
    var midTxt = md.even ? s[md.lo].txt + ' and ' + s[md.hi].txt : s[md.lo].txt;
    var summary = 'Median\nValues: ' + n + ' (' + (md.even ? 'even' : 'odd') + ')\nMiddle value' + (md.even ? 's: ' : ': ') + midTxt + '\nMedian: ' + medF.text + (frac ? '\nExact fraction: ' + frac : '') + '\nMinimum: ' + FA(C.min).text + '\nMaximum: ' + FA(C.max).text;
    var q = function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; };
    var csv = 'Parameter,Result\n' + rows.map(function (r) { return q(r.label) + ',' + q(r.copy); }).join('\n') + '\n\nPosition,Sorted value\n' + shown.map(function (d) { return d.pos + ',' + q(d.t); }).join('\n') + (capped ? '\n"(values ' + (from + 1) + ' to ' + (to + 1) + ' of ' + n + ')",""' : '') + '\n';
    return { ok: true, mode: 'median', count: n, notices: P.notices || [], dp: dp, even: md.even, median: medF, fraction: frac, lo: lo, hi: hi, mids: md.even ? [s[md.lo].txt, s[md.hi].txt] : [s[md.lo].txt], sorted: shown, sortedCapped: capped, sortedFrom: from + 1, sortedTo: to + 1,
      rows: rows, steps: steps, extreme: ex, below: below, above: above, verify: verify, verifyOk: verifyOk, summary: summary, csv: csv, headline: 'Median = ' + medF.text, single: n === 1 };
  }

  /* ---------- Mode 03: Mode (numbers or categories) ---------- */
  var MAXCAT = 200;
  /* categories are separated by commas, semicolons or new lines (not spaces, so "open circuit" is one category); ignoreCase merges "Red" and "red" */
  function parseCat(text, ignoreCase) {
    var raw = String(text === undefined || text === null ? '' : text), toks = raw.split(/[,;\r\n]+/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(function (x) { return x.length; });
    if (!toks.length) return { ok: false, empty: true, error: 'Enter some categories.', invalid: [] };
    if (toks.length > MAXN) return { ok: false, error: 'Too many values: ' + toks.length + '. The limit is ' + MAXN + '.', invalid: [] };
    for (var i = 0; i < toks.length; i++) if (toks[i].length > MAXCAT) return { ok: false, error: 'Value ' + (i + 1) + ' is longer than ' + MAXCAT + ' characters.', invalid: [] };
    var notices = [];
    if (toks.every(function (t) { return RX_DEC.test(t.replace(/\u2212/g, '-')) && /\d/.test(t); }) && toks.length > 1) notices.push('Every entry looks like a number. If these are measurements, use Numbers, which treats 1.10 and 1.1 as the same value.');
    return { ok: true, values: toks.map(function (t) { return { txt: t, key: ignoreCase ? t.toLowerCase() : t }; }), count: toks.length, notices: notices };
  }
  function modeLabel(cls, modes, f) {
    var t = modes.map(f);
    if (cls === 'none') return 'No repeated mode';
    if (cls === 'unimodal') return 'Mode = ' + t[0];
    return 'Modes = ' + (t.length === 2 ? t[0] + ' and ' + t[1] : t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1]);
  }
  function runMode(text, o) {
    o = o || {}; var type = o.type === 'cat' ? 'cat' : 'num', sortBy = o.sort === 'freq' ? 'freq' : 'value', i, n, fr;
    var P = (text && typeof text === 'object') ? text : type === 'cat' ? parseCat(text, o.ignoreCase !== false) : parse(text);
    if (!P.ok) return { ok: false, empty: !!P.empty, error: P.error, invalid: P.invalid || [], notices: P.notices || [] };
    var vals = P.values; n = vals.length;
    if (type === 'num') {
      fr = freqTable(sortVals(vals)).map(function (r) { return { t: fmt(r.v, 'auto').text, count: r.count, first: 0, v: r.v }; });
    } else {
      var m = {}, order = []; for (i = 0; i < n; i++) { var k = vals[i].key; if (!Object.prototype.hasOwnProperty.call(m, k)) { m[k] = { t: vals[i].txt, count: 0, first: order.length }; order.push(k); } m[k].count++; }
      fr = order.map(function (k) { return m[k]; });
      fr.sort(function (a, b) { return a.t.toLowerCase() < b.t.toLowerCase() ? -1 : a.t.toLowerCase() > b.t.toLowerCase() ? 1 : a.t < b.t ? -1 : a.t > b.t ? 1 : 0; });
    }
    var distinct = fr.length, mx = 0; fr.forEach(function (r) { if (r.count > mx) mx = r.count; });
    var tied = fr.filter(function (r) { return r.count === mx; }), cls = distinct === 1 ? 'unimodal' : mx === 1 ? 'none' : tied.length === 1 ? 'unimodal' : tied.length === 2 ? 'bimodal' : 'multimodal';
    var modes = cls === 'none' ? [] : tied;
    var table = fr.slice(); if (sortBy === 'freq') table.sort(function (a, b) { return b.count - a.count; }); /* stable: equal counts keep value order */
    var cum = 0, pct = function (c) { return fixed(mk(BigInt(c) * 100n, BigInt(n)), 2); };
    var rowsAll = table.map(function (r) { cum += r.count; return { t: r.t, count: r.count, pct: pct(r.count), isMode: cls !== 'none' && r.count === mx }; });
    /* cumulative percentage is taken in value order for numbers, in the order shown otherwise, so recompute it on the displayed order */
    cum = 0; rowsAll.forEach(function (r) { cum += r.count; r.cum = cum; r.cumPct = pct(cum); });
    var capped = rowsAll.length > 200, rows = capped ? rowsAll.slice(0, 200) : rowsAll;
    var clsText = { unimodal: 'Unimodal: one most frequent value', bimodal: 'Bimodal: two values tie for most frequent', multimodal: 'Multimodal: ' + modes.length + ' values tie for most frequent', none: 'No repeated mode: every value occurs exactly once' }[cls];
    var head = modeLabel(cls, modes, function (r) { return r.t; });
    var unit = type === 'cat' ? 'categories' : 'values';
    var steps = ['Count how many times each ' + (type === 'cat' ? 'category' : 'value') + ' occurs: its frequency.' + (type === 'num' ? ' Values are compared exactly, so 1.10 and 1.1 are the same value.' : o.ignoreCase !== false ? ' Upper and lower case are treated as the same.' : ' Upper and lower case are treated as different.'),
      n + ' observations, ' + distinct + ' distinct ' + unit + '.',
      cls === 'none' ? 'Every ' + (type === 'cat' ? 'category' : 'value') + ' occurs once, so none is more frequent than another.' : 'The highest frequency is ' + mx + ', reached by ' + modes.map(function (r) { return r.t; }).join(', ') + '.',
      'Result: ' + clsText + '.'];
    if (cls === 'multimodal' || cls === 'bimodal') steps.push('Every tied value is reported; the calculator never picks just one.');
    /* checks: an independent recount (keys in an object for numbers, sort and run-length for categories) and the rules for the classification */
    var re = {}, total = 0, agree = true, j;
    if (type === 'num') { for (i = 0; i < n; i++) { var kk = vals[i].n + '/' + vals[i].d; re[kk] = (re[kk] || 0) + 1; } agree = Object.keys(re).length === distinct && fr.every(function (r) { return re[r.v.n + '/' + r.v.d] === r.count; }); }
    else { var ks = vals.map(function (v) { return v.key; }).sort(), runs = []; for (j = 0; j < ks.length; j++) { if (j && ks[j] === ks[j - 1]) runs[runs.length - 1]++; else runs.push(1); } agree = runs.length === distinct && runs.slice().sort(function (a, b) { return a - b; }).join() === fr.map(function (r) { return r.count; }).sort(function (a, b) { return a - b; }).join(); }
    fr.forEach(function (r) { total += r.count; });
    var verify = [{ text: 'An independent recount gives the same frequencies', ok: agree }, { text: 'The frequencies add up to the number of observations (' + total + ' of ' + n + ')', ok: total === n },
      { text: 'No ' + (type === 'cat' ? 'category' : 'value') + ' occurs more often than the highest frequency (' + mx + ')', ok: fr.every(function (r) { return r.count <= mx; }) },
      { text: 'Every ' + (type === 'cat' ? 'category' : 'value') + ' that reaches the highest frequency is reported' + (cls === 'none' ? ' (none, since the highest frequency is 1)' : ''), ok: cls === 'none' ? (mx === 1 && distinct > 1) : fr.filter(function (r) { return r.count === mx; }).length === modes.length }];
    var verifyOk = verify.every(function (v) { return v.ok; });
    var summary = 'Mode (' + (type === 'cat' ? 'categories' : 'numbers') + ')\nObservations: ' + n + '\nDistinct: ' + distinct + '\nResult: ' + head + '\nClassification: ' + clsText + (cls === 'none' ? '' : '\nHighest frequency: ' + mx + ' (' + pct(mx) + '%)');
    var q = function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; };
    var csv = 'Parameter,Result\n"Observations",' + n + '\n"Distinct",' + distinct + '\n"Result",' + q(head) + '\n"Classification",' + q(clsText) + '\n\n' + (type === 'cat' ? 'Category' : 'Value') + ',Frequency,Percent,Cumulative percent,Mode\n' + rows.map(function (r) { return q(r.t) + ',' + r.count + ',' + r.pct + ',' + r.cumPct + ',' + (r.isMode ? 'yes' : ''); }).join('\n') + (capped ? '\n"(first 200 of ' + rowsAll.length + ' rows)"' : '') + '\n';
    return { ok: true, mode: 'mode', type: type, count: n, distinct: distinct, cls: cls, clsText: clsText, maxFreq: mx, maxPct: pct(mx), modes: modes.map(function (r) { return { t: r.t, count: r.count, pct: pct(r.count) }; }), headline: head, table: rows, tableCapped: capped, tableTotal: rowsAll.length,
      steps: steps, verify: verify, verifyOk: verifyOk, summary: summary, csv: csv, notices: P.notices || [], single: n === 1 };
  }

  /* ---------- Mode 04: Range ---------- */
  function posList(arr, max) { var shown = arr.slice(0, max).join(', '); return arr.length > max ? shown + ', ... (' + arr.length + ' in all)' : shown; }
  function runRange(text, o) {
    o = o || {}; var dp = o.dp === undefined ? 'auto' : o.dp;
    var P = typeof text === 'string' ? parse(text) : text;
    if (!P.ok) return { ok: false, empty: !!P.empty, error: P.error, invalid: P.invalid || [], notices: P.notices || [] };
    var vals = P.values, C = core(vals), n = C.count, s = C.sorted, F = function (v) { return fmt(v, dp); }, FA = function (v) { return fmt(v, 'auto'); };
    var rngF = F(C.range), minF = F(C.min), maxF = F(C.max), minA = FA(C.min), maxA = FA(C.max), rngA = FA(C.range), frac = fracText(C.range);
    /* where the extremes sit in the list as entered */
    var minPos = [], maxPos = [], i, c;
    for (i = 0; i < n; i++) { c = cmp(vals[i], C.min); if (c === 0) minPos.push(i + 1); c = cmp(vals[i], C.max); if (c === 0) maxPos.push(i + 1); }
    var allEqual = isZero(C.range);
    var p = function (v) { return v.charAt(0) === '-' ? '(' + v + ')' : v; };
    var steps = ['Formula: range = largest value - smallest value.',
      'Smallest value: ' + minA.text + (minPos.length > 1 ? ', which occurs ' + minPos.length + ' times' : ', at position ' + minPos[0] + ' of your list') + '.',
      'Largest value: ' + maxA.text + (maxPos.length > 1 ? ', which occurs ' + maxPos.length + ' times' : ', at position ' + maxPos[0] + ' of your list') + '.',
      'Subtract: ' + maxA.text + ' - ' + p(minA.text) + ' = ' + rngA.text + (rngA.rounded ? ' (to 6 decimal places; exactly ' + frac + ')' : '') + '.'];
    if (allEqual) steps.push('All the values are equal, so there is no spread and the range is 0.');
    if (String(dp) !== 'auto' && rngF.text !== rngA.text) steps.push('Shown to ' + dp + ' decimal place' + (+dp === 1 ? '' : 's') + ': ' + rngF.text + '.');
    /* sorted display: every value up to 200, otherwise the 20 smallest and the 20 largest */
    var shown = [], capped = n > 200;
    for (i = 0; i < n; i++) if (!capped || i < 20 || i >= n - 20) shown.push({ t: s[i].txt, pos: i + 1, lo: cmp(s[i], C.min) === 0, hi: cmp(s[i], C.max) === 0 && !allEqual, gap: capped && i === n - 20 });
    /* extreme values: the range without the largest and without the smallest observation */
    var ex = null;
    if (n >= 3) {
      var rMax = sub(s[n - 2], s[0]), rMin = sub(s[n - 1], s[1]);
      ex = { withoutMax: { f: F(rMax), removed: s[n - 1].txt, change: pctText(sub(rMax, C.range), C.range) }, withoutMin: { f: F(rMin), removed: s[0].txt, change: pctText(sub(rMin, C.range), C.range) }, onlyTwo: false };
    }
    /* relative range: range as a percentage of the mean, only for a positive mean */
    var rel = null; if (C.mean.n > 0n) rel = fixed(mk(C.range.n * 100n * C.mean.d, C.range.d * C.mean.n), 2) + '%';
    /* checks: a pass over the unsorted values, and a floating-point difference */
    var inside = true, mxs = vals[0], mns = vals[0];
    for (i = 0; i < n; i++) { if (cmp(vals[i], C.min) < 0 || cmp(vals[i], C.max) > 0) inside = false; if (cmp(vals[i], mxs) > 0) mxs = vals[i]; if (cmp(vals[i], mns) < 0) mns = vals[i]; }
    var verify = [
      { text: 'Scanning your list in the order entered finds the same smallest (' + minA.text + ') and largest (' + maxA.text + ') values', ok: eq(mxs, C.max) && eq(mns, C.min) },
      { text: 'Every value lies between the smallest and the largest', ok: inside },
      { text: 'Smallest + range equals the largest', ok: eq(add(C.min, C.range), C.max) },
      { text: allEqual ? 'The range is 0 because all values are equal' : 'The range is greater than 0 because the values differ', ok: allEqual === (minPos.length === n) }];
    var fmx = -Infinity, fmn = Infinity; for (i = 0; i < n; i++) { if (vals[i].f > fmx) fmx = vals[i].f; if (vals[i].f < fmn) fmn = vals[i].f; }
    if (isFinite(fmx) && isFinite(fmn)) { var fr = parseFloat(fixed(C.range, 330)); if (isFinite(fr)) verify.push({ text: 'An independent floating-point difference agrees to 9 significant digits', ok: Math.abs((fmx - fmn) - fr) <= 1e-9 * Math.max(Math.abs(fmx), Math.abs(fmn), 1e-300) + 1e-300 }); }
    var verifyOk = verify.every(function (v) { return v.ok; });
    var rows = [{ key: 'range', label: 'Range', text: rngF.text, copy: rngF.text }, { key: 'min', label: 'Minimum', text: minF.text, copy: minF.text, sub: 'position' + (minPos.length > 1 ? 's ' : ' ') + posList(minPos, 8) }, { key: 'max', label: 'Maximum', text: maxF.text, copy: maxF.text, sub: 'position' + (maxPos.length > 1 ? 's ' : ' ') + posList(maxPos, 8) }, { key: 'count', label: 'Count', text: String(n), copy: String(n) }];
    if (rel !== null) rows.push({ key: 'rel', label: 'Range as % of the mean', text: rel, copy: rel });
    var summary = 'Range\nValues: ' + n + '\nMinimum: ' + minF.text + '\nMaximum: ' + maxF.text + '\nRange: ' + rngF.text + (frac ? '\nExact fraction: ' + frac : '') + (rel !== null ? '\nRange as % of the mean: ' + rel : '');
    var q = function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; };
    var csv = 'Parameter,Result\n' + rows.map(function (r) { return q(r.label) + ',' + q(r.copy); }).join('\n') + '\n\nPosition,Sorted value\n' + shown.map(function (d) { return d.pos + ',' + q(d.t); }).join('\n') + (capped ? '\n"(the 20 smallest and 20 largest of ' + n + ' values)",""' : '') + '\n';
    return { ok: true, mode: 'range', count: n, notices: P.notices || [], dp: dp, range: rngF, fraction: frac, min: minF, max: maxF, minPos: minPos, maxPos: maxPos, allEqual: allEqual, rel: rel, sorted: shown, sortedCapped: capped,
      rows: rows, steps: steps, extreme: ex, verify: verify, verifyOk: verifyOk, summary: summary, csv: csv, headline: 'Range = ' + rngF.text, single: n === 1 };
  }

  /* ---------- Mode 05: all four measures, and the outlier impact comparison ---------- */
  function modeText(mo) { /* "23 and 38", "3", or "none" */
    var t = mo.modes.map(function (r) { return fmt(r.v, 'auto').text; });
    return mo.cls === 'none' ? 'none' : t.length <= 2 ? t.join(' and ') : t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1];
  }
  /* runAll: the four measures from the four single-mode builders, so this page can never disagree with Modes 01 to 04 */
  function runAll(text, o) {
    o = o || {}; var dp = o.dp === undefined ? 'auto' : o.dp;
    var P = typeof text === 'string' ? parse(text) : text;
    if (!P.ok) return { ok: false, empty: !!P.empty, error: P.error, invalid: P.invalid || [], notices: P.notices || [] };
    var me = mean(P, { dp: dp }), md = runMedian(P, { dp: dp }), mo = runMode(P, { type: 'num' }), rg = runRange(P, { dp: dp }), n = me.count;
    var C = core(P.values), cl = { unimodal: 'Unimodal', bimodal: 'Bimodal', multimodal: 'Multimodal', none: 'No repeated mode' }[mo.cls];
    var modeVals = mo.modes.map(function (m) { return m.t; }), modeJoin = modeText(C.mode);
    var steps = [
      'Mean = ' + me.sum.text + ' / ' + n + ' = ' + me.mean.text + (me.fraction ? ' (exactly ' + me.fraction + ')' : '') + '.',
      'Median = ' + md.median.text + (md.even ? ', the average of the middle values ' + md.mids[0] + ' and ' + md.mids[1] + ' (positions ' + md.lo + ' and ' + md.hi + ' of ' + n + ')' : ', the middle value (position ' + md.lo + ' of ' + n + ')') + '.',
      mo.cls === 'none' ? 'Mode: no repeated mode, because every value occurs once.' : (mo.modes.length > 1 ? 'Modes = ' : 'Mode = ') + modeJoin + ' (' + cl.toLowerCase() + ', frequency ' + mo.maxFreq + ').',
      'Range = ' + rg.max.text + ' - ' + (rg.min.text.charAt(0) === '-' ? '(' + rg.min.text + ')' : rg.min.text) + ' = ' + rg.range.text + '.'];
    var inside = function (v) { return cmp(v, C.min) >= 0 && cmp(v, C.max) <= 0; };
    var verify = [{ text: 'Mean checks agree (' + me.verify.length + ' checks)', ok: me.verifyOk }, { text: 'Median checks agree (' + md.verify.length + ' checks)', ok: md.verifyOk }, { text: 'Mode checks agree (' + mo.verify.length + ' checks)', ok: mo.verifyOk }, { text: 'Range checks agree (' + rg.verify.length + ' checks)', ok: rg.verifyOk },
      { text: 'The mean, the median and every mode lie between the smallest and the largest value', ok: inside(C.mean) && inside(C.median.value) && C.mode.modes.every(function (r) { return inside(r.v); }) }];
    var verifyOk = verify.every(function (v) { return v.ok; });
    var rows = [{ key: 'sum', label: 'Sum', text: me.sum.text }, { key: 'count', label: 'Count', text: String(n) }, { key: 'min', label: 'Minimum', text: rg.min.text }, { key: 'max', label: 'Maximum', text: rg.max.text }];
    var sorted = rg.sorted.map(function (d) { return { t: d.t, pos: d.pos, lo: d.lo, hi: d.hi, gap: d.gap }; });
    var sortedLine = rg.sortedCapped ? null : C.sorted.map(function (v) { return v.txt; }).join(', ');
    var summary = 'Mean, Median, Mode & Range\nValues: ' + n + '\nSum: ' + me.sum.text + '\nMean: ' + me.mean.text + (me.fraction ? ' (exactly ' + me.fraction + ')' : '') + '\nMedian: ' + md.median.text + '\nMode: ' + (mo.cls === 'none' ? 'no repeated mode' : modeJoin + ' (' + cl.toLowerCase() + ', frequency ' + mo.maxFreq + ')') + '\nRange: ' + rg.range.text + ' (' + rg.max.text + ' - ' + rg.min.text + ')\nMinimum: ' + rg.min.text + '\nMaximum: ' + rg.max.text;
    var q = function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; };
    var csv = 'Parameter,Result\n"Count",' + n + '\n"Sum",' + q(me.sum.text) + '\n"Mean",' + q(me.mean.text) + '\n"Median",' + q(md.median.text) + '\n"Mode",' + q(mo.cls === 'none' ? 'no repeated mode' : modeJoin) + '\n"Mode classification",' + q(cl) + '\n"Range",' + q(rg.range.text) + '\n"Minimum",' + q(rg.min.text) + '\n"Maximum",' + q(rg.max.text) + '\n\nValue,Frequency,Percent,Cumulative percent,Mode\n' + mo.table.map(function (r) { return q(r.t) + ',' + r.count + ',' + r.pct + ',' + r.cumPct + ',' + (r.isMode ? 'yes' : ''); }).join('\n') + (mo.tableCapped ? '\n"(first 200 of ' + mo.tableTotal + ' rows)"' : '') + '\n';
    return { ok: true, mode: 'all', count: n, dp: dp, notices: P.notices || [], mean: me, median: md, modeR: mo, range: rg, cls: mo.cls, clsText: cl, modeText: modeJoin, modeVals: modeVals, maxFreq: mo.maxFreq,
      rows: rows, sorted: sorted, sortedCapped: rg.sortedCapped, sortedLine: sortedLine, table: mo.table, tableCapped: mo.tableCapped, tableTotal: mo.tableTotal, steps: steps, verify: verify, verifyOk: verifyOk, summary: summary, csv: csv };
  }
  /* runImpact: the four measures before and after adding and/or removing observations. add and remove are texts of values; each value in remove takes out ONE matching observation. */
  function runImpact(text, addText, removeText, o) {
    o = o || {}; var dp = o.dp === undefined ? 'auto' : o.dp;
    var P0 = parse(text); if (!P0.ok) return { ok: false, field: 'data', error: P0.error };
    var A = parse(addText || ''), R = parse(removeText || '');
    if (!A.ok && !A.empty) return { ok: false, field: 'add', error: 'Values to add: ' + A.error };
    if (!R.ok && !R.empty) return { ok: false, field: 'remove', error: 'Values to remove: ' + R.error };
    var vals = P0.values.slice(), added = A.ok ? A.values : [], removed = [], i, j, notFound = [];
    if (R.ok) R.values.forEach(function (rv) { for (j = 0; j < vals.length; j++) if (cmp(vals[j], rv) === 0) { removed.push(vals[j]); vals.splice(j, 1); return; } notFound.push(rv.txt); });
    if (notFound.length) return { ok: false, field: 'remove', error: 'Values to remove: ' + notFound.join(', ') + (notFound.length > 1 ? ' are' : ' is') + ' not in the data (or already removed).' };
    vals = vals.concat(added);
    if (!vals.length) return { ok: false, field: 'remove', error: 'Values to remove: no observations would remain.' };
    if (vals.length > MAXN) return { ok: false, field: 'add', error: 'Values to add: too many values (limit ' + MAXN + ').' };
    var C0 = core(P0.values), C1 = core(vals), F = function (v) { return fmt(v, dp); };
    var sign = function (t) { return t && t.charAt(0) !== '-' && t !== '0.0%' ? '+' + t : t; };
    var width = function (a, b) { var x = babs(a.n) * b.d, y = babs(b.n) * a.d, ad = a.d * b.d; /* |a| and |b| over a common denominator */ var big = x > y ? x : y; if (big === 0n) return [0, 0]; var w = function (z) { return z === 0n ? 0 : Math.max(1, Math.round(Number(z * 1000n / big)) / 10); }; return [w(x), w(y)]; };
    var meas = function (key, label, a, b) { var w = width(a, b), same = eq(a, b); return { key: key, label: label, before: F(a), after: F(b), same: same, change: same ? '0.0%' : sign(pctText(sub(b, a), a)), wb: w[0], wa: w[1] }; };
    var rows = [meas('mean', 'Mean', C0.mean, C1.mean), meas('median', 'Median', C0.median.value, C1.median.value)];
    var sameModes = C0.mode.cls === C1.mode.cls && C0.mode.modes.length === C1.mode.modes.length && C0.mode.modes.every(function (r, k) { return eq(r.v, C1.mode.modes[k].v); });
    var lab0 = C0.mode.cls === 'none' ? 'none (no repeated mode)' : modeText(C0.mode), lab1 = C1.mode.cls === 'none' ? 'none (no repeated mode)' : modeText(C1.mode);
    rows.push({ key: 'mode', label: 'Mode', before: { text: lab0 }, after: { text: lab1 }, same: sameModes, change: sameModes ? 'unchanged' : 'changed', text: true });
    rows.push(meas('range', 'Range', C0.range, C1.range));
    rows.push({ key: 'count', label: 'Count', before: { text: String(C0.count) }, after: { text: String(C1.count) }, same: C0.count === C1.count, change: '', text: true });
    var changed = [], unchanged = []; rows.forEach(function (r) { if (r.key === 'count') return; (r.same ? unchanged : changed).push(r.label.toLowerCase()); });
    var sentence = !changed.length ? 'None of the four measures changed.' : !unchanged.length ? 'All four measures changed.' : 'The ' + unchanged.join(', ').replace(/, ([^,]*)$/, ' and $1') + (unchanged.length > 1 ? ' did' : ' did') + ' not change; the ' + changed.join(', ').replace(/, ([^,]*)$/, ' and $1') + (changed.length > 1 ? ' did' : ' did') + '.';
    var note = null; if (rows[1].same && (!rows[0].same || !rows[3].same)) note = 'The median depends on the middle of the sorted list, so it can stay where it is when an extreme value is added or removed. The mean and the range use the extreme values directly.';
    var lines = ['Outlier impact comparison', 'Original: ' + C0.count + ' values; with changes: ' + C1.count + ' values' + (added.length ? '; added ' + added.map(function (v) { return v.txt; }).join(', ') : '') + (removed.length ? '; removed ' + removed.map(function (v) { return v.txt; }).join(', ') : '')];
    rows.forEach(function (r) { if (r.key !== 'count') lines.push(r.label + ': ' + r.before.text + ' -> ' + r.after.text + (r.change ? ' (' + r.change + ')' : '')); });
    var csv = 'Parameter,Original,With changes,Change\n' + rows.map(function (r) { return '"' + r.label + '","' + r.before.text + '","' + r.after.text + '","' + (r.change || '') + '"'; }).join('\n') + '\n';
    return { ok: true, rows: rows, added: added.map(function (v) { return v.txt; }), removed: removed.map(function (v) { return v.txt; }), n0: C0.count, n1: C1.count, noChange: !added.length && !removed.length, changed: changed, unchanged: unchanged, sentence: sentence, note: note, summary: lines.join('\n'), csv: csv };
  }
  /* ten times the largest value, exactly: a ready-made extreme observation for the comparison */
  function tenTimesMax(text) { var P = parse(text); if (!P.ok) return null; var m = sortVals(P.values).pop(); var v = mk(m.n * 10n, m.d); return fixed(v, exactDp(v) >= 0 ? exactDp(v) : 6); }

  var API = { runAll: runAll, runImpact: runImpact, tenTimesMax: tenTimesMax, runRange: runRange, runMode: runMode, parseCat: parseCat, runMedian: runMedian, parse: parse, core: core, fmt: fmt, fixed: fixed, group: group, fracText: fracText, exactDp: exactDp, mean: mean, cmp: cmp, mk: mk, add: add, sub: sub, sortVals: sortVals, sumVals: sumVals, median: median, freqTable: freqTable, modeOf: modeOf, floatMean: floatMean, MAXN: MAXN, mode: 'Modes 01-05', version: '1.4.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Mmmr = API;
})(typeof window !== 'undefined' ? window : this);
