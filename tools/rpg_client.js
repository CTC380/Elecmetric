/* Elecmetric Dice platform: page script for Mode 03 (RPG Dice Calculator / dice notation). Inlined after dice_engine.js and dice_ui_common.js.
   Order on every roll: parse and validate -> generate (Web Crypto, rejection sampling) -> store and announce -> only then draw. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp;
  var ex = $('ex'), exE = $('ex-e'), dcIn = $('dc'), dcE = $('dc-e'), repIn = $('reps'), repE = $('reps-e'), out = $('out'), say = $('say');
  var SKEY = 'elecmetric.dice.rpg.settings.v1', DEF = { ex: '1d20+5', dc: '', reps: '1', adv: 'none' }, hist = D.makeHistory(), rolls = 0, last = null, src = null, thTimer = 0, cache = { key: '', d: null, err: null };
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  function advMode() { return $('a-adv').checked ? 'adv' : $('a-dis').checked ? 'dis' : 'none'; }
  function loadS() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { } return null; }
  function saveS() { try { localStorage.setItem(SKEY, JSON.stringify({ ex: ex.value, dc: dcIn.value, reps: repIn.value, adv: advMode() })); } catch (e) { } }
  function applyS(s) { s = s || DEF; ex.value = String(s.ex == null ? DEF.ex : s.ex).slice(0, 200); dcIn.value = String(s.dc == null ? '' : s.dc).slice(0, 12); repIn.value = String(s.reps == null ? '1' : s.reps).slice(0, 4); $(s.adv === 'adv' ? 'a-adv' : s.adv === 'dis' ? 'a-dis' : 'a-none').checked = true; }
  function setErr(el, inp, html) { el.innerHTML = html || ''; if (html) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  function caret(p, msg) {
    var s = ex.value.replace(/\s+/g, '').toLowerCase(), h = esc(msg);
    if (p.pos >= 0 && s.length <= 80) h += '<br><code class="caret">' + esc(s) + '<br>' + ' '.repeat(Math.min(p.pos, s.length)).replace(/ /g, '&nbsp;') + '^</code>';
    return h;
  }
  /* -> {ok, p (as typed), e (effective, with advantage applied), dc} or {ok:false, first} */
  function read() {
    var p = D.parseNotation(ex.value), bad = null, e = null, dc = null, reps = 1;
    if (!p.ok) { setErr(exE, ex, caret(p, p.error)); bad = ex; } else {
      var m = advMode(); e = p;
      if (m !== 'none') { e = D.withAdvantage(p, m); if (!e.ok) { setErr(exE, ex, esc(e.error)); bad = ex; } else setErr(exE, ex, ''); } else setErr(exE, ex, '');
    }
    if (String(dcIn.value).trim() === '') setErr(dcE, dcIn, ''); else { var d = D.parseIntStrict(dcIn.value); if (!d.ok) { setErr(dcE, dcIn, esc(d.error)); if (!bad) bad = dcIn; } else { dc = d.value; setErr(dcE, dcIn, ''); } }
    var r = D.parseIntStrict(repIn.value);
    if (!r.ok || r.value < 1 || r.value > 20) { setErr(repE, repIn, r.ok ? 'Roll between 1 and 20 times.' : esc(r.error)); if (!bad) bad = repIn; } else { reps = r.value; setErr(repE, repIn, ''); }
    if (bad) return { ok: false, first: bad };
    return { ok: true, p: p, e: e, dc: dc, reps: reps };
  }
  function distFor(e) {
    if (cache.key === e.canonical) return cache; var d = null, err = null;
    try { d = D.exprDist(e); } catch (x) { if (x && x.tooLarge) err = x.message; else throw x; }
    cache = { key: e.canonical, d: d, err: err }; return cache;
  }
  function theoryHtml(c, total) {
    var dc = distFor(c.e), ex2 = '', rows = [];
    if (!dc.d) return '<h3>Probability</h3><p class="note">' + esc(dc.err) + ' Rolling still works; use the simulator (Mode 05) to explore very large expressions.</p>';
    var d = dc.d, T = d.total, st = D.distStats(d);
    rows.push(['Minimum / maximum', grp(st.min) + ' / ' + grp(st.max)]); rows.push(['Average (expected value)', esc(D.fmtRatio(st.meanNum < 0n ? -st.meanNum : st.meanNum, st.meanDen, 8)).replace(/^/, st.meanNum < 0n ? '-' : '')]);
    rows.push(['Standard deviation', esc(String(Math.round(st.sd * 1e6) / 1e6))]); rows.push(['Total ordered outcomes', esc(D.fmtBig(T, 26))]);
    if (c.dc != null) { var ge = D.countGE(d, c.dc), le = D.countLE(d, c.dc), eq = D.countAt(d, c.dc);
      rows.push(['<b>Chance of ' + grp(c.dc) + ' or more (meets the DC)</b>', '<b>' + esc(D.fmtPct(ge, T, 6)) + '</b> (' + esc(D.fracStr(ge, T)) + ')']); rows.push(['Chance of exactly ' + grp(c.dc), esc(D.fmtPct(eq, T, 6))]); rows.push(['Chance of ' + grp(c.dc) + ' or less', esc(D.fmtPct(le, T, 6))]); }
    if (total != null) { var g2 = D.countGE(d, total); rows.push(['Your total ' + grp(total) + ': chance of exactly it', esc(D.fmtPct(D.countAt(d, total), T, 6))]); rows.push(['Your total ' + grp(total) + ': chance of it or more', esc(D.fmtPct(g2, T, 6))]); }
    ex2 = '<h3>Exact probability of each total</h3>' + U.chart(d, total != null ? total : null);
    if (d.counts.length <= 60) ex2 += '<details><summary>Show the probability table</summary><div class="tw"><table><thead><tr><th>Total</th><th class="n">Ways</th><th class="n">Probability</th><th class="n">At least</th></tr></thead><tbody>' + d.counts.map(function (cc, i) { var t = d.min + i; return '<tr' + (total === t || c.dc === t ? ' class="hit"' : '') + '><td>' + grp(t) + '</td><td class="n">' + esc(D.fmtBig(cc, 18)) + '</td><td class="n">' + esc(D.fmtPct(cc, T, 5)) + '</td><td class="n">' + esc(D.fmtPct(D.countGE(d, t), T, 5)) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
    ex2 += '<p class="note">Theoretical probabilities by exact discrete convolution, not a simulation. Keep/drop groups use an exact count of every ordered outcome.</p>';
    return '<h3>Probability of this expression</h3><div class="tw"><table><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td class="kv">' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>' + ex2;
  }
  function interpretHtml(c) {
    var lines = D.describe(c.e), h = '<ol class="steps">' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ol>';
    var note = advMode() === 'adv' ? ' Advantage: the first die is rolled twice and the higher result is kept.' : advMode() === 'dis' ? ' Disadvantage: the first die is rolled twice and the lower result is kept.' : '';
    return '<p>Read as <code>' + esc(c.e.canonical) + '</code>.' + esc(note) + '</p>' + h;
  }
  function draw(c, total) { $('interp').innerHTML = interpretHtml(c); $('theory').innerHTML = theoryHtml(c, total); }
  function live() { clearTimeout(thTimer); thTimer = setTimeout(function () { var c = read(); if (c.ok) draw(c, last && last.canon === c.e.canonical && last.reps === 1 ? last.rolls[0].total : null); else { $('interp').innerHTML = '<p class="empty">Fix the highlighted field to see the interpretation.</p>'; $('theory').innerHTML = ''; } }, 200); }

  function termHtml(t) {
    if (t.kind === 'const') return '<div class="trm"><span class="tl">' + (t.sign < 0 ? '&minus; ' : '+ ') + grp(t.value) + '</span><span class="sub">constant</span></div>';
    var tl = '', i, n = Math.min(t.values.length, 60);
    for (i = 0; i < n; i++) { var cls = 'die' + (t.kept[i] ? '' : ' drop') + (t.s === 20 && t.kept[i] && t.sign > 0 && t.values[i] === 20 ? ' crit' : '') + (t.s === 20 && t.kept[i] && t.sign > 0 && t.values[i] === 1 ? ' fum' : ''); tl += '<span class="' + cls + '">' + U.dieSvg(t.values[i], t.s) + '</span>'; }
    if (t.values.length > n) tl += '<span class="more">+ ' + (t.values.length - n) + ' more dice</span>';
    var keptV = t.values.filter(function (_, j) { return t.kept[j]; }), dropV = t.values.filter(function (_, j) { return !t.kept[j]; });
    return '<div class="trm"><span class="tl">' + (t.sign < 0 ? '&minus; ' : '') + esc(t.text) + '</span><div class="dice" aria-hidden="true">' + tl + '</div><span class="sub">' + (dropV.length ? 'kept ' + esc(keptV.join(' + ')) + '; dropped ' + esc(dropV.join(', ')) + '; ' : '') + 'subtotal ' + grp(Math.abs(t.subtotal)) + (t.sign < 0 ? ' (subtracted)' : '') + '</span></div>';
  }
  function rollHtml(r, i, many, dc) {
    var tag = ''; if (dc != null) tag = r.total >= dc ? ' <span class="ok">meets DC ' + grp(dc) + '</span>' : ' <span class="no">below DC ' + grp(dc) + '</span>';
    var nat = ''; r.terms.forEach(function (t) { if (t.kind === 'dice' && t.s === 20 && t.sign > 0) t.values.forEach(function (v, j) { if (t.kept[j] && v === 20) nat = ' <span class="ok">natural 20</span>'; else if (t.kept[j] && v === 1 && !nat) nat = ' <span class="no">natural 1</span>'; }); });
    return '<div class="grp"><h3>' + (many ? 'Roll ' + (i + 1) + ': ' : 'Total: ') + grp(r.total) + tag + nat + '</h3>' + r.terms.map(termHtml).join('') + '</div>';
  }
  function sayText(rs, c) {
    return 'Rolled ' + c.e.canonical + (rs.length > 1 ? ' ' + rs.length + ' times' : '') + '. ' + rs.map(function (r, i) { return (rs.length > 1 ? 'Roll ' + (i + 1) + ': ' : '') + r.terms.filter(function (t) { return t.kind === 'dice'; }).map(function (t) { return t.text + ' gave ' + t.values.join(', ') + (t.keep ? ' (kept ' + t.values.filter(function (_, j) { return t.kept[j]; }).join(', ') + ')' : ''); }).join('; ') + '. Total ' + r.total + '.'; }).join(' ');
  }
  function doRoll() {
    if (!src) return; var c = read(); if (!c.ok) { c.first.focus(); return; }
    var rs = [], i; for (i = 0; i < c.reps; i++) rs.push(D.rollExpr(c.e, src));                    // generated before anything is drawn
    var tot = rs.map(function (r) { return r.total; });
    last = { canon: c.e.canonical, reps: c.reps, rolls: rs }; rolls += c.reps; $('cnt').textContent = grp(rolls); saveS();
    var now = Date.now(); rs.slice().reverse().forEach(function (r, k) { hist.push({ t: now + k, expr: c.e.canonical, mode: 'sum', total: r.total, totalText: String(r.total), values: [].concat.apply([], r.terms.filter(function (t) { return t.kind === 'dice'; }).map(function (t) { return t.values.slice(0, 100); })).slice(0, 100), src: 'rpg' }, 100); }); U.histList($('hist'));
    say.textContent = sayText(rs, c); $('copy').disabled = false;
    var sum = tot.reduce(function (a, b) { return a + b; }, 0), big;
    if (c.reps === 1) big = '<div class="big"><span class="k">Total</span><span class="v">' + grp(tot[0]) + '</span><span class="s">' + esc(c.e.canonical) + (c.dc != null ? (tot[0] >= c.dc ? ' meets DC ' : ' is below DC ') + grp(c.dc) : '') + '</span></div>';
    else big = '<div class="big"><span class="k">Totals</span><span class="v">' + tot.map(grp).join(', ') + '</span><span class="s">sum ' + grp(sum) + ', average ' + (Math.round(sum / tot.length * 100) / 100) + ', highest ' + grp(Math.max.apply(null, tot)) + ', lowest ' + grp(Math.min.apply(null, tot)) + (c.dc != null ? '; ' + tot.filter(function (t) { return t >= c.dc; }).length + ' of ' + tot.length + ' meet DC ' + grp(c.dc) : '') + '</span></div>';
    out.innerHTML = big + rs.map(function (r, i) { return rollHtml(r, i, c.reps > 1, c.dc); }).join('');
    draw(c, c.reps === 1 ? tot[0] : null);
  }
  function copyIt() {
    if (!last) return; var c = read(); if (!c.ok) return;
    U.copyText('Elecmetric RPG Dice Calculator (Mode 03)\nExpression: ' + last.canon + '\n' + last.rolls.map(function (r, i) { return (last.reps > 1 ? 'Roll ' + (i + 1) + ': ' : '') + r.terms.map(function (t) { return t.kind === 'const' ? (t.sign < 0 ? '-' : '+') + t.value : (t.sign < 0 ? '-' : '') + t.text + ' [' + t.values.map(function (v, j) { return t.kept[j] ? v : '(' + v + ')'; }).join(', ') + ']'; }).join(' ') + ' = ' + r.total; }).join('\n') + '\n(values in parentheses were dropped)\nGenerated in this browser with Web Crypto and unbiased rejection sampling. Not a certified gambling or wagering generator.', $('cn'));
  }
  if (!src) { out.innerHTML = '<p class="err" role="alert">This browser does not provide the Web Crypto API (crypto.getRandomValues), so Elecmetric will not roll dice here rather than use a weaker generator.</p>'; $('roll').disabled = true; }
  $('roll').addEventListener('click', doRoll); $('copy').addEventListener('click', copyIt);
  $('reset').addEventListener('click', function () { applyS(DEF); last = null; out.innerHTML = '<p class="empty">Your roll will appear here.</p>'; say.textContent = 'Reset to 1d20+5.'; $('copy').disabled = true; $('cn').textContent = ''; saveS(); live(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-ex]'), function (b) { b.addEventListener('click', function () { ex.value = b.getAttribute('data-ex'); var a = b.getAttribute('data-adv'); $(a === 'adv' ? 'a-adv' : a === 'dis' ? 'a-dis' : 'a-none').checked = true; saveS(); live(); }); });
  [ex, dcIn, repIn].forEach(function (el) { el.addEventListener('input', function () { saveS(); live(); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doRoll(); } }); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name=adv]'), function (i) { i.addEventListener('change', function () { saveS(); live(); }); });
  document.addEventListener('keydown', function (e) { if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA' || tg === 'BUTTON' || tg === 'SUMMARY') return; if (e.key === 'r' || e.key === 'R') { e.preventDefault(); doRoll(); } });
  applyS(loadS()); $('copy').disabled = true; U.histList($('hist')); var c0 = read(); if (c0.ok) draw(c0, null); else live();
})();
