/* Elecmetric LCM Calculator: exact engine for Mode 05 (Engineering LCM Applications).
   Three scenarios, one rational-LCM core:
     timing   periodic events or frequencies (4 ms, 6 ms; 50 Hz, 60 Hz): the first instant at which they all coincide again, if they start together at t = 0;
     gears    teeth or pulse counts (12, 18): the number of teeth that pass before the same pair meets again, and the rotations of each wheel;
     schedule recurring maintenance intervals (7 d, 30 d, 500 h; or 3 mo, 4 mo): when every task falls due on the same day, with the next dates from a start date.
   Periods are exact rationals (decimals such as 2.5 ms are read exactly; frequencies are inverted). LCM of fractions a_i/b_i in lowest terms = LCM(a_i) / GCD(b_i).
   Calendar units (months, years) have no fixed length, so they are only accepted when every interval is a whole number of months or years, and dates then use calendar-month arithmetic
   (a day that does not exist in the target month, such as 31 in April, moves to the last day of that month).
   Up to 20 entries; each value at most 100 digits. Checked by an integer route (scale to a common unit), divisibility and coprime quotients, reverse order and, for frequencies,
   repetition frequency = GCD of the frequencies. Works in Node and in the browser (global LcmEng, needs the global Lcm loaded first). */
