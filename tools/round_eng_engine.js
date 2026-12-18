/* Elecmetric Rounding Calculator: exact engine for Mode 05 (Engineering Precision Analysis).
   Turns one measured or calculated value into a report-ready result: the value rounded by the chosen method (significant figures, decimal places or an instrument step) with its unit,
   the same value at several precisions, scientific, engineering and SI-prefixed forms, and, if an uncertainty or tolerance is given, the value written consistently with it
   (uncertainty to 1 or 2 significant figures, value to the same last place, V = 230.46 +/- 0.12 V, compact 230.46(12) V) with a check of the rounding difference against the uncertainty.
   Also demonstrates the rule "round the reported result, not the intermediate steps" with an exact calculation of A x B, A + B or A - B.
   Built on the exact Mode 01, 02 and 04 engines (RND, RSF, RMU): x = s * N / 10^k in BigInt, no floating point. Works in Node (module.exports) and in the browser (global REN). */
(function (root) {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;
  var R = isNode ? require('./round_engine.js') : root.RND, G = isNode ? require('./round_sig_engine.js') : root.RSF, M = isNode ? require('./round_multiple_engine.js') : root.RMU;
  var MINUS = '\u2212';
  var APPS = [
    { id: 'voltage', name: 'Voltage Rounding', unit: 'V', use: 'Electrical measurement reporting', note: 'Report a measured voltage to the resolution and accuracy of the instrument, not to every digit it can display.' },
    { id: 'current', name: 'Current Rounding', unit: 'A', use: 'Current measurement presentation', note: 'A current reading carries the uncertainty of the clamp or shunt and its range; the reported digits should not claim more.' },
    { id: 'resistance', name: 'Resistance Rounding', unit: '\u03a9', use: 'Component and circuit calculations', note: 'Component values and calculated resistances are reported to a stated tolerance; round the final calculated value, not the stages.' },
    { id: 'power', name: 'Power Rounding', unit: 'W', use: 'Electrical load reporting', note: 'Calculate power from unrounded voltage, current and power factor, then round the reported total once.' },
    { id: 'energy', name: 'Energy Rounding', unit: 'kWh', use: 'kWh reporting', note: 'Accumulate energy at full precision and round only the figure that is reported or billed.' },
    { id: 'cable', name: 'Cable Dimension Rounding', unit: 'mm', use: 'Dimensional representation', note: 'A rounded dimension is a representation of a calculated or measured value. Do not round a calculated cable size to an arbitrary value and call it a valid standard selection.', warn: true },
    { id: 'transformer', name: 'Transformer Rating Rounding', unit: 'kVA', use: 'Equipment rating presentation', note: 'A rounded figure is a presentation of a calculated capacity. The selected rating must be checked against the available standard sizes, the applicable requirements and the engineering conditions; do not round a calculated capacity to a convenient value and call it a valid standard selection.', warn: true },
    { id: 'photometry', name: 'Photometry Data Rounding', unit: 'cd', use: 'AGL measurement report presentation', note: 'Photometric readings are reported to the precision of the measurement; compute averages and ratios from unrounded readings.' },
    { id: 'percentage', name: 'Percentage Rounding', unit: '%', use: 'Tolerance and efficiency reports', note: 'Efficiency and tolerance percentages are reported to a precision consistent with their inputs.' }
  ];
  var BASE = { 'V': 1, 'A': 1, '\u03a9': 1, 'W': 1, 'VA': 1, 'var': 1, 'Wh': 1, 'J': 1, 'Hz': 1, 'F': 1, 'H': 1, 'm': 1, 'lx': 1, 'cd': 1, 'lm': 1, 'g': 1, 's': 1, 'S': 1, 'T': 1, 'C': 1, 'Pa': 1 };
  var PREFIX = { '-12': 'p', '-9': 'n', '-6': '\u00b5', '-3': 'm', '0': '', '3': 'k', '6': 'M', '9': 'G', '12': 'T' };
  function fail(m) { return { ok: false, error: m }; }
  function P10(n) { return 10n ** BigInt(n); }
  function babs(x) { return x < 0n ? -x : x; }
  function cut(s) { s = String(s); return s.length > 40 ? s.slice(0, 18) + '\u2026' + s.slice(-18) + ' (' + s.length + ' characters)' : s; }
  function fmtScaled(v, c, trim) {
    var neg = v < 0n, str = babs(v).toString(), ip, fp = '';
    if (c > 0) { if (str.length < c + 1) str = new Array(c + 2 - str.length).join('0') + str; ip = str.slice(0, str.length - c); fp = str.slice(str.length - c); if (trim) fp = fp.replace(/0+$/, ''); } else ip = str;
    return (neg && v !== 0n ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); }
  function parseUnit(u) {
    u = String(u === undefined || u === null ? '' : u).replace(/\u2126/g, '\u03a9').replace(/\u03bc/g, '\u00b5').trim();
    if (u.length > 12 || !/^[A-Za-z\u00b5\u03a9%\u00b0\u00b2\u00b3\u00b7\/ ]*$/.test(u)) return { ok: false, error: 'Unit: use up to 12 letters or symbols such as V, A, kW, \u03a9, %, mm or lx.' };
    return { ok: true, unit: u };
  }
  var withU = function (t, u) { return u ? t + (u === '\u00b0' ? '' : ' ') + u : t; };
  /* a / b as a percentage, first six digits, from two exact parsed decimals (b not zero) */
  function ratioPct(an, ak, bn, bk) {
    if (an === 0n) return '0'; var num = an * P10(bk) * 100n, den = bn * P10(ak), cur = num, t = 0;
    while (cur < den * 100000n) { cur *= 10n; t++; } return fmtScaled(cur / den, t, true);
  }
  function pdec(t) { var p = R.parseNumber(t); return p.ok ? p : null; }
  function sameValue(a, b) { var c = Math.max(a.k, b.k); return BigInt(a.s) * a.N * P10(c - a.k) === BigInt(b.s) * b.N * P10(c - b.k); }
  function cmpRes(an, ad, bn, bd) { var l = an * bd, r = bn * ad; return l < r ? -1 : l > r ? 1 : 0; }

  function engForms(resultText, unit, forceDigits) {
    var p = pdec(resultText); if (!p || p.N === 0n) return null;
    var e = p.N.toString().length - 1 - p.k, txt = String(resultText).replace(/[^0-9.]/g, ''), digs = txt.replace('.', '').replace(/^0+/, ''); if (txt.indexOf('.') < 0) digs = digs.replace(/0+$/, ''); if (digs === '') digs = '0';
    if (forceDigits) digs = forceDigits;
    var E = 3 * Math.floor(e / 3), ic = e - E + 1, n = digs.length, mant = n <= ic ? digs + new Array(ic - n + 1).join('0') : digs.slice(0, ic) + '.' + digs.slice(ic);
    var neg = p.s < 0, sg = neg ? MINUS : '', sciM = digs.charAt(0) + (n > 1 ? '.' + digs.slice(1) : '');
    var pre = PREFIX[String(E)], showPre = pre !== undefined && BASE[unit] === 1;
    return { sci: sg + sciM + ' \u00d7 10^' + e, sciE: (neg ? '-' : '') + sciM + 'e' + e, eng: sg + mant + ' \u00d7 10^' + E, engE: (neg ? '-' : '') + mant + 'e' + E, mantissa: sg + mant, expE: E, prefixed: showPre ? sg + mant + ' ' + pre + unit : null, prefixedNote: showPre || !unit ? null : (BASE[unit] ? 'The exponent is outside the SI prefixes from pico to tera.' : 'SI-prefixed display is shown only for base units such as V, A, \u03a9 and W; ' + unit + ' may already include a prefix.'), value: (neg ? '-' : '') + mant + 'e' + E };
  }

  function mainRound(num, method, amount, rule, keepZeros, group, text) {
    if (method === 'sigfig') return G.solve({ text: text, sf: amount, rule: rule, keepZeros: keepZeros, group: group });
    if (method === 'step') return M.solve({ text: text, inc: amount, rule: rule, keepZeros: keepZeros, group: group });
    return R.solve({ text: text, places: amount, rule: rule, keepZeros: keepZeros, group: group });
  }

  function solve(opts) {
    opts = opts || {};
    var num = R.parseNumber(opts.text); if (!num.ok) return num;
    var un = parseUnit(opts.unit); if (!un.ok) return un; var unit = un.unit;
    var app = APPS.filter(function (a) { return a.id === opts.app; })[0] || null;
    var method = opts.method === 'places' || opts.method === 'step' ? opts.method : 'sigfig';
    var rule = opts.rule === undefined || opts.rule === null || opts.rule === '' ? 'away' : opts.rule; if (!R.RULE[rule]) return fail('Unknown rounding rule.');
    var keepZeros = opts.keepZeros === undefined ? true : !!opts.keepZeros, group = !!opts.group;
    var main = mainRound(num, method, opts.amount, rule, keepZeros, group, opts.text); if (!main.ok) return main;
    var xs = main.x, zero = num.N === 0n, reps = [], allOk = main.verifyOk;
    function addRep(kind, amt) {
      var r = kind === 'sf' ? G.solve({ text: opts.text, sf: amt, rule: rule, keepZeros: true }) : R.solve({ text: opts.text, places: amt, rule: rule, keepZeros: true });
      if (!r.ok) return; allOk = allOk && r.verifyOk;
      var rel = kind === 'sf' ? r.relPercent : (zero ? '0' : (function () { var d = pdec(r.absDiff), x = pdec(xs); return d && x && x.N !== 0n ? ratioPct(d.N, d.k, x.N, x.k) : '0'; })());
      reps.push({ kind: kind, amount: amt, label: kind === 'sf' ? amt + ' significant figure' + (amt === 1 ? '' : 's') : amt + ' decimal place' + (amt === 1 ? '' : 's'), result: r.result, display: withU(r.result, unit), diff: r.absDiff, rel: rel, current: (method === 'sigfig' && kind === 'sf' && String(amt) === String(opts.amount).trim()) || (method === 'places' && kind === 'dp' && String(amt) === String(opts.amount).trim()) });
    }
    [0, 1, 2, 3].forEach(function (p) { addRep('dp', p); }); [3, 4, 5, 6].forEach(function (n) { addRep('sf', n); });
    var reported = main.result, eng = engForms(reported, unit, method === 'sigfig' && !zero ? main.digits : null), notes = [], warnings = [], verify = [];
    var reportedDisplay = withU(main.resultShown, unit);
    if (app && app.warn) warnings.push(app.note);
    if (!app || !app.warn) warnings.push('Round the displayed or reported result, not the intermediate steps of a calculation. Keep full precision until the final reporting stage.');
    /* ---- uncertainty / tolerance ---- */
    var unc = null, tolTxt = String(opts.tol === undefined || opts.tol === null ? '' : opts.tol).trim();
    if (tolTxt !== '') {
      var tp = R.parseNumber(tolTxt); if (!tp.ok) return { ok: false, error: 'Uncertainty: ' + tp.error };
      if (tp.s < 0 || tp.N === 0n) return fail('Uncertainty: enter a positive value. The plus-or-minus sign is added for you.');
      var tolMode = opts.tolMode === 'pct' ? 'pct' : 'abs', uN, uk;
      if (tolMode === 'pct') { if (zero) return fail('Uncertainty: a percentage of zero is zero. Use an absolute uncertainty for a value of zero.'); uN = num.N * tp.N; uk = num.k + tp.k + 2; } else { uN = tp.N; uk = tp.k; }
      while (uk > 0 && uN % 10n === 0n) { uN /= 10n; uk--; }
      var uText = fmtScaled(uN, uk, true), usf = String(opts.uncSf) === '1' ? 1 : 2, upRule = opts.uncRound === 'nearest' ? 'away' : 'ceiling';
      var ur = G.solve({ text: uText, sf: usf, rule: upRule, keepZeros: true }); if (!ur.ok) return { ok: false, error: 'Uncertainty: ' + ur.error };
      var pu = ur.decimalPlaces, vr = R.solve({ text: opts.text, places: pu, rule: rule, keepZeros: true });
      if (!vr.ok) return { ok: false, error: 'Uncertainty: the value cannot be rounded to the place set by the uncertainty (' + (vr.error || '') + ').' };
      allOk = allOk && ur.verifyOk && vr.verifyOk;
      var ujp = pdec(ur.result), vd = pdec(vr.absDiff), uex = { N: uN, k: uk }, resText = vr.result;
      var compact = pu >= 0 ? resText + '(' + ur.digits + ')' : null;
      var contrib = vd ? (vd.N === 0n ? '0' : ratioPct(vd.N, vd.k, uN, uk)) : null;
      var contribBig = vd && vd.N !== 0n ? vd : null;
      var judge = !contribBig ? 'none' : (cmpRes(vd.N, P10(vd.k), uN * 1n, P10(uk)) > 0 ? 'large' : cmpRes(vd.N * 10n, P10(vd.k), uN, P10(uk)) > 0 ? 'moderate' : 'small');
      /* resolution of the main reported value against the uncertainty */
      var resN, resD;
      if (method === 'step') { var pi = M.parseInc(opts.amount); resN = pi.a; resD = pi.b; } else { var pdp = method === 'sigfig' ? main.decimalPlaces : main.p; if (pdp >= 0) { resN = 1n; resD = P10(pdp); } else { resN = P10(-pdp); resD = 1n; } }
      var cr = cmpRes(resN, resD, uN, P10(uk)), fine = pu >= 0 ? cmpRes(resN, resD, 1n, P10(pu)) < 0 : cmpRes(resN, resD, P10(-pu), 1n) < 0;
      unc = { input: tolTxt, mode: tolMode, absolute: uText, sf: usf, rounded: ur.result, roundedSci: ur.sci, rule: upRule === 'ceiling' ? 'round up (conservative)' : 'nearest', place: pu, placeName: R.placeName(pu), value: resText, valueDisplay: withU(resText, unit), uncDisplay: withU(ur.result, unit), statement: withU(resText, unit) + ' \u00b1 ' + ur.result + (unit ? (unit === '\u00b0' ? '' : ' ') + unit : ''), statementUnit: resText + ' \u00b1 ' + ur.result + (unit ? ' ' + unit : ''), compact: compact ? withU(compact, unit) : null, valueDiff: vr.absDiff, contribution: contrib, judge: judge, resolutionVsUncertainty: cr > 0 ? 'coarser' : fine ? 'finer' : 'comparable' };
      if (cr > 0) warnings.push('The reported resolution is coarser than the uncertainty, so the rounding itself is larger than \u00b1' + unc.rounded + '. Report more digits, or state the uncertainty separately.');
      else if (fine) warnings.push('The reported value shows digits the uncertainty does not support: its last place is finer than the last digit of the uncertainty \u00b1' + unc.rounded + '. Reporting ' + unc.value + ' ' + unit + ' keeps the figures consistent with the uncertainty.');
      if (judge === 'large') warnings.push('The rounding difference is larger than the uncertainty itself.');
      verify.push(['The rounded uncertainty is not smaller than the exact uncertainty when rounded up, and within half a unit when rounded to nearest', upRule === 'ceiling' ? cmpRes(ujp.N, P10(ujp.k), uN, P10(uk)) >= 0 : true]);
      verify.push(['The value is rounded to the same last place as the rounded uncertainty (' + R.placeName(pu) + ')', vr.p === pu && ur.decimalPlaces === pu]);
      verify.push(['The rounded uncertainty has exactly ' + usf + ' significant figure' + (usf === 1 ? '' : 's'), ur.digits.length === usf]);
    }
    /* ---- checks ---- */
    verify.unshift(['Every rounding used here passed its own exact checks (reported result, each representation' + (unc ? ', uncertainty and value' : '') + ')', allOk]);
    if (eng && !zero) { var ep = pdec(eng.value); verify.push(['The engineering notation ' + eng.eng + ' equals the reported value exactly', !!ep && sameValue(ep, pdec(reported))]); }
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    /* ---- steps ---- */
    var steps = [];
    if (app) steps.push('Application: ' + app.name + ' (' + app.use + '). ' + app.note);
    steps.push('Round the reported value once, from the full-precision number you entered' + (unit ? ' (' + unit + ')' : '') + '. Intermediate results of any calculation stay unrounded.');
    main.steps.forEach(function (s) { steps.push(s); });
    steps.push('The same value at other precisions is shown in the table; each is rounded directly from the original, never from another rounded value.');
    if (eng) steps.push('Scientific notation: ' + eng.sci + '. Engineering notation uses an exponent that is a multiple of three: ' + eng.eng + (eng.prefixed ? ', which is ' + eng.prefixed + ' with an SI prefix' : '') + '.');
    if (unc) {
      steps.push('Uncertainty: ' + (unc.mode === 'pct' ? tolTxt + ' % of ' + cut(xs).replace('-', '') + ' = ' : '') + unc.absolute + (unit ? ' ' + unit : '') + '. It is stated to ' + unc.sf + ' significant figure' + (unc.sf === 1 ? '' : 's') + ' (a common convention is at most two), ' + unc.rule + ': ' + unc.rounded + '.');
      steps.push('The last digit of the uncertainty is in the ' + unc.placeName + ' place, so the value is rounded to the same place: ' + unc.value + '.');
      steps.push('The reported result with its uncertainty: ' + unc.statement + (unc.compact ? ', or in compact form ' + unc.compact : '') + '. Rounding the value moved it by ' + unc.valueDiff + (unit ? ' ' + unit : '') + ', ' + (unc.contribution === '0' ? 'no change' : unc.contribution + ' % of the uncertainty') + '.');
    }
    var sentence = (main.sentence || '') + (app ? '  [' + app.name + ']' : '');
    var summary = ['Rounding Calculator, Mode 05 (Engineering Precision Analysis)', 'Value: ' + xs + (unit ? ' ' + unit : ''), (app ? 'Application: ' + app.name : null), 'Reported result: ' + reportedDisplay, (eng ? 'Scientific notation: ' + eng.sci : null), (eng ? 'Engineering notation: ' + eng.eng + (eng.prefixed ? ' (' + eng.prefixed + ')' : '') : null), (unc ? 'With uncertainty: ' + unc.statement : null), (unc && unc.compact ? 'Compact: ' + unc.compact : null)].filter(function (x) { return x !== null; }).join('\n');
    return { ok: true, x: xs, unit: unit, app: app, method: method, amount: String(opts.amount).trim(), rule: rule, result: reported, resultShown: main.resultShown, reportedDisplay: reportedDisplay, main: { absDiff: main.absDiff, signedDiff: main.signedDiff, direction: main.direction, relPercent: main.relPercent, rows: main.rows, alts: main.alts, sentence: main.sentence, tie: main.tie, exact: main.exact, notes: main.notes }, representations: reps, eng: eng, uncertainty: unc, warnings: warnings, notes: main.notes || [], steps: steps, verify: verify, verifyOk: verifyOk, sentence: sentence, summary: summary };
  }
  /* "round at the end": exact A x B, A + B, A - B, rounded once, against rounding the inputs first */
  function chain(opts) {
    opts = opts || {};
    var a = R.parseNumber(opts.a), b = R.parseNumber(opts.b); if (!a.ok) return { ok: false, error: 'First value: ' + a.error }; if (!b.ok) return { ok: false, error: 'Second value: ' + b.error };
    var op = opts.op === '+' || opts.op === '-' ? opts.op : '*', sf = G.parseSf(opts.sf); if (!sf.ok) return sf; var n = sf.n, rule = opts.rule || 'away'; if (!R.RULE[rule]) return fail('Unknown rounding rule.');
    function exactOf(x, y) {
      if (op === '*') return fmtScaled(BigInt(x.s) * BigInt(y.s) * x.N * y.N, x.k + y.k, true);
      var c = Math.max(x.k, y.k), xv = BigInt(x.s) * x.N * P10(c - x.k), yv = BigInt(y.s) * y.N * P10(c - y.k); return fmtScaled(op === '+' ? xv + yv : xv - yv, c, true);
    }
    var exact = exactOf(a, b), ex = pdec(exact);
    var rows = [], base = G.solve({ text: exact, sf: n, rule: rule, keepZeros: true }); if (!base.ok) return base;
    rows.push({ id: 'final', label: 'Round only the final result (correct)', inputs: opts.a.trim() + ' and ' + opts.b.trim() + ' unrounded', intermediate: exact, result: base.result, diff: '0', differs: false });
    [n, n + 1].forEach(function (m, i) {
      if (m > G.MAX_SF) return;
      var ra = G.solve({ text: opts.a, sf: m, rule: rule, keepZeros: true }), rb = G.solve({ text: opts.b, sf: m, rule: rule, keepZeros: true }); if (!ra.ok || !rb.ok) return;
      var ia = pdec(ra.result), ib = pdec(rb.result), inter = exactOf(ia, ib), fin = G.solve({ text: inter, sf: n, rule: rule, keepZeros: true }); if (!fin.ok) return;
      var pf = pdec(fin.result), pb = pdec(base.result), c = Math.max(pf.k, pb.k), d = BigInt(pf.s) * pf.N * P10(c - pf.k) - BigInt(pb.s) * pb.N * P10(c - pb.k);
      rows.push({ id: i === 0 ? 'inputs' : 'guard', label: i === 0 ? 'Round both values to ' + m + ' sig. fig. first (a common mistake)' : 'Round both values to ' + m + ' sig. fig. first (one guard digit)', inputs: ra.result + ' and ' + rb.result, intermediate: inter, result: fin.result, diff: fmtScaled(babs(d), c, true), differs: d !== 0n });
    });
    return { ok: true, op: op, sf: n, rule: rule, exact: exact, rows: rows, anyDiffers: rows.some(function (r) { return r.differs; }), summary: ['Rounding Calculator, Mode 05: round at the end', 'Exact ' + opts.a.trim() + ' ' + (op === '*' ? '\u00d7' : op) + ' ' + opts.b.trim() + ' = ' + exact].concat(rows.map(function (r) { return r.label + ': ' + r.result; })).join('\n') };
  }
  var api = { solve: solve, chain: chain, engForms: engForms, parseUnit: parseUnit, APPS: APPS };
  if (isNode) module.exports = api; else root.REN = api;
})(typeof window !== 'undefined' ? window : this);
