/* Elecmetric Sample Size Calculator client (Mode 01: Sample Size for Proportions). Uses the SS engine (tools/samplesize_engine.js), inlined before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.SS, SVGNS = 'http://www.w3.org/2000/svg', HKEY = 'elecmetric.samplesize.history.v1';
  var st = { last: null };
  var SAMPLE = { cl: '95', moe: '5', moeType: 'abs', p: '50', N: '', zMode: 'exact' };
  var TRY = {
    survey: { cl: '95', moe: '5', moeType: 'abs', p: '50', N: '', zMode: 'exact' },
    tight: { cl: '95', moe: '3', moeType: 'abs', p: '50', N: '', zMode: 'exact' },
    finite: { cl: '95', moe: '5', moeType: 'abs', p: '50', N: '1000', zMode: 'exact' },
    city: { cl: '95', moe: '5', moeType: 'abs', p: '50', N: '10000', zMode: 'exact' },
    rare: { cl: '95', moe: '5', moeType: 'abs', p: '10', N: '', zMode: 'exact' },
    high: { cl: '99', moe: '3', moeType: 'abs', p: '50', N: '', zMode: 'exact' },
    defect: { cl: '95', moe: '10', moeType: 'rel', p: '5', N: '', zMode: 'exact' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }

  function read() {
    var clSel = $('ss-cl').value;
    return { cl: clSel === 'custom' ? $('ss-cl-custom').value : clSel, moe: $('ss-moe').value, moeType: $('ss-moetype').value, p: $('ss-p').value, N: $('ss-N').value, zMode: $('ss-zmode').value };
  }
  function write(v) {
    var opts = Array.prototype.map.call($('ss-cl').options, function (o) { return o.value; });
    var clv = String(v.cl);
    if (opts.indexOf(clv) >= 0 && clv !== 'custom') { $('ss-cl').value = clv; } else { $('ss-cl').value = 'custom'; $('ss-cl-custom').value = clv; }
    $('ss-moe').value = v.moe; $('ss-moetype').value = v.moeType || 'abs'; $('ss-p').value = v.p; $('ss-N').value = v.N || ''; $('ss-zmode').value = v.zMode || 'exact';
    syncCustom();
  }
  function syncCustom() { var c = $('ss-cl').value === 'custom'; $('ss-cl-custom-wrap').hidden = !c; }
  function updateLabels() {
    var rel = $('ss-moetype').value === 'rel';
    $('ss-moe-label').textContent = rel ? 'Margin of error (% of the proportion)' : 'Margin of error (percentage points)';
    $('ss-moe-hint').textContent = rel ? 'Relative: 10% of a 20% proportion is 2 percentage points.' : 'Absolute: 5 means \u00b15 percentage points, for example 50% \u00b1 5% = 45% to 55%.';
  }
  function setActions(on) { ['ss-copy', 'ss-csv', 'ss-save', 'ss-print'].forEach(function (id) { $(id).disabled = !on; }); }
  function flash(t) { var n = $('ss-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }

  function run() {
    var v = read(), msg = $('ss-msg'), out = $('ss-out'), any = [v.moe, v.p, v.N].some(function (x) { return String(x).trim() !== ''; });
    updateLabels();
    ['ss-cl-custom', 'ss-moe', 'ss-p', 'ss-N'].forEach(function (id) { $(id).classList.remove('bad'); });
    var clShown = E.parseNum(v.cl);
    $('ss-z').textContent = !isNaN(clShown) && clShown >= E.LIMITS.CL_MIN && clShown <= E.LIMITS.CL_MAX ? 'z = ' + E.fmt(v.zMode === 'round3' ? Math.round(E.zFromConfidence(clShown) * 1000) / 1000 : E.zFromConfidence(clShown), 4) : 'z = \u2014';
    if (String(v.moe).trim() === '') {
      msg.className = 'msg hint'; msg.textContent = 'Enter a margin of error to see the required sample size, for example 5 for \u00b15 percentage points.'; out.textContent = ''; hideCards(); st.last = null; setActions(false); return;
    }
    var r = E.solveProportion(v);
    if (!r.ok) {
      msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; hideCards(); st.last = null; setActions(false);
      var id = { cl: v.cl !== undefined && $('ss-cl').value === 'custom' ? 'ss-cl-custom' : 'ss-cl', moe: 'ss-moe', p: 'ss-p', N: 'ss-N' }[r.field]; if (id) $(id).classList.add('bad');
      return;
    }
    msg.className = 'msg hint'; msg.textContent = '';
    var f = E.fmt, I = E.fmtInt, h = '';
    h += '<section class="card res" aria-label="Result"><div class="sub">Required sample size (completed observations)</div><div class="big" id="ss-big">' + I(r.n) + '</div>';
    h += '<div class="sub">' + (r.fpcApplied ? 'Finite population of ' + I(r.N) + ', simple random sampling without replacement' : 'Unlimited population (no finite population correction)') + '</div>';
    h += '<div class="pair"><div class="box"><span class="note">Initial size n\u2080</span><br><b>' + f(r.n0, 2) + '</b></div><div class="box"><span class="note">After population adjustment</span><br><b>' + f(r.nAdj, 2) + '</b></div><div class="box"><span class="note">Critical value z</span><br><b>' + f(r.z, 4) + '</b></div><div class="box"><span class="note">Margin achieved at n = ' + I(r.n) + '</span><br><b>\u00b1' + f(r.achieved * 100, 3) + ' pp</b></div></div>';
    if (r.warnings.length) h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: parameters used"><table><thead><tr><th>Parameter</th><th class="r">Value</th></tr></thead><tbody>';
    var rows = [['Confidence level', clean(r.cl, 4) + '%'], ['Significance level \u03b1', f(r.alpha, 4)], ['Critical value z' + (r.zMode === 'round3' ? ' (rounded to 3 decimals)' : ''), f(r.z, 4)], ['Expected proportion p', f(r.p * 100, 2) + '%'],
      ['Margin of error', '\u00b1' + f(r.E * 100, 4) + ' percentage points' + (r.moeType === 'rel' ? ' (relative ' + clean(r.moeInput, 4) + '% of p)' : '')], ['Population size N', r.N === null ? 'Unlimited' : I(r.N)],
      ['Initial sample size n\u2080', f(r.n0, 4)], ['After finite population correction', r.fpcApplied ? f(r.nAdj, 4) + ' (factor ' + f(r.fpc, 4) + ')' : 'Not applied'], ['Required sample size (rounded up)', I(r.n)]];
    if (r.fractionSampled !== null) rows.push(['Share of the population sampled', f(r.fractionSampled * 100, 2) + '%']);
    if (r.nConservative !== null && r.p !== 0.5) rows.push(['Same inputs at p = 50% (most conservative)', I(r.nConservative)]);
    rows.forEach(function (x, i) { h += '<tr' + (i === rows.length - 1 || x[0].indexOf('Required') === 0 ? ' class="hi"' : '') + '><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td></tr>'; });
    h += '</tbody></table></div><p class="note">The sample size counts completed, usable observations. Plan for non-response separately (Mode 05). A larger sample does not remove selection bias or non-response bias.</p></section>';
    out.innerHTML = h;
    var w = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('ss-work').innerHTML = w; $('ss-work-card').hidden = false;
    drawChart(v, r); $('ss-chart-card').hidden = false;
    st.last = { r: r, v: v }; setActions(true);
  }
  function hideCards() { $('ss-work-card').hidden = true; $('ss-chart-card').hidden = true; }

  /* ---------- chart: required n against margin of error ---------- */
  function mk(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }
  function drawChart(v, r) {
    var svg = $('ss-svg'); svg.textContent = ''; var W = 560, H = 270, L = 58, R = 16, T = 14, B = 40;
    var curE = r.E * 100, emax = Math.max(20, Math.ceil(curE * 1.15)), emin = Math.min(1, curE), xs = [], i, e;
    for (i = 0; i <= 60; i++) xs.push(emin + (emax - emin) * i / 60);
    var pts = E.curveProportion({ cl: v.cl, p: v.p, N: v.N, zMode: v.zMode }, xs); if (!pts.length) return;
    if (v.moeType === 'rel') { /* the curve is drawn against absolute margin, using the same p */ }
    var nmax = Math.max(pts[0].n, r.n), nmin = Math.max(1, Math.min(pts[pts.length - 1].n, r.n));
    var ly0 = Math.floor(Math.log10(nmin)), ly1 = Math.ceil(Math.log10(nmax)); if (ly1 === ly0) ly1++;
    var X = function (x) { return L + (x - emin) / (emax - emin) * (W - L - R); }, Y = function (n) { return T + (1 - (Math.log10(Math.max(1, n)) - ly0) / (ly1 - ly0)) * (H - T - B); };
    for (i = ly0; i <= ly1; i++) { var yy = Y(Math.pow(10, i)); svg.appendChild(mk('line', { x1: L, x2: W - R, y1: yy, y2: yy, 'class': 'ssg' })); svg.appendChild(mk('text', { x: L - 6, y: yy + 4, 'text-anchor': 'end', 'class': 'sst' }, E.fmtInt(Math.pow(10, i)))); }
    var step = emax <= 25 ? 5 : Math.ceil(emax / 5 / 5) * 5;
    for (e = Math.ceil(emin / step) * step; e <= emax + 1e-9; e += step) { var xx = X(e); svg.appendChild(mk('line', { x1: xx, x2: xx, y1: T, y2: H - B, 'class': 'ssg' })); svg.appendChild(mk('text', { x: xx, y: H - B + 16, 'text-anchor': 'middle', 'class': 'sst' }, clean(e, 2))); }
    svg.appendChild(mk('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', 'class': 'sst' }, 'Margin of error (percentage points)'));
    var d = pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.e).toFixed(1) + ' ' + Y(p.n).toFixed(1); }).join(' ');
    svg.appendChild(mk('path', { d: d, 'class': 'ssl' }));
    var cx = X(curE), cy = Y(r.n); svg.appendChild(mk('line', { x1: cx, x2: cx, y1: cy, y2: H - B, 'class': 'ssd' })); svg.appendChild(mk('circle', { cx: cx, cy: cy, r: 5, 'class': 'ssp' }));
    var right = cx > W * 0.7; svg.appendChild(mk('text', { x: right ? cx - 9 : cx + 9, y: cy - 8, 'text-anchor': right ? 'end' : 'start', 'class': 'sst2' }, 'n = ' + E.fmtInt(r.n)));
    $('ss-chart-note').textContent = 'Each curve point uses the confidence level, expected proportion and population size above. The vertical axis is logarithmic: halving the margin of error roughly quadruples the sample.';
  }

  /* ---------- export ---------- */
  function resultText() {
    var s = st.last; if (!s) return ''; var r = s.r, f = E.fmt, L = [];
    L.push('Elecmetric Sample Size Calculator: sample size for a population proportion');
    L.push('Confidence level = ' + clean(r.cl, 4) + '% (z = ' + f(r.z, 4) + (r.zMode === 'round3' ? ', rounded to 3 decimals' : '') + ')');
    L.push('Expected proportion = ' + f(r.p * 100, 2) + '%'); L.push('Margin of error = \u00b1' + f(r.E * 100, 4) + ' percentage points' + (r.moeType === 'rel' ? ' (relative ' + clean(r.moeInput, 4) + '% of p)' : ''));
    L.push('Population size = ' + (r.N === null ? 'unlimited' : E.fmtInt(r.N))); L.push('Initial sample size n0 = ' + f(r.n0, 4));
    if (r.fpcApplied) L.push('After finite population correction = ' + f(r.nAdj, 4));
    L.push('Required sample size = ' + E.fmtInt(r.n) + ' (rounded up)'); L.push('Margin achieved at this size = \u00b1' + f(r.achieved * 100, 3) + ' percentage points');
    L.push(''); L.push('Working:'); r.steps.forEach(function (x, i) { L.push((i + 1) + '. ' + x); });
    L.push(''); L.push('Planning estimate for completed observations under the stated assumptions. Not an acceptance sampling plan.');
    return L.join('\n');
  }
  function csvText() {
    var s = st.last; if (!s) return ''; var r = s.r, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    var rows = [['Field', 'Value'], ['Calculator', 'Sample size for a population proportion'], ['Confidence level (%)', clean(r.cl, 6)], ['Critical value z', clean(r.z, 10)], ['Z mode', r.zMode], ['Expected proportion (%)', clean(r.p * 100, 8)],
      ['Margin of error (percentage points)', clean(r.E * 100, 8)], ['Margin type', r.moeType === 'rel' ? 'relative' : 'absolute'], ['Population size', r.N === null ? 'unlimited' : r.N], ['Initial sample size n0', clean(r.n0, 8)],
      ['After population adjustment', clean(r.nAdj, 8)], ['Required sample size (rounded up)', r.n], ['Margin achieved (percentage points)', clean(r.achieved * 100, 8)]];
    return rows.map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  function download(name, text, type) {
    try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('Downloaded ' + name); }
    catch (e) { flash('Download is not available in this browser.'); }
  }

  /* ---------- history ---------- */
  var histMem = [];
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* kept in memory for this visit */ } }
  function renderHist() {
    var h = loadHist(), host = $('ss-hist'); host.textContent = ''; $('ss-hist-card').hidden = !h.length; if (!h.length) return;
    h.forEach(function (e) {
      var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.text; b.title = 'Load this calculation';
      b.addEventListener('click', function () { write(e.v); run(); }); li.appendChild(b); host.appendChild(li);
    });
  }

  /* ---------- wiring ---------- */
  ['ss-cl', 'ss-cl-custom', 'ss-moe', 'ss-moetype', 'ss-p', 'ss-N', 'ss-zmode'].forEach(function (id) { $(id).addEventListener('input', function () { syncCustom(); run(); }); $(id).addEventListener('change', function () { syncCustom(); run(); }); });
  $('ss-p50').addEventListener('click', function () { $('ss-p').value = '50'; run(); });
  $('ss-sample').addEventListener('click', function () { write(SAMPLE); run(); });
  $('ss-reset').addEventListener('click', function () { write({ cl: '95', moe: '', moeType: 'abs', p: '50', N: '', zMode: 'exact' }); run(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { write(TRY[b.getAttribute('data-try')]); run(); }); });
  $('ss-copy').addEventListener('click', function () { var t = resultText(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Copied.'); }, function () { flash('Copy was blocked by the browser.'); }); else flash('Copy is not available in this browser.'); });
  $('ss-csv').addEventListener('click', function () { download('sample-size-proportion.csv', csvText(), 'text/csv;charset=utf-8'); });
  $('ss-print').addEventListener('click', function () { window.print(); });
  $('ss-save').addEventListener('click', function () {
    var s = st.last; if (!s) return; var h = loadHist(); h.unshift({ v: s.v, text: clean(s.r.cl, 4) + '%, \u00b1' + clean(s.r.E * 100, 4) + ' pp, p ' + clean(s.r.p * 100, 4) + '%' + (s.r.N === null ? '' : ', N ' + E.fmtInt(s.r.N)) + ' \u2192 n = ' + E.fmtInt(s.r.n) });
    saveHist(h.slice(0, 12)); renderHist(); flash('Saved to history.');
  });
  $('ss-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
  write({ cl: '95', moe: '', moeType: 'abs', p: '50', N: '', zMode: 'exact' }); renderHist(); run();
})();