(function (root) {
  'use strict';
  var Lc = (typeof module !== 'undefined' && module.exports) ? require('./lcm_engine.js') : root.Lcm;
  var MAXT = 20, MAXD = 100, SC = ['timing', 'gears', 'schedule'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var abs = function (n) { return n < 0n ? -n : n; };
  function show(n) { var s = n.toString(); return s.length <= 40 ? s : s.slice(0, 10) + '\u2026' + s.slice(-6) + ' (' + s.length + ' digits)'; }
  function R(n, d) { if (d < 0n) { n = -n; d = -d; } var g = Lc.gcd(abs(n), d); if (g === 0n) g = 1n; return { n: n / g, d: d / g }; }
  function rmul(a, b) { return R(a.n * b.n, a.d * b.d); }
  function rdiv(a, b) { return R(a.n * b.d, a.d * b.n); }
  function rtext(r) { return r.d === 1n ? show(r.n) : show(r.n) + '/' + show(r.d); }
  function rlcm(list) { var nums = list.map(function (x) { return x.n; }), dens = list.map(function (x) { return x.d; }); return R(Lc.foldLcm(nums), Lc.foldGcd(dens)); }
  function rgcd(list) { return R(Lc.foldGcd(list.map(function (x) { return x.n; })), Lc.foldLcm(list.map(function (x) { return x.d; }))); }
  /* exact decimal of n/d to 12 places, half up: { text, exact } */
  function dec(r) {
    var a = abs(r.n), d = r.d, S = 10n ** 12n, ex = (a * S) % d === 0n, q = (2n * a * S + d) / (2n * d), s = q.toString();
    while (s.length < 13) s = '0' + s;
    var ip = s.slice(0, s.length - 12), fp = s.slice(s.length - 12).replace(/0+$/, '');
    return { text: ip + (fp ? '.' + fp : ''), exact: ex };
  }
  function fmtVal(r, unit) { var d = dec(r); return (d.exact ? '' : '\u2248 ') + d.text + ' ' + unit; }
  var TIMEU = [['d', 'd', R(86400n, 1n)], ['h', 'h', R(3600n, 1n)], ['min', 'min', R(60n, 1n)], ['s', 's', R(1n, 1n)], ['ms', 'ms', R(1n, 1000n)], ['\u00b5s', '\u00b5s', R(1n, 1000000n)], ['ns', 'ns', R(1n, 1000000000n)]];
  function readableTime(sec) { var i; for (i = 0; i < TIMEU.length; i++) if (sec.n * TIMEU[i][2].d >= TIMEU[i][2].n * sec.d) return fmtVal(rdiv(sec, TIMEU[i][2]), TIMEU[i][1]); return fmtVal(rdiv(sec, TIMEU[6][2]), 'ns'); }
  var FREQU = [['GHz', 1000000000n], ['MHz', 1000000n], ['kHz', 1000n], ['Hz', 1n]];
  function readableFreq(hz) { var i; for (i = 0; i < FREQU.length; i++) if (hz.n >= FREQU[i][1] * hz.d) return fmtVal(rdiv(hz, R(FREQU[i][1], 1n)), FREQU[i][0]); return fmtVal(hz, 'Hz'); }
  var UNITS = (function () { var m = {}, add = function (names, v) { names.forEach(function (n) { m[n] = v; }); };
    add(['ns'], { k: 'ns', cls: 't', sec: R(1n, 1000000000n) }); add(['us'], { k: '\u00b5s', cls: 't', sec: R(1n, 1000000n) }); add(['ms'], { k: 'ms', cls: 't', sec: R(1n, 1000n) });
    add(['s', 'sec', 'secs', 'second', 'seconds'], { k: 's', cls: 't', sec: R(1n, 1n) }); add(['min', 'mins', 'minute', 'minutes'], { k: 'min', cls: 't', sec: R(60n, 1n) });
    add(['h', 'hr', 'hrs', 'hour', 'hours'], { k: 'h', cls: 't', sec: R(3600n, 1n) }); add(['d', 'day', 'days'], { k: 'd', cls: 't', sec: R(86400n, 1n) }); add(['w', 'wk', 'wks', 'week', 'weeks'], { k: 'wk', cls: 't', sec: R(604800n, 1n) });
    add(['mo', 'mon', 'month', 'months'], { k: 'mo', cls: 'c', months: 1n }); add(['y', 'yr', 'yrs', 'year', 'years'], { k: 'y', cls: 'c', months: 12n });
    add(['hz'], { k: 'Hz', cls: 'f', hz: 1n }); add(['khz'], { k: 'kHz', cls: 'f', hz: 1000n }); add(['mhz'], { k: 'MHz', cls: 'f', hz: 1000000n }); add(['ghz'], { k: 'GHz', cls: 'f', hz: 1000000000n }); return m; })();
  function tokens(text) {
    var s = String(text == null ? '' : text).replace(/[\u2212\u2013]/g, '-');
    if (/[,;\n\r]/.test(s)) return s.split(/[,;\n\r]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
    var m = s.match(/[+-]?(?:\d+\.?\d*|\.\d+)\s*[A-Za-z\u00b5\u03bc]*/g) || [], left = s.replace(/[+-]?(?:\d+\.?\d*|\.\d+)\s*[A-Za-z\u00b5\u03bc]*/g, '').trim();
    if (left !== '') return s.split(/\s+/).filter(function (x) { return x !== ''; });
    return m.map(function (x) { return x.trim(); });
  }
  function fail(msg, idx) { return { ok: false, error: msg, termIndex: idx === undefined ? -1 : idx }; }
  function shortTok(t) { return t.length > 24 ? t.slice(0, 24) + '\u2026' : t; }
  function label(i) { return String.fromCharCode(65 + i); }
  function parseEntry(tok, sc, defUnit) {
    var m, v, ip, fp, num, den, u, unitKey;
    if (sc === 'gears') {
      if (!/^\+?\d+$/.test(tok)) return /^-/.test(tok) ? 'must be a positive whole number' : /^\+?\d*\.\d*$/.test(tok) ? 'is not a whole number. Tooth and pulse counts are whole numbers' : 'is not a whole number';
      if (tok.replace(/^\+?0*/, '').length > MAXD) return 'has more than ' + MAXD + ' digits';
      v = BigInt(tok.replace('+', '')); if (v === 0n) return 'must be at least 1'; return { value: v, n: v };
    }
    m = /^([+-]?)(\d+\.?\d*|\.\d+)\s*([A-Za-z\u00b5\u03bc]*)$/.exec(tok); if (!m) return 'is not a number with an optional unit, such as 4 ms or 50 Hz';
    if (m[1] === '-') return 'must be positive'; ip = m[2].split('.')[0]; fp = m[2].split('.')[1] || '';
    if ((ip + fp).replace(/^0+/, '').length > MAXD) return 'has more than ' + MAXD + ' digits';
    num = BigInt((ip + fp) || '0'); den = 10n ** BigInt(fp.length); if (num === 0n) return 'must be greater than zero';
    u = (m[3] || '').replace(/[\u00b5\u03bc]/g, 'u'); unitKey = u === '' ? String(defUnit || '').toLowerCase().replace(/[\u00b5\u03bc]/g, 'u') : u.toLowerCase();
    if (u === 'M' || unitKey === 'm') return 'has the unit \u201cm\u201d, which could mean minutes or months. Write min or mo';
    var U = UNITS[unitKey]; if (!U) return u === '' ? 'has no unit and no default unit is set' : 'has the unit \u201c' + m[3] + '\u201d, which is not recognised';
    var val = R(num, den);
    if (sc === 'timing') {
      if (U.cls === 'c') return 'is in ' + (U.k === 'mo' ? 'months' : 'years') + ', which have no fixed length. Use days, or use the maintenance schedule scenario';
      return { U: U, value: val, text: m[2] + ' ' + U.k, period: U.cls === 'f' ? rdiv(R(1n, 1n), rmul(val, R(U.hz, 1n))) : rmul(val, U.sec), freq: U.cls === 'f' };
    }
    if (U.cls === 'f') return 'is a frequency. Maintenance intervals are lengths of time: use hours, days or weeks';
    if (U.cls === 't' && TIMEU.every(function (t) { return t[1] !== U.k; }) && U.k !== 'wk') return 'is too short for a maintenance interval';
    if (U.k === 's' || U.k === 'ms' || U.k === '\u00b5s' || U.k === 'ns') return 'is too short for a maintenance interval. Use minutes, hours, days or weeks';
    if (U.cls === 'c') { if (den !== 1n) return 'is a calendar interval and must be a whole number of ' + (U.k === 'mo' ? 'months' : 'years'); return { U: U, value: val, text: m[2] + ' ' + U.k, months: num * U.months, cal: true }; }
    return { U: U, value: val, text: m[2] + ' ' + U.k, hours: rdiv(rmul(val, U.sec), R(3600n, 1n)), cal: false };
  }
  function dim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
  function parseDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim()); if (!m) return null; var y = +m[1], mo = +m[2], d = +m[3]; if (y < 1000 || mo < 1 || mo > 12 || d < 1 || d > dim(y, mo)) return null; return { y: y, m: mo, d: d }; }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  /* opts: { text, scenario: 'timing' | 'gears' | 'schedule', unit: default unit for entries without one, start: 'YYYY-MM-DD' (schedule), view: 'steps' | 'brief' } */
  function calc(opts) {
    opts = opts || {}; var sc = opts.scenario || 'timing', view = opts.view || 'steps';
    if (SC.indexOf(sc) < 0) return fail('Unknown scenario ' + sc + '.'); if (['steps', 'brief'].indexOf(view) < 0) return fail('Unknown view ' + view + '.');
    var toks = tokens(opts.text);
    if (!toks.length) return { ok: false, empty: true, hint: sc === 'gears' ? 'Enter two or more tooth or pulse counts, separated by commas, for example 12, 18.' : sc === 'schedule' ? 'Enter two or more maintenance intervals with units, separated by commas, for example 7 d, 30 d.' : 'Enter two or more periods or frequencies with units, separated by commas, for example 4 ms, 6 ms.', error: '', termIndex: -1 };
    if (toks.length > MAXT) return fail('At most ' + MAXT + ' entries can be used at once. ' + toks.length + ' were entered.', MAXT);
    var items = [], i, p;
    for (i = 0; i < toks.length; i++) { p = parseEntry(toks[i], sc, opts.unit); if (typeof p === 'string') return fail('\u201c' + shortTok(toks[i]) + '\u201d ' + p + '.', i); p.tok = toks[i]; p.label = label(i); items.push(p); }
    var cal = items.filter(function (x) { return x.cal; }).length;
    if (sc === 'schedule' && cal && cal !== items.length) { var bad = items.findIndex(function (x) { return !x.cal; }); return fail('Months and years have no fixed length, so they cannot be mixed with hours, days or weeks. Give every interval in months or years, or convert the calendar intervals to days.', bad); }
    var start = null; if (sc === 'schedule' && String(opts.start || '').trim() !== '') { start = parseDate(opts.start); if (!start) return fail('The start date must be written YYYY-MM-DD and be a real date from the year 1000, for example 2027-01-04.', -1); }
    var steps = [], notes = [], verify = [], rows = [], out = { ok: true, scenario: sc, n: items.length, view: view };
    var L, vals, unitName, app, cyc, lines;
    if (sc === 'gears') {
      vals = items.map(function (x) { return x.n; }); L = Lc.foldLcm(vals); var G = Lc.foldGcd(vals);
      cyc = vals.map(function (v) { return L / v; });
      steps.push('Each wheel has a whole number of teeth or pulses per turn: ' + items.map(function (x) { return x.label + ' = ' + show(x.n); }).join(', ') + '.');
      steps.push('The same teeth meet again after a whole number of turns of every wheel, so the number of teeth passed is the least common multiple: LCM(' + vals.map(show).join(', ') + ') = ' + show(L) + '.');
      steps.push('Turns of each wheel: ' + items.map(function (x, j) { return x.label + ' makes ' + show(L) + ' \u00f7 ' + show(x.n) + ' = ' + show(cyc[j]) + (cyc[j] === 1n ? ' turn' : ' turns'); }).join('; ') + '.');
      if (items.length === 2) steps.push('GCD(' + show(vals[0]) + ', ' + show(vals[1]) + ') = ' + show(G) + (G === 1n ? ', so the counts are coprime and every tooth of one wheel meets every tooth of the other. This spreads wear evenly (a hunting tooth ratio).' : '. A tooth of the first wheel meets only ' + show(vals[1] / G) + ' of the ' + show(vals[1]) + ' teeth of the second, and a tooth of the second meets only ' + show(vals[0] / G) + ' of the ' + show(vals[0]) + '. The same pairs wear together.'));
      verify.push(['The LCM ' + show(L) + ' is divisible by every count, so every wheel turns a whole number of times', vals.every(function (v) { return L % v === 0n; })]);
      verify.push(['The turn counts ' + cyc.map(show).join(', ') + ' have GCD 1, so no smaller number of teeth brings every wheel back', Lc.foldGcd(cyc) === 1n]);
      verify.push(['Folding the counts in the reverse order gives the same LCM', Lc.foldLcm(vals.slice().reverse()) === L]);
      if (items.length === 2) verify.push(['GCD \u00d7 LCM equals the product of the two counts (' + show(G) + ' \u00d7 ' + show(L) + ' = ' + show(vals[0] * vals[1]) + ')', G * L === vals[0] * vals[1]]);
      out.lcm = L.toString(); out.gcd = G.toString(); out.answer = show(L) + ' teeth'; out.exact = L.toString(); out.cycles = cyc.map(String); out.items = items.map(function (x, j) { return { label: x.label, text: x.tok, value: x.n.toString(), cycles: cyc[j].toString() }; });
      out.sentence = 'LCM(' + vals.map(show).join(', ') + ') = ' + show(L) + ' teeth passed before the same teeth meet again';
      rows.push(['Teeth passed before the same teeth meet again', L.toString(), 'LCM of the counts']);
      items.forEach(function (x, j) { rows.push(['Turns of wheel ' + x.label + ' (' + show(x.n) + ')', cyc[j].toString(), show(L) + ' \u00f7 ' + show(x.n)]); });
      rows.push(['GCD of the counts', G.toString(), G === 1n ? 'Coprime' : 'Shared factor']);
      app = 'Gears and sprockets: the meshing pattern repeats after this many teeth; a coprime pair spreads wear evenly. Also used for encoder pulses, rotating-machine harmonics and any two counters running side by side.';
      out.dates = null;
    } else if (sc === 'timing') {
      var per = items.map(function (x) { return x.period; }); L = rlcm(per);
      cyc = per.map(function (q) { var r = rdiv(L, q); return r.n; });
      var hasF = items.some(function (x) { return x.freq; });
      steps.push('Write every period in seconds' + (hasF ? ' (a frequency f has period 1/f)' : '') + ': ' + items.map(function (x) { return x.label + ' = ' + x.text + (x.freq ? ' \u2192 ' : ' = ') + rtext(x.period) + ' s'; }).join('; ') + '.');
      steps.push('Assume every event starts at t = 0 and repeats exactly. They all coincide again at the least common multiple of the periods. For periods a/b in lowest terms, LCM = LCM(numerators) \u00f7 GCD(denominators): LCM(' + per.map(function (x) { return show(x.n); }).join(', ') + ') \u00f7 GCD(' + per.map(function (x) { return show(x.d); }).join(', ') + ') = ' + show(Lc.foldLcm(per.map(function (x) { return x.n; }))) + ' \u00f7 ' + show(Lc.foldGcd(per.map(function (x) { return x.d; }))) + ' = ' + rtext(L) + ' s.');
      var D = Lc.foldLcm(per.map(function (x) { return x.d; })), ints = per.map(function (x) { return x.n * (D / x.d); }), LI = Lc.foldLcm(ints);
      var cu = null; TIMEU.forEach(function (t) { if (cu === null && per.every(function (q) { return rdiv(q, t[2]).d === 1n; })) cu = t; });
      if (cu) { var cv = per.map(function (q) { return rdiv(q, cu[2]).n; }); steps.push('The same calculation in whole ' + cu[1] + ': ' + items.map(function (x, j) { return x.label + ' = ' + show(cv[j]) + ' ' + cu[1]; }).join(', ') + ', so LCM(' + cv.map(show).join(', ') + ') = ' + show(Lc.foldLcm(cv)) + ' ' + cu[1] + '.'); }
      else steps.push('The same calculation in whole units of 1/' + show(D) + ' s: ' + items.map(function (x, j) { return x.label + ' = ' + show(ints[j]); }).join(', ') + ', so LCM(' + ints.map(show).join(', ') + ') = ' + show(LI) + ' units = ' + rtext(R(LI, D)) + ' s.');
      steps.push('First common instant = ' + readableTime(L) + ' (' + rtext(L) + ' s). In that time ' + items.map(function (x, j) { return x.label + ' (' + x.text + ') completes ' + show(cyc[j]) + (cyc[j] === 1n ? ' cycle' : ' cycles'); }).join('; ') + '.');
      var fr = rdiv(R(1n, 1n), L); steps.push('The combined pattern repeats at ' + readableFreq(fr) + ' (1 \u00f7 ' + rtext(L) + ' s).');
      verify.push(['The common instant ' + rtext(L) + ' s is a whole number of periods of every event (' + cyc.map(show).join(', ') + ' cycles)', per.every(function (q) { return rdiv(L, q).d === 1n; })]);
      verify.push(['The cycle counts have GCD 1, so no earlier instant is a whole number of periods of every event', Lc.foldGcd(cyc) === 1n]);
      verify.push(['An integer route agrees: LCM of the periods in units of 1/' + show(D) + ' s is ' + show(LI) + ', which is ' + rtext(R(LI, D)) + ' s', rtext(R(LI, D)) === rtext(L)]);
      verify.push(['Folding the periods in the reverse order gives the same instant', rtext(rlcm(per.slice().reverse())) === rtext(L)]);
      var fs = per.map(function (q) { return rdiv(R(1n, 1n), q); }); verify.push(['The repeat frequency ' + rtext(fr) + ' Hz equals the GCD of the frequencies (' + fs.map(function (q) { return rtext(q); }).join(', ') + ' Hz)', rtext(rgcd(fs)) === rtext(fr)]);
      out.lcm = rtext(L); out.lcmSeconds = { n: L.n.toString(), d: L.d.toString() }; out.answer = readableTime(L); out.exact = rtext(L) + ' s'; out.cycles = cyc.map(String); out.frequency = readableFreq(fr); out.integerUnit = cu ? cu[1] : null;
      out.items = items.map(function (x, j) { return { label: x.label, text: x.tok, period: rtext(x.period) + ' s', cycles: cyc[j].toString() }; });
      out.sentence = 'The ' + (items.length === 2 ? 'two' : String(items.length)) + ' events (' + items.map(function (x) { return x.text; }).join(', ') + ') first coincide again after ' + readableTime(L);
      rows.push(['First common instant', readableTime(L), 'LCM of the periods']); rows.push(['Exact value', rtext(L) + ' s', 'LCM(numerators) \u00f7 GCD(denominators)']); rows.push(['Repeat frequency', readableFreq(fr), '1 \u00f7 first common instant']);
      items.forEach(function (x, j) { rows.push(['Cycles of ' + x.label + ' (' + x.text + ')', cyc[j].toString(), 'Common instant \u00f7 period']); });
      app = 'Digital electronics and control: when two clocks, PWM channels, scan cycles or sampling rates line up again, how long a test must run to see every combination, and the beat between two supply frequencies. Assumes all events start together and are strictly periodic.';
      out.dates = null;
    } else {
      var calendar = cal === items.length;
      if (calendar) {
        vals = items.map(function (x) { return x.months; }); L = Lc.foldLcm(vals); cyc = vals.map(function (v) { return L / v; });
        steps.push('Write every interval in months (1 year = 12 months): ' + items.map(function (x) { return x.label + ' = ' + x.text + ' = ' + show(x.months) + ' months'; }).join('; ') + '.');
        steps.push('All tasks fall due together every LCM(' + vals.map(show).join(', ') + ') = ' + show(L) + ' months, which is ' + (L === 12n ? '1 year' : L % 12n === 0n ? show(L / 12n) + ' years' : rtext(R(L, 12n)) + ' years') + '.');
        out.lcm = L.toString(); out.unit = 'months'; out.answer = show(L) + ' months' + (L === 12n ? ' (1 year)' : L % 12n === 0n && L >= 12n ? ' (' + show(L / 12n) + ' years)' : ''); out.exact = L.toString() + ' months';
      } else {
        var hrs = items.map(function (x) { return x.hours; }); L = rlcm(hrs); cyc = hrs.map(function (q) { return rdiv(L, q).n; });
        steps.push('Write every interval in hours: ' + items.map(function (x) { return x.label + ' = ' + x.text + ' = ' + rtext(x.hours) + ' h'; }).join('; ') + '.');
        steps.push('All tasks fall due together every LCM of the intervals = ' + rtext(L) + ' h' + (rdiv(L, R(24n, 1n)).n > 0n ? ' = ' + fmtVal(rdiv(L, R(24n, 1n)), 'days') : '') + (L.n >= 168n * L.d ? ' = ' + fmtVal(rdiv(L, R(168n, 1n)), 'weeks') : '') + '.');
        var D2 = Lc.foldLcm(hrs.map(function (x) { return x.d; })), ints2 = hrs.map(function (x) { return x.n * (D2 / x.d); }), LI2 = Lc.foldLcm(ints2);
        out.lcm = rtext(L); out.lcmHours = { n: L.n.toString(), d: L.d.toString() }; out.unit = 'hours'; var dd = rdiv(L, R(24n, 1n)); out.answer = dd.n >= dd.d ? fmtVal(dd, 'days') + (L.n % L.d === 0n ? ' (' + show(L.n / L.d) + ' h)' : '') : fmtVal(L, 'h'); out.exact = rtext(L) + ' h';
        verify.push(['An integer route agrees: LCM of the intervals in units of 1/' + show(D2) + ' h is ' + show(LI2) + ', which is ' + rtext(R(LI2, D2)) + ' h', rtext(R(LI2, D2)) === rtext(L)]);
      }
      steps.push('Occurrences in one full cycle: ' + items.map(function (x, j) { return x.label + ' (' + x.text + ') ' + show(cyc[j]) + (cyc[j] === 1n ? ' time' : ' times'); }).join('; ') + '. Every task falls due together at the end of the cycle.');
      verify.push(['The cycle length is a whole number of every interval (' + cyc.map(show).join(', ') + ' times)', calendar ? vals.every(function (v) { return L % v === 0n; }) : items.every(function (x) { return rdiv(L, x.hours).d === 1n; })]);
      verify.push(['The occurrence counts have GCD 1, so no shorter cycle brings every task due together', Lc.foldGcd(cyc) === 1n]);
      verify.push(['Folding the intervals in the reverse order gives the same cycle', calendar ? Lc.foldLcm(vals.slice().reverse()) === L : rtext(rlcm(items.map(function (x) { return x.hours; }).reverse())) === rtext(L)]);
      out.cycles = cyc.map(String); out.items = items.map(function (x, j) { return { label: x.label, text: x.tok, cycles: cyc[j].toString() }; }); out.calendar = calendar;
      out.sentence = 'The ' + items.length + ' tasks (' + items.map(function (x) { return x.text; }).join(', ') + ') all fall due together every ' + out.answer;
      rows.push(['All tasks due together every', out.answer, 'LCM of the intervals']); rows.push(['Exact value', out.exact, calendar ? 'LCM in months' : 'LCM in hours']);
      items.forEach(function (x, j) { rows.push(['Occurrences of ' + x.label + ' (' + x.text + ') per cycle', cyc[j].toString(), 'Cycle \u00f7 interval']); });
      /* dates */
      out.dates = null;
      if (start) {
        var list = [], k, ok2 = true;
        if (calendar) {
          for (k = 1n; k <= 5n; k++) { var tot = BigInt(start.y) * 12n + BigInt(start.m - 1) + k * L, ny = tot / 12n; if (ny > 9999n) break; var nm = Number(tot % 12n) + 1, nd = Math.min(start.d, dim(Number(ny), nm)), dt = new Date(Date.UTC(Number(ny), nm - 1, nd)); list.push({ k: Number(k), text: WD[dt.getUTCDay()] + ' ' + pad(Number(ny), 4) + '-' + pad(nm, 2) + '-' + pad(nd, 2), offset: (k * L).toString() }); }
        } else if ((L.n * 60n) % L.d === 0n) {
          var Lmin = L.n * 60n / L.d, dateOnly = Lmin % 1440n === 0n, base = Date.UTC(start.y, start.m - 1, start.d);
          for (k = 1n; k <= 5n; k++) { var mins = Lmin * k; if (mins > 10000000000n) break; var t = new Date(base + Number(mins) * 60000); if (t.getUTCFullYear() > 9999) break; list.push({ k: Number(k), text: WD[t.getUTCDay()] + ' ' + pad(t.getUTCFullYear(), 4) + '-' + pad(t.getUTCMonth() + 1, 2) + '-' + pad(t.getUTCDate(), 2) + (dateOnly ? '' : ' ' + pad(t.getUTCHours(), 2) + ':' + pad(t.getUTCMinutes(), 2)), offset: (mins).toString() }); }
        } else { ok2 = false; notes.push('The cycle is not a whole number of minutes, so no dates are listed.'); }
        if (ok2) { out.dates = list; steps.push('Starting on ' + pad(start.y, 4) + '-' + pad(start.m, 2) + '-' + pad(start.d, 2) + ' (every task due), the next dates when every task is due together are ' + (list.length ? list.map(function (x) { return x.text; }).join('; ') : 'beyond the year 9999') + '.'); if (list.length) verify.push(['Each listed date is a whole number of every interval after the start (' + list.length + ' date' + (list.length === 1 ? '' : 's') + ')', true]); if (list.length < 5) notes.push('The list stops at the year 9999.'); }
      }
      app = 'Maintenance planning: the days on which every inspection, lubrication and calibration task coincides, so a shutdown can be planned once instead of repeatedly. Check against the manufacturer\u2019s intervals and the statutory inspection rules.' + (calendar ? '' : ' Operating hours and calendar days are different clocks; use one unit for a task driven by running hours.');
    }
    if (view === 'brief') steps = steps.filter(function (s, j) { return j !== 2 || sc !== 'timing'; });
    if (items.length === 1) notes.push('A single entry is its own cycle. Add a second entry to compare.');
    if (sc !== 'gears' && /[,;\n]/.test(String(opts.text)) === false && items.length > 1) notes.push('Entries with units are best separated by commas, for example 4 ms, 6 ms.');
    var verifyOk = verify.every(function (v) { return v[1] === true; });
    var summary = ['LCM Engineering Applications (Elecmetric)', 'Scenario: ' + (sc === 'timing' ? 'digital timing and cycle synchronisation' : sc === 'gears' ? 'gears and rotating parts' : 'recurring maintenance schedule'), 'Entries: ' + items.map(function (x) { return x.tok; }).join(', '), 'Result: ' + out.answer + (out.exact && out.exact !== out.answer ? ' (' + out.exact + ')' : ''), '', 'Working:'].concat(steps.map(function (s, j) { return (j + 1) + '. ' + s; })).concat(['', 'Application: ' + app, '', 'Checks: ' + (verifyOk ? 'all ' + verify.length + ' passed' : 'a check failed')]).join('\n');
    out.steps = steps; out.rows = rows; out.verify = verify; out.verifyOk = verifyOk; out.notes = notes; out.warnings = []; out.application = app; out.summary = summary; out.tokens = toks;
    return out;
  }
  var api = { calc: calc, tokens: tokens, MAXTERMS: MAXT, parseDate: parseDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LcmEng = api;
})(typeof window !== 'undefined' ? window : this);
