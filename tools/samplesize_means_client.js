/* Elecmetric Sample Size Calculator client (Mode 02: Sample Size for Means). Uses the SS engine (tools/samplesize_engine.js), inlined before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.SS, SVGNS = 'http://www.w3.org/2000/svg', HKEY = 'elecmetric.samplesize.means.history.v1';
  var st = { last: null };
  var SAMPLE = { cl: '95', sd: '12', moe: '2', moeType: 'abs', mean: '', method: 'z', N: '', zMode: 'exact', unit: 'V' };
  var TRY = {
    ceo: SAMPLE,
    pilot: { cl: '95', sd: '12', moe: '2', moeType: 'abs', mean: '', method: 't', N: '', zMode: 'exact', unit: 'V' },
    small: { cl: '95', sd: '3', moe: '2', moeType: 'abs', mean: '', method: 't', N: '', zMode: 'exact', unit: '\u00b0C' },
    finite: { cl: '95', sd: '12', moe: '2', moeType: 'abs', mean: '', method: 'z', N: '150', zMode: 'exact', unit: 'V' },
    ccr: { cl: '95', sd: '0.08', moe: '0.03', moeType: 'abs', mean: '', method: 't', N: '', zMode: 'exact', unit: 'A' },
    rel: { cl: '99', sd: '4', moe: '5', moeType: 'rel', mean: '20', method: 'z', N: '', zMode: 'exact', unit: 'M\u03a9' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }
  function read() {
    var s = $('ss-cl').value;
    return { cl: s === 'custom' ? $('ss-cl-custom').value : s, sd: $('ss-sd').value, moe: $('ss-moe').value, moeType: $('ss-moetype').value, mean: $('ss-mean').value, method: $('ss-method').value, N: $('ss-N').value, zMode: $('ss-zmode').value, unit: $('ss-unit').value };
  }
  function write(v) {
    var opts = Array.prototype.map.call($('ss-cl').options, function (o) { return o.value; }), clv = String(v.cl);
    if (opts.indexOf(clv) >= 0 && clv !== 'custom') $('ss-cl').value = clv; else { $('ss-cl').value = 'custom'; $('ss-cl-custom').value = clv; }
    $('ss-sd').value = v.sd; $('ss-moe').value = v.moe; $('ss-moetype').value = v.moeType; $('ss-mean').value = v.mean || ''; $('ss-method').value = v.method; $('ss-N').value = v.N || ''; $('ss-zmode').value = v.zMode; $('ss-unit').value = v.unit || ''; sync();
  }
  function sync() {
    $('ss-cl-custom-wrap').hidden = $('ss-cl').value !== 'custom';
    var rel = $('ss-moetype').value === 'rel'; $('ss-mean-wrap').hidden = !rel;
    $('ss-moe-label').textContent = rel ? 'Margin of error (% of the mean)' : 'Margin of error (same units as the measurement)';
    $('ss-method-hint').textContent = $('ss-method').value === 't' ? 'The standard deviation is an estimate (pilot or past data), so the t distribution is used and n is found by iteration.' : 'Use when the standard deviation is known, for example from a long process history.';
  }
  function setActions(on) { ['ss-copy', 'ss-csv', 'ss-save', 'ss-print'].forEach(function (id) { $(id).disabled = !on; }); }
  function flash(t) { var n = $('ss-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function hideCards() { $('ss-work-card').hidden = true; $('ss-chart-card').hidden = true; }
  function run() {
    var v = read(), msg = $('ss-msg'), out = $('ss-out'); sync();
    ['ss-cl-custom', 'ss-sd', 'ss-moe', 'ss-mean', 'ss-N'].forEach(function (id) { $(id).classList.remove('bad'); });
    var clv = E.parseNum(v.cl);
    $('ss-z').textContent = !isNaN(clv) && clv >= E.LIMITS.CL_MIN && clv <= E.LIMITS.CL_MAX ? 'z = ' + E.fmt(v.zMode === 'round3' ? Math.round(E.zFromConfidence(clv) * 1000) / 1000 : E.zFromConfidence(clv), 4) : 'z = \u2014';
    if (String(v.sd).trim() === '' || String(v.moe).trim() === '') { msg.className = 'msg hint'; msg.textContent = 'Enter the standard deviation and the margin of error to see the required sample size.'; out.textContent = ''; hideCards(); st.last = null; setActions(false); return; }
    var r = E.solveMean(v);
    if (!r.ok) {
      msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; hideCards(); st.last = null; setActions(false);
      var id = { cl: $('ss-cl').value === 'custom' ? 'ss-cl-custom' : 'ss-cl', sd: 'ss-sd', moe: 'ss-moe', mean: 'ss-mean', N: 'ss-N' }[r.field]; if (id) $(id).classList.add('bad'); return;
    }
    msg.className = 'msg hint'; msg.textContent = '';
    var f = E.fmt, I = E.fmtInt, u = r.unit ? ' ' + r.unit : '', h = '';
    h += '<section class="card res" aria-label="Result"><div class="sub">Required sample size (number of measurements)</div><div class="big" id="ss-big">' + I(r.n) + '</div>';
    h += '<div class="sub">' + (r.method === 't' ? 'Student\u2019s t method, estimated standard deviation' : 'Normal (z) method, known standard deviation') + (r.fpcApplied ? ', finite population of ' + I(r.N) : ', unlimited population') + '</div>';
    h += '<div class="pair"><div class="box"><span class="note">Normal-based n\u2080</span><br><b>' + f(Math.pow(r.z * r.sd / r.E, 2), 2) + '</b></div><div class="box"><span class="note">' + (r.method === 't' ? 'Critical value t (df ' + I(r.df) + ')' : 'Critical value z') + '</span><br><b>' + f(r.method === 't' ? r.t : r.z, 4) + '</b></div><div class="box"><span class="note">z-based size</span><br><b>' + I(r.nZ) + '</b></div><div class="box"><span class="note">Margin achieved at n = ' + I(r.n) + '</span><br><b>\u00b1' + f(r.achieved, 4) + esc(u) + '</b></div></div>';
    h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: parameters used"><table><thead><tr><th>Parameter</th><th class="r">Value</th></tr></thead><tbody>';
    var rows = [['Confidence level', clean(r.cl, 4) + '%'], ['Standard deviation \u03c3', f(r.sd, 4) + u + (r.method === 't' ? ' (estimated)' : ' (known)')], ['Margin of error E', f(r.E, 4) + u + (r.moeType === 'rel' ? ' (' + clean(r.moeIn, 4) + '% of mean ' + f(r.mean, 4) + ')' : '')],
      ['Population size N', r.N === null ? 'Unlimited' : I(r.N)], ['Method', r.method === 't' ? 'Student\u2019s t, iterated (' + r.iterations + ' step' + (r.iterations === 1 ? '' : 's') + ')' : 'Normal (z)'], ['Required sample size (rounded up)', I(r.n)]];
    if (r.fractionSampled !== null) rows.push(['Share of the population sampled', f(r.fractionSampled * 100, 2) + '%']);
    rows.forEach(function (x, i) { h += '<tr' + (i === 5 ? ' class="hi"' : '') + '><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td></tr>'; });
    h += '</tbody></table></div><p class="note">This is the number of independent measurements needed to estimate a mean to the stated precision. It is a planning figure, not an acceptance sampling plan, and it does not replace the test procedure in the applicable specification.</p></section>';
    out.innerHTML = h;
    $('ss-work').innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('ss-work-card').hidden = false;
    drawChart(v, r); $('ss-chart-card').hidden = false; st.last = { r: r, v: v }; setActions(true);
  }
  function mk(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }
  function drawChart(v, r) {
    var svg = $('ss-svg'); svg.textContent = ''; var W = 560, H = 270, L = 58, R = 16, T = 14, B = 40, i, e;
    var emax = r.E * 3, emin = r.E / 3, xs = []; for (i = 0; i <= 60; i++) xs.push(emin + (emax - emin) * i / 60);
    var pts = E.curveMean({ cl: v.cl, sd: v.sd, N: v.N, zMode: v.zMode }, xs); if (!pts.length) return;
    var nmax = Math.max(pts[0].n, r.n), nmin = Math.max(1, Math.min(pts[pts.length - 1].n, r.n)), ly0 = Math.floor(Math.log10(nmin)), ly1 = Math.ceil(Math.log10(nmax)); if (ly1 === ly0) ly1++;
    var X = function (x) { return L + (x - emin) / (emax - emin) * (W - L - R); }, Y = function (n) { return T + (1 - (Math.log10(Math.max(1, n)) - ly0) / (ly1 - ly0)) * (H - T - B); };
    for (i = ly0; i <= ly1; i++) { var yy = Y(Math.pow(10, i)); svg.appendChild(mk('line', { x1: L, x2: W - R, y1: yy, y2: yy, 'class': 'ssg' })); svg.appendChild(mk('text', { x: L - 6, y: yy + 4, 'text-anchor': 'end', 'class': 'sst' }, E.fmtInt(Math.pow(10, i)))); }
    [emin, (emin + emax) / 2, emax].forEach(function (x) { svg.appendChild(mk('text', { x: X(x), y: H - B + 16, 'text-anchor': 'middle', 'class': 'sst' }, E.fmt(x, x < 1 ? 3 : 2))); });
    svg.appendChild(mk('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', 'class': 'sst' }, 'Margin of error' + (r.unit ? ' (' + r.unit + ')' : '')));
    svg.appendChild(mk('path', { d: pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.e).toFixed(1) + ' ' + Y(p.n).toFixed(1); }).join(' '), 'class': 'ssl' }));
    var cx = X(r.E), cy = Y(r.n); svg.appendChild(mk('line', { x1: cx, x2: cx, y1: cy, y2: H - B, 'class': 'ssd' })); svg.appendChild(mk('circle', { cx: cx, cy: cy, r: 5, 'class': 'ssp' }));
    svg.appendChild(mk('text', { x: cx + 9, y: cy - 8, 'class': 'sst2' }, 'n = ' + E.fmtInt(r.n)));
    $('ss-chart-note').textContent = 'The curve uses the normal (z) method with your confidence level, standard deviation and population size. The marked point is your result (t method points sit slightly higher). The vertical axis is logarithmic.';
  }
  function resultText() {
    var s = st.last; if (!s) return ''; var r = s.r, f = E.fmt, u = r.unit ? ' ' + r.unit : '', L = [];
    L.push('Elecmetric Sample Size Calculator: sample size for a population mean'); L.push('Confidence level = ' + clean(r.cl, 4) + '%'); L.push('Standard deviation = ' + f(r.sd, 4) + u + (r.method === 't' ? ' (estimated, t method)' : ' (known, z method)'));
    L.push('Margin of error = ' + f(r.E, 4) + u); L.push('Population size = ' + (r.N === null ? 'unlimited' : E.fmtInt(r.N))); L.push('Required sample size = ' + E.fmtInt(r.n) + ' (rounded up)'); L.push('Margin achieved = ' + f(r.achieved, 4) + u);
    L.push(''); L.push('Working:'); r.steps.forEach(function (x, i) { L.push((i + 1) + '. ' + x); }); L.push(''); L.push('Planning estimate. Not an acceptance sampling plan.'); return L.join('\n');
  }
  function csvText() {
    var s = st.last; if (!s) return ''; var r = s.r, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    return [['Field', 'Value'], ['Calculator', 'Sample size for a population mean'], ['Confidence level (%)', clean(r.cl, 6)], ['Method', r.method], ['Standard deviation', clean(r.sd, 10)], ['Margin of error', clean(r.E, 10)], ['Unit', r.unit], ['Population size', r.N === null ? 'unlimited' : r.N],
      ['Critical value used', clean(r.method === 't' ? r.t : r.z, 10)], ['z-based size', r.nZ], ['Required sample size (rounded up)', r.n], ['Margin achieved', clean(r.achieved, 10)]].map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  function download(name, text, type) { try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('Downloaded ' + name); } catch (e) { flash('Download is not available in this browser.'); } }
  var histMem = [];
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* kept in memory */ } }
  function renderHist() {
    var h = loadHist(), host = $('ss-hist'); host.textContent = ''; $('ss-hist-card').hidden = !h.length; if (!h.length) return;
    h.forEach(function (e) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.text; b.addEventListener('click', function () { write(e.v); run(); }); li.appendChild(b); host.appendChild(li); });
  }
  ['ss-cl', 'ss-cl-custom', 'ss-sd', 'ss-moe', 'ss-moetype', 'ss-mean', 'ss-method', 'ss-N', 'ss-zmode', 'ss-unit'].forEach(function (id) { $(id).addEventListener('input', run); $(id).addEventListener('change', run); });
  $('ss-sample').addEventListener('click', function () { write(SAMPLE); run(); });
  $('ss-reset').addEventListener('click', function () { write({ cl: '95', sd: '', moe: '', moeType: 'abs', mean: '', method: 'z', N: '', zMode: 'exact', unit: '' }); run(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { write(TRY[b.getAttribute('data-try')]); run(); }); });
  $('ss-copy').addEventListener('click', function () { var t = resultText(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Copied.'); }, function () { flash('Copy was blocked by the browser.'); }); else flash('Copy is not available in this browser.'); });
  $('ss-csv').addEventListener('click', function () { download('sample-size-mean.csv', csvText(), 'text/csv;charset=utf-8'); });
  $('ss-print').addEventListener('click', function () { window.print(); });
  $('ss-save').addEventListener('click', function () { var s = st.last; if (!s) return; var h = loadHist(); h.unshift({ v: s.v, text: clean(s.r.cl, 4) + '%, \u03c3 ' + clean(s.r.sd, 4) + ', E ' + clean(s.r.E, 4) + (s.r.unit ? ' ' + s.r.unit : '') + (s.r.method === 't' ? ', t' : '') + ' \u2192 n = ' + E.fmtInt(s.r.n) }); saveHist(h.slice(0, 12)); renderHist(); flash('Saved to history.'); });
  $('ss-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
  write({ cl: '95', sd: '', moe: '', moeType: 'abs', mean: '', method: 'z', N: '', zMode: 'exact', unit: '' }); renderHist(); run();
})();
