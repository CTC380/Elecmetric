/* Elecmetric Rounding Calculator: exact engine for Mode 03 (Rounding Methods).
   Compares all nine rounding conventions on one number (to decimal places or significant figures), names each convention in full, says which neighbour each one picks and why,
   and measures the BIAS of each convention over a list of numbers (total and mean signed error, exact). Built on the exact Mode 01 engine (tools/round_engine.js, global RND):
   x = s * N / 10^k in BigInt; every rule is RND.core. Works in Node (module.exports) and in the browser (global RMT, after round_engine.js). */
(function (root) {
  'use strict';
  var R = (typeof module !== 'undefined' && module.exports) ? require('./round_engine.js') : root.RND;
  var MINUS = '\u2212', MAX_LIST = 500, MAX_SF = 30;
  var NEAREST = { away: 1, toward0: 1, even: 1, odd: 1, posinf: 1, neginf: 1 };
  /* what other tools call each rule; only well-documented names */
  var KNOWN = {
    away: ['Round half up (as taught in school); Excel ROUND; C round(); Java RoundingMode.HALF_UP; Python Decimal ROUND_HALF_UP'],
    toward0: ['Round half down (positive numbers); Java RoundingMode.HALF_DOWN; Python Decimal ROUND_HALF_DOWN'],
    even: ['Banker\u2019s rounding; IEEE 754 default; Python round() on numbers it can store exactly; Java RoundingMode.HALF_EVEN'],
    odd: ['Half to odd (rare; used to avoid creating a false even last digit)'],
    posinf: ['Calculator.net \u201cround half up\u201d; JavaScript Math.round; Java Math.round'],
    neginf: ['Calculator.net \u201cround half down\u201d'],
    ceiling: ['Round up; Excel ROUNDUP is different (away from zero), CEILING is this rule; Java RoundingMode.CEILING'],
    floor: ['Round down; Java RoundingMode.FLOOR'],
    truncate: ['Truncate; Excel TRUNC and ROUNDDOWN; Java RoundingMode.DOWN']
  };
  function fail(m) { return { ok: false, error: m }; }
  function P10(n) { return 10n ** BigInt(n); }
  function babs(x) { return x < 0n ? -x : x; }
  function fmtScaled(v, c, trim) {
    var neg = v < 0n, str = babs(v).toString(), ip, fp = '';
    if (c > 0) { if (str.length < c + 1) str = new Array(c + 2 - str.length).join('0') + str; ip = str.slice(0, str.length - c); fp = str.slice(str.length - c); if (trim) fp = fp.replace(/0+$/, ''); } else ip = str;
    return (neg && v !== 0n ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  function amountOf(target, v) {
    if (v === undefined || v === null || String(v).trim() === '') return { ok: false, empty: true, error: 'Enter the precision.', hint: target === 'sigfig' ? 'Enter the number of significant figures, from 1 to ' + MAX_SF + ', for example 3.' : 'Enter the number of decimal places, for example 2. A negative number rounds to tens (\u22121) or hundreds (\u22122).' };
    if (target === 'sigfig') { var q = (root.RSF || (typeof module !== 'undefined' ? require('./round_sig_engine.js') : null)).parseSf(v); return q.ok ? { ok: true, amt: q.n } : q; }
    var p = R.parsePlaces(v); return p.ok ? { ok: true, amt: p.p } : p;
  }
  /* round one parsed number by one rule at the chosen precision: exact, returns value pieces */
  function one(num, target, amt, rule) {
    var s = num.s, N = num.N, k = num.k, p, zero = N === 0n;
    if (target === 'sigfig') p = zero ? amt - 1 : amt - 1 - (N.toString().length - 1 - k); else p = amt;
    var o = R.core(s, N, k, p, rule), V = o.V, pp = p;
    if (target === 'sigfig' && !zero && V.toString().length > amt) { V = V / 10n; pp = p - 1; }
    var c = Math.max(k, p, 0), Xs = BigInt(s) * N * P10(c - k), Rs = BigInt(s) * o.V * P10(c - p);
    return { V: V, p: pp, rs: V === 0n ? 1 : s, o: o, c: c, Xs: Xs, Rs: Rs, diff: Rs - Xs };
  }
  function show(r, keepZeros, group) { return R.fmtV(r.rs, r.V, r.p, keepZeros, group); }

  function solve(opts) {
    opts = opts || {};
    var num = R.parseNumber(opts.text); if (!num.ok) return num;
    var target = opts.target === 'sigfig' ? 'sigfig' : 'places', am = amountOf(target, opts.amount); if (!am.ok) return am;
    var sel = opts.rule === undefined || opts.rule === null || opts.rule === '' ? 'away' : opts.rule; if (!R.RULE[sel]) return fail('Unknown rounding rule.');
    var keepZeros = opts.keepZeros === undefined ? true : !!opts.keepZeros, group = !!opts.group;
    var amt = am.amt, s = num.s, zero = num.N === 0n, rows = [], byRes = {}, order = [];
    R.RULES.forEach(function (rr) {
      var q = one(num, target, amt, rr[0]), res = show(q, keepZeros, false);
      var dir = q.diff > 0n ? 'up' : q.diff < 0n ? 'down' : 'none';
      rows.push({ id: rr[0], name: rr[1], tieRule: rr[2], known: KNOWN[rr[0]][0], result: res, resultShown: group ? show(q, keepZeros, true) : res, signedDiff: (q.diff > 0n ? '+' : '') + fmtScaled(q.diff, q.c, true), absDiff: fmtScaled(babs(q.diff), q.c, true), direction: dir, tie: q.o.tie, exact: !!q.o.exact, current: rr[0] === sel, nearest: !!NEAREST[rr[0]], _q: q });
      if (!byRes[res]) { byRes[res] = []; order.push(res); } byRes[res].push(rr[0]);
    });
    var tieX = rows.some(function (r) { return r.tie; }), exact = rows[0].exact;
    var groups = order.map(function (res) { return { result: res, ids: byRes[res], names: byRes[res].map(function (id) { return R.RULE[id].name; }) }; });
    var distinct = order.length, nearestResults = {}; rows.forEach(function (r) { if (r.nearest) nearestResults[r.result] = 1; });
    var nearestAgree = Object.keys(nearestResults).length === 1;
    /* neighbours at this precision */
    var q0 = rows[0]._q, lo = rows.find(function (r) { return r.id === 'floor'; }), hi = rows.find(function (r) { return r.id === 'ceiling'; });
    var notes = [];
    if (zero) notes.push('The number is zero, so every rule gives zero.');
    else if (exact) notes.push('The number is already exact at this precision, so all nine rules give the same result and the difference is zero.');
    else if (tieX) notes.push('The number is exactly halfway between ' + lo.result + ' and ' + hi.result + ', a tie. Only the tie-breaking part of each rule matters here, which is why the nearest-value rules disagree.');
    else notes.push('The number is not a tie. All six nearest-value rules agree' + (nearestAgree ? ' (they do: ' + Object.keys(nearestResults)[0] + ')' : '') + '; ceiling, floor and truncate differ because they ignore which neighbour is closer.');
    /* steps */
    var steps = [];
    steps.push('Read the number exactly: ' + (s < 0 ? MINUS : '') + fmtScaled(num.N, num.k, true) + '. It is held as an exact decimal, not as a binary floating-point value.');
    steps.push('Find the two neighbours at ' + (target === 'sigfig' ? amt + ' significant figure' + (amt === 1 ? '' : 's') : R.placesText(amt)) + ': the largest multiple not above the number is ' + lo.result + ' (floor) and the smallest multiple not below it is ' + hi.result + ' (ceiling).' + (exact ? ' They are the same, because the number is already exact.' : ''));
    if (!exact) {
      var o = q0.o;
      steps.push('Compare the dropped part with half a unit: it is ' + (o.cmp === 'below' ? 'less than half' : o.cmp === 'above' ? 'more than half' : 'exactly half') + (s < 0 ? ' (looked at on the size, ignoring the sign)' : '') + '. Every nearest-value rule goes to the closer neighbour when it is not a tie' + (o.cmp === 'tie' ? '; here it is a tie, so each rule applies its own tie-break.' : '.'));
      steps.push('Ceiling always takes the upper neighbour (' + hi.result + '), floor always the lower (' + lo.result + '), and truncate takes the neighbour closer to zero (' + rows.find(function (r) { return r.id === 'truncate'; }).result + ').');
    }
    steps.push('The selected rule, \u201c' + R.RULE[sel].name + '\u201d, gives ' + rows.find(function (r) { return r.current; }).result + '.');
    /* checks */
    var verify = [], ord = function (id) { return rows.find(function (r) { return r.id === id; })._q.Rs; };
    var allIn = rows.every(function (r) { var v = r._q.Rs; return v === lo._q.Rs || v === hi._q.Rs; });
    verify.push(['Every result is one of the two neighbours (floor or ceiling) at this precision', allIn]);
    verify.push(['Floor \u2264 every result \u2264 ceiling', rows.every(function (r) { return r._q.Rs >= lo._q.Rs && r._q.Rs <= hi._q.Rs; })]);
    verify.push(['Truncate is the neighbour closer to zero', babs(ord('truncate')) === (babs(lo._q.Rs) < babs(hi._q.Rs) || lo._q.Rs === hi._q.Rs ? babs(lo._q.Rs) : babs(hi._q.Rs)) || (lo._q.Rs < 0n && hi._q.Rs > 0n)]);
    verify.push(['When the number is not a tie, all six nearest-value rules agree', tieX || nearestAgree]);
    verify.push(['Half towards +\u221e and half towards \u2212\u221e differ only on a tie', tieX || ord('posinf') === ord('neginf')]);
    verify.push(['Half to even and half to odd differ only on a tie', tieX || ord('even') === ord('odd')]);
    var mir = R.MIRROR, mok = rows.every(function (r) { var m = one({ s: -s, N: num.N, k: num.k }, target, amt, mir[r.id]); return BigInt(-s) * m.V * P10(m.c - m.p) === -(r._q.Rs) || (m.V === 0n && r._q.Rs === 0n); });
    verify.push(['Mirror check: the negative of the number under the mirrored rule gives the negative of each result', mok]);
    var verifyOk = verify.every(function (v) { return v[1]; });
    rows.forEach(function (r) { delete r._q; });
    var sel1 = rows.find(function (r) { return r.current; });
    return { ok: true, x: fmtScaled(BigInt(s) * num.N, num.k, true), target: target, amount: amt, rule: sel, rows: rows, groups: groups, distinct: distinct, tie: tieX, exact: exact, nearestAgree: nearestAgree, lower: lo.result, upper: hi.result, notes: notes, steps: steps, verify: verify, verifyOk: verifyOk, selected: sel1,
      sentence: fmtScaled(BigInt(s) * num.N, num.k, true) + ' \u2192 ' + sel1.result + '  (' + (target === 'sigfig' ? amt + ' significant figures' : R.placesText(amt).replace(/ \(.*\)$/, '')) + ', ' + R.RULE[sel].name.toLowerCase() + ')',
      summary: ['Rounding Calculator, Mode 03 (Rounding Methods)', 'Number: ' + fmtScaled(BigInt(s) * num.N, num.k, true), 'Precision: ' + (target === 'sigfig' ? amt + ' significant figures' : R.placesText(amt))].concat(rows.map(function (r) { return r.name + ': ' + r.result; })).join('\n') };
  }

  /* bias of every rule over a list of numbers */
  function batch(opts) {
    opts = opts || {};
    var raw = String(opts.list === undefined || opts.list === null ? '' : opts.list).split(/[\s;]+/).filter(function (t) { return t !== ''; });
    if (!raw.length) return { ok: false, empty: true, error: 'Enter a list of numbers.', hint: 'Enter several numbers separated by spaces, new lines or semicolons, for example 2.5 3.5 4.5 5.5.' };
    if (raw.length > MAX_LIST) return fail('A list can have at most ' + MAX_LIST + ' numbers. This one has ' + raw.length + '.');
    var target = opts.target === 'sigfig' ? 'sigfig' : 'places', am = amountOf(target, opts.amount); if (!am.ok) return am;
    var nums = [], i;
    for (i = 0; i < raw.length; i++) { var pn = R.parseNumber(raw[i]); if (!pn.ok) return fail('Item ' + (i + 1) + ', \u201c' + raw[i].slice(0, 20) + '\u201d: ' + pn.error); nums.push(pn); }
    var cmax = 0, per = {}, ties = 0, tot0 = 0n;
    R.RULES.forEach(function (rr) { per[rr[0]] = { signed: 0n, abs: 0n, up: 0, down: 0, same: 0, c: 0 }; });
    var rowsData = nums.map(function (n) { var m = {}; R.RULES.forEach(function (rr) { m[rr[0]] = one(n, target, am.amt, rr[0]); if (m[rr[0]].c > cmax) cmax = m[rr[0]].c; }); return m; });
    rowsData.forEach(function (m) { if (m.away.o.tie) ties++; });
    var out = R.RULES.map(function (rr) {
      var id = rr[0], sg = 0n, ab = 0n, up = 0, dn = 0, sm = 0;
      rowsData.forEach(function (m) { var q = m[id], d = q.diff * P10(cmax - q.c); sg += d; ab += babs(d); if (q.diff > 0n) up++; else if (q.diff < 0n) dn++; else sm++; });
      var cnt = BigInt(nums.length), mean = sg * 100000000n / cnt, meanAbs = ab * 100000000n / cnt;
      return { id: id, name: rr[1], total: (sg > 0n ? '+' : '') + fmtScaled(sg, cmax, true), mean: (mean > 0n ? '+' : '') + fmtScaled(mean, cmax + 8, true), totalAbs: fmtScaled(ab, cmax, true), meanAbs: fmtScaled(meanAbs, cmax + 8, true), up: up, down: dn, unchanged: sm, biased: sg !== 0n, _sg: sg, current: id === (opts.rule || 'away') };
    });
    var exactSum = 0n; nums.forEach(function (n) { exactSum += BigInt(n.s) * n.N * P10(cmax - n.k); });
    var sumsTxt = fmtScaled(exactSum, cmax, true);
    var best = out.slice().sort(function (a, b) { var x = a._sg < 0n ? -a._sg : a._sg, y = b._sg < 0n ? -b._sg : b._sg; return x < y ? -1 : x > y ? 1 : 0; });
    var minAbs = babs(best[0]._sg), lowest = out.filter(function (r) { return babs(r._sg) === minAbs; }).map(function (r) { return r.name; });
    var verify = [['The signed errors add up: total error of a rule = sum of its rounded values \u2212 the exact sum', rowsData.length > 0 && R.RULES.every(function (rr) { var s2 = 0n; rowsData.forEach(function (m) { s2 += m[rr[0]].Rs * P10(cmax - m[rr[0]].c); }); return s2 - exactSum === out.find(function (r) { return r.id === rr[0]; })._sg; })],
      ['Ceiling never has a negative total error and floor never a positive one', out.find(function (r) { return r.id === 'ceiling'; })._sg >= 0n && out.find(function (r) { return r.id === 'floor'; })._sg <= 0n],
      ['For every rule, values rounded up + rounded down + unchanged = the number of values in the list', out.every(function (r) { return r.up + r.down + r.unchanged === nums.length; })]];
    var res = { ok: true, count: nums.length, ties: ties, exactSum: sumsTxt, rows: out.map(function (r) { var c = Object.assign({}, r); delete c._sg; return c; }), lowest: lowest, verify: verify, verifyOk: verify.every(function (v) { return v[1]; }), target: target, amount: am.amt };
    res.summary = ['Rounding Calculator, Mode 03: bias of each rounding rule', 'Numbers: ' + nums.length + ', exact sum ' + sumsTxt].concat(res.rows.map(function (r) { return r.name + ': total error ' + r.total + ', mean error ' + r.mean; })).join('\n');
    return res;
  }
  var api = { solve: solve, batch: batch, KNOWN: KNOWN, MAX_LIST: MAX_LIST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RMT = api;
})(typeof window !== 'undefined' ? window : this);
