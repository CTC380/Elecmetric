/* Elecmetric Dice platform: page script for Mode 02 (Polyhedral Dice Roller). Inlined after dice_engine.js and dice_ui_common.js.
   Order on every roll: validate -> generate (Web Crypto, rejection sampling) -> store and announce -> only then animate. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp;
  var TYPES = [4, 6, 8, 10, 12, 20, 100], DEF = { c: { 4: '0', 6: '0', 8: '0', 10: '0', 12: '0', 20: '1', 100: '0' }, md: '0', anim: true }, MAXC = 100;
  var SKEY = 'elecmetric.dice.poly.settings.v1', F = {}, E = {}, out = $('out'), say = $('say'), animBox = $('anim'), mdIn = $('md'), mdE = $('md-e'), trayE = $('tray-e');
  var hist = D.makeHistory(), rolls = 0, last = null, timer = 0, src = null, reduced = false, thTimer = 0;
  TYPES.forEach(function (s) { F[s] = $('c' + s); E[s] = $('c' + s + '-e'); });
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { reduced = false; }
  DEF.c[6] = '2';

  function loadS() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && s.c) return s; } catch (e) { } return null; }
  function saveS() { try { var c = {}; TYPES.forEach(function (s) { c[s] = F[s].value; }); localStorage.setItem(SKEY, JSON.stringify({ c: c, md: mdIn.value, anim: animBox.checked })); } catch (e) { } }
  function applyS(s) { s = s || DEF; TYPES.forEach(function (t) { F[t].value = String(s.c[t] == null ? '0' : s.c[t]).slice(0, 8); }); mdIn.value = String(s.md == null ? '0' : s.md).slice(0, 12); animBox.checked = reduced ? false : s.anim !== false; }
  function setErr(el, inp, msg) { el.textContent = msg || ''; if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  function checkCount(t) {
    if (String(t).trim() === '') return { ok: true, value: 0 };
    var r = D.parseIntStrict(t); if (!r.ok) return r;
    if (r.value < 0) return { ok: false, error: 'A count cannot be negative.' };
    if (r.value > MAXC) return { ok: false, error: 'At most ' + MAXC + ' of one die type.' };
    return r;
  }
  function read() {
    var counts = {}, bad = null, total = 0;
    TYPES.forEach(function (s) { var r = checkCount(F[s].value); setErr(E[s], F[s], r.ok ? '' : r.error); if (!r.ok) { if (!bad) bad = F[s]; } else { counts[s] = r.value; total += r.value; } });
    var m = D.checkModifier(mdIn.value); setErr(mdE, mdIn, m.ok ? '' : m.error); if (!m.ok && !bad) bad = mdIn;
    if (!bad && total === 0) { trayE.textContent = 'Put at least one die in the tray (a count of 1 or more).'; bad = F[20]; } else trayE.textContent = '';
    if (bad) return { ok: false, first: bad };
    return { ok: true, counts: counts, m: m.value, nDice: total };
  }
  function exprOf(c) { var t = TYPES.filter(function (s) { return c.counts[s] > 0; }).map(function (s) { return c.counts[s] + 'd' + s; }).join('+'); return t + (c.m > 0 ? '+' + c.m : c.m < 0 ? '-' + Math.abs(c.m) : ''); }
  function pct(v) { if (v === 100) return '00 + 0'; var t = Math.floor(v / 10) * 10; return (t < 10 ? '0' + t : String(t)) + ' + ' + (v % 10); }

  var cache = { key: '', d: null, err: null };
  function distFor(c) {
    var e = exprOf(c); if (cache.key === e) return cache; var d = null, err = null;
    try { d = D.exprDist(D.parseNotation(e)); } catch (x) { if (x && x.tooLarge) err = x.message; else throw x; }
    cache = { key: e, d: d, err: err }; return cache;
  }
  function theoryHtml(c, total) {
    var rows = [], dc = distFor(c), ex = '';
    var mean = 0, vr = 0; TYPES.forEach(function (s) { var n = c.counts[s]; mean += n * (s + 1) / 2; vr += n * (s * s - 1) / 12; });
    rows.push(['Dice in the tray', grp(c.nDice)]);
    rows.push(['Minimum total', grp(c.nDice + c.m)]); rows.push(['Maximum total', grp(TYPES.reduce(function (a, s) { return a + c.counts[s] * s; }, 0) + c.m)]);
    rows.push(['Expected total', grp(Math.round((mean + c.m) * 1e6) / 1e6)]); rows.push(['Standard deviation', grp(Math.round(Math.sqrt(vr) * 1e6) / 1e6)]);
    var ord = 1n; TYPES.forEach(function (s) { ord *= BigInt(s) ** BigInt(c.counts[s]); }); rows.push(['Total ordered outcomes', esc(D.fmtBig(ord, 26))]);
    if (dc.d) {
      var d = dc.d, T = d.total;
      if (total != null) { var n = D.countAt(d, total); rows.push(['Chance of exactly ' + grp(total), esc(D.fmtPct(n, T, 6)) + ' (' + esc(D.fmtBig(n, 18)) + ' of ' + esc(D.fmtBig(T, 18)) + ')']); rows.push(['Chance of ' + grp(total) + ' or less', esc(D.fmtPct(D.countLE(d, total), T, 6))]); rows.push(['Chance of ' + grp(total) + ' or more', esc(D.fmtPct(D.countGE(d, total), T, 6))]); }
      ex = '<h3>Exact probability of each total</h3>' + U.chart(d, total) + '<p class="note">Theoretical probabilities by exact discrete convolution of every die in the tray, not a simulation. Dice of different sizes are convolved together; the average and variance of independent dice simply add.</p>';
    } else ex = '<p class="note">' + esc(dc.err) + ' The statistics above are still exact.</p>';
    return '<h3>Theory for this tray</h3><div class="tw"><table><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td class="kv">' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>' + ex;
  }
  function drawTheory(c, total) { $('theory').innerHTML = theoryHtml(c, total); }
  function liveTheory() { clearTimeout(thTimer); thTimer = setTimeout(function () { var c = read(); if (c.ok) drawTheory(c, last && exprOf(last.cfg) === exprOf(c) ? last.total : null); else $('theory').innerHTML = '<p class="empty">Fix the highlighted field to see the theory for this tray.</p>'; }, 180); }

  function resultOf(c) {
    var groups = [], total = c.m, flat = [];
    TYPES.forEach(function (s) { var n = c.counts[s]; if (!n) return; var v = D.rollDice(n, s, src), sub = D.sumOf(v); groups.push({ s: s, n: n, vals: v, sub: sub }); total += sub; flat = flat.concat(v); });
    return { cfg: c, groups: groups, total: total, flat: flat, at: Date.now() };
  }
  function sayText(r) { return 'Rolled ' + r.groups.map(function (g) { return g.n + ' D' + g.s + ': ' + (g.vals.length > 30 ? g.vals.slice(0, 30).join(', ') + ' and more' : g.vals.join(', ')) + ' (subtotal ' + g.sub + ')'; }).join('; ') + '. ' + (r.cfg.m ? 'Modifier ' + U.signed(r.cfg.m) + '. ' : '') + 'Total ' + r.total + '.'; }
  function groupHtml(g, frame) {
    var h = '<div class="grp"><h3>' + g.n + ' &times; D' + g.s + ' <span class="sub">subtotal ' + (frame ? '&hellip;' : grp(g.sub)) + '</span></h3><div class="dice" aria-hidden="true">' + U.tiles(g.vals, g.s, 60) + '</div>';
    if (!frame) {
      h += '<p class="note">Results: ' + esc(g.vals.length > 40 ? g.vals.slice(0, 40).join(', ') + ', ... (' + g.n + ' dice)' : g.vals.join(', ')) + '</p>';
      if (g.s === 100) h += '<p class="note">Percentile reading (tens die + ones die): ' + g.vals.slice(0, 20).map(pct).join(' &nbsp;|&nbsp; ') + (g.vals.length > 20 ? ' ...' : '') + '. A reading of 00 + 0 means 100.</p>';
    }
    return h + '</div>';
  }
  function finalize(r) {
    var c = r.cfg, parts = r.groups.map(function (g) { return g.sub; }).join(' + ') + (c.m ? ' ' + (c.m > 0 ? '+' : '&minus;') + ' ' + grp(Math.abs(c.m)) : '');
    out.innerHTML = '<div class="big"><span class="k">Total</span><span class="v">' + grp(r.total) + '</span><span class="s">' + parts + ' = ' + grp(r.total) + '</span></div>' + r.groups.map(function (g) { return groupHtml(g, false); }).join('') +
      '<div class="tw"><table><thead><tr><th>Die</th><th class="n">Count</th><th class="n">Subtotal</th><th class="n">Average face</th></tr></thead><tbody>' + r.groups.map(function (g) { return '<tr><td>D' + g.s + '</td><td class="n">' + g.n + '</td><td class="n">' + grp(g.sub) + '</td><td class="n">' + (Math.round(g.sub / g.n * 100) / 100) + '</td></tr>'; }).join('') + '<tr><td colspan="2">Modifier</td><td class="n">' + (c.m ? U.signed(c.m) : '0') + '</td><td></td></tr><tr class="hit"><td colspan="2">Total</td><td class="n">' + grp(r.total) + '</td><td></td></tr></tbody></table></div>';
    drawTheory(c, r.total); $('roll').disabled = false;
  }
  function doRoll() {
    if (!src) return; var c = read(); if (!c.ok) { c.first.focus(); return; }
    clearInterval(timer); timer = 0;
    var r = resultOf(c); last = r; rolls++; $('cnt').textContent = grp(rolls); saveS();
    hist.push({ t: r.at, expr: exprOf(c), mode: 'sum', total: r.total, totalText: String(r.total), values: r.flat.slice(0, 100), src: 'polyhedral' }, 100); U.histList($('hist'));
    say.textContent = sayText(r); $('copy').disabled = false;
    if (!animBox.checked || reduced) { finalize(r); return; }
    var frame = 0, t0 = Date.now(); $('roll').disabled = true;
    out.innerHTML = '<div class="big"><span class="k">Total</span><span class="v" aria-hidden="true">&hellip;</span><span class="s">Rolling&hellip;</span></div><div class="dice" aria-hidden="true">' + r.groups.map(function (g) { return U.tiles(g.vals, g.s, 30).replace(/class="die/g, 'class="die rolling'); }).join('') + '</div>';
    timer = setInterval(function () {
      frame++; if (Date.now() - t0 >= 650) { clearInterval(timer); timer = 0; finalize(r); return; }
      var els = out.querySelectorAll('.die'), i = 0; r.groups.forEach(function (g) { for (var k = 0; k < Math.min(g.n, 30); k++, i++) if (els[i]) els[i].innerHTML = U.dieSvg(((frame * 7 + k * 3) % g.s) + 1, g.s); });
    }, 70);
  }
  function copyIt() {
    if (!last) return; var r = last;
    U.copyText('Elecmetric Polyhedral Dice Roller (Mode 02)\nRoll: ' + exprOf(r.cfg) + '\n' + r.groups.map(function (g) { return g.n + ' x D' + g.s + ': ' + g.vals.join(', ') + ' (subtotal ' + g.sub + ')'; }).join('\n') + '\nModifier: ' + (r.cfg.m ? U.signed(r.cfg.m) : '0') + '\nTotal: ' + r.total + '\nGenerated in this browser with Web Crypto and unbiased rejection sampling. Not a certified gambling or wagering generator.', $('cn'));
  }
  function setTray(map) { TYPES.forEach(function (s) { F[s].value = String(map[s] || 0); }); read(); saveS(); liveTheory(); }
  if (!src) { out.innerHTML = '<p class="err" role="alert">This browser does not provide the Web Crypto API (crypto.getRandomValues), so Elecmetric will not roll dice here rather than use a weaker generator. Please use a current browser.</p>'; $('roll').disabled = true; }
  $('roll').addEventListener('click', doRoll); $('copy').addEventListener('click', copyIt);
  $('full').addEventListener('click', function () { setTray({ 4: 1, 6: 1, 8: 1, 10: 1, 12: 1, 20: 1, 100: 1 }); });
  $('clear').addEventListener('click', function () { setTray({}); F[20].focus(); });
  $('reset').addEventListener('click', function () { clearInterval(timer); timer = 0; applyS(DEF); read(); last = null; out.innerHTML = '<p class="empty">Your dice results will appear here.</p>'; say.textContent = 'Tray reset to 2 D6 and 1 D20.'; $('copy').disabled = true; $('cn').textContent = ''; $('roll').disabled = false; saveS(); liveTheory(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-tray]'), function (b) { b.addEventListener('click', function () { var m = {}; b.getAttribute('data-tray').split(',').forEach(function (p) { var q = p.split(':'); m[q[0]] = +q[1]; }); setTray(m); }); });
  TYPES.concat(['md']).forEach(function (k) { var el = k === 'md' ? mdIn : F[k]; el.addEventListener('input', function () { read(); saveS(); liveTheory(); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doRoll(); } }); });
  animBox.addEventListener('change', saveS);
  document.addEventListener('keydown', function (e) { if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; var tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA' || tg === 'BUTTON' || tg === 'SUMMARY') return; if (e.key === 'r' || e.key === 'R') { e.preventDefault(); doRoll(); } });
  if (reduced) { animBox.disabled = true; $('anim-n').textContent = 'Animation is off because your device asks for reduced motion.'; }
  applyS(loadS()); if (!read().ok) applyS(DEF); $('copy').disabled = true; U.histList($('hist')); var c0 = read(); if (c0.ok) drawTheory(c0, null);
})();
