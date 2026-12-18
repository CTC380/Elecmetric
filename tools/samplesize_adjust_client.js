/* Elecmetric Sample Size Calculator client (Mode 05: Sample Size Adjustment). Uses the SS engine (tools/samplesize_engine.js), inlined before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.SS, SVGNS = 'http://www.w3.org/2000/svg', HKEY = 'elecmetric.samplesize.adjust.history.v1';
  var st = { last: null };
  var BLANK = { mode: 'forward', n: '', deffType: 'direct', deff: '1', m: '', icc: '', N: '', k: '1', elig: '100', resp: '', ret: '100', contacts: '', cl: '95' };
  var TRY = {
    resp: { mode: 'forward', n: '385', deffType: 'direct', deff: '1', m: '', icc: '', N: '', k: '1', elig: '100', resp: '70', ret: '100', contacts: '', cl: '95' },
    cluster: { mode: 'forward', n: '385', deffType: 'cluster', deff: '1', m: '10', icc: '0.05', N: '', k: '1', elig: '100', resp: '60', ret: '100', contacts: '', cl: '95' },
    long: { mode: 'forward', n: '128', deffType: 'direct', deff: '1', m: '', icc: '', N: '', k: '1', elig: '90', resp: '65', ret: '80', contacts: '', cl: '95' },
    sub: { mode: 'forward', n: '385', deffType: 'direct', deff: '1', m: '', icc: '', N: '', k: '4', elig: '100', resp: '50', ret: '100', contacts: '', cl: '95' },
    fin: { mode: 'forward', n: '385', deffType: 'direct', deff: '1.5', m: '', icc: '', N: '2000', k: '1', elig: '100', resp: '60', ret: '100', contacts: '', cl: '95' },
    exp: { mode: 'expected', n: '', deffType: 'direct', deff: '1.5', m: '', icc: '', N: '', k: '1', elig: '100', resp: '40', ret: '100', contacts: '1500', cl: '95' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }
  function read() { return { mode: $('ss-mode').value, n: $('ss-n').value, deffType: $('ss-dtype').value, deff: $('ss-deff').value, m: $('ss-m').value, icc: $('ss-icc').value, N: $('ss-N').value, k: $('ss-k').value, elig: $('ss-elig').value, resp: $('ss-resp').value, ret: $('ss-ret').value, contacts: $('ss-contacts').value, cl: $('ss-cl').value }; }
  function write(v) { $('ss-mode').value = v.mode; $('ss-n').value = v.n; $('ss-dtype').value = v.deffType; $('ss-deff').value = v.deff; $('ss-m').value = v.m; $('ss-icc').value = v.icc; $('ss-N').value = v.N; $('ss-k').value = v.k; $('ss-elig').value = v.elig; $('ss-resp').value = v.resp; $('ss-ret').value = v.ret; $('ss-contacts').value = v.contacts; $('ss-cl').value = v.cl; sync(); }
  function sync() {
    var fwd = $('ss-mode').value === 'forward', cluster = $('ss-dtype').value === 'cluster';
    $('ss-n-wrap').hidden = !fwd; $('ss-contacts-wrap').hidden = fwd; $('ss-cl-wrap').hidden = fwd; $('ss-deff-wrap').hidden = cluster; $('ss-cluster-wrap').hidden = !cluster;
    $('ss-N-label').textContent = fwd ? 'Population size per group (optional)' : 'Population size per group (optional, for the margin)';
  }
  function setActions(on) { ['ss-copy', 'ss-csv', 'ss-save', 'ss-print'].forEach(function (id) { $(id).disabled = !on; }); }
  function flash(t) { var n = $('ss-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function hideCards() { $('ss-work-card').hidden = true; $('ss-chart-card').hidden = true; }
  function run() {
    var v = read(), msg = $('ss-msg'), out = $('ss-out'), fwd = v.mode === 'forward'; sync();
    ['ss-n', 'ss-deff', 'ss-m', 'ss-icc', 'ss-N', 'ss-k', 'ss-elig', 'ss-resp', 'ss-ret', 'ss-contacts', 'ss-cl'].forEach(function (id) { $(id).classList.remove('bad'); });
    var need = fwd ? [v.n, v.resp] : [v.contacts, v.resp];
    if (need.some(function (s) { return String(s).trim() === ''; })) { msg.className = 'msg hint'; msg.textContent = fwd ? 'Enter the base sample size and at least the expected response rate.' : 'Enter the number of people you can contact and the expected response rate.'; out.textContent = ''; hideCards(); st.last = null; setActions(false); return; }
    var r = E.solveAdjust(v);
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; hideCards(); st.last = null; setActions(false); var id = { n: 'ss-n', deff: 'ss-deff', m: 'ss-m', icc: 'ss-icc', N: 'ss-N', k: 'ss-k', elig: 'ss-elig', resp: 'ss-resp', ret: 'ss-ret', contacts: 'ss-contacts', cl: 'ss-cl' }[r.field]; if (id) $(id).classList.add('bad'); return; }
    msg.className = 'msg hint'; msg.textContent = '';
    var f = E.fmt, I = E.fmtInt, h = '';
    if (fwd) {
      h += '<section class="card res" aria-label="Result"><div class="sub">People you need to contact</div><div class="big" id="ss-big">' + I(r.contacts) + '</div><div class="sub">to end up with ' + I(r.completed) + ' completed observations (' + f(r.inflation, 2) + ' contacts for every completed one)</div>';
      h += '<div class="pair"><div class="box"><span class="note">Base sample size</span><br><b>' + f(r.n0, 2) + '</b></div><div class="box"><span class="note">Design effect</span><br><b>' + f(r.deff, 3) + '</b></div><div class="box"><span class="note">Completed needed' + (r.k > 1 ? ' (all groups)' : '') + '</span><br><b>' + I(r.completed) + '</b></div><div class="box"><span class="note">Pipeline yield</span><br><b>' + f(r.rate * 100, 1) + '%</b></div></div>';
      h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: from base size to contacts"><table><thead><tr><th>Stage</th><th class="r">Number</th></tr></thead><tbody>';
      var rows = [['Base sample size (simple random sampling)', f(r.n0, 2)], ['After design effect \u00d7 ' + f(r.deff, 3), f(r.nD, 2)], ['After finite population correction' + (r.N === null ? ' (none)' : ''), f(r.nF, 2)], ['Completed per group (rounded up)', I(r.perGroup)]];
      if (r.k > 1) rows.push(['Completed in total across ' + I(r.k) + ' groups', I(r.completed)]);
      rows.push(['People to contact', I(r.contacts)], ['Expected eligible (' + f(r.elig * 100, 1) + '%)', f(r.eligible, 1)], ['Expected to respond (' + f(r.resp * 100, 1) + '%)', f(r.responded, 1)], ['Expected to complete (' + f(r.ret * 100, 1) + ' % retention)', f(r.retained, 1)]);
      rows.forEach(function (x, i) { h += '<tr' + (x[0].indexOf('People to contact') === 0 ? ' class="hi"' : '') + '><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td></tr>'; });
      h += '</tbody></table></div><p class="note">Stage counts after contact are expected values and are not rounded. Start from the base size given by Mode 01 or Mode 02 (unrounded n\u2080 is best).</p></section>';
    } else {
      h += '<section class="card res" aria-label="Result"><div class="sub">Expected completed observations</div><div class="big" id="ss-big">' + f(r.expected, 0) + '</div><div class="sub">from ' + I(r.contacts) + ' people contacted at ' + f(r.rate * 100, 1) + '% pipeline yield' + (r.k > 1 ? ', ' + f(r.perGroup, 1) + ' per group' : '') + '</div>';
      h += '<div class="pair"><div class="box"><span class="note">Expected completed</span><br><b>' + f(r.expected, 1) + '</b></div><div class="box"><span class="note">Design effect</span><br><b>' + f(r.deff, 3) + '</b></div><div class="box"><span class="note">Effective sample size' + (r.k > 1 ? ' per group' : '') + '</span><br><b>' + f(r.neff, 1) + '</b></div><div class="box"><span class="note">Margin at 50%, ' + (r.cl === null ? 'n/a' : clean(r.cl, 4) + '%') + '</span><br><b>' + (r.moe === null ? '\u2014' : '\u00b1' + f(r.moe * 100, 2) + ' pp') + '</b></div></div>';
      h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    }
    out.innerHTML = h;
    $('ss-work').innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('ss-work-card').hidden = false;
    drawChart(r, fwd); $('ss-chart-card').hidden = false; st.last = { r: r, v: v }; setActions(true);
  }
  function mk(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }
  function drawChart(r, fwd) {
    var svg = $('ss-svg'); svg.textContent = ''; var W = 560, L = 170, R = 70, T = 10, bars, i;
    if (fwd) bars = [['Base size', r.n0], ['After design effect', r.nD], ['After population correction', r.nF], ['Completed needed', r.completed], ['People to contact', r.contacts]];
    else { var c = r.contacts; bars = [['Contacted', c], ['Eligible', c * r.elig], ['Responded', c * r.elig * r.resp], ['Completed', r.expected]]; }
    var max = Math.max.apply(null, bars.map(function (b) { return b[1]; })), rh = 40, H = T + rh * bars.length + 10; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    bars.forEach(function (b, k) { var y = T + k * rh, w = Math.max(2, (W - L - R) * b[1] / max); svg.appendChild(mk('text', { x: L - 8, y: y + 21, 'text-anchor': 'end', 'class': 'sst2' }, b[0])); svg.appendChild(mk('rect', { x: L, y: y + 6, width: w, height: 22, rx: 3, 'class': k === bars.length - 1 && fwd ? 'ssb2' : 'ssb' })); svg.appendChild(mk('text', { x: L + w + 6, y: y + 22, 'class': 'sst' }, E.fmtInt(Math.round(b[1])))); });
    $('ss-chart-note').textContent = fwd ? 'Each bar is the number needed at that stage. The design effect and low response rates both enlarge the sample you must recruit.' : 'The funnel shows how many of the people you contact are expected to be eligible, respond and complete.';
  }
  function resultText() {
    var s = st.last; if (!s) return ''; var r = s.r, f = E.fmt, L = [];
    L.push('Elecmetric Sample Size Adjustment Calculator');
    if (r.mode === 'forward') { L.push('Base sample size = ' + f(r.n0, 2)); L.push('Design effect = ' + f(r.deff, 3)); L.push('Population size per group = ' + (r.N === null ? 'unlimited' : E.fmtInt(r.N))); L.push('Groups = ' + E.fmtInt(r.k)); L.push('Eligibility / response / retention = ' + f(r.elig * 100, 1) + '% / ' + f(r.resp * 100, 1) + '% / ' + f(r.ret * 100, 1) + '%'); L.push('Completed needed = ' + E.fmtInt(r.completed)); L.push('People to contact = ' + E.fmtInt(r.contacts)); }
    else { L.push('People contacted = ' + E.fmtInt(r.contacts)); L.push('Pipeline yield = ' + f(r.rate * 100, 2) + '%'); L.push('Expected completed = ' + f(r.expected, 1)); L.push('Effective sample size = ' + f(r.neff, 1)); if (r.moe !== null) L.push('Margin of error at 50% = ' + f(r.moe * 100, 2) + ' percentage points at ' + clean(r.cl, 4) + '% confidence'); }
    L.push(''); L.push('Working:'); r.steps.forEach(function (x, i) { L.push((i + 1) + '. ' + x); }); return L.join('\n');
  }
  function csvText() {
    var s = st.last; if (!s) return ''; var r = s.r, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, rows;
    if (r.mode === 'forward') rows = [['Field', 'Value'], ['Base sample size', clean(r.n0, 8)], ['Design effect', clean(r.deff, 8)], ['Population per group', r.N === null ? 'unlimited' : r.N], ['Groups', r.k], ['Eligibility (%)', clean(r.elig * 100, 6)], ['Response (%)', clean(r.resp * 100, 6)], ['Retention (%)', clean(r.ret * 100, 6)], ['After design effect', clean(r.nD, 8)], ['After population correction', clean(r.nF, 8)], ['Completed needed', r.completed], ['People to contact', r.contacts]];
    else rows = [['Field', 'Value'], ['People contacted', r.contacts], ['Pipeline yield (%)', clean(r.rate * 100, 6)], ['Design effect', clean(r.deff, 8)], ['Expected completed', clean(r.expected, 6)], ['Effective sample size', clean(r.neff, 6)], ['Margin at 50% (percentage points)', r.moe === null ? '' : clean(r.moe * 100, 6)]];
    return rows.map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  function download(name, text, type) { try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('Downloaded ' + name); } catch (e) { flash('Download is not available in this browser.'); } }
  var histMem = [];
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* kept in memory */ } }
  function renderHist() { var h = loadHist(), host = $('ss-hist'); host.textContent = ''; $('ss-hist-card').hidden = !h.length; h.forEach(function (e) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.text; b.addEventListener('click', function () { write(e.v); run(); }); li.appendChild(b); host.appendChild(li); }); }
  ['ss-mode', 'ss-n', 'ss-dtype', 'ss-deff', 'ss-m', 'ss-icc', 'ss-N', 'ss-k', 'ss-elig', 'ss-resp', 'ss-ret', 'ss-contacts', 'ss-cl'].forEach(function (id) { $(id).addEventListener('input', run); $(id).addEventListener('change', run); });
  $('ss-reset').addEventListener('click', function () { write(BLANK); run(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { write(TRY[b.getAttribute('data-try')]); run(); }); });
  $('ss-copy').addEventListener('click', function () { var t = resultText(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Copied.'); }, function () { flash('Copy was blocked by the browser.'); }); else flash('Copy is not available in this browser.'); });
  $('ss-csv').addEventListener('click', function () { download('sample-size-adjustment.csv', csvText(), 'text/csv;charset=utf-8'); });
  $('ss-print').addEventListener('click', function () { window.print(); });
  $('ss-save').addEventListener('click', function () { var s = st.last; if (!s) return; var r = s.r, h = loadHist(); h.unshift({ v: s.v, text: r.mode === 'forward' ? 'base ' + clean(r.n0, 2) + ', yield ' + clean(r.rate * 100, 1) + '% \u2192 contact ' + E.fmtInt(r.contacts) : E.fmtInt(r.contacts) + ' contacted \u2192 ' + clean(r.expected, 1) + ' completed' }); saveHist(h.slice(0, 12)); renderHist(); flash('Saved to history.'); });
  $('ss-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
  write(BLANK); renderHist(); run();
})();
