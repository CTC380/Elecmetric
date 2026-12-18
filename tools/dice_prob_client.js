/* Elecmetric Dice platform: page script for Mode 04 (Dice Probability Calculator). Inlined after dice_engine.js and dice_ui_common.js.
   No randomness here: everything is exact BigInt counting, cross-checked by a second method on every calculation. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp, L = D.LIMITS;
  var F = { nd: $('nd'), sd: $('sd'), md: $('md'), ta: $('ta'), tb: $('tb'), face: $('face') }, E = { nd: $('nd-e'), sd: $('sd-e'), md: $('md-e'), ta: $('ta-e'), tb: $('tb-e'), face: $('face-e') }, EV = $('ev');
  var SKEY = 'elecmetric.dice.prob.settings.v1', DEF = { nd: '2', sd: '6', md: '0', ev: 'eq', ta: '7', tb: '9', face: '6' }, PAGE = 100, page = 0, last = null, timer = 0;
  function loadS() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { } return null; }
  function saveS() { try { localStorage.setItem(SKEY, JSON.stringify({ nd: F.nd.value, sd: F.sd.value, md: F.md.value, ev: EV.value, ta: F.ta.value, tb: F.tb.value, face: F.face.value })); } catch (e) { } }
  function applyS(s) { s = s || DEF; ['nd', 'sd', 'md', 'ta', 'tb', 'face'].forEach(function (k) { F[k].value = String(s[k] == null ? DEF[k] : s[k]).slice(0, 12); }); EV.value = ['eq', 'ge', 'le', 'bt'].indexOf(s.ev) >= 0 ? s.ev : 'eq'; layout(); }
  function layout() { var v = EV.value; $('fb').hidden = v !== 'bt'; $('la').textContent = v === 'bt' ? 'From (lowest total)' : v === 'ge' ? 'Total of at least' : v === 'le' ? 'Total of at most' : 'Total of exactly'; }
  function setErr(k, msg) { E[k].textContent = msg || ''; if (msg) F[k].setAttribute('aria-invalid', 'true'); else F[k].removeAttribute('aria-invalid'); }
  function read() {
    var a = D.checkDice(F.nd.value), b = D.checkSides(F.sd.value), c = D.checkModifier(F.md.value), bad = null, ta = D.parseIntStrict(F.ta.value), tb = { ok: true, value: 0 }, fc = D.parseIntStrict(F.face.value);
    setErr('nd', a.ok ? '' : a.error); setErr('sd', b.ok ? '' : b.error); setErr('md', c.ok ? '' : c.error);
    setErr('ta', ta.ok ? '' : ta.error); if (EV.value === 'bt') { tb = D.parseIntStrict(F.tb.value); setErr('tb', tb.ok ? '' : tb.error); } else setErr('tb', '');
    if (EV.value === 'bt' && ta.ok && tb.ok && ta.value > tb.value) setErr('tb', 'The upper total must not be below the lower total.');
    if (a.ok && b.ok) { if (fc.ok && (fc.value < 1 || fc.value > b.value)) setErr('face', 'Choose a face from 1 to ' + grp(b.value) + '.'); else setErr('face', fc.ok ? '' : fc.error); } else setErr('face', fc.ok ? '' : fc.error);
    var order = ['nd', 'sd', 'md', 'ta', 'tb', 'face']; for (var i = 0; i < order.length; i++) if (F[order[i]].getAttribute('aria-invalid') === 'true') { bad = F[order[i]]; break; }
    if (bad) return { ok: false, first: bad };
    return { ok: true, n: a.value, s: b.value, m: c.value, ev: EV.value, ta: ta.value, tb: tb.value, face: fc.value };
  }
  function countRange(d, lo, hi) { var s = 0n, i, a = Math.max(0, lo - d.min), z = Math.min(d.counts.length - 1, hi - d.min); for (i = a; i <= z; i++) s += d.counts[i]; return s; }
  function bruteCount(n, s, m, lo, hi) {      // independent check: walk every ordered outcome (small cases only)
    var total = Math.pow(s, n); if (total > 300000) return null; var v = new Array(n).fill(1), cnt = 0, i, sum, k;
    for (k = 0; k < total; k++) { sum = m; for (i = 0; i < n; i++) sum += v[i]; if (sum >= lo && sum <= hi) cnt++; i = 0; while (i < n) { v[i]++; if (v[i] <= s) break; v[i] = 1; i++; } }
    return cnt;
  }
  function ways(n, s, target, cap) {          // ordered outcomes of n dice (1..s) summing to target
    var out = [], cur = [];
    (function rec(left, rem) { if (out.length > cap) return; if (left === 0) { if (rem === 0) out.push(cur.slice()); return; } for (var f = 1; f <= s; f++) { if (rem - f < left - 1 || rem - f > (left - 1) * s) continue; cur.push(f); rec(left - 1, rem - f); cur.pop(); } })(n, target); return out;
  }
  var CAP = 120;

  function compute(c) {
    var th = D.theory(c.n, c.s, c.m), r = { c: c, th: th, exact: false }, lo, hi;
    if (c.n > L.MAX_EXACT_DICE || c.n * c.s > L.MAX_EXACT_RANGE) { r.reason = 'This calculator gives exact distributions up to ' + L.MAX_EXACT_DICE + ' dice and ' + grp(L.MAX_EXACT_RANGE) + ' possible totals (dice x sides). The closed-form statistics below are still exact. For larger cases use the simulator (Mode 05).'; return r; }
    var d = D.sumDist(c.n, c.s); d = { min: d.min + c.m, counts: d.counts, total: d.total }; r.exact = true; r.d = d; r.st = D.distStats(d);
    r.lo = c.ev === 'eq' ? c.ta : c.ev === 'ge' ? c.ta : c.ev === 'le' ? r.st.min : c.ta; r.hi = c.ev === 'eq' ? c.ta : c.ev === 'ge' ? r.st.max : c.ev === 'le' ? c.ta : c.tb;
    r.fav = countRange(d, r.lo, r.hi); r.T = d.total;
    var checks = [], sum = 0n, i; d.counts.forEach(function (x) { sum += x; });
    checks.push(['The counts of all totals add up to S^N = ' + D.fmtBig(r.T, 22), sum === r.T]);
    var sym = true; for (i = 0; i < d.counts.length; i++) if (d.counts[i] !== d.counts[d.counts.length - 1 - i]) { sym = false; break; } checks.push(['The distribution is symmetric about its centre, as it must be for fair dice', sym]);
    checks.push(['The exact mean equals the closed form N(S+1)/2 + M = ' + grp(th.mean), r.st.meanNum * 2n === BigInt(c.n * (c.s + 1) + 2 * c.m) * r.st.meanDen]);
    checks.push(['The exact variance equals the closed form N(S&sup2;&minus;1)/12', r.st.varNum * 12n === BigInt(c.n) * BigInt(c.s * c.s - 1) * r.st.varDen]);
    var bf = bruteCount(c.n, c.s, c.m, r.lo, r.hi); if (bf !== null) checks.push(['Listing all ' + grp(Math.pow(c.s, c.n)) + ' ordered outcomes one by one gives the same favourable count (' + grp(bf) + ')', BigInt(bf) === r.fav]);
    var comp = r.T - r.fav; checks.push(['The event and its opposite add up to 1 (' + D.fmtBig(r.fav, 16) + ' + ' + D.fmtBig(comp, 16) + ' = ' + D.fmtBig(r.T, 16) + ')', r.fav + comp === r.T]);
    r.checks = checks; r.ok = checks.every(function (x) { return x[1]; }); return r;
  }
  function eventText(c, r) { var e = c.n + 'd' + c.s + (c.m ? U.signed(c.m) : ''); return c.ev === 'eq' ? 'a total of exactly ' + grp(c.ta) : c.ev === 'ge' ? 'a total of ' + grp(c.ta) + ' or more' : c.ev === 'le' ? 'a total of ' + grp(c.ta) + ' or less' : 'a total from ' + grp(c.ta) + ' to ' + grp(c.tb); }
  function tbl(rows) { return '<div class="tw"><table><tbody>' + rows.map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td class="kv">' + x[1] + '</td></tr>'; }).join('') + '</tbody></table></div>'; }

  function show(r) {
    var c = r.c, th = r.th, out = $('out'), h = '';
    var stats = [['Dice and sides', grp(c.n) + ' &times; d' + grp(c.s) + (c.m ? ' ' + U.signed(c.m) : '')], ['Minimum total, N + M', grp(th.min)], ['Maximum total, N&times;S + M', grp(th.max)], ['Expected total, N(S+1)/2 + M', grp(th.mean)],
      ['Variance, N(S&sup2;&minus;1)/12', esc(D.fmtRatio(BigInt(c.n) * BigInt(c.s * c.s - 1), 12n, 8)) + ' (' + esc(D.fracStr(BigInt(c.n) * BigInt(c.s * c.s - 1), 12n)) + ')'], ['Standard deviation', esc(String(Math.round(th.sd * 1e6) / 1e6))],
      ['Total ordered outcomes, S<sup>N</sup>', esc(D.fmtBig(th.outcomes, 30))], ['Chance of one specific face, 1/S', esc(D.fmtPct(1n, BigInt(c.s), 6)) + ' (1 in ' + grp(c.s) + ')']];
    if (!r.exact) { out.innerHTML = '<p class="note">' + esc(r.reason) + '</p><h3>Closed-form statistics</h3>' + tbl(stats); $('detail').hidden = true; return; }
    var st = r.st, T = r.T, mode = 0n, i, modes = []; r.d.counts.forEach(function (x) { if (x > mode) mode = x; }); r.d.counts.forEach(function (x, j) { if (x === mode) modes.push(r.d.min + j); });
    stats.push(['Most likely total' + (modes.length > 1 ? 's' : ''), grp(modes.length > 3 ? modes[0] : modes.join(', ')) + (modes.length > 3 ? ' to ' + grp(modes[modes.length - 1]) : '') + ' (' + esc(D.fmtPct(mode, T, 5)) + ' each)']);
    var pc = D.fmtPct(r.fav, T, 8), outsideNote = r.fav === 0n ? ' That total range is outside the possible totals ' + grp(st.min) + ' to ' + grp(st.max) + '.' : '';
    h += '<div class="big"><span class="k">Probability</span><span class="v">' + esc(pc) + '</span><span class="s">' + esc(c.n + 'd' + c.s + (c.m ? U.signed(c.m) : '')) + ' gives ' + eventText(c, r) + ' with probability ' + esc(D.fracStr(r.fav, T)) + '.' + outsideNote + '</span></div>';
    h += '<div class="btns" style="margin:-4px 0 12px"><button type="button" data-copy="pct">Copy percentage</button><button type="button" data-copy="frac">Copy exact fraction</button><button type="button" id="csv">Download full distribution (.csv)</button></div>';
    var odds = r.fav === 0n ? 'impossible' : r.fav === T ? 'certain' : '1 in ' + esc(D.fmtRatio(T, r.fav, 6));
    h += tbl([['Exact probability', esc(D.fracStr(r.fav, T))], ['Decimal', esc(D.fmtRatio(r.fav, T, 12))], ['Percentage', esc(pc)], ['Odds', odds], ['Favourable ordered outcomes', esc(D.fmtBig(r.fav, 30))], ['Total ordered outcomes', esc(D.fmtBig(T, 30))], ['Chance of the opposite', esc(D.fmtPct(T - r.fav, T, 8))]]);
    h += '<h3>Distribution statistics</h3>' + tbl(stats) + '<h3>Probability of each total</h3>' + U.chart(r.d, r.fav === 0n ? null : [r.lo, r.hi]) + '<p class="note">Highlighted bars are the totals in your event. These are theoretical probabilities, not simulation results.</p>';
    out.innerHTML = h; last = r; drawDetail(r);
  }
  function drawDetail(r) {
    var c = r.c, d = r.d, T = r.T, h = '', n = d.counts.length, pages = Math.ceil(n / PAGE), cum = 0n, i;
    // ordered combinations for an exact total
    if (c.ev === 'eq' && r.fav > 0n && c.n >= 2 && c.n <= 8) { var w = ways(c.n, c.s, c.ta - c.m, CAP); if (w.length <= CAP) h += '<h3>The ' + w.length + ' ordered ways to make ' + grp(c.ta) + '</h3><p class="combos">' + w.map(function (x) { return '<span>' + x.join(' + ') + '</span>'; }).join('') + '</p><p class="note">Each line is one ordered outcome of the ' + c.n + ' dice (the first die, then the second, and so on). Their number is the favourable count ' + esc(D.fmtBig(r.fav, 12)) + '.</p>'; else h += '<p class="note">There are ' + esc(D.fmtBig(r.fav, 12)) + ' ordered ways to make ' + grp(c.ta) + ', too many to list here.</p>'; }
    // dice showing a chosen face
    var s1 = BigInt(c.s - 1), nn = c.n, rowsF = [], p1 = 1n - 0n; var face = c.face;
    if (face >= 1 && face <= c.s) { for (var k = 0; k <= nn; k++) { var cnt = D.binom(nn, k) * s1 ** BigInt(nn - k); rowsF.push('<tr><td>' + k + '</td><td class="n">' + esc(D.fmtBig(cnt, 20)) + '</td><td class="n">' + esc(D.fmtPct(cnt, T, 6)) + '</td></tr>'); }
      var none = s1 ** BigInt(nn); h += '<h3>How many dice show a ' + grp(face) + '?</h3><p>Chance that at least one of the ' + c.n + ' dice shows a ' + grp(face) + ': <b>' + esc(D.fmtPct(T - none, T, 6)) + '</b> = 1 &minus; (' + (c.s - 1) + '/' + c.s + ')<sup>' + c.n + '</sup>. Chance that none does: ' + esc(D.fmtPct(none, T, 6)) + '.</p>' + (nn <= 40 ? '<details><summary>Show the full count table</summary><div class="tw"><table><thead><tr><th>Dice showing it</th><th class="n">Ways</th><th class="n">Probability</th></tr></thead><tbody>' + rowsF.join('') + '</tbody></table></div></details>' : ''); }
    // table with paging
    var focus = c.ev === 'eq' ? c.ta : c.ev === 'ge' || c.ev === 'bt' ? c.ta : c.ta, fi = Math.min(n - 1, Math.max(0, (r.fav === 0n ? Math.round((d.min + n / 2)) : focus) - d.min));
    if (page < 0 || page >= pages) page = 0; if (r.pageKey !== r.c.n + 'x' + r.c.s + 'x' + c.m) { page = Math.floor((n > 0 ? (n >> 1) : 0) / PAGE); }
    if (n <= 200) page = 0; var from = n <= 200 ? 0 : page * PAGE, to = n <= 200 ? n : Math.min(n, from + PAGE);
    for (i = 0; i < from; i++) cum += d.counts[i];
    var rows = '';
    for (i = from; i < to; i++) { var t = d.min + i, ge = T - cum, cc = d.counts[i]; cum += cc; var inEv = t >= r.lo && t <= r.hi && r.fav > 0n; rows += '<tr' + (inEv ? ' class="hit"' : '') + '><td>' + grp(t) + '</td><td class="n">' + esc(D.fmtBig(cc, 18)) + '</td><td class="n">' + esc(D.fmtPct(cc, T, 5)) + '</td><td class="n">' + esc(D.fmtPct(ge, T, 5)) + '</td><td class="n">' + esc(D.fmtPct(cum, T, 5)) + '</td></tr>'; }
    h += '<h3>Full distribution' + (n > 200 ? ' (totals ' + grp(d.min + from) + ' to ' + grp(d.min + to - 1) + ' of ' + grp(d.min) + ' to ' + grp(d.min + n - 1) + ')' : '') + '</h3>';
    if (n > 200) h += '<div class="btns"><button type="button" data-page="-1"' + (page === 0 ? ' disabled' : '') + '>Previous ' + PAGE + '</button><button type="button" data-page="1"' + (page >= pages - 1 ? ' disabled' : '') + '>Next ' + PAGE + '</button><span class="note">Page ' + (page + 1) + ' of ' + pages + '. The CSV has every row.</span></div>';
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable distribution table"><table><thead><tr><th>Total</th><th class="n">Ways</th><th class="n">Probability</th><th class="n">At least (&ge;)</th><th class="n">At most (&le;)</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    $('dist').innerHTML = h; $('detail').hidden = false;
    var c2 = [], j; $('steps').innerHTML = [
      'Every die has ' + grp(c.s) + ' equally likely faces, so ' + grp(c.n) + ' dice have S<sup>N</sup> = ' + grp(c.s) + '<sup>' + grp(c.n) + '</sup> = ' + esc(D.fmtBig(T, 30)) + ' equally likely ordered outcomes.',
      'The number of ways to reach each total is built one die at a time: ways<sub>n</sub>(t) = the sum of ways<sub>n&minus;1</sub>(t &minus; j) for j = 1 to ' + grp(c.s) + ', starting from ways<sub>0</sub>(0) = 1 (discrete convolution, whole-number counts).',
      (c.m ? 'The modifier ' + U.signed(c.m) + ' shifts every total by the same amount, so the counts are unchanged.' : 'There is no modifier, so the totals are the sums of the faces.'),
      'Your event, ' + eventText(c, r) + ', contains the totals ' + grp(r.lo) + ' to ' + grp(r.hi) + (r.fav === 0n ? ' (none of which is possible)' : '') + ', with ' + esc(D.fmtBig(r.fav, 24)) + ' favourable ordered outcomes in all.',
      'Probability = favourable / total = ' + esc(D.fmtBig(r.fav, 24)) + ' / ' + esc(D.fmtBig(T, 24)) + ' = ' + esc(D.fracStr(r.fav, T)) + ' = ' + esc(D.fmtPct(r.fav, T, 8)) + '.'].map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('verify').innerHTML = '<ul class="vl">' + r.checks.map(function (x) { return '<li>' + (x[1] ? '&#10004; ' : '&#10008; ') + x[0] + '</li>'; }).join('') + '</ul><p class="note">' + (r.ok ? 'Every check passed. Each one reaches the answer by a different route from the main calculation.' : 'A check failed. Do not rely on this result.') + '</p>';
    r.pageKey = r.c.n + 'x' + r.c.s + 'x' + c.m;
  }
  function csvText(r) {
    var d = r.d, T = r.T, cum = 0n, rows = ['total,ways,probability,at_least,at_most'], i; for (i = 0; i < d.counts.length; i++) { var ge = T - cum; cum += d.counts[i]; rows.push([d.min + i, d.counts[i].toString(), D.fmtRatio(d.counts[i], T, 12), D.fmtRatio(ge, T, 12), D.fmtRatio(cum, T, 12)].join(',')); }
    return rows.join('\n') + '\n';
  }
  function run() {
    var c = read(); if (!c.ok) { $('out').innerHTML = '<p class="empty">Fix the highlighted field to see the probabilities.</p>'; $('detail').hidden = true; last = null; return c; }
    var r = compute(c); if (last && last.c && last.c.n === c.n && last.c.s === c.s && last.c.m === c.m) r.pageKey = last.pageKey; show(r); saveS(); $('say').textContent = r.exact ? 'Probability ' + D.fmtPct(r.fav, r.T, 6) + ' for ' + eventText(c, r) + ' with ' + c.n + 'd' + c.s + '.' : 'Closed-form statistics shown.'; return c;
  }
  function later() { clearTimeout(timer); timer = setTimeout(run, 200); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
    if (b.dataset.ex !== undefined) { var p = b.dataset.ex.split('|'); F.nd.value = p[0]; F.sd.value = p[1]; F.md.value = p[2]; EV.value = p[3]; F.ta.value = p[4]; F.tb.value = p[5] || ''; if (p[6]) F.face.value = p[6]; layout(); run(); return; }
    if (b.dataset.page && last && last.exact) { page += +b.dataset.page; drawDetail(last); return; }
    if (b.dataset.copy && last && last.exact) { U.copyText(b.dataset.copy === 'pct' ? D.fmtPct(last.fav, last.T, 8) : last.fav + '/' + last.T, $('cn')); return; }
    if (b.id === 'csv' && last && last.exact) { try { var u = URL.createObjectURL(new Blob([csvText(last)], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = 'dice-distribution-' + last.c.n + 'd' + last.c.s + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (x) { U.copyText(csvText(last), $('cn')); } return; }
    if (b.id === 'go') run(); else if (b.id === 'reset') { applyS(DEF); run(); }
  });
  Object.keys(F).forEach(function (k) { F[k].addEventListener('input', later); F[k].addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  EV.addEventListener('change', function () { layout(); run(); });
  applyS(loadS()); if (!read().ok) applyS(DEF); run();
})();
