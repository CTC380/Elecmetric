/* Elecmetric Dice platform: page script for Mode 06 (Dice Combination: keep / drop calculator). Inlined after dice_engine.js and dice_ui_common.js.
   Exact keep/drop distributions come from tools/dice_engine.js (BigInt DP over faces); a brute-force enumeration re-checks small cases on the page. Rolls use Web Crypto. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp, L = D.LIMITS;
  var F = { nd: $('nd'), sd: $('sd'), kk: $('kk'), md: $('md'), tg: $('tg') }, rule = $('rule'), ev = $('ev'), out = $('out'), say = $('say'), rollOut = $('rollout'), cn = $('cn');
  var SKEY = 'elecmetric.dice.comb.settings.v1', DEF = { nd: '4', sd: '6', rule: 'dl', kk: '1', md: '0', ev: 'ge', tg: '15' }, hist = D.makeHistory(), src = null, last = null, rollCount = 0, tm = 0;
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  var NAMES = { kh: 'Keep highest', kl: 'Keep lowest', dh: 'Drop highest', dl: 'Drop lowest' };
  function loadS() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { } return null; }
  function saveS() { try { localStorage.setItem(SKEY, JSON.stringify({ nd: F.nd.value, sd: F.sd.value, rule: rule.value, kk: F.kk.value, md: F.md.value, ev: ev.value, tg: F.tg.value })); } catch (e) { } }
  function applyS(s) { s = s || DEF; ['nd', 'sd', 'kk', 'md', 'tg'].forEach(function (k) { F[k].value = String(s[k] == null ? DEF[k] : s[k]).slice(0, 12); }); rule.value = NAMES[s.rule] ? s.rule : DEF.rule; ev.value = /^(eq|ge|le)$/.test(s.ev) ? s.ev : DEF.ev; }
  function setErr(k, html) { var e = $(k + '-e'); e.innerHTML = html || ''; if (html) F[k].setAttribute('aria-invalid', 'true'); else F[k].removeAttribute('aria-invalid'); }
  function read() {
    var bad = null, n = D.checkDice(F.nd.value), s = D.checkSides(F.sd.value), m = D.checkModifier(F.md.value), k = D.parseIntStrict(F.kk.value), t = null, kv = 0;
    if (!n.ok) { setErr('nd', esc(n.error)); bad = bad || F.nd; } else setErr('nd', '');
    if (!s.ok) { setErr('sd', esc(s.error)); bad = bad || F.sd; } else setErr('sd', '');
    if (!m.ok) { setErr('md', esc(m.error)); bad = bad || F.md; } else setErr('md', '');
    var keepRule = rule.value === 'kh' || rule.value === 'kl', hiK = n.ok ? (keepRule ? n.value : n.value - 1) : 0;
    if (!k.ok) { setErr('kk', esc(k.error)); bad = bad || F.kk; }
    else if (n.ok && (k.value < 1 || k.value > hiK)) { setErr('kk', hiK < 1 ? 'Dropping dice needs at least 2 dice.' : (keepRule ? 'Keep from 1 to ' + hiK + ' dice (you are rolling ' + n.value + ').' : 'Drop from 1 to ' + hiK + ' dice (you are rolling ' + n.value + '; at least one must remain).')); bad = bad || F.kk; }
    else { kv = k.value; setErr('kk', ''); }
    if (String(F.tg.value).trim() === '') setErr('tg', ''); else { var tt = D.parseIntStrict(F.tg.value); if (!tt.ok) { setErr('tg', esc(tt.error)); bad = bad || F.tg; } else { t = tt.value; setErr('tg', ''); } }
    if (bad) return { ok: false, first: bad };
    var str = n.value + 'd' + s.value + rule.value + kv + (m.value ? (m.value > 0 ? '+' : '-') + Math.abs(m.value) : ''), p = D.parseNotation(str);
    if (!p.ok) { setErr('kk', esc(p.error)); return { ok: false, first: F.kk }; }
    return { ok: true, n: n.value, s: s.value, m: m.value, rule: rule.value, k: kv, kept: keepRule ? kv : n.value - kv, tg: t, ev: ev.value, p: p, str: p.canonical };
  }
  function eventCount(d, c, t) { return c.ev === 'ge' ? D.countGE(d, t) : c.ev === 'le' ? D.countLE(d, t) : D.countAt(d, t); }
  function eventText(c) { return c.ev === 'ge' ? 'a total of at least ' + c.tg : c.ev === 'le' ? 'a total of at most ' + c.tg : 'a total of exactly ' + c.tg; }
  function equiv(rl, k, n) { return rl === 'kh' ? 'keep highest ' + k : rl === 'kl' ? 'keep lowest ' + k : rl === 'dh' ? 'drop highest ' + k + ' = keep lowest ' + (n - k) : 'drop lowest ' + k + ' = keep highest ' + (n - k); }
  function brute(n, s, keepHigh, K, mod) {                       // independent check: enumerate every ordered outcome
    var total = Math.pow(s, n), cnt = {}, v = new Array(n).fill(1), i, a, sum, idx;
    for (idx = 0; idx < total; idx++) { a = v.slice().sort(function (x, y) { return keepHigh ? y - x : x - y; }); sum = mod; for (i = 0; i < K; i++) sum += a[i]; cnt[sum] = (cnt[sum] || 0) + 1; i = 0; while (i < n) { v[i]++; if (v[i] <= s) break; v[i] = 1; i++; } }
    return cnt;
  }
  function analyse(c) {
    var r = { c: c, exact: false };
    try { var base = D.keepDist(c.n, c.s, c.p.terms[0].keep), d = { min: base.min + c.m, counts: base.counts, total: base.total }; r.d = d; r.st = D.distStats(d); r.plain = D.sumDist(c.n, c.s); r.exact = true; r.fav = eventCount(d, c, c.tg == null ? 0 : c.tg); }
    catch (e) { if (!(e && e.tooLarge)) throw e; r.err = e.message; }
    return r;
  }
  function checks(r) {
    var c = r.c, d = r.d, st = r.st, rows = [], T = BigInt(c.s) ** BigInt(c.n), sum = 0n; d.counts.forEach(function (x) { sum += x; });
    rows.push([sum === T, 'The ways add up to S<sup>N</sup> = ' + esc(D.fmtBig(T, 30)) + '.']);
    
    var keepHigh = c.p.terms[0].keep.dir === 'high', kk = c.p.terms[0].keep.count, lo = kk * 1, hi = kk * c.s;
    rows.push([st.min === lo + c.m && st.max === hi + c.m, 'Range is ' + grp(lo + c.m) + ' to ' + grp(hi + c.m) + ' (' + kk + ' kept dice, each 1 to ' + grp(c.s) + ').']);
    var mono = D.keepDist(c.n, c.s, { dir: 'high', count: kk }), monoL = D.keepDist(c.n, c.s, { dir: 'low', count: kk }), a = D.distStats(mono).mean, b = D.distStats(monoL).mean;
    rows.push([a >= b - 1e-9 && st.mean >= kk - 1e-9 + c.m && st.mean <= hi + c.m + 1e-9, 'Keeping the highest ' + kk + ' averages at least as much as keeping the lowest ' + kk + ' (' + (Math.round(a * 1e4) / 1e4) + ' vs ' + (Math.round(b * 1e4) / 1e4) + ').']);
    if (c.n === kk) { var p0 = D.sumDist(c.n, c.s), same = p0.counts.length === d.counts.length && p0.counts.every(function (x, j) { return x === d.counts[j]; }); rows.push([same, 'Keeping every die gives the plain sum distribution.']); }
    if (T <= 300000n) { var bf = brute(c.n, c.s, keepHigh, kk, 0), good = true, cnt = 0; d.counts.forEach(function (x, j) { var w = bf[d.min - c.m + j] || 0; if (BigInt(w) !== x) good = false; cnt += w; }); rows.push([good && cnt === Number(T), 'Brute force: all ' + grp(Number(T)) + ' ordered outcomes were generated, sorted and tallied; every total matches.']); }
    else rows.push([true, 'Brute-force enumeration is run only for 300,000 outcomes or fewer; this case has ' + esc(D.fmtBig(T, 24)) + '.']);
    return rows;
  }
  function render(r) {
    var c = r.c, h = '', st, i;
    if (!r.exact) { out.innerHTML = '<p class="note"><b>Exact odds are not available here.</b> ' + esc(r.err) + ' You can still roll below.</p>'; say.textContent = 'Exact distribution not available for this size. You can still roll.'; $('detail').hidden = true; return; }
    st = r.st; var T = st.total, pc = c.tg == null ? null : D.fmtPct(r.fav, T, 6);
    if (pc !== null) h += '<div class="big"><span class="k">P(' + (c.ev === 'ge' ? 'total &ge; ' : c.ev === 'le' ? 'total &le; ' : 'total = ') + esc(c.tg) + ')</span><span class="v">' + esc(pc) + '</span><span class="s">' + esc(c.str) + ' gives ' + eventText(c) + ' with probability ' + esc(D.fracStr(r.fav, T)) + '.' + (c.tg < st.min || c.tg > st.max ? ' This target is outside the possible totals ' + grp(st.min) + ' to ' + grp(st.max) + '.' : '') + '</span></div>';
    else h += '<div class="big"><span class="k">Average total</span><span class="v">' + esc(String(Math.round(st.mean * 1e6) / 1e6)) + '</span><span class="s">' + esc(c.str) + '. Enter a target total to see an exact probability.</span></div>';
    var ps = D.distStats(r.plain), pm = ps.mean + c.m;
    h += U.chart(r.d, c.tg == null ? null : (c.ev === 'eq' ? c.tg : c.ev === 'ge' ? [c.tg, st.max] : [st.min, c.tg]));
    h += '<div class="tw"><table><thead><tr><th></th><th class="n">Keep/drop rule</th><th class="n">All ' + c.n + ' dice added</th></tr></thead><tbody>' +
      [['Expression', esc(c.str), esc(c.n + 'd' + c.s + (c.m ? U.signed(c.m) : ''))], ['Average total', String(Math.round(st.mean * 1e6) / 1e6), String(Math.round(pm * 1e6) / 1e6)], ['Standard deviation', String(Math.round(st.sd * 1e4) / 1e4), String(Math.round(ps.sd * 1e4) / 1e4)], ['Range', grp(st.min) + ' to ' + grp(st.max), grp(ps.min + c.m) + ' to ' + grp(ps.max + c.m)], ['Total outcomes (ordered)', esc(D.fmtBig(T, 20)), esc(D.fmtBig(T, 20))]].concat(c.tg == null ? [] : [['P(' + (c.ev === 'ge' ? '&ge;' : c.ev === 'le' ? '&le;' : '=') + ' ' + esc(c.tg) + ')', esc(pc), esc(D.fmtPct(eventCount({ min: ps.min + c.m, counts: r.plain.counts, total: r.plain.total }, c, c.tg), r.plain.total, 6))]]).map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td class="n">' + x[1] + '</td><td class="n">' + x[2] + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note">' + esc(NAMES[c.rule]) + ' ' + c.k + ' of ' + c.n + ' dice: ' + esc(equiv(c.rule, c.k, c.n)) + '. Average shift against adding every die: ' + (Math.round((st.mean - pm) * 1e4) / 1e4) + '.</p>';
    h += '<div class="btns"><button type="button" id="csv">Download distribution (.csv)</button><button type="button" id="copy">Copy summary</button></div>';
    out.innerHTML = h; last = r;
    $('csv').onclick = function () { csv(r); }; $('copy').onclick = function () { U.copyText(summary(r), cn); };
    // detail: comparison + distribution table + checks
    var cmp = '', hiK = c.n - 1, kk, rl, rows = '';
    for (kk = 1; kk <= hiK; kk++) ['kh', 'kl'].forEach(function (R) { var pp = D.parseNotation(c.n + 'd' + c.s + R + kk + (c.m ? (c.m > 0 ? '+' : '-') + Math.abs(c.m) : '')), base = D.keepDist(c.n, c.s, pp.terms[0].keep), dd = { min: base.min + c.m, counts: base.counts, total: base.total }, s2 = D.distStats(dd), cur = R === (c.rule === 'dh' ? 'kl' : c.rule === 'dl' ? 'kh' : c.rule) && kk === c.kept;
      rows += '<tr' + (cur ? ' class="cur"' : '') + '><td><code>' + esc(pp.canonical) + '</code>' + (cur ? ' <span class="pill">your rule</span>' : '') + '</td><td>' + esc(R === 'kh' ? 'keep highest ' + kk + ' = drop lowest ' + (c.n - kk) : 'keep lowest ' + kk + ' = drop highest ' + (c.n - kk)) + '</td><td class="n">' + (Math.round(s2.mean * 1e4) / 1e4) + '</td><td class="n">' + (Math.round(s2.sd * 1e3) / 1e3) + '</td>' + (c.tg == null ? '' : '<td class="n">' + esc(D.fmtPct(eventCount(dd, c, c.tg), dd.total, 5)) + '</td>') + '</tr>'; });
    rows = '<tr><td><code>' + esc(c.n + 'd' + c.s + (c.m ? U.signed(c.m) : '')) + '</code></td><td>add every die</td><td class="n">' + (Math.round(pm * 1e4) / 1e4) + '</td><td class="n">' + (Math.round(ps.sd * 1e3) / 1e3) + '</td>' + (c.tg == null ? '' : '<td class="n">' + esc(D.fmtPct(eventCount({ min: ps.min + c.m, counts: r.plain.counts, total: r.plain.total }, c, c.tg), r.plain.total, 5)) + '</td>') + '</tr>' + rows;
    cmp = '<h3>Every keep rule for ' + c.n + 'd' + c.s + ' compared</h3><div class="tw"><table><thead><tr><th>Expression</th><th>Same as</th><th class="n">Average</th><th class="n">Std dev</th>' + (c.tg == null ? '' : '<th class="n">P(' + (c.ev === 'ge' ? '&ge;' : c.ev === 'le' ? '&le;' : '=') + ' ' + esc(c.tg) + ')</th>') + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
    var dt = '';
    if (r.d.counts.length <= 60) { var cum = 0n; dt = '<h3>Distribution of ' + esc(c.str) + '</h3><div class="tw"><table><thead><tr><th>Total</th><th class="n">Ways</th><th class="n">Probability</th><th class="n">At least</th></tr></thead><tbody>' + r.d.counts.map(function (x, j) { var ge = T - cum; cum += x; return '<tr><td>' + grp(r.d.min + j) + '</td><td class="n">' + esc(D.fmtBig(x, 20)) + '</td><td class="n">' + esc(D.fmtPct(x, T, 5)) + '</td><td class="n">' + esc(D.fmtPct(ge, T, 5)) + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
    else dt = '<p class="note">There are ' + grp(r.d.counts.length) + ' possible totals, too many for a table. Download the CSV for every row.</p>';
    var ck = checks(r), allok = ck.every(function (x) { return x[0]; });
    $('dist').innerHTML = cmp + dt + '<h3>Checks</h3><ul class="vl">' + ck.map(function (x) { return '<li>' + (x[0] ? '&#10004; ' : '&#10008; ') + x[1] + '</li>'; }).join('') + '</ul><p class="note">' + (allok ? 'Every check passed.' : 'A check failed. Do not rely on this result.') + '</p>';
    $('detail').hidden = false;
    say.textContent = c.str + ': average ' + (Math.round(st.mean * 1e4) / 1e4) + (pc !== null ? ', ' + eventText(c) + ' has probability ' + pc : '') + '.';
  }
  function csv(r) {
    var c = r.c, T = r.st.total, cum = 0n, rows = ['total,ways,probability,at_least'];
    r.d.counts.forEach(function (x, j) { rows.push([r.d.min + j, x.toString(), D.fmtRatio(x, T, 12), D.fmtRatio(T - cum, T, 12)].join(',')); cum += x; });
    var text = rows.join('\n') + '\n';
    try { var u = URL.createObjectURL(new Blob([text], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = 'dice-keep-drop-' + c.str.replace(/[^a-z0-9+-]/gi, '_') + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e) { U.copyText(text, cn); }
  }
  function summary(r) { var c = r.c; return 'Elecmetric Dice keep/drop (Mode 06)\nExpression: ' + c.str + '\nAverage: ' + (Math.round(r.st.mean * 1e6) / 1e6) + '\nStandard deviation: ' + (Math.round(r.st.sd * 1e4) / 1e4) + (c.tg == null ? '' : '\nP(' + eventText(c) + '): ' + D.fmtPct(r.fav, r.st.total, 6) + ' = ' + D.fracStr(r.fav, r.st.total)); }
  function update() { var c = read(); if (!c.ok) { out.innerHTML = '<p class="err">Fix the highlighted field to see the result.</p>'; $('detail').hidden = true; last = null; return null; } var r = analyse(c); render(r); return c; }
  function sched() { saveS(); clearTimeout(tm); tm = setTimeout(update, 250); }
  function roll() {
    if (!src) return; var c = read(); if (!c.ok) { c.first.focus(); return; } saveS();
    var res = D.rollExpr(c.p, src), t = res.terms[0], vals = t.values, kept = t.kept, total = res.total, i, keptVals = [], dropVals = [];
    for (i = 0; i < vals.length; i++) (kept[i] ? keptVals : dropVals).push(vals[i]);
    rollCount++; var ks = keptVals.reduce(function (a, b) { return a + b; }, 0);
    var h = '<div class="big"><span class="k">You rolled</span><span class="v">' + grp(total) + '</span><span class="s">' + esc(c.str) + ': kept ' + esc(keptVals.join(' + ')) + ' = ' + grp(ks) + (c.m ? ' ' + U.signed(c.m) + ' = ' + grp(total) : '') + (dropVals.length ? '. Dropped ' + esc(dropVals.join(', ')) + '.' : '') + '</span></div><div class="dice" aria-label="Dice: ' + esc(vals.join(', ')) + '. Dropped dice are faded.">' + U.tiles(vals, c.s, 120, kept) + '</div>';
    if (c.n > 120) h += '<p class="note">Showing the first 120 dice. Every value is stored in history.</p>';
    rollOut.innerHTML = h; $('rollsay').textContent = 'Rolled ' + c.str + ' and got ' + total + '. Kept ' + keptVals.join(', ') + (dropVals.length ? '; dropped ' + dropVals.join(', ') : '') + '.';
    hist.push({ t: Date.now(), expr: c.str, mode: 'sum', total: total, totalText: String(total), values: vals.slice(0, 100), src: 'comb' }, 100); U.histList($('hist'));
  }
  if (!src) { rollOut.innerHTML = '<p class="err" role="alert">This browser does not provide the Web Crypto API (crypto.getRandomValues), so Elecmetric will not roll here rather than use a weaker generator.</p>'; $('roll').disabled = true; }
  $('roll').addEventListener('click', roll); $('reset').addEventListener('click', function () { applyS(DEF); update(); saveS(); rollOut.innerHTML = '<p class="empty">Press Roll to roll these dice and see which are kept.</p>'; });
  Array.prototype.forEach.call(document.querySelectorAll('[data-pre]'), function (b) { b.addEventListener('click', function () { var a = b.getAttribute('data-pre').split('|'); F.nd.value = a[0]; F.sd.value = a[1]; rule.value = a[2]; F.kk.value = a[3]; F.md.value = a[4]; ev.value = a[5]; F.tg.value = a[6]; update(); saveS(); }); });
  Object.keys(F).forEach(function (k) { F[k].addEventListener('input', sched); F[k].addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); update(); } }); }); rule.addEventListener('change', sched); ev.addEventListener('change', sched);
  applyS(loadS()); if (!read().ok) applyS(DEF); update(); U.histList($('hist'));
})();
