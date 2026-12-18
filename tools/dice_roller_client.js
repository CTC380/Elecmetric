/* Elecmetric Dice Roller & Probability Platform: page script for Mode 01 (Universal Dice Roller).
   Inlined by tools/dice_roller_page.js after tools/dice_engine.js (global DICE).
   Order of events on every roll: 1) inputs validated  2) dice generated with Web Crypto + rejection sampling  3) result stored and announced
   4) only then the animation is shown. The animation uses a fixed cycle of display numbers and never touches the random source. */
(function () {
  'use strict';
  var D = window.DICE, $ = function (id) { return document.getElementById(id); };
  var F = { nd: $('nd'), sd: $('sd'), md: $('md') }, E = { nd: $('nd-e'), sd: $('sd-e'), md: $('md-e') };
  var out = $('out'), say = $('say'), cntEl = $('cnt'), animBox = $('anim');
  var SKEY = 'elecmetric.dice.roller.settings.v1', DEF = { nd: '2', sd: '6', md: '0', mode: 'sum', anim: true };
  var hist = D.makeHistory(), rolls = 0, last = null, timer = 0, src = null, reduced = false, distCache = { key: '', dist: null, err: null }, thTimer = 0;
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  try { reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { reduced = false; }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function grp(n) { return Number(n).toLocaleString('en-US'); }
  function signed(m) { return m === 0 ? '' : (m > 0 ? '+' : '-') + grp(Math.abs(m)); }
  function curMode() { return $('m-prod').checked ? 'prod' : 'sum'; }

  /* ---------- settings (a per-browser convenience; the page works without storage) ---------- */
  function loadSettings() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { } return null; }
  function saveSettings() { try { localStorage.setItem(SKEY, JSON.stringify({ nd: F.nd.value, sd: F.sd.value, md: F.md.value, mode: curMode(), anim: animBox.checked })); } catch (e) { } }
  function applySettings(s) {
    s = s || DEF; F.nd.value = String(s.nd == null ? DEF.nd : s.nd).slice(0, 12); F.sd.value = String(s.sd == null ? DEF.sd : s.sd).slice(0, 12); F.md.value = String(s.md == null ? DEF.md : s.md).slice(0, 12);
    $(s.mode === 'prod' ? 'm-prod' : 'm-sum').checked = true; animBox.checked = reduced ? false : s.anim !== false;
  }

  /* ---------- reading and validating the inputs ---------- */
  function setErr(k, msg) { E[k].textContent = msg || ''; if (msg) F[k].setAttribute('aria-invalid', 'true'); else F[k].removeAttribute('aria-invalid'); }
  function read() {
    var a = D.checkDice(F.nd.value), b = D.checkSides(F.sd.value), c = D.checkModifier(F.md.value);
    setErr('nd', a.ok ? '' : a.error); setErr('sd', b.ok ? '' : b.error); setErr('md', c.ok ? '' : c.error);
    if (!a.ok || !b.ok || !c.ok) return { ok: false, first: !a.ok ? 'nd' : !b.ok ? 'sd' : 'md' };
    return { ok: true, n: a.value, s: b.value, m: c.value, mode: curMode() };
  }

  /* ---------- dice tiles (inline SVG, decorative: the text alternative is in #say and the results table) ---------- */
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var POLY = { 4: '28,4 54,51 2,51', 8: '28,2 52,28 28,54 4,28', 10: '28,2 53,24 28,54 3,24', 12: '28,3 53,21 43,52 13,52 3,21', 20: '28,3 51,15 51,41 28,53 5,41 5,15' };
  function dieSvg(v, sides) {
    var shape, body = '';
    if (POLY[sides]) shape = '<polygon points="' + POLY[sides] + '" class="dp"/>'; else shape = '<rect x="3" y="3" width="50" height="50" rx="11" class="dp"/>';
    if (sides === 6 && v >= 1 && v <= 6) { body = PIPS[v].map(function (p) { return '<circle cx="' + (17 + (p % 3) * 11) + '" cy="' + (17 + Math.floor(p / 3) * 11) + '" r="4.2" class="dt"/>'; }).join(''); }
    else {
      var L = String(v).length, fs = L <= 1 ? 24 : L === 2 ? 21 : L === 3 ? 17 : L === 4 ? 14 : L === 5 ? 11.5 : 9.5, y = sides === 4 ? 43 : 28 + fs * 0.35;
      body = '<text x="28" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" class="dn">' + esc(v) + '</text>';
    }
    return '<svg viewBox="0 0 56 56" width="56" height="56" focusable="false">' + shape + body + '</svg>';
  }
  var MAXTILES = 120;
  function tiles(vals, sides, frame) {
    var h = '', n = Math.min(vals.length, MAXTILES), i;
    for (i = 0; i < n; i++) { var v = frame == null ? vals[i] : ((frame * 7 + i * 3) % sides) + 1; h += '<span class="die' + (frame == null ? '' : ' rolling') + '">' + dieSvg(v, sides) + '</span>'; }
    if (vals.length > n) h += '<span class="more">+ ' + grp(vals.length - n) + ' more dice (all results are listed below)</span>';
    return h;
  }

  /* ---------- exact distribution (cached) ---------- */
  function distFor(n, s) {
    var key = n + 'x' + s; if (distCache.key === key) return distCache;
    var d = null, err = null; try { d = D.sumDist(n, s); } catch (e) { if (e && e.tooLarge) err = e.message; else throw e; }
    distCache = { key: key, dist: d, err: err }; return distCache;
  }
  function chart(d, shiftBy, hit) {
    var len = d.counts.length, bins = Math.min(len, 200), per = Math.ceil(len / bins), nb = Math.ceil(len / per), vals = [], i, j, mx = 0, b;
    for (b = 0; b < nb; b++) { var acc = 0n; for (j = b * per; j < Math.min(len, (b + 1) * per); j++) acc += d.counts[j]; var p = D.toNumber(acc, d.total); vals.push(p); if (p > mx) mx = p; }
    var W = 600, H = 170, pl = 8, pr = 8, pt = 8, pb = 26, bw = (W - pl - pr) / nb, bars = '', hb = hit == null ? -1 : Math.floor((hit - shiftBy - d.min) / per);
    for (b = 0; b < nb; b++) { var h = mx ? Math.max(1, (vals[b] / mx) * (H - pt - pb)) : 0; bars += '<rect x="' + (pl + b * bw + (bw > 3 ? 0.5 : 0)).toFixed(2) + '" y="' + (H - pb - h).toFixed(2) + '" width="' + Math.max(0.6, bw - (bw > 3 ? 1 : 0)).toFixed(2) + '" height="' + h.toFixed(2) + '" class="' + (b === hb ? 'bh' : 'bb') + '"/>'; }
    var lo = d.min + shiftBy, hi = lo + len - 1, mid = (lo + hi) / 2;
    var ax = '<text x="' + pl + '" y="' + (H - 8) + '" class="ax">' + grp(lo) + '</text><text x="' + (W / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="ax">' + grp(Math.round(mid * 10) / 10) + '</text><text x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">' + grp(hi) + '</text>';
    return '<svg class="dchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Probability of each total from ' + lo + ' to ' + hi + (hit != null ? '; your total ' + hit + ' is highlighted' : '') + '. The shape is a bell curve peaking near ' + Math.round(mid * 10) / 10 + '.">' + bars + '<line x1="' + pl + '" y1="' + (H - pb) + '" x2="' + (W - pr) + '" y2="' + (H - pb) + '" class="axl"/>' + ax + '</svg>';
  }

  /* ---------- theory panel (live for the current inputs; highlights the rolled total) ---------- */
  function theoryHtml(cfg, rolledSum) {
    var n = cfg.n, s = cfg.s, m = cfg.m, th = D.theory(n, s, m), h = '', rows = [];
    var TT = th.outcomes;
    rows.push(['Number of dice, sides', grp(n) + ' x d' + grp(s)]);
    rows.push(['Total ordered outcomes, S<sup>N</sup>', esc(D.fmtBig(TT, 26))]);
    rows.push(['Chance of one specific face, 1/S', esc(D.fmtPct(1n, BigInt(s), 6)) + ' (1 in ' + grp(s) + ')']);
    if (cfg.mode === 'prod') {
      var ep = D.expectedProduct(n, s);
      rows.push(['Minimum product', '1 (every die shows 1)']); rows.push(['Maximum product', esc(D.fmtBig(BigInt(s) ** BigInt(n), 26))]);
      rows.push(['Expected product, ((S+1)/2)<sup>N</sup>', esc(D.fmtRatio(ep.num, ep.den, 10))]);
      return '<h3>Theory for this setup</h3><div class="tw"><table><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td class="kv">' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div><p class="note">The product of dice grows very quickly and its distribution is not shown here. Switch to Sum to see the exact probability distribution of the total. The expected product is exact because the dice are independent.</p>' + (m ? '<p class="note">The modifier is added after the product.</p>' : '');
    }
    rows.unshift(['Minimum total, N' + (m ? ' + M' : ''), grp(th.min)]);
    rows.splice(1, 0, ['Maximum total, N&times;S' + (m ? ' + M' : ''), grp(th.max)]);
    rows.splice(2, 0, ['Expected total, N(S+1)/2' + (m ? ' + M' : ''), grp(th.mean)]);
    rows.splice(3, 0, ['Variance, N(S&sup2;&minus;1)/12', esc(D.fmtRatio(BigInt(n) * BigInt(s * s - 1), 12n, 8))]);
    rows.splice(4, 0, ['Standard deviation', esc(String(Math.round(th.sd * 1e6) / 1e6))]);
    var dc = distFor(n, s), hit = rolledSum == null ? null : rolledSum + m, ex = '';
    if (dc.dist) {
      var dd = dc.dist, T = dd.total;
      if (hit != null) {
        var c = D.countAt(dd, rolledSum), le = D.countLE(dd, rolledSum), ge = D.countGE(dd, rolledSum);
        rows.push(['Chance of exactly ' + grp(hit), esc(D.fmtPct(c, T, 6)) + ' (' + esc(D.fmtBig(c, 18)) + ' of ' + esc(D.fmtBig(T, 18)) + ')']);
        rows.push(['Chance of ' + grp(hit) + ' or less', esc(D.fmtPct(le, T, 6))]); rows.push(['Chance of ' + grp(hit) + ' or more', esc(D.fmtPct(ge, T, 6))]);
      }
      ex = '<h3>Exact probability of each total</h3>' + chart(dd, m, hit);
      if (dd.counts.length <= 60) {
        ex += '<details><summary>Show the probability table</summary><div class="tw"><table><thead><tr><th>Total</th><th class="n">Ways</th><th class="n">Probability</th><th class="n">At least</th></tr></thead><tbody>' + dd.counts.map(function (cc, i) {
          var t = dd.min + i, ge2 = D.countGE(dd, t); return '<tr' + (hit != null && t + m === hit ? ' class="hit"' : '') + '><td>' + grp(t + m) + '</td><td class="n">' + esc(D.fmtBig(cc, 18)) + '</td><td class="n">' + esc(D.fmtPct(cc, T, 5)) + '</td><td class="n">' + esc(D.fmtPct(ge2, T, 5)) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
      } else ex += '<p class="note">The full table has ' + grp(dd.counts.length) + ' rows. The Dice Probability Calculator (Mode 04) lists every total with cumulative odds.</p>';
      ex += '<p class="note">These are theoretical probabilities, calculated exactly by discrete convolution. They are not simulation results.</p>';
    } else ex = '<p class="note">' + esc(dc.err) + ' The statistics above still apply exactly.</p>';
    return '<h3>Theory for this setup</h3><div class="tw"><table><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + r[0] + '</th><td class="kv">' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>' + ex;
  }
  function drawTheory(cfg, rolledSum) { $('theory').innerHTML = theoryHtml(cfg, rolledSum); }

  /* ---------- history list ---------- */
  function drawHist() {
    var a = hist.load().slice(0, 10), el = $('hist');
    if (!a.length) { el.innerHTML = '<p class="empty">Your last ten rolls will appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ol class="hl">' + a.map(function (x) {
      var vv = x.values.length > 12 ? x.values.slice(0, 12).join(', ') + ', ...' : x.values.join(', ');
      return '<li><b>' + esc(x.expr) + '</b> <span class="hv">[' + esc(vv) + ']</span> = <b>' + esc(x.totalText || x.total) + '</b> <time>' + esc(new Date(x.t).toLocaleTimeString()) + '</time></li>'; }).join('') + '</ol><div class="btns"><button type="button" id="hclear">Clear history</button></div>';
    $('hclear').onclick = function () { hist.clear(); drawHist(); };
  }

  /* ---------- rolling ---------- */
  function resultOf(cfg) {
    var vals = D.rollDice(cfg.n, cfg.s, src), sum = D.sumOf(vals), prod = D.productOf(vals), mn = vals[0], mx = vals[0], i;
    for (i = 1; i < vals.length; i++) { if (vals[i] < mn) mn = vals[i]; if (vals[i] > mx) mx = vals[i]; }
    var totalBig = cfg.mode === 'prod' ? prod + BigInt(cfg.m) : BigInt(sum + cfg.m);
    return { cfg: cfg, vals: vals, sum: sum, prod: prod, min: mn, max: mx, avg: sum / vals.length, total: totalBig, at: Date.now() };
  }
  function exprText(c) { return c.n + 'd' + c.s + signed(c.m) + (c.mode === 'prod' ? ' (product)' : ''); }
  function sayText(r) {
    var c = r.cfg, vs = r.vals.length > 50 ? r.vals.slice(0, 50).join(', ') + ' and ' + (r.vals.length - 50) + ' more' : r.vals.join(', ');
    return 'Rolled ' + c.n + ' ' + c.s + '-sided ' + (c.n === 1 ? 'die' : 'dice') + '. Results: ' + vs + '. ' + (c.mode === 'prod' ? 'Product ' + D.fmtBig(r.prod, 30) + '. ' : 'Sum ' + r.sum + '. ') + (c.m ? 'Modifier ' + signed(c.m) + '. ' : '') + 'Total ' + D.fmtBig(r.total, 30) + '.';
  }
  function summaryLine(r) {
    var c = r.cfg, parts = r.vals.length <= 12 ? r.vals.join(c.mode === 'prod' ? ' &times; ' : ' + ') : grp(c.n) + ' dice';
    return parts + (c.mode === 'prod' ? ' = ' + esc(D.fmtBig(r.prod, 24)) : ' = ' + grp(r.sum)) + (c.m ? ' ' + (c.m > 0 ? '+' : '&minus;') + ' ' + grp(Math.abs(c.m)) + ' = ' + esc(D.fmtBig(r.total, 24)) : '');
  }
  function factsHtml(r) {
    var c = r.cfg, rows = [['Dice rolled', grp(c.n) + ' &times; d' + grp(c.s)], ['Individual results', esc(r.vals.length > 40 ? r.vals.slice(0, 40).join(', ') + ', ... (' + grp(r.vals.length) + ' dice)' : r.vals.join(', '))],
      ['Sum of dice', grp(r.sum)], ['Product of dice', esc(D.fmtBig(r.prod, 40))], ['Modifier', c.m ? signed(c.m) : '0'], ['Total (' + (c.mode === 'prod' ? 'product' : 'sum') + ' + modifier)', '<b>' + esc(D.fmtBig(r.total, 40)) + '</b>'],
      ['Highest / lowest die', grp(r.max) + ' / ' + grp(r.min)], ['Average of the dice', esc(String(Math.round(r.avg * 1000) / 1000))]];
    var h = '<div class="tw"><table><tbody>' + rows.map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td class="kv">' + x[1] + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (r.vals.length > 40) h += '<details><summary>All ' + grp(r.vals.length) + ' individual results</summary><p class="all">' + esc(r.vals.join(', ')) + '</p></details>';
    var tp = c.mode === 'sum' ? probLine(r) : '';
    return h + tp;
  }
  function probLine(r) {
    var dc = distFor(r.cfg.n, r.cfg.s); if (!dc.dist) return '';
    var cnt = D.countAt(dc.dist, r.sum); return '<p class="note">A sum of ' + grp(r.sum) + ' is made by ' + esc(D.fmtBig(cnt, 20)) + ' of the ' + esc(D.fmtBig(dc.dist.total, 20)) + ' equally likely ordered outcomes: <b>' + esc(D.fmtPct(cnt, dc.dist.total, 6)) + '</b>.</p>';
  }
  function finalize(r) {
    out.innerHTML = '<div class="big"><span class="k">Total</span><span class="v">' + esc(D.fmtBig(r.total, 18)) + '</span><span class="s">' + summaryLine(r) + '</span></div><div class="dice" aria-hidden="true">' + tiles(r.vals, r.cfg.s, null) + '</div>' + factsHtml(r);
    drawTheory(r.cfg, r.sum); $('roll').disabled = false;
  }
  function doRoll() {
    if (!src) return;
    var cfg = read(); if (!cfg.ok) { F[cfg.first].focus(); return; }
    clearInterval(timer); timer = 0;
    var r = resultOf(cfg);                                           // 1-2: validated and generated before anything is drawn
    last = r; rolls++; cntEl.textContent = grp(rolls); saveSettings();
    var entry = { t: r.at, expr: exprText(cfg), mode: cfg.mode, n: cfg.n, s: cfg.s, m: cfg.m, total: isFinite(Number(r.total)) ? Number(r.total) : null, totalText: D.fmtBig(r.total, 24), values: r.vals.slice(0, 100), src: 'roller' };
    hist.push(entry, 100); drawHist();                                // 3: stored and announced
    say.textContent = sayText(r); $('copy').disabled = false;
    var animate = animBox.checked && !reduced && r.vals.length <= 400;
    if (!animate) { finalize(r); return; }
    var frame = 0, t0 = Date.now(); $('roll').disabled = true;       // 4: animation only
    out.innerHTML = '<div class="big"><span class="k">Total</span><span class="v" aria-hidden="true">&hellip;</span><span class="s">Rolling&hellip;</span></div><div class="dice" aria-hidden="true">' + tiles(r.vals, cfg.s, 0) + '</div>';
    timer = setInterval(function () {
      frame++; if (Date.now() - t0 >= 650) { clearInterval(timer); timer = 0; finalize(r); return; }
      var els = out.querySelectorAll('.die'), i; for (i = 0; i < els.length; i++) els[i].innerHTML = dieSvg(((frame * 7 + i * 3) % cfg.s) + 1, cfg.s);   // update in place so the CSS tumble keeps running
    }, 70);
  }
  function copyText() {
    if (!last) return; var r = last, c = r.cfg;
    var t = 'Elecmetric Dice Roller (Mode 01)\nRoll: ' + exprText(c) + '\nIndividual results: ' + r.vals.join(', ') + '\nSum of dice: ' + r.sum + '\nProduct of dice: ' + r.prod.toString() + '\nModifier: ' + (c.m ? signed(c.m) : '0') + '\nTotal (' + (c.mode === 'prod' ? 'product' : 'sum') + ' + modifier): ' + r.total.toString() + '\nGenerated in this browser with Web Crypto and unbiased rejection sampling. Not a certified gambling or wagering generator.';
    var done = function () { $('cn').textContent = 'Result copied.'; }, fail = function () { $('cn').textContent = 'Copy was blocked. Select the results and copy them manually.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fail);
    else { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { fail(); } document.body.removeChild(ta); }
  }
  function reset() {
    clearInterval(timer); timer = 0; applySettings(DEF); read(); last = null; out.innerHTML = '<p class="empty">Your dice results will appear here.</p>'; say.textContent = 'Settings reset to 2 six-sided dice.'; $('copy').disabled = true; $('cn').textContent = ''; $('roll').disabled = false; saveSettings(); liveTheory();
  }
  function liveTheory() {
    clearTimeout(thTimer); thTimer = setTimeout(function () { var c = read(); if (c.ok) drawTheory(c, last && last.cfg.n === c.n && last.cfg.s === c.s && last.cfg.m === c.m && last.cfg.mode === c.mode ? last.sum : null); else $('theory').innerHTML = '<p class="empty">Fix the highlighted field to see the theory for this setup.</p>'; }, 160);
  }

  /* ---------- wiring ---------- */
  if (!src) {
    out.innerHTML = '<p class="err" role="alert">This browser does not provide the Web Crypto API (crypto.getRandomValues), so Elecmetric will not roll dice here rather than fall back to a weaker generator. Please use a current version of Chrome, Edge, Firefox or Safari.</p>'; $('roll').disabled = true;
  }
  $('roll').addEventListener('click', doRoll); $('reset').addEventListener('click', reset); $('copy').addEventListener('click', copyText);
  ['nd', 'sd', 'md'].forEach(function (k) { F[k].addEventListener('input', function () { read(); saveSettings(); liveTheory(); }); F[k].addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); doRoll(); } }); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-sides]'), function (b) { b.addEventListener('click', function () { F.sd.value = b.getAttribute('data-sides'); read(); saveSettings(); liveTheory(); }); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name=rmode]'), function (i) { i.addEventListener('change', function () { saveSettings(); liveTheory(); }); });
  animBox.addEventListener('change', saveSettings);
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return; var t = e.target, tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'SUMMARY') return;
    if (e.key === 'r' || e.key === 'R') { e.preventDefault(); doRoll(); }
  });
  if (reduced) { animBox.disabled = true; $('anim-n').textContent = 'Animation is off because your device asks for reduced motion. Results appear immediately.'; }
  applySettings(loadSettings()); if (!read().ok) applySettings(DEF);
  $('copy').disabled = true; drawHist(); drawTheory(read(), null);
})();
