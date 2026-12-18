/* Elecmetric Sample Size Calculator client (Mode 03: Margin of Error & Confidence Interval). Uses the SS engine (tools/samplesize_engine.js), inlined before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.SS, SVGNS = 'http://www.w3.org/2000/svg', HKEY = 'elecmetric.samplesize.moe.history.v1';
  var st = { last: null };
  var BLANK = { kind: 'prop', cl: '95', n: '', input: 'count', x: '', p: '', N: '', mean: '', sd: '', method: 't', unit: '' };
  var TRY = {
    poll: { kind: 'prop', cl: '95', n: '1000', input: 'percent', x: '', p: '52', N: '', mean: '', sd: '', method: 't', unit: '' },
    small: { kind: 'prop', cl: '95', n: '20', input: 'count', x: '2', p: '', N: '', mean: '', sd: '', method: 't', unit: '' },
    none: { kind: 'prop', cl: '95', n: '40', input: 'count', x: '0', p: '', N: '', mean: '', sd: '', method: 't', unit: '' },
    fin: { kind: 'prop', cl: '95', n: '200', input: 'count', x: '30', p: '', N: '1000', mean: '', sd: '', method: 't', unit: '' },
    volt: { kind: 'mean', cl: '95', n: '12', input: 'count', x: '', p: '', N: '', mean: '230.4', sd: '1.8', method: 't', unit: 'V' },
    ccr: { kind: 'mean', cl: '99', n: '25', input: 'count', x: '', p: '', N: '', mean: '6.60', sd: '0.05', method: 't', unit: 'A' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }
  function read() {
    var s = $('ss-cl').value;
    return { kind: $('ss-kind').value, cl: s === 'custom' ? $('ss-cl-custom').value : s, n: $('ss-n').value, input: $('ss-input').value, x: $('ss-x').value, p: $('ss-p').value, N: $('ss-N').value, mean: $('ss-mean').value, sd: $('ss-sd').value, method: $('ss-method').value, unit: $('ss-unit').value };
  }
  function write(v) {
    var opts = Array.prototype.map.call($('ss-cl').options, function (o) { return o.value; }), clv = String(v.cl);
    if (opts.indexOf(clv) >= 0 && clv !== 'custom') $('ss-cl').value = clv; else { $('ss-cl').value = 'custom'; $('ss-cl-custom').value = clv; }
    $('ss-kind').value = v.kind; $('ss-n').value = v.n; $('ss-input').value = v.input; $('ss-x').value = v.x; $('ss-p').value = v.p; $('ss-N').value = v.N; $('ss-mean').value = v.mean; $('ss-sd').value = v.sd; $('ss-method').value = v.method; $('ss-unit').value = v.unit; sync();
  }
  function sync() {
    var prop = $('ss-kind').value === 'prop', cnt = $('ss-input').value === 'count';
    $('ss-cl-custom-wrap').hidden = $('ss-cl').value !== 'custom'; $('ss-prop-box').hidden = !prop; $('ss-mean-box').hidden = prop; $('ss-x-wrap').hidden = !cnt; $('ss-p-wrap').hidden = cnt;
  }
  function setActions(on) { ['ss-copy', 'ss-csv', 'ss-save', 'ss-print'].forEach(function (id) { $(id).disabled = !on; }); }
  function flash(t) { var n = $('ss-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function hideCards() { $('ss-work-card').hidden = true; $('ss-chart-card').hidden = true; }
  var pc = function (x) { return E.fmt(x * 100, 3) + '%'; };
  function run() {
    var v = read(), msg = $('ss-msg'), out = $('ss-out'), prop = v.kind === 'prop'; sync();
    ['ss-cl-custom', 'ss-n', 'ss-x', 'ss-p', 'ss-N', 'ss-mean', 'ss-sd'].forEach(function (id) { $(id).classList.remove('bad'); });
    var clv = E.parseNum(v.cl); $('ss-z').textContent = !isNaN(clv) && clv >= E.LIMITS.CL_MIN && clv <= E.LIMITS.CL_MAX ? 'z = ' + E.fmt(E.zFromConfidence(clv), 4) : 'z = \u2014';
    var need = prop ? [v.n, v.input === 'count' ? v.x : v.p] : [v.n, v.mean, v.sd];
    if (need.some(function (s) { return String(s).trim() === ''; })) { msg.className = 'msg hint'; msg.textContent = prop ? 'Enter the sample size and either the number of successes or the sample percentage.' : 'Enter the sample size, the sample mean and the sample standard deviation.'; out.textContent = ''; hideCards(); st.last = null; setActions(false); return; }
    var r = prop ? E.solveMoeProportion(v) : E.solveMoeMean(v);
    if (!r.ok) {
      msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; hideCards(); st.last = null; setActions(false);
      var id = { cl: $('ss-cl').value === 'custom' ? 'ss-cl-custom' : 'ss-cl', n: 'ss-n', x: 'ss-x', p: 'ss-p', N: 'ss-N', mean: 'ss-mean', sd: 'ss-sd' }[r.field]; if (id) $(id).classList.add('bad'); return;
    }
    msg.className = 'msg hint'; msg.textContent = '';
    var f = E.fmt, I = E.fmtInt, h = '';
    if (prop) {
      var w = r.recommended;
      h += '<section class="card res" aria-label="Result"><div class="sub">Margin of error (normal approximation)</div><div class="big" id="ss-big">\u00b1' + f(r.moe * 100, 2) + ' percentage points</div>';
      h += '<div class="sub">Sample proportion ' + f(r.p * 100, 2) + '% from n = ' + I(r.n) + (r.fpcApplied ? ', population ' + I(r.N) : '') + ', ' + clean(r.cl, 4) + '% confidence</div>';
      if (w) h += '<div class="pair"><div class="box"><span class="note">Wilson interval (recommended)</span><br><b>' + pc(w.lo) + ' to ' + pc(w.hi) + '</b></div><div class="box"><span class="note">Standard error</span><br><b>' + f(r.se * 100, 3) + ' pp</b></div><div class="box"><span class="note">Critical value z</span><br><b>' + f(r.z, 4) + '</b></div><div class="box"><span class="note">Sample as share of population</span><br><b>' + (r.N === null ? '\u2014' : f(r.n / r.N * 100, 2) + '%') + '</b></div></div>';
      if (r.warnings.length) h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      if (r.intervals) {
        h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: confidence interval by method"><table><thead><tr><th>Method</th><th class="r">Lower</th><th class="r">Upper</th><th class="r">Half-width</th></tr></thead><tbody>';
        ['wald', 'wilson', 'ac', 'cp'].forEach(function (k) { var i = r.intervals[k]; h += '<tr' + (k === 'wilson' ? ' class="hi"' : '') + '><td>' + esc(i.name) + (k === 'wilson' ? ' (recommended)' : '') + '</td><td class="r">' + pc(i.lo) + '</td><td class="r">' + pc(i.hi) + '</td><td class="r">' + f((i.hi - i.lo) / 2 * 100, 3) + ' pp</td></tr>'; });
        h += '</tbody></table></div><p class="note">Wald is the simple p\u0302 \u00b1 margin. It is shown for comparison and can fail for small samples or proportions near 0% or 100%. Wilson is the default recommendation, Agresti-Coull is a close alternative and Clopper-Pearson is conservative (guaranteed coverage).</p>';
      }
      h += '</section>';
    } else {
      var u = r.unit ? ' ' + r.unit : '';
      h += '<section class="card res" aria-label="Result"><div class="sub">Margin of error for the mean</div><div class="big" id="ss-big">\u00b1' + f(r.moe, 4) + esc(u) + '</div>';
      h += '<div class="sub">Confidence interval ' + f(r.lo, 4) + ' to ' + f(r.hi, 4) + esc(u) + ' at ' + clean(r.cl, 4) + '% (' + (r.method === 't' ? 'Student\u2019s t, df ' + I(r.df) : 'normal z') + ')</div>';
      h += '<div class="pair"><div class="box"><span class="note">Sample mean</span><br><b>' + f(r.mean, 4) + '</b></div><div class="box"><span class="note">Standard error</span><br><b>' + f(r.se, 4) + '</b></div><div class="box"><span class="note">Critical value ' + (r.method === 't' ? 't' : 'z') + '</span><br><b>' + f(r.crit, 4) + '</b></div><div class="box"><span class="note">Degrees of freedom</span><br><b>' + I(r.df) + '</b></div></div>';
      h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: z and t margins"><table><thead><tr><th>Distribution</th><th class="r">Critical value</th><th class="r">Margin</th><th class="r">Lower</th><th class="r">Upper</th></tr></thead><tbody>';
      [['Student\u2019s t (df ' + I(r.df) + ')', r.t, r.tMoe, r.method === 't'], ['Normal z', r.z, r.zMoe, r.method === 'z']].forEach(function (x) { h += '<tr' + (x[3] ? ' class="hi"' : '') + '><td>' + esc(x[0]) + '</td><td class="r">' + f(x[1], 4) + '</td><td class="r">\u00b1' + f(x[2], 4) + '</td><td class="r">' + f(r.mean - x[2], 4) + '</td><td class="r">' + f(r.mean + x[2], 4) + '</td></tr>'; });
      h += '</tbody></table></div></section>';
    }
    out.innerHTML = h;
    $('ss-work').innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('ss-work-card').hidden = false;
    drawChart(r, prop); $('ss-chart-card').hidden = false; st.last = { r: r, v: v }; setActions(true);
  }
  function mk(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }
  function drawChart(r, prop) {
    var svg = $('ss-svg'); svg.textContent = ''; var W = 560, H = 230, L = 150, R = 20, T = 14, B = 34, rows, lo, hi, centre;
    if (prop) { if (!r.intervals) { $('ss-chart-card').hidden = true; return; } rows = ['wald', 'wilson', 'ac', 'cp'].map(function (k) { return { name: r.intervals[k].name.replace(' (normal approximation)', '').replace(' (exact)', ''), lo: r.intervals[k].lo * 100, hi: r.intervals[k].hi * 100 }; }); centre = r.p * 100; }
    else { rows = [{ name: 'Student\u2019s t', lo: r.mean - r.tMoe, hi: r.mean + r.tMoe }, { name: 'Normal z', lo: r.mean - r.zMoe, hi: r.mean + r.zMoe }]; centre = r.mean; }
    lo = Math.min.apply(null, rows.map(function (x) { return x.lo; })); hi = Math.max.apply(null, rows.map(function (x) { return x.hi; })); var pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad; if (prop) { lo = Math.max(0, lo); hi = Math.min(100, hi); }
    var X = function (x) { return L + (x - lo) / (hi - lo) * (W - L - R); }, rh = (H - T - B) / rows.length, i;
    for (i = 0; i <= 4; i++) { var xv = lo + (hi - lo) * i / 4, xx = X(xv); svg.appendChild(mk('line', { x1: xx, x2: xx, y1: T, y2: H - B, 'class': 'ssg' })); svg.appendChild(mk('text', { x: xx, y: H - B + 16, 'text-anchor': 'middle', 'class': 'sst' }, E.fmt(xv, prop ? 1 : 3) + (prop ? '%' : ''))); }
    rows.forEach(function (row, k) { var y = T + rh * k + rh / 2; svg.appendChild(mk('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', 'class': 'sst2' }, row.name)); svg.appendChild(mk('line', { x1: X(row.lo), x2: X(row.hi), y1: y, y2: y, 'class': 'ssl' })); svg.appendChild(mk('line', { x1: X(row.lo), x2: X(row.lo), y1: y - 7, y2: y + 7, 'class': 'ssl' })); svg.appendChild(mk('line', { x1: X(row.hi), x2: X(row.hi), y1: y - 7, y2: y + 7, 'class': 'ssl' })); });
    svg.appendChild(mk('line', { x1: X(centre), x2: X(centre), y1: T, y2: H - B, 'class': 'ssd' }));
    $('ss-chart-note').textContent = prop ? 'Each bar is the confidence interval from one method. The dashed line is the sample proportion. Bars that differ noticeably show where the simple Wald interval is unreliable.' : 'The dashed line is the sample mean. The t interval is wider than the z interval because the standard deviation is estimated from a limited sample.';
  }
  function resultText() {
    var s = st.last; if (!s) return ''; var r = s.r, f = E.fmt, L = [];
    if (r.mode === 'moe-proportion') {
      L.push('Elecmetric Margin of Error Calculator: proportion'); L.push('n = ' + E.fmtInt(r.n) + ', sample proportion = ' + f(r.p * 100, 3) + '%, confidence = ' + clean(r.cl, 4) + '%' + (r.N !== null ? ', population = ' + E.fmtInt(r.N) : ''));
      L.push('Margin of error (normal approximation) = \u00b1' + f(r.moe * 100, 3) + ' percentage points');
      if (r.intervals) ['wald', 'wilson', 'ac', 'cp'].forEach(function (k) { L.push(r.intervals[k].name + ': ' + f(r.intervals[k].lo * 100, 3) + '% to ' + f(r.intervals[k].hi * 100, 3) + '%'); });
    } else {
      L.push('Elecmetric Margin of Error Calculator: mean'); L.push('n = ' + E.fmtInt(r.n) + ', mean = ' + f(r.mean, 4) + ', s = ' + f(r.sd, 4) + (r.unit ? ' ' + r.unit : '') + ', confidence = ' + clean(r.cl, 4) + '%');
      L.push('Margin of error = \u00b1' + f(r.moe, 4) + ' (' + (r.method === 't' ? 't' : 'z') + ' = ' + f(r.crit, 4) + ')'); L.push('Confidence interval = ' + f(r.lo, 4) + ' to ' + f(r.hi, 4));
    }
    L.push(''); L.push('Working:'); r.steps.forEach(function (x, i) { L.push((i + 1) + '. ' + x); }); return L.join('\n');
  }
  function csvText() {
    var s = st.last; if (!s) return ''; var r = s.r, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, rows;
    if (r.mode === 'moe-proportion') { rows = [['Field', 'Value'], ['Calculator', 'Margin of error: proportion'], ['n', r.n], ['Sample proportion (%)', clean(r.p * 100, 8)], ['Confidence level (%)', clean(r.cl, 6)], ['Population size', r.N === null ? 'unlimited' : r.N], ['Margin of error (percentage points)', clean(r.moe * 100, 8)]];
      if (r.intervals) ['wald', 'wilson', 'ac', 'cp'].forEach(function (k) { rows.push([r.intervals[k].name + ' lower (%)', clean(r.intervals[k].lo * 100, 8)]); rows.push([r.intervals[k].name + ' upper (%)', clean(r.intervals[k].hi * 100, 8)]); }); }
    else rows = [['Field', 'Value'], ['Calculator', 'Margin of error: mean'], ['n', r.n], ['Sample mean', clean(r.mean, 10)], ['Standard deviation', clean(r.sd, 10)], ['Unit', r.unit], ['Confidence level (%)', clean(r.cl, 6)], ['Method', r.method], ['Critical value', clean(r.crit, 10)], ['Margin of error', clean(r.moe, 10)], ['Lower limit', clean(r.lo, 10)], ['Upper limit', clean(r.hi, 10)]];
    return rows.map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  function download(name, text, type) { try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('Downloaded ' + name); } catch (e) { flash('Download is not available in this browser.'); } }
  var histMem = [];
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* kept in memory */ } }
  function renderHist() { var h = loadHist(), host = $('ss-hist'); host.textContent = ''; $('ss-hist-card').hidden = !h.length; h.forEach(function (e) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.text; b.addEventListener('click', function () { write(e.v); run(); }); li.appendChild(b); host.appendChild(li); }); }
  ['ss-kind', 'ss-cl', 'ss-cl-custom', 'ss-n', 'ss-input', 'ss-x', 'ss-p', 'ss-N', 'ss-mean', 'ss-sd', 'ss-method', 'ss-unit'].forEach(function (id) { $(id).addEventListener('input', run); $(id).addEventListener('change', run); });
  $('ss-reset').addEventListener('click', function () { write(BLANK); run(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { write(TRY[b.getAttribute('data-try')]); run(); }); });
  $('ss-copy').addEventListener('click', function () { var t = resultText(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Copied.'); }, function () { flash('Copy was blocked by the browser.'); }); else flash('Copy is not available in this browser.'); });
  $('ss-csv').addEventListener('click', function () { download('margin-of-error.csv', csvText(), 'text/csv;charset=utf-8'); });
  $('ss-print').addEventListener('click', function () { window.print(); });
  $('ss-save').addEventListener('click', function () { var s = st.last; if (!s) return; var r = s.r, h = loadHist(); h.unshift({ v: s.v, text: (r.mode === 'moe-proportion' ? 'p ' + clean(r.p * 100, 3) + '%, n ' + E.fmtInt(r.n) + ' \u2192 \u00b1' + clean(r.moe * 100, 3) + ' pp' : 'mean ' + clean(r.mean, 4) + ', n ' + E.fmtInt(r.n) + ' \u2192 \u00b1' + clean(r.moe, 4)) + ' at ' + clean(r.cl, 4) + '%' }); saveHist(h.slice(0, 12)); renderHist(); flash('Saved to history.'); });
  $('ss-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
  write(BLANK); renderHist(); run();
})();
