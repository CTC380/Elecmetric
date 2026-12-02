/* Elecmetric LCM Calculator: exact engine for Mode 04 (Fraction LCM and common denominators).
   Reads fractions written as a/b, whole numbers, mixed numbers (1 1/2) and finite decimals (0.75 = 3/4); separators are commas, semicolons or new lines
   (spaces too when none of those is used, in which case a mixed number cannot be entered, because 1 1/2 would read as 1 and 1/2).
   Up to 20 fractions; every numerator and denominator at most 100 digits. Exact BigInt arithmetic throughout.
   Least common denominator (LCD) = LCM of the denominators once each fraction is reduced to lowest terms (option reduce = 'yes', the default), or the LCM of the
   denominators as entered (reduce = 'no', a common denominator that may not be the least). Operations: sum, difference (first minus the others), order (ascending), common (denominator only).
   The result is also given in lowest terms, as a mixed number and as a decimal (exact when it ends within 12 places, otherwise rounded half up to 12 places and marked approximate).
   Checked by routes that do not use the conversion: divisibility, least-ness (the multipliers have GCD 1), cross-multiplication equality of every converted fraction,
   a pairwise cross-multiplication fold of the operation, lowest terms, mixed-number rebuild and, for ordering, pairwise cross products.
   Works in Node and in the browser (global LcmFrac, which needs the global Lcm loaded first). */
