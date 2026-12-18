/* Elecmetric Dice platform: page script for Mode 05 (Dice Simulation & Statistics). Inlined after dice_engine.js and dice_ui_common.js.
   Rolls come from Web Crypto with rejection sampling (DICE.sampleTotal). Theory comes from exact BigInt convolution. The two are always shown separately. */
(function () {
  'use strict';
  var D = window.DICE, U = window.DUI, $ = function (id) { return document.getElementById(id); }, esc = U.esc, grp = U.grp;
  var ex = $('ex'), exE = $('ex-e'), rn = $('rn'), rnE = $('rn-e'), out = $('out'), say = $('say'), runB = $('run'), canB = $('cancel'), prog = $('prog'), progT = $('prog-t');
  var MAXR = 1000000, MAXDRAWS = 20000000, MAXHIST = 200000, SKEY = 'elecmetric.dice.sim.settings.v1', DEF = { ex: '2d6', rn: '10000' }, src = null, running = false, cancel = false, last = null;
  try { src = D.cryptoSource(); } catch (e) { src = null; }
  function loadS() { try { var s = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (s && typeof s === 'object') return s; } catch (e) { } return null; }
  function saveS() { try { localStorage.setItem(SKEY, JSON.stringify({ ex: ex.value, rn: rn.value })); } catch (e) { } }
  function applyS(s) { s = s || DEF; ex.value = String(s.ex == null ? DEF.ex : s.ex).slice(0, 200); rn.value = String(s.rn == null ? DEF.rn : s.rn).slice(0, 12); }
  function setErr(el, inp, html) { el.innerHTML = html || ''; if (html) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  function read() {
    var p = D.parseNotation(ex.value), r = D.parseIntStrict(rn.value), bad = null, N = 0;
    if (!p.ok) { var s = ex.value.replace(/\s+/g, '').toLowerCase(), h = esc(p.error); if (p.pos >= 0 && s.length <= 80) h += '<br><code class="caret">' + esc(s) + '<br>' + '&nbsp;'.repeat(Math.min(p.pos, s.length)) + '^</code>'; setErr(exE, ex, h); bad = ex; } else setErr(exE, ex, '');
    if (!r.ok) { setErr(rnE, rn, esc(r.error)); if (!bad) bad = rn; } else if (r.value < 1 || r.value > MAXR) { setErr(rnE, rn, 'Choose from 1 to ' + grp(MAXR) + ' rolls.'); if (!bad) bad = rn; } else { N = r.value; setErr(rnE, rn, ''); }
    if (!bad && N * p.diceCount > MAXDRAWS) { setErr(rnE, rn, 'That is ' + grp(N * p.diceCount) + ' dice to generate (rolls x dice). One run is limited to ' + grp(MAXDRAWS) + '. Lower the rolls or the dice.'); bad = rn; }
    if (bad) return { ok: false, first: bad };
    return { ok: true, p: p, N: N };
  }
  function theoryFor(p) {
    var rg = D.rangeOf(p), t = { range: rg, len: rg.max - rg.min + 1, exact: false, mean: null, sd: null, probs: null, dist: null };
    try { var d = D.exprDist(p); t.dist = d; t.exact = true; var st = D.distStats(d); t.mean = st.mean; t.sd = st.sd; t.probs = d.counts.map(function (c) { return D.toNumber(c, d.total); }); }
    catch (e) { if (!(e && e.tooLarge)) throw e; var plain = p.terms.every(function (x) { return x.kind === 'const' || !x.keep; });
      if (plain) { var m = 0, v = 0; p.terms.forEach(function (x) { if (x.kind === 'const') m += x.sign * x.value; else { m += x.sign * x.n * (x.s + 1) / 2; v += x.n * (x.s * x.s - 1) / 12; } }); t.mean = m; t.sd = Math.sqrt(v); } }
    return t;
  }
  function pFmt(x) { return x === 0 ? '0%' : (x * 100 < 0.001 ? (x * 100).toExponential(2) : String(Math.round(x * 1e7) / 1e5)) + '%'; }
  function verdict(p) { return p >= 0.05 ? ['ok', 'The observed frequencies are consistent with the exact probabilities (p &ge; 0.05).'] : p >= 0.001 ? ['warn', 'The fit is a little unusual (0.001 &le; p &lt; 0.05). About 1 in 20 runs of a perfectly fair generator lands here, so run it again before drawing any conclusion.'] : ['no', 'The fit is very unlikely for fair dice (p &lt; 0.001). Run again; a repeat at this level would deserve investigation.']; }

  function snapshot(S) {   // checkpoint row from the running state
    var row = { n: S.done, mean: S.mean };
    if (S.th.mean != null) row.dMean = Math.abs(S.mean - S.th.mean);
    if (S.counts && S.th.probs) { var mx = 0, i; for (i = 0; i < S.counts.length; i++) { var d = Math.abs(S.counts[i] / S.done - S.th.probs[i]); if (d > mx) mx = d; } row.maxDev = mx * 100; var g = D.chiSquareGOF(Array.prototype.slice.call(S.counts), S.th.probs, S.done); row.p = g.p; }
    return row;
  }
  function chart(S, N) {
    var len = S.counts.length, bins = Math.min(len, 200), per = Math.ceil(len / bins), nb = Math.ceil(len / per), ob = [], tb = [], b, j, mx = 0;
    for (b = 0; b < nb; b++) { var o = 0, t = 0; for (j = b * per; j < Math.min(len, (b + 1) * per); j++) { o += S.counts[j]; if (S.th.probs) t += S.th.probs[j]; } ob.push(o / N); tb.push(t); mx = Math.max(mx, o / N, t); }
    var W = 600, H = 190, pl = 8, pr = 8, pt = 10, pb = 26, bw = (W - pl - pr) / nb, bars = '', pts = [];
    for (b = 0; b < nb; b++) { var h = mx ? ob[b] / mx * (H - pt - pb) : 0, x = pl + b * bw; bars += '<rect x="' + (x + (bw > 3 ? 0.5 : 0)).toFixed(2) + '" y="' + (H - pb - h).toFixed(2) + '" width="' + Math.max(0.6, bw - (bw > 3 ? 1 : 0)).toFixed(2) + '" height="' + h.toFixed(2) + '" class="bb"/>'; if (S.th.probs) pts.push((x + bw / 2).toFixed(1) + ',' + (H - pb - tb[b] / mx * (H - pt - pb)).toFixed(1)); }
    var lo = S.rg.min, hi = lo + len - 1, line = pts.length ? (nb <= 60 ? pts.map(function (q) { var a = q.split(','); return '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="3.2" class="tp"/>'; }).join('') : '<polyline points="' + pts.join(' ') + '" class="tl2"/>') : '';
    return '<svg class="dchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Observed frequency of each total from ' + lo + ' to ' + hi + ' as bars' + (S.th.probs ? ', with the exact theoretical probability as markers' : '') + '.">' + bars + line + '<line x1="' + pl + '" y1="' + (H - pb) + '" x2="' + (W - pr) + '" y2="' + (H - pb) + '" class="axl"/><text x="' + pl + '" y="' + (H - 8) + '" class="ax">' + grp(lo) + '</text><text x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">' + grp(hi) + '</text></svg><p class="note"><span class="key kb"></span> observed (experimental) &nbsp; <span class="key kt"></span> exact (theoretical)</p>';
  }
  function tbl(rows) { return '<div class="tw"><table><tbody>' + rows.map(function (x) { return '<tr><th scope="row">' + x[0] + '</th><td class="kv">' + x[1] + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
  function render(S, partial) {
    var N = S.done, th = S.th, sd = N > 1 ? Math.sqrt(S.m2 / (N - 1)) : 0, h = '', rows = [];
    h += '<div class="big"><span class="k">' + (partial ? 'Stopped at' : 'Rolls') + '</span><span class="v">' + grp(N) + '</span><span class="s">' + esc(S.canon) + ': observed mean ' + (Math.round(S.mean * 1e6) / 1e6) + (th.mean != null ? ' against exact ' + (Math.round(th.mean * 1e6) / 1e6) : '') + '</span></div>';
    rows.push(['Experimental: observed mean', esc(String(Math.round(S.mean * 1e6) / 1e6))]);
    if (th.mean != null) { var diff = S.mean - th.mean, se = th.sd / Math.sqrt(N), z = se > 0 ? diff / se : 0;
      rows.push(['Theoretical: exact mean', esc(String(Math.round(th.mean * 1e6) / 1e6))]); rows.push(['Difference (observed &minus; exact)', esc(String(Math.round(diff * 1e6) / 1e6))]);
      rows.push(['Standard error of the mean, &sigma;/&radic;n', esc(String(Math.round(se * 1e6) / 1e6))]); rows.push(['Difference in standard errors', esc((Math.round(z * 100) / 100).toString()) + (Math.abs(z) <= 2 ? ' (within the usual +/-2)' : Math.abs(z) <= 3 ? ' (unusual, but it happens about 1 run in 20)' : ' (very unlikely for fair dice)')]);
      rows.push(['Observed / exact standard deviation', esc(String(Math.round(sd * 1e4) / 1e4)) + ' / ' + esc(String(Math.round(th.sd * 1e4) / 1e4))]); }
    rows.push(['Observed lowest / highest total', grp(S.lo) + ' / ' + grp(S.hi)]);
    var chi = null;
    if (S.counts && th.probs) { chi = D.chiSquareGOF(Array.prototype.slice.call(S.counts), th.probs, N); var mxd = 0, at = 0, i; for (i = 0; i < S.counts.length; i++) { var d = Math.abs(S.counts[i] / N - th.probs[i]); if (d > mxd) { mxd = d; at = i; } }
      rows.push(['Chi-square goodness of fit', esc(chi.chi.toFixed(2)) + ' with ' + chi.df + ' degrees of freedom']); rows.push(['p-value', esc(chi.p < 0.0001 ? chi.p.toExponential(2) : chi.p.toFixed(4))]); rows.push(['Largest gap, observed vs exact probability', esc((Math.round(mxd * 1e7) / 1e5).toString()) + ' percentage points (at a total of ' + grp(S.rg.min + at) + ')']);
      var v = verdict(chi.p); h += '<p class="vd ' + v[0] + '">' + v[1] + '</p>'; }
    rows.push(['Time taken', esc((S.ms / 1000).toFixed(2)) + ' seconds']);
    h += tbl(rows);
    if (S.counts) {
      h += '<h3>Observed against exact</h3>' + chart(S, N);
      if (S.counts.length <= 60) {
        h += '<div class="tw"><table><thead><tr><th>Total</th><th class="n">Observed</th><th class="n">Observed %</th>' + (th.probs ? '<th class="n">Exact %</th><th class="n">Difference</th>' : '') + '</tr></thead><tbody>' + Array.prototype.map.call(S.counts, function (c, i) { var o = c / N; return '<tr><td>' + grp(S.rg.min + i) + '</td><td class="n">' + grp(c) + '</td><td class="n">' + pFmt(o) + '</td>' + (th.probs ? '<td class="n">' + pFmt(th.probs[i]) + '</td><td class="n">' + ((o - th.probs[i] >= 0 ? '+' : '&minus;') + (Math.round(Math.abs(o - th.probs[i]) * 1e7) / 1e5)) + ' pp</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
      } else h += '<p class="note">There are ' + grp(S.counts.length) + ' possible totals, too many for a table. Download the CSV for every row.</p>';
      h += '<div class="btns"><button type="button" id="csv">Download observed vs exact (.csv)</button><button type="button" id="copy">Copy summary</button></div><p class="note" id="cn" role="status"></p>';
    } else h += '<p class="note">The totals of this expression span ' + grp(S.len) + ' values, more than the ' + grp(MAXHIST) + ' this page tabulates, so only summary statistics are shown.</p>';
    if (S.cps.length > 1) h += '<h3>How the simulation converges</h3><div class="tw"><table><thead><tr><th class="n">Rolls</th><th class="n">Observed mean</th>' + (th.mean != null ? '<th class="n">Mean error</th>' : '') + (S.counts && th.probs ? '<th class="n">Largest gap (pp)</th><th class="n">p-value</th>' : '') + '</tr></thead><tbody>' + S.cps.map(function (r) { return '<tr><td class="n">' + grp(r.n) + '</td><td class="n">' + (Math.round(r.mean * 1e5) / 1e5) + '</td>' + (th.mean != null ? '<td class="n">' + (Math.round(r.dMean * 1e5) / 1e5) + '</td>' : '') + (S.counts && th.probs ? '<td class="n">' + (Math.round(r.maxDev * 1e4) / 1e4) + '</td><td class="n">' + (r.p < 0.0001 ? r.p.toExponential(1) : r.p.toFixed(3)) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div><p class="note">With more rolls the experimental figures settle toward the exact ones (the law of large numbers). The gap for a single probability p shrinks like &radic;(p(1&minus;p)/n).</p>';
    out.innerHTML = h; last = { S: S, chi: chi };
    var cb = $('csv'); if (cb) cb.onclick = function () { csv(S); }; var cp = $('copy'); if (cp) cp.onclick = function () { U.copyText(summary(S, chi), $('cn')); };
    say.textContent = (partial ? 'Stopped after ' : 'Finished ') + grp(N) + ' rolls of ' + S.canon + '. Observed mean ' + (Math.round(S.mean * 1e4) / 1e4) + (th.mean != null ? ', exact mean ' + (Math.round(th.mean * 1e4) / 1e4) : '') + (chi ? '. Chi-square p-value ' + chi.p.toFixed(4) : '') + '.';
  }
  function summary(S, chi) { return 'Elecmetric Dice Simulation (Mode 05)\nExpression: ' + S.canon + '\nRolls: ' + S.done + '\nObserved mean: ' + S.mean + (S.th.mean != null ? '\nExact mean: ' + S.th.mean : '') + (chi ? '\nChi-square: ' + chi.chi.toFixed(2) + ' (df ' + chi.df + '), p = ' + chi.p.toFixed(4) : '') + '\nGenerated in this browser with Web Crypto and unbiased rejection sampling. Experimental results vary from run to run.'; }
  function csv(S) {
    var rows = ['total,observed_count,observed_percent,exact_percent,difference_percentage_points'], i; for (i = 0; i < S.counts.length; i++) { var o = S.counts[i] / S.done * 100, t = S.th.probs ? S.th.probs[i] * 100 : null; rows.push([S.rg.min + i, S.counts[i], o.toFixed(6), t === null ? '' : t.toFixed(6), t === null ? '' : (o - t).toFixed(6)].join(',')); }
    var text = rows.join('\n') + '\n';
    try { var u = URL.createObjectURL(new Blob([text], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = 'dice-simulation-' + S.canon.replace(/[^a-z0-9+-]/gi, '_') + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); } catch (e) { U.copyText(text, $('cn')); }
  }
  function setRunning(on) { running = on; runB.disabled = on; canB.hidden = !on; $('progw').hidden = !on; ex.disabled = on; rn.disabled = on; }
  function run() {
    if (running || !src) return; var c = read(); if (!c.ok) { c.first.focus(); return; } saveS();
    var th = theoryFor(c.p), N = c.N, hist = th.len <= MAXHIST ? new Uint32Array(th.len) : null, cpList = [100, 1000, 10000, 100000, 1000000].filter(function (x) { return x < N; }).concat([N]), ci = 0;
    var S = { canon: c.p.canonical, th: th, rg: th.range, len: th.len, counts: hist, done: 0, mean: 0, m2: 0, lo: Infinity, hi: -Infinity, cps: [], ms: 0 }, t0 = performance.now(), min = th.range.min;
    cancel = false; setRunning(true); out.innerHTML = '<p class="empty">Rolling ' + grp(N) + ' times&hellip;</p>'; prog.max = N; prog.value = 0; progT.textContent = '0 of ' + grp(N);
    (function loop() {
      var start = performance.now(), n = S.done;
      while (n < N && performance.now() - start < 30) {
        var t = D.sampleTotal(c.p, src); n++; var dl = t - S.mean; S.mean += dl / n; S.m2 += dl * (t - S.mean); if (t < S.lo) S.lo = t; if (t > S.hi) S.hi = t; if (hist) hist[t - min]++;
        if (n === cpList[ci]) { S.done = n; S.cps.push(snapshot(S)); ci++; }
      }
      S.done = n; prog.value = n; progT.textContent = grp(n) + ' of ' + grp(N);
      if (n < N && !cancel) { setTimeout(loop, 0); return; }
      S.ms = performance.now() - t0; setRunning(false); if (S.done === 0) { out.innerHTML = '<p class="empty">Stopped before any roll.</p>'; return; }
      if (cancel && S.cps.length === 0 || (cancel && S.cps[S.cps.length - 1].n !== S.done)) S.cps.push(snapshot(S));
      render(S, cancel);
    })();
  }
  if (!src) { out.innerHTML = '<p class="err" role="alert">This browser does not provide the Web Crypto API (crypto.getRandomValues), so Elecmetric will not simulate here rather than use a weaker generator.</p>'; runB.disabled = true; }
  runB.addEventListener('click', run); canB.addEventListener('click', function () { cancel = true; });
  $('reset').addEventListener('click', function () { if (running) return; applyS(DEF); read(); out.innerHTML = '<p class="empty">Choose an expression and a number of rolls, then run the simulation.</p>'; saveS(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-rn]'), function (b) { b.addEventListener('click', function () { if (!running) { rn.value = b.getAttribute('data-rn'); read(); saveS(); } }); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-ex]'), function (b) { b.addEventListener('click', function () { if (!running) { ex.value = b.getAttribute('data-ex'); read(); saveS(); } }); });
  [ex, rn].forEach(function (el) { el.addEventListener('input', function () { read(); saveS(); }); el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } }); });
  applyS(loadS()); if (!read().ok) applyS(DEF);
})();
