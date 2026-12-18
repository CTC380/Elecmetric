/* Elecmetric Sample Size Calculator client (Mode 06: Comparison & Research Planner). Uses the SS engine (tools/samplesize_engine.js), inlined before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.SS, SVGNS = 'http://www.w3.org/2000/svg', HKEY = 'elecmetric.samplesize.plan.history.v1';
  var st = { last: null };
  var BLANK = { kind: 'prop', method: 'z', cl: '95', moe: '', p: '50', sd: '', N: '', deff: '1', resp: '100', listCl: '', listMoe: '', listN: '', listP: '', listSd: '', show: 'n' };
  var TRY = {
    survey: { kind: 'prop', method: 'z', cl: '95', moe: '5', p: '50', sd: '', N: '', deff: '1', resp: '100', listCl: '', listMoe: '', listN: '', listP: '', listSd: '', show: 'n' },
    recruit: { kind: 'prop', method: 'z', cl: '95', moe: '5', p: '50', sd: '', N: '', deff: '1.5', resp: '55', listCl: '', listMoe: '', listN: '', listP: '', listSd: '', show: 'both' },
    pop: { kind: 'prop', method: 'z', cl: '95', moe: '5', p: '50', sd: '', N: '1000', deff: '1', resp: '100', listCl: '90, 95, 99', listMoe: '2, 3, 5, 10', listN: 'unlimited, 200, 500, 1000, 2500', listP: '10, 30, 50', listSd: '', show: 'n' },
    volt: { kind: 'mean', method: 't', cl: '95', moe: '2', p: '', sd: '12', N: '', deff: '1', resp: '100', listCl: '', listMoe: '1, 2, 4', listN: '', listP: '', listSd: '', show: 'n' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }
  var FIELDS = ['kind', 'method', 'cl', 'moe', 'p', 'sd', 'N', 'deff', 'resp', 'listCl', 'listMoe', 'listN', 'listP', 'listSd', 'show'];
  function read() { var v = {}; FIELDS.forEach(function (f) { v[f] = $('ss-' + f).value; }); return v; }
  function write(v) { FIELDS.forEach(function (f) { $('ss-' + f).value = v[f] === undefined ? '' : v[f]; }); sync(); }
  function sync() {
    var mean = $('ss-kind').value === 'mean'; $('ss-p-wrap').hidden = mean; $('ss-sd-wrap').hidden = !mean; $('ss-method-wrap').hidden = !mean; $('ss-listP-wrap').hidden = mean; $('ss-listSd-wrap').hidden = !mean;
    $('ss-moe-label').textContent = mean ? 'Base margin of error (measurement units)' : 'Base margin of error (percentage points)';
  }
  function setActions(on) { ['ss-copy', 'ss-csv', 'ss-save', 'ss-print'].forEach(function (id) { $(id).disabled = !on; }); }
  function flash(t) { var n = $('ss-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function hideCards() { $('ss-results').hidden = true; }
  var I = E.fmtInt, F = E.fmt;
  function cellHtml(c, show, hi) {
    if (c.err) return '<td class="r" title="' + esc(c.err) + '">\u2014</td>';
    var main = show === 'contacts' ? c.contacts : c.n, h = '<td class="r' + (hi ? ' ssbase' : '') + '"><b>' + I(main) + '</b>';
    if (show === 'both') h += '<br><span class="note">' + I(c.contacts) + ' to contact</span>';
    return h + '</td>';
  }
  function labelM(r, m) { return r.kind === 'prop' ? '\u00b1' + clean(m, 4) + '%' : '\u00b1' + clean(m, 4); }
  function eq(a, b) { return Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a)); }
  function render(r, show) {
    var T = r.tables, h = '', prop = r.kind === 'prop', nm = show === 'contacts' ? 'People to contact' : 'Completed observations';
    h += '<section class="card"><h2 style="margin-top:0">Grid: confidence level against margin of error</h2><p class="note">' + nm + (show === 'both' ? ' (with people to contact below)' : '') + '. The base case is shaded.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: confidence level against margin of error"><table><thead><tr><th>Confidence</th>' + T.confMargin.cols.map(function (m) { return '<th class="r">' + esc(labelM(r, m)) + '</th>'; }).join('') + '</tr></thead><tbody>';
    T.confMargin.rows.forEach(function (c, i) { h += '<tr><td>' + clean(c, 4) + '%</td>' + T.confMargin.cells[i].map(function (cell, j) { return cellHtml(cell, show, eq(c, r.base.cl) && eq(T.confMargin.cols[j], r.base.moe)); }).join('') + '</tr>'; }); h += '</tbody></table></div></section>';
    h += '<section class="card"><h2 style="margin-top:0">Population size comparison</h2><p class="note">At ' + clean(r.base.cl, 4) + '% confidence and a margin of ' + esc(labelM(r, r.base.moe)) + '. A smaller population needs a smaller sample.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: population size comparison"><table><thead><tr><th>Population size</th><th class="r">Sample' + (show === 'n' ? '' : ' / contacts') + '</th><th class="r">Share of population</th></tr></thead><tbody>';
    T.population.list.forEach(function (n, i) { var c = T.population.cells[i]; h += '<tr><td>' + (n === null ? 'Unlimited' : I(n)) + '</td>' + cellHtml(c, show, (n === null && r.base.N === null) || n === r.base.N) + '<td class="r">' + (c.err || n === null ? '\u2014' : F(c.n / n * 100, 2) + '%') + '</td></tr>'; }); h += '</tbody></table></div></section>';
    h += '<section class="card"><h2 style="margin-top:0">' + (prop ? 'Expected proportion comparison' : 'Standard deviation comparison') + '</h2><p class="note">' + (prop ? 'The sample is largest at 50%. If you know the proportion is far from 50%, a smaller sample may be enough, but a wrong guess widens your real margin.' : 'The sample grows with the square of the standard deviation, so a modest error in the estimate matters.') + '</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table of parameter comparison"><table><thead><tr><th>' + (prop ? 'Expected proportion' : 'Standard deviation') + '</th><th class="r">Sample' + (show === 'n' ? '' : ' / contacts') + '</th></tr></thead><tbody>';
    T.param.list.forEach(function (v, i) { h += '<tr><td>' + clean(v, 4) + (prop ? '%' : '') + '</td>' + cellHtml(T.param.cells[i], show, eq(v, prop ? r.base.p : r.base.sd)) + '</tr>'; }); h += '</tbody></table></div></section>';
    h += '<section class="card"><h2 style="margin-top:0">Sensitivity to the margin of error</h2><p class="note">How the sample changes as the precision target changes, relative to the base case of ' + I(r.base.n) + '.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: sensitivity to margin of error"><table><thead><tr><th>Margin of error</th><th class="r">Sample' + (show === 'n' ? '' : ' / contacts') + '</th><th class="r">Compared with base</th></tr></thead><tbody>';
    T.sensitivity.list.forEach(function (m, i) { var c = T.sensitivity.cells[i]; h += '<tr><td>' + esc(labelM(r, m)) + '</td>' + cellHtml(c, show, eq(m, r.base.moe)) + '<td class="r">' + (c.err ? '\u2014' : F(c.n / r.base.n, 2) + ' \u00d7') + '</td></tr>'; }); h += '</tbody></table></div></section>';
    $('ss-tables').innerHTML = h;
  }
  function run() {
    var v = read(), msg = $('ss-msg'); sync();
    ['ss-cl', 'ss-moe', 'ss-p', 'ss-sd', 'ss-N', 'ss-deff', 'ss-resp', 'ss-listCl', 'ss-listMoe', 'ss-listN', 'ss-listP', 'ss-listSd'].forEach(function (id) { $(id).classList.remove('bad'); });
    var need = [v.cl, v.moe, v.kind === 'prop' ? v.p : v.sd]; if (need.some(function (s) { return String(s).trim() === ''; })) { msg.className = 'msg hint'; msg.textContent = 'Enter the base confidence level, margin of error and ' + (v.kind === 'prop' ? 'expected proportion' : 'standard deviation') + ' to build the comparison.'; hideCards(); st.last = null; setActions(false); return; }
    var r = E.buildPlan(v);
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; hideCards(); st.last = null; setActions(false); var id = $('ss-' + r.field); if (id) id.classList.add('bad'); return; }
    msg.className = 'msg hint'; msg.textContent = '';
    var b = r.base, prop = r.kind === 'prop';
    $('ss-summary').innerHTML = '<div class="sub">Base case: ' + clean(b.cl, 4) + '% confidence, margin ' + esc(labelM(r, b.moe)) + ', ' + (prop ? 'expected proportion ' + clean(b.p, 4) + '%' : 'standard deviation ' + clean(b.sd, 4) + ' (' + (r.method === 't' ? 't method' : 'z method') + ')') + ', population ' + (b.N === null ? 'unlimited' : I(b.N)) + '</div><div class="big" id="ss-big">' + I(b.n) + '</div><div class="sub">completed observations' + (r.resp < 100 || r.deff !== 1 ? ' \u2192 ' + I(b.contacts) + ' people to contact (response ' + clean(r.resp, 4) + '%, design effect ' + clean(r.deff, 4) + ')' : '') + '</div>';
    $('ss-warn').innerHTML = r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    $('ss-rep-head').innerHTML = '<h2>Research planning report</h2><p>Generated ' + esc(new Date().toISOString().slice(0, 10)) + ' by the Elecmetric Sample Size Comparison Planner. ' + ($('ss-summary').textContent) + '</p>';
    render(r, v.show); drawChart(r); $('ss-results').hidden = false; st.last = { r: r, v: v }; setActions(true);
  }
  function mk(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }
  function drawChart(r) {
    var svg = $('ss-svg'); svg.textContent = ''; var W = 560, H = 280, L = 58, R = 16, T = 14, B = 52, cs = r.curves.filter(function (c) { return c.pts.length > 1; }); if (!cs.length) return;
    var emin = cs[0].pts[0].e, emax = cs[0].pts[cs[0].pts.length - 1].e, all = [], i; cs.forEach(function (c) { c.pts.forEach(function (p) { all.push(p.n); }); }); all.push(r.base.n);
    var nmin = Math.max(1, Math.min.apply(null, all)), nmax = Math.max.apply(null, all), ly0 = Math.floor(Math.log10(nmin)), ly1 = Math.ceil(Math.log10(nmax)); if (ly1 === ly0) ly1++;
    var X = function (x) { return L + (x - emin) / (emax - emin) * (W - L - R); }, Y = function (n) { return T + (1 - (Math.log10(Math.max(1, n)) - ly0) / (ly1 - ly0)) * (H - T - B); };
    for (i = ly0; i <= ly1; i++) { var yy = Y(Math.pow(10, i)); svg.appendChild(mk('line', { x1: L, x2: W - R, y1: yy, y2: yy, 'class': 'ssg' })); svg.appendChild(mk('text', { x: L - 6, y: yy + 4, 'text-anchor': 'end', 'class': 'sst' }, I(Math.pow(10, i)))); }
    for (i = 0; i <= 4; i++) { var ev = emin + (emax - emin) * i / 4; svg.appendChild(mk('text', { x: X(ev), y: H - B + 16, 'text-anchor': 'middle', 'class': 'sst' }, F(ev, ev < 1 ? 3 : 1))); }
    svg.appendChild(mk('text', { x: (L + W - R) / 2, y: H - B + 32, 'text-anchor': 'middle', 'class': 'sst' }, 'Margin of error' + (r.kind === 'prop' ? ' (percentage points)' : '')));
    var cls = ['ssl', 'ssl2', 'ssl3', 'ssl4'];
    cs.forEach(function (c, k) { svg.appendChild(mk('path', { d: c.pts.map(function (p, j) { return (j ? 'L' : 'M') + X(p.e).toFixed(1) + ' ' + Y(p.n).toFixed(1); }).join(' '), 'class': cls[k] })); var lx = L + 8 + k * 110; svg.appendChild(mk('line', { x1: lx, x2: lx + 22, y1: H - 8, y2: H - 8, 'class': cls[k] })); svg.appendChild(mk('text', { x: lx + 28, y: H - 4, 'class': 'sst' }, clean(c.cl, 4) + '%')); });
    svg.appendChild(mk('circle', { cx: X(r.base.moe), cy: Y(r.base.n), r: 5, 'class': 'ssp' }));
  }
  function tableRows(r) {
    var T = r.tables, prop = r.kind === 'prop', rows = [];
    rows.push(['Elecmetric Sample Size Comparison and Research Planner']); rows.push(['Kind', prop ? 'Proportion' : 'Mean (' + r.method + ' method)']); rows.push(['Base confidence (%)', clean(r.base.cl, 6)]); rows.push(['Base margin of error', clean(r.base.moe, 6)]); rows.push([prop ? 'Expected proportion (%)' : 'Standard deviation', clean(prop ? r.base.p : r.base.sd, 6)]);
    rows.push(['Population size', r.base.N === null ? 'unlimited' : r.base.N]); rows.push(['Design effect', clean(r.deff, 6)]); rows.push(['Response rate (%)', clean(r.resp, 6)]); rows.push(['Base completed', r.base.n]); rows.push(['Base people to contact', r.base.contacts]); rows.push([]);
    rows.push(['Confidence by margin: completed']); rows.push(['Confidence (%)'].concat(T.confMargin.cols.map(function (m) { return clean(m, 6); }))); T.confMargin.rows.forEach(function (c, i) { rows.push([clean(c, 6)].concat(T.confMargin.cells[i].map(function (x) { return x.err ? '' : x.n; }))); }); rows.push([]);
    rows.push(['Confidence by margin: people to contact']); rows.push(['Confidence (%)'].concat(T.confMargin.cols.map(function (m) { return clean(m, 6); }))); T.confMargin.rows.forEach(function (c, i) { rows.push([clean(c, 6)].concat(T.confMargin.cells[i].map(function (x) { return x.err ? '' : x.contacts; }))); }); rows.push([]);
    rows.push(['Population size', 'Completed', 'People to contact']); T.population.list.forEach(function (n, i) { var c = T.population.cells[i]; rows.push([n === null ? 'unlimited' : n, c.err ? '' : c.n, c.err ? '' : c.contacts]); }); rows.push([]);
    rows.push([prop ? 'Expected proportion (%)' : 'Standard deviation', 'Completed', 'People to contact']); T.param.list.forEach(function (v, i) { var c = T.param.cells[i]; rows.push([clean(v, 6), c.err ? '' : c.n, c.err ? '' : c.contacts]); }); rows.push([]);
    rows.push(['Margin of error', 'Completed', 'People to contact', 'Compared with base']); T.sensitivity.list.forEach(function (m, i) { var c = T.sensitivity.cells[i]; rows.push([clean(m, 6), c.err ? '' : c.n, c.err ? '' : c.contacts, c.err ? '' : clean(c.n / r.base.n, 4)]); });
    return rows;
  }
  function csvText() { var s = st.last; if (!s) return ''; var q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }; return '\ufeff' + tableRows(s.r).map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n'; }
  function resultText() { var s = st.last; if (!s) return ''; return tableRows(s.r).map(function (x) { return x.join('\t'); }).join('\n'); }
  function download(name, text, type) { try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('Downloaded ' + name); } catch (e) { flash('Download is not available in this browser.'); } }
  var histMem = [];
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* kept in memory */ } }
  function renderHist() { var h = loadHist(), host = $('ss-hist'); host.textContent = ''; $('ss-hist-card').hidden = !h.length; h.forEach(function (e) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.text; b.addEventListener('click', function () { write(e.v); run(); }); li.appendChild(b); host.appendChild(li); }); }
  FIELDS.forEach(function (f) { $('ss-' + f).addEventListener('input', run); $('ss-' + f).addEventListener('change', run); });
  $('ss-reset').addEventListener('click', function () { write(BLANK); run(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { write(TRY[b.getAttribute('data-try')]); run(); }); });
  $('ss-copy').addEventListener('click', function () { var t = resultText(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Copied as tab-separated text, ready to paste into a spreadsheet.'); }, function () { flash('Copy was blocked by the browser.'); }); else flash('Copy is not available in this browser.'); });
  $('ss-csv').addEventListener('click', function () { download('sample-size-planner.csv', csvText(), 'text/csv;charset=utf-8'); });
  $('ss-print').addEventListener('click', function () { window.print(); });
  $('ss-save').addEventListener('click', function () { var s = st.last; if (!s) return; var b = s.r.base, h = loadHist(); h.unshift({ v: s.v, text: (s.r.kind === 'prop' ? 'p ' + clean(b.p, 4) + '%' : 'sd ' + clean(b.sd, 4)) + ', ' + clean(b.cl, 4) + '%, \u00b1' + clean(b.moe, 4) + ' \u2192 ' + I(b.n) }); saveHist(h.slice(0, 12)); renderHist(); flash('Saved to history.'); });
  $('ss-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
  write(BLANK); renderHist(); run();
})();