(function (root) {
  'use strict';
  var Lc = (typeof module !== 'undefined' && module.exports) ? require('./lcm_engine.js') : root.Lcm;
  var MAXT = 20, MAXD = 100, OPS = ['sum', 'difference', 'order', 'common'];
  var abs = function (n) { return n < 0n ? -n : n; };
  function show(n) { var s = n.toString(); return s.length <= 40 ? s : s.slice(0, 10) + '\u2026' + s.slice(-6) + ' (' + s.length + ' digits)'; }
  function fr(n, d) { return d === 1n ? show(n) : show(n) + '/' + show(d); }
  function shortTok(t) { return t.length > 24 ? t.slice(0, 24) + '\u2026' : t; }
  function tokens(text) {
    var s = String(text == null ? '' : text).replace(/[\u2212\u2013]/g, '-').replace(/[\u2044\u2215]/g, '/').replace(/\s*\/\s*/g, '/');
    var parts = /[,;\n\r]/.test(s) ? s.split(/[,;\n\r]+/) : s.split(/\s+/);
    return parts.map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
  }
  function fail(msg, idx) { return { ok: false, error: msg, termIndex: idx === undefined ? -1 : idx }; }
  function digitsOk(str) { return str.replace(/^0+/, '').length <= MAXD; }
  function parseTok(t) {
    var m, n, d, kind;
    if ((m = /^([+-]?)(\d+)$/.exec(t))) { if (!digitsOk(m[2])) return 'has more than ' + MAXD + ' digits'; n = BigInt(m[2]); d = 1n; if (m[1] === '-') n = -n; kind = 'integer'; }
    else if ((m = /^([+-]?)(\d+)\/([+-]?)(\d+)$/.exec(t))) { if (!digitsOk(m[2]) || !digitsOk(m[4])) return 'has more than ' + MAXD + ' digits'; n = BigInt(m[2]); d = BigInt(m[4]); if (d === 0n) return 'has denominator 0, which is undefined'; if ((m[1] === '-') !== (m[3] === '-')) n = -n; kind = 'fraction'; }
    else if ((m = /^([+-]?)(\d+)\s+(\d+)\/(\d+)$/.exec(t))) { if (!digitsOk(m[2]) || !digitsOk(m[3]) || !digitsOk(m[4])) return 'has more than ' + MAXD + ' digits'; d = BigInt(m[4]); if (d === 0n) return 'has denominator 0, which is undefined'; n = BigInt(m[2]) * d + BigInt(m[3]); if (m[1] === '-') n = -n; kind = 'mixed'; }
    else if ((m = /^([+-]?)(\d*)\.(\d*)$/.exec(t)) && (m[2] + m[3]) !== '') { if ((m[2] + m[3]).length > MAXD) return 'has more than ' + MAXD + ' digits'; n = BigInt(m[2] + m[3]); d = 10n ** BigInt(m[3].length); if (m[1] === '-') n = -n; kind = 'decimal'; }
    else if (/^[+-]?[\d.]+[eE][+-]?\d+$/.test(t)) return 'uses scientific notation, which is not accepted here. Write the number out, such as 1000 or 0.001';
    else if (/\//.test(t) && /\./.test(t)) return 'mixes a decimal point with a fraction bar. Write 3/4 instead of 1.5/2';
    else if ((t.match(/\//g) || []).length > 1) return 'has more than one fraction bar';
    else return 'is not a whole number, fraction, mixed number or decimal';
    return { n: n, d: d, kind: kind };
  }
  function decimal(n, d) {
    var a = abs(n), sign = n < 0n ? '-' : '', S = 10n ** 12n, exact = (a * S) % d === 0n, q = (2n * a * S + d) / (2n * d), s = q.toString();
    while (s.length < 13) s = '0' + s;
    var ip = s.slice(0, s.length - 12), fp = s.slice(s.length - 12).replace(/0+$/, '');
    var str = ip + (fp ? '.' + fp : '');
    if (str === '0') sign = '';
    return { text: sign + str, exact: exact };
  }
  function mixed(n, d) { if (d === 1n) return null; var a = abs(n); if (a < d) return null; var w = a / d, r = a % d; return (n < 0n ? '-' : '') + w.toString() + (r === 0n ? '' : ' ' + r.toString() + '/' + d.toString()); }
  function lowest(n, d) { var g = Lc.gcd(abs(n), d); if (g === 0n) g = 1n; return [n / g, d / g]; }

  /* opts: { text, op: 'sum' | 'difference' | 'order' | 'common', reduce: 'yes' | 'no' } */
  function calc(opts) {
    opts = opts || {}; var op = opts.op || 'sum', reduce = opts.reduce || 'yes';
    if (OPS.indexOf(op) < 0) return fail('Unknown operation ' + op + '.');
    if (['yes', 'no'].indexOf(reduce) < 0) return fail('Unknown reduce option ' + reduce + '.');
    var toks = tokens(opts.text);
    if (!toks.length) return { ok: false, empty: true, hint: 'Enter two or more fractions, separated by commas, for example 1/2, 1/3, 1/4.', error: '', termIndex: -1 };
    if (toks.length > MAXT) return fail('At most ' + MAXT + ' fractions can be used at once. ' + toks.length + ' were entered.', MAXT);
    var items = [], i, p;
    for (i = 0; i < toks.length; i++) { p = parseTok(toks[i]); if (typeof p === 'string') return fail('\u201c' + shortTok(toks[i]) + '\u201d ' + p + '.', i); items.push(p); }
    var steps = [], notes = [], verify = [], rows = [], k;
    items.forEach(function (x, j) {
      x.text = toks[j]; var rr = lowest(x.n, x.d); x.rn = rr[0]; x.rd = rr[1]; x.reduced = (x.rn === x.n && x.rd === x.d);
      x.wn = reduce === 'yes' ? x.rn : x.n; x.wd = reduce === 'yes' ? x.rd : x.d;
    });
    var shownList = items.map(function (x) { return fr(x.n, x.d); }).join(', ');
    /* reading the entries */
    var conv = items.filter(function (x) { return x.kind === 'decimal' || x.kind === 'mixed'; });
    if (conv.length) steps.push('Write every entry as a fraction: ' + conv.map(function (x) { return x.text + ' = ' + fr(x.n, x.d); }).join(', ') + '.');
    var negs = items.some(function (x) { return x.n < 0n; });
    if (reduce === 'yes') {
      var nr = items.filter(function (x) { return !x.reduced; });
      if (nr.length) steps.push('Reduce each fraction to lowest terms first, because a common denominator that is least needs the smallest denominators: ' + nr.map(function (x) { return fr(x.n, x.d) + ' = ' + fr(x.rn, x.rd); }).join(', ') + '.');
    }
    var dens = [], seen = {}; items.forEach(function (x) { var key = x.wd.toString(); if (!seen[key]) { seen[key] = 1; dens.push(x.wd); } });
    var LCD = Lc.foldLcm(dens);
    var denText = dens.map(show).join(', ');
    if (dens.length === 1) steps.push('Every denominator is ' + show(dens[0]) + ', so the fractions already have a common denominator: ' + (reduce === 'yes' ? 'the least common denominator is ' : 'the common denominator is ') + show(LCD) + '.');
    else steps.push((reduce === 'yes' ? 'Least common denominator' : 'Common denominator (from the denominators as entered)') + ' = LCM of the denominators = LCM(' + denText + ') = ' + show(LCD) + '.');
    items.forEach(function (x) { x.f = LCD / x.wd; x.cn = x.wn * x.f; });
    steps.push('Convert each fraction by multiplying its numerator and denominator by LCD \u00f7 denominator: ' + items.map(function (x) { return fr(x.wn, x.wd) + ' = (' + show(x.wn) + ' \u00d7 ' + show(x.f) + ')/(' + show(x.wd) + ' \u00d7 ' + show(x.f) + ') = ' + fr(x.cn, LCD); }).join('; ') + '.');
    var S = 0n, res = null, order = null, sentence = '';
    var sumTxt = function (sign) { return items.map(function (x, j) { return (j ? ' ' + (sign === '-' ? '\u2212' : '+') + ' ' : '') + show(x.cn); }).join(''); };
    if (op === 'sum' || op === 'difference') {
      items.forEach(function (x, j) { S += (op === 'difference' && j > 0) ? -x.cn : x.cn; });
      var line = (items.length === 1 ? 'With one fraction there is nothing to ' + (op === 'sum' ? 'add' : 'subtract') + ': ' : (op === 'sum' ? 'Add' : 'Subtract') + ' the numerators and keep the denominator: ');
      steps.push(line + items.map(function (x) { return fr(x.cn, LCD); }).join(op === 'sum' ? ' + ' : ' \u2212 ') + ' = (' + sumTxt(op === 'sum' ? '+' : '-') + ')/' + show(LCD) + ' = ' + fr(S, LCD) + '.');
      res = lowest(S, LCD);
      steps.push(res[1] === LCD && res[0] === S ? fr(S, LCD) + ' is already in lowest terms.' : 'Simplify by the GCD of numerator and denominator, GCD(' + show(abs(S)) + ', ' + show(LCD) + ') = ' + show(LCD / res[1]) + ': ' + fr(S, LCD) + ' = ' + fr(res[0], res[1]) + '.');
      sentence = items.map(function (x) { return fr(x.n, x.d); }).join(op === 'sum' ? ' + ' : ' \u2212 ') + ' = ' + fr(res[0], res[1]);
    } else if (op === 'order') {
      order = items.map(function (x, j) { return j; }).sort(function (a, b) { var da = items[a].cn - items[b].cn; return da < 0n ? -1 : da > 0n ? 1 : a - b; });
      steps.push('With the same denominator the fraction with the larger numerator is larger. Ascending order of the numerators ' + order.map(function (j) { return show(items[j].cn); }).join(', ') + ': ' + order.map(function (j) { return fr(items[j].rn, items[j].rd); }).join(' \u2264 ') + '.');
      sentence = order.map(function (j) { return fr(items[j].n, items[j].d); }).join(' \u2264 ');
    } else sentence = 'LCD(' + (dens.length > 1 ? denText : show(dens[0])) + ') = ' + show(LCD);
    /* checks */
    verify.push(['The common denominator ' + show(LCD) + ' is divisible by every denominator (' + denText + ')', dens.every(function (d) { return LCD % d === 0n; })]);
    if (reduce === 'yes') verify.push(['The multipliers LCD \u00f7 denominator have GCD 1, so no smaller common denominator exists', Lc.foldGcd(dens.map(function (d) { return LCD / d; })) === 1n]);
    verify.push(['Every converted fraction equals its original (cross-multiplication: converted numerator \u00d7 original denominator = original numerator \u00d7 ' + show(LCD) + ')', items.every(function (x) { return x.cn * x.d === x.n * LCD; })]);
    if (op === 'sum' || op === 'difference') {
      var an = items[0].n, ad = items[0].d;
      for (k = 1; k < items.length; k++) { var bn = items[k].n, bd = items[k].d; an = op === 'sum' ? an * bd + bn * ad : an * bd - bn * ad; ad = ad * bd; var g = Lc.gcd(abs(an), ad); if (g > 1n) { an /= g; ad /= g; } }
      var q = lowest(an, ad);
      verify.push(['A separate fold with a/b ' + (op === 'sum' ? '+' : '\u2212') + ' c/d = (ad ' + (op === 'sum' ? '+' : '\u2212') + ' bc)/bd gives the same result, ' + fr(res[0], res[1]), q[0] === res[0] && q[1] === res[1]]);
      verify.push(['The simplified result is in lowest terms (GCD of numerator and denominator is 1) with a positive denominator', Lc.gcd(abs(res[0]), res[1]) === 1n && res[1] > 0n]);
      var mx = mixed(res[0], res[1]);
      if (mx !== null) { var w = abs(res[0]) / res[1], r2 = abs(res[0]) % res[1]; verify.push(['The mixed number rebuilds the fraction: ' + show(w) + ' \u00d7 ' + show(res[1]) + ' + ' + show(r2) + ' = ' + show(abs(res[0])), w * res[1] + r2 === abs(res[0])]); }
    }
    if (op === 'order') {
      var okc = true; for (k = 1; k < order.length; k++) { var a1 = items[order[k - 1]], b1 = items[order[k]]; if (a1.n * b1.d > b1.n * a1.d) okc = false; }
      verify.push(['Neighbouring fractions are in order by cross-multiplication (a/b \u2264 c/d when ad \u2264 bc)', okc]);
    }
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    rows.push([reduce === 'yes' ? 'Least common denominator (LCD)' : 'Common denominator', LCD.toString(), reduce === 'yes' ? 'LCM of the denominators in lowest terms: ' + denText : 'LCM of the denominators as entered: ' + denText]);
    if (reduce === 'yes') { var asE = Lc.foldLcm(items.map(function (x) { return x.d; })); if (asE !== LCD) rows.push(['LCM of the denominators as entered', asE.toString(), 'Larger, because some fractions were not in lowest terms']); }
    var dec = null, mxt = null;
    if (res) {
      dec = decimal(res[0], res[1]); mxt = mixed(res[0], res[1]);
      rows.push([op === 'sum' ? 'Sum' : 'Difference', fr(res[0], res[1]), 'In lowest terms']);
      if (!(res[1] === LCD && res[0] === S)) rows.push(['Before simplifying', fr(S, LCD), 'Over the common denominator']);
      if (mxt) rows.push(['Mixed number', mxt, 'Whole part and proper fraction']);
      rows.push(['Decimal', (dec.exact ? '' : '\u2248 ') + dec.text, dec.exact ? 'Exact' : 'Rounded to 12 decimal places']);
    }
    if (order) { rows.push(['Smallest', fr(items[order[0]].rn, items[order[0]].rd), 'First in the ascending order']); rows.push(['Largest', fr(items[order[order.length - 1]].rn, items[order[order.length - 1]].rd), 'Last in the ascending order']); }
    rows.push(['Fractions read', String(items.length), 'In the order entered']);
    if (items.length === 1) notes.push('A single fraction is its own common denominator. Add a second fraction to compare.');
    if (negs) notes.push('The sign is kept on the numerator. A negative denominator is moved to the numerator.');
    if (/^\s*[^,;\n\r]*\S\s+\S/.test(String(opts.text)) && !/[,;\n\r]/.test(String(opts.text))) notes.push('Spaces separated these entries. To enter a mixed number such as 1 1/2, separate the entries with commas.');
    var summary = ['LCM & Fraction Calculator (Elecmetric)', 'Fractions: ' + shownList, (reduce === 'yes' ? 'LCD = ' : 'Common denominator = ') + LCD, res ? 'Result = ' + fr(res[0], res[1]) : sentence, '', 'Working:'].concat(steps.map(function (s, j) { return (j + 1) + '. ' + s; })).concat(['', 'Checks: ' + (verifyOk ? 'all ' + verify.length + ' passed' : 'a check failed')]).join('\n');
    return { ok: true, n: items.length, op: op, reduce: reduce, tokens: toks, lcd: LCD.toString(), denominators: dens.map(String),
      items: items.map(function (x) { return { text: x.text, kind: x.kind, n: x.n.toString(), d: x.d.toString(), rn: x.rn.toString(), rd: x.rd.toString(), wn: x.wn.toString(), wd: x.wd.toString(), factor: x.f.toString(), cn: x.cn.toString() }; }),
      unsimplified: res ? { n: S.toString(), d: LCD.toString() } : null, result: res ? { n: res[0].toString(), d: res[1].toString() } : null, mixed: mxt, decimal: dec ? dec.text : null, decimalExact: dec ? dec.exact : null,
      order: order, smallest: order ? order[0] : null, largest: order ? order[order.length - 1] : null,
      steps: steps, rows: rows, verify: verify, verifyOk: verifyOk, notes: notes, warnings: [], sentence: sentence, summary: summary };
  }
  var api = { calc: calc, tokens: tokens, MAXTERMS: MAXT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LcmFrac = api;
})(typeof window !== 'undefined' ? window : this);
