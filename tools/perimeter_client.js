/* Elecmetric Perimeter & Boundary client (Mode 02). Uses AREA (units, parsing) and PERIM engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, P = window.PERIM, LU = A.LENGTH_UNITS;
  var SAMPLE = { square: { a: '5' }, rectangle: { l: '8', w: '5' }, triangle: { a: '13', b: '14', c: '15' }, 'right-triangle': { a: '3', b: '4' }, equilateral: { a: '4' }, parallelogram: { b: '10', s: '7' }, trapezoid: { a: '12', b: '6', c: '5', d: '5' }, rhombus: { d1: '10', d2: '8' }, kite: { a: '5', b: '7' }, polygon: { n: '6', s: '2' }, circle: { r: '7' }, semicircle: { r: '4' }, quarter: { r: '4' }, sector: { r: '6', t: '60' }, segment: { r: '6', t: '90' }, annulus: { R: '5', r: '3' }, ellipse: { a: '5', b: '3' } };
  var COORD_SAMPLE = 'A, 0, 0\nB, 10, 0\nC, 9, 8\nD, 2, 6';
  var st = { shape: 'rectangle', vals: {}, units: {}, angle: 'deg', master: 'm', dec: '4', last: null };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
  var tf = function (x) { return String(parseFloat(x.toPrecision(10))); };

  function buildSelect() {
    var sel = $('p-shape'); sel.textContent = '';
    P.SHAPES.forEach(function (s) { var o = document.createElement('option'); o.value = s.id; o.textContent = s.name; sel.appendChild(o); });
    var o = document.createElement('option'); o.value = 'coords'; o.textContent = 'Irregular plot or polygon (coordinates)'; sel.appendChild(o); sel.value = st.shape;
  }
  function unitOpts(sel, cur) { sel.textContent = ''; Object.keys(LU).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LU[k].name; if (k === cur) o.selected = true; sel.appendChild(o); }); }
  function buildForm() {
    var host = $('p-fields'), coords = st.shape === 'coords'; host.textContent = ''; $('p-coord').hidden = !coords; $('p-formula').textContent = coords ? P.solvePolygon('0,0\n1,0\n1,1').formula : P.BY_ID[st.shape].formula;
    if (coords) { return; }
    P.BY_ID[st.shape].fields.forEach(function (f) {
      var w = document.createElement('div'), lab = document.createElement('label'), row = document.createElement('div'), inp = document.createElement('input');
      lab.className = 'ns-l'; lab.htmlFor = 'p-f-' + f.id; lab.textContent = f.label; row.className = 'dwrap'; inp.className = 'in'; inp.id = 'p-f-' + f.id; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('aria-describedby', 'p-msg');
      inp.value = st.vals[f.id] !== undefined ? st.vals[f.id] : ''; inp.addEventListener('input', function () { st.vals[f.id] = inp.value; run(); }); row.appendChild(inp);
      if (f.kind === 'len') { var u = document.createElement('select'); u.className = 'sel'; u.id = 'p-u-' + f.id; u.style.maxWidth = '9.5em'; u.setAttribute('aria-label', f.label + ' unit'); unitOpts(u, st.units[f.id] || st.master); u.addEventListener('change', function () { st.units[f.id] = u.value; run(); }); row.appendChild(u); }
      else if (f.kind === 'ang') { var a = document.createElement('select'); a.className = 'sel'; a.style.maxWidth = '9.5em'; a.setAttribute('aria-label', 'Angle unit'); [['deg', 'degrees (\u00b0)'], ['rad', 'radians (rad)']].forEach(function (p) { var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; if (p[0] === st.angle) o.selected = true; a.appendChild(o); }); a.addEventListener('change', function () { st.angle = a.value; run(); }); row.appendChild(a); }
      w.appendChild(lab); w.appendChild(row); if (f.hint) { var n = document.createElement('p'); n.className = 'note'; n.style.margin = '2px 0 0'; n.textContent = f.hint; w.appendChild(n); } host.appendChild(w);
    });
  }
  function setShape(id, vals, angle) { if (id !== st.shape || vals) st.vals = {}; st.shape = id; if (vals && id !== 'coords') Object.keys(vals).forEach(function (k) { st.vals[k] = vals[k]; }); if (angle) st.angle = angle; $('p-shape').value = id; buildForm(); if (id === 'coords' && vals && vals.text !== undefined) $('p-text').value = vals.text; run(); }
  function collect() { var vals = {}, units = {}; if (st.shape === 'coords') return { vals: vals, units: units }; P.BY_ID[st.shape].fields.forEach(function (f) { var e = $('p-f-' + f.id); vals[f.id] = e ? e.value : ''; if (f.kind === 'len') units[f.id] = ($('p-u-' + f.id) || {}).value || st.master; }); return { vals: vals, units: units }; }
  function setActions(on) { ['p-copy', 'p-csv'].forEach(function (id) { $(id).disabled = !on; }); }
  function lenName(u) { return u; }
  function run() {
    var c = collect(), msg = $('p-msg'), out = $('p-out'), r, any;
    if (st.shape === 'coords') { var tx = $('p-text').value; any = tx.trim() !== ''; r = any ? P.solvePolygon(tx, $('p-cunit').value) : null; if (any) r.unitKey = $('p-cunit').value; }
    else { any = Object.keys(c.vals).some(function (k) { return String(c.vals[k]).trim() !== ''; }); r = any ? P.solve(st.shape, c.vals, { units: c.units, angle: st.angle, unit: st.master }) : null; }
    if (!any) { msg.className = 'msg hint'; msg.textContent = st.shape === 'coords' ? 'Enter one point per line as x, y. At least 3 points.' : 'Enter the dimensions to see the perimeter. A fraction such as 3/4 or 1 1/2 is accepted.'; out.textContent = ''; $('p-work-card').hidden = true; st.last = null; setActions(false); return; }
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; $('p-work-card').hidden = true; st.last = null; setActions(false); return; }
    msg.className = 'msg hint'; msg.textContent = r.warnings.join(' ');
    var dec = st.dec, same = st.shape === 'coords' ? r.unitKey : (function () { var us = Object.keys(c.units).map(function (k) { return c.units[k]; }); return us.length && us.every(function (u) { return u === us[0]; }) ? us[0] : null; })();
    var pu = $('p-ounit').value === 'same' ? (same || st.master) : $('p-ounit').value, val = A.convertLength(r.perimM, pu);
    var h = '<section class="card res" aria-label="Result"><div class="sub">' + esc(r.shape.name) + '</div><div class="big">' + (r.id === 'circle' ? 'Circumference' : 'Perimeter') + (r.approx ? ' \u2248 ' : ' = ') + A.fmt(val, dec) + ' ' + esc(pu) + '</div>';
    if (r.exact) h += '<div class="sub">Exact: ' + esc(r.exact) + '</div>';
    if (r.approx) h += '<p class="note">Approximate. An ellipse perimeter has no exact closed form; this is Ramanujan\u2019s second approximation.</p>';
    h += '<h3>Boundary breakdown</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: boundary breakdown"><table><thead><tr><th>Part</th><th>Length (' + esc(pu) + ')</th></tr></thead><tbody>';
    r.parts.forEach(function (p) { h += '<tr><td>' + esc(p.label) + '</td><td class="r">' + A.fmt(A.convertLength(p.m, pu), dec) + '</td></tr>'; });
    h += '<tr class="hi"><td>Total</td><td class="r">' + A.fmt(val, dec) + '</td></tr></tbody></table></div>';
    h += '<h3>In other units</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: perimeter in other units"><table><thead><tr><th>Unit</th><th>Length</th></tr></thead><tbody>';
    Object.keys(LU).forEach(function (k) { h += '<tr' + (k === pu ? ' class="hi"' : '') + '><td>' + esc(LU[k].name) + '</td><td class="r">' + A.fmt(A.convertLength(r.perimM, k), dec === 'auto' ? 'auto' : Math.max(+dec, 4)) + '</td></tr>'; });
    h += '</tbody></table></div></section>'; out.innerHTML = h;
    var w = '<ol class="steps"><li>' + esc(r.formula) + '</li>'; r.steps.forEach(function (s) { w += '<li>' + esc(s) + '</li>'; }); w += '<li>Perimeter = ' + A.fmt(val, dec) + ' ' + esc(pu) + '</li></ol>'; $('p-work').innerHTML = w; $('p-work-card').hidden = false;
    st.last = { r: r, pu: pu, val: val }; setActions(true);
  }
  function text() { var s = st.last; if (!s) return ''; var L = ['Elecmetric Perimeter Calculator: ' + s.r.shape.name, 'Formula: ' + s.r.formula]; s.r.parts.forEach(function (p) { L.push('  ' + p.label + ': ' + A.fmt(A.convertLength(p.m, s.pu), st.dec) + ' ' + s.pu); }); L.push('Perimeter' + (s.r.approx ? ' (approximate)' : '') + ' = ' + A.fmt(s.val, st.dec) + ' ' + s.pu); return L.join('\n'); }
  function csv() { var s = st.last; if (!s) return ''; var q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = ['Part,Length,Unit']; s.r.parts.forEach(function (p) { L.push([q(p.label), parseFloat(A.convertLength(p.m, s.pu).toPrecision(12)), s.pu].join(',')); }); L.push(['Total' + (s.r.approx ? ' (approximate)' : ''), parseFloat(s.val.toPrecision(12)), s.pu].join(',')); return L.join('\r\n') + '\r\n'; }
  function flash(t) { var n = $('p-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function init() {
    buildSelect(); buildForm(); unitOpts($('p-cunit'), 'm');
    $('p-shape').addEventListener('change', function () { setShape(this.value); });
    $('p-text').addEventListener('input', run); $('p-cunit').addEventListener('change', run);
    $('p-master').addEventListener('change', function () { st.master = this.value; st.units = {}; Array.prototype.forEach.call(document.querySelectorAll('#p-fields select[id^="p-u-"]'), function (s) { s.value = st.master; }); run(); });
    $('p-ounit').addEventListener('change', run); $('p-dec').addEventListener('change', function () { st.dec = this.value; run(); });
    $('p-sample').addEventListener('click', function () { if (st.shape === 'coords') { $('p-text').value = COORD_SAMPLE; run(); } else setShape(st.shape, SAMPLE[st.shape]); });
    $('p-reset').addEventListener('click', function () { st.vals = {}; st.units = {}; st.angle = 'deg'; $('p-text').value = ''; buildForm(); run(); });
    $('p-copy').addEventListener('click', function () { var t = text(); if (t && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('p-csv').addEventListener('click', function () { var t = csv(); if (!t) return; try { var b = new Blob([t], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-perimeter-' + st.shape + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { var p = b.getAttribute('data-try').split('|'); if (p[0] === 'coords') { setShape('coords', { text: COORD_SAMPLE }); } else setShape(p[0], JSON.parse(p[1]), p[2]); }); });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
