/* Elecmetric Composite Area client (Mode 04). Uses AREA, POLY and COMP engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, C = window.COMP, LU = A.LENGTH_UNITS, AU = A.AREA_UNITS, NS = 'http://www.w3.org/2000/svg';
  var st = { tab: 'layout', comps: [], quick: [], last: null }, esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }, tf = function (x) { return String(parseFloat(x.toPrecision(10))); };
  var fmt = function (x) { return A.fmt(x, $('c-dec').value); };
  var SYM = { d1: 'd\u2081', d2: 'd\u2082', t: '\u03b8' };
  var PRESETS = {
    L: [{ type: 'rect', op: 'add', name: 'Outer 10 \u00d7 8', vals: { x: '0', y: '0', w: '10', h: '8' } }, { type: 'rect', op: 'sub', name: 'Corner cut 4 \u00d7 3', vals: { x: '6', y: '5', w: '4', h: '3' } }],
    T: [{ type: 'rect', op: 'add', name: 'Top bar', vals: { x: '0', y: '6', w: '12', h: '3' } }, { type: 'rect', op: 'add', name: 'Stem', vals: { x: '4', y: '0', w: '4', h: '6' } }],
    slab: [{ type: 'rect', op: 'add', name: 'Slab 10 \u00d7 8', vals: { x: '0', y: '0', w: '10', h: '8' } }, { type: 'circle', op: 'sub', name: 'Round opening', vals: { cx: '5', cy: '4', r: '1.5' } }, { type: 'rect', op: 'sub', name: 'Service opening', vals: { x: '7.5', y: '1', w: '1.5', h: '2' } }],
    over: [{ type: 'rect', op: 'add', name: 'Room', vals: { x: '0', y: '0', w: '6', h: '4' } }, { type: 'rect', op: 'add', name: 'Extension (overlaps)', vals: { x: '4', y: '0', w: '6', h: '4' } }],
    bay: [{ type: 'rect', op: 'add', name: 'Room', vals: { x: '0', y: '0', w: '4', h: '4' } }, { type: 'circle', op: 'add', name: 'Round bay', vals: { cx: '4', cy: '2', r: '2' } }]
  };
  function unitOpts(sel, cur) { sel.textContent = ''; Object.keys(LU).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LU[k].name; if (k === cur) o.selected = true; sel.appendChild(o); }); }
  function typeOf(id) { return C.TYPES.filter(function (t) { return t.id === id; })[0]; }

  /* ---------- positioned rows ---------- */
  function renderLayout() {
    var host = $('c-rows'); host.textContent = '';
    st.comps.forEach(function (c, i) {
      var card = document.createElement('div'), t = typeOf(c.type); card.className = 'card'; card.style.margin = '8px 0'; card.style.padding = '10px';
      var h = '<div class="dwrap"><input class="in" id="c-n-' + i + '" aria-label="Name of component ' + (i + 1) + '" value="' + esc(c.name) + '"><select class="sel" id="c-o-' + i + '" aria-label="Add or subtract" style="max-width:9em"><option value="add"' + (c.op === 'add' ? ' selected' : '') + '>Add</option><option value="sub"' + (c.op === 'sub' ? ' selected' : '') + '>Subtract</option></select><select class="sel" id="c-t-' + i + '" aria-label="Shape type" style="max-width:15em">' + C.TYPES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === c.type ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select><button type="button" class="btn2" id="c-x-' + i + '" aria-label="Remove component ' + (i + 1) + '">Remove</button></div>';
      if (c.type === 'poly') h += '<label class="ns-l" for="c-p-' + i + '">Corner points in order, one per line (x, y)</label><textarea class="in" id="c-p-' + i + '" rows="4" spellcheck="false"></textarea>';
      else h += '<div class="opts" style="margin-top:8px">' + t.fields.map(function (f) { return '<div><label class="ns-l" for="c-f-' + i + '-' + f[0] + '">' + esc(f[1]) + '</label><input class="in" id="c-f-' + i + '-' + f[0] + '" inputmode="decimal" autocomplete="off"></div>'; }).join('') + '</div>';
      card.innerHTML = h; host.appendChild(card);
      var bind = function (id, fn) { var e = $(id); if (e) e.addEventListener(e.tagName === 'SELECT' || e.tagName === 'BUTTON' ? (e.tagName === 'BUTTON' ? 'click' : 'change') : 'input', fn); return e; };
      bind('c-n-' + i, function () { c.name = this.value; run(); }); bind('c-o-' + i, function () { c.op = this.value; run(); }); bind('c-t-' + i, function () { c.type = this.value; c.vals = {}; renderLayout(); run(); }); bind('c-x-' + i, function () { st.comps.splice(i, 1); renderLayout(); run(); });
      if (c.type === 'poly') { var p = bind('c-p-' + i, function () { c.vals.text = this.value; run(); }); p.value = c.vals.text || ''; } else t.fields.forEach(function (f) { var e = bind('c-f-' + i + '-' + f[0], function () { c.vals[f[0]] = this.value; run(); }); e.value = c.vals[f[0]] !== undefined ? c.vals[f[0]] : ''; });
    });
  }
  function layoutInput() { return st.comps.map(function (c) { var o = { type: c.type, op: c.op, name: c.name }; if (c.type === 'poly') o.text = c.vals.text || ''; else Object.keys(c.vals).forEach(function (k) { o[k] = c.vals[k]; }); return o; }); }

  /* ---------- quick-sum rows ---------- */
  function renderQuick() {
    var host = $('c-qrows'); host.textContent = '';
    st.quick.forEach(function (q, i) {
      var card = document.createElement('div'), sh = A.BY_ID[q.shape]; card.className = 'card'; card.style.margin = '8px 0'; card.style.padding = '10px';
      var h = '<div class="dwrap"><select class="sel" id="q-o-' + i + '" aria-label="Add or subtract" style="max-width:9em"><option value="add"' + (q.op === 'add' ? ' selected' : '') + '>Add</option><option value="sub"' + (q.op === 'sub' ? ' selected' : '') + '>Subtract</option></select><select class="sel" id="q-s-' + i + '" aria-label="Shape">' + A.SHAPES.map(function (s) { return '<option value="' + s.id + '"' + (s.id === q.shape ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select><select class="sel" id="q-u-' + i + '" aria-label="Length unit" style="max-width:10em"></select><button type="button" class="btn2" id="q-x-' + i + '" aria-label="Remove component ' + (i + 1) + '">Remove</button></div><div class="opts" style="margin-top:8px">' + sh.fields.map(function (f) { return '<div><label class="ns-l" for="q-f-' + i + '-' + f.id + '">' + esc(f.label) + '</label><input class="in" id="q-f-' + i + '-' + f.id + '" inputmode="decimal" autocomplete="off"></div>'; }).join('') + '</div>' + (sh.fields.some(function (f) { return f.kind === 'ang'; }) ? '<label class="ns-l" for="q-a-' + i + '">Angle unit</label><select class="sel" id="q-a-' + i + '" style="max-width:10em"><option value="deg">degrees</option><option value="rad">radians</option></select>' : '');
      card.innerHTML = h; host.appendChild(card); unitOpts($('q-u-' + i), q.unit);
      $('q-o-' + i).addEventListener('change', function () { q.op = this.value; run(); }); $('q-s-' + i).addEventListener('change', function () { q.shape = this.value; q.vals = {}; renderQuick(); run(); }); $('q-u-' + i).addEventListener('change', function () { q.unit = this.value; run(); }); $('q-x-' + i).addEventListener('click', function () { st.quick.splice(i, 1); renderQuick(); run(); });
      sh.fields.forEach(function (f) { var e = $('q-f-' + i + '-' + f.id); e.value = q.vals[f.id] !== undefined ? q.vals[f.id] : ''; e.addEventListener('input', function () { q.vals[f.id] = this.value; run(); }); });
      var an = $('q-a-' + i); if (an) { an.value = q.angle || 'deg'; an.addEventListener('change', function () { q.angle = this.value; run(); }); }
    });
  }

  /* ---------- run ---------- */
  function run() {
    var msg = $('c-msg'), out = $('c-out'), r, unit = $('c-unit').value;
    var empty = st.tab === 'layout' ? st.comps.length === 0 : st.quick.length === 0;
    if (!empty && st.tab === 'quick') { var anyIn = st.quick.some(function (q) { return Object.keys(q.vals).some(function (k) { return String(q.vals[k]).trim() !== ''; }); }); if (!anyIn) empty = true; }
    if (!empty && st.tab === 'layout') { var anyL = st.comps.some(function (c) { return Object.keys(c.vals).some(function (k) { return String(c.vals[k]).trim() !== ''; }); }); if (!anyL) empty = true; }
    if (empty) { msg.className = 'msg hint'; msg.textContent = st.tab === 'layout' ? 'Add shapes and give each one a position and size. Use Add for solid parts and Subtract for openings.' : 'Add components and choose Add or Subtract for each.'; out.textContent = ''; $('c-work-card').hidden = true; drawLayout(null); st.last = null; setActions(false); return; }
    r = st.tab === 'layout' ? C.layout(layoutInput(), unit) : C.quickSum(st.quick.map(function (q, i) { return { shape: q.shape, vals: q.vals, unit: q.unit, angle: q.angle, op: q.op, name: 'Component ' + (i + 1) }; }), {});
    drawLayout(r.ok && r.mode === 'layout' ? r : null);
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; $('c-work-card').hidden = true; st.last = null; setActions(false); return; }
    msg.className = r.warnings.length ? 'msg' : 'msg hint'; msg.textContent = r.warnings.join(' ');
    var au = $('c-aunit').value === 'same' ? (st.tab === 'quick' ? 'm2' : { mm: 'mm2', cm: 'cm2', m: 'm2', km: 'km2', in: 'in2', ft: 'ft2', yd: 'yd2', mi: 'mi2' }[unit]) : $('c-aunit').value, cv = function (m2) { return A.convertArea(m2, au); }, S = AU[au].sym;
    var h = '<section class="card res" aria-label="Result"><div class="sub">' + (r.mode === 'layout' ? 'Composite area (positioned layout)' : 'Composite area (quick sum)') + '</div><div class="big">Net area ' + (r.approx ? '\u2248 ' : '= ') + fmt(cv(r.areaM2)) + ' ' + esc(S) + '</div>';
    if (r.approx) h += '<div class="sub">Curved edges are approximated to a few parts per million.</div>';
    h += '<div class="pair"><div class="box"><span class="note">Added</span><br><b>' + fmt(cv(r.mode === 'layout' ? r.unionAddM2 : r.addM2)) + ' ' + esc(S) + '</b></div><div class="box"><span class="note">Removed</span><br><b>' + fmt(cv(r.mode === 'layout' ? r.removedEffM2 : r.subM2)) + ' ' + esc(S) + '</b></div></div>';
    if (r.mode === 'layout') {
      if (r.outerM !== null && r.outerM !== undefined) h += '<div class="pair"><div class="box"><span class="note">External boundary</span><br><b>' + fmt(A.convertLength(r.outerM, unit)) + ' ' + esc(unit) + '</b></div><div class="box"><span class="note">Edges of openings</span><br><b>' + fmt(A.convertLength(r.openingsM, unit)) + ' ' + esc(unit) + '</b></div></div>';
      else h += '<div class="pair"><div class="box"><span class="note">Total boundary length</span><br><b>' + fmt(A.convertLength(r.boundaryM, unit)) + ' ' + esc(unit) + '</b></div></div><p class="note">The outer edge and the openings could not be separated here, because the outline touches itself at a point.</p>';
    } else h += '<p class="note" style="margin-top:8px">A boundary length needs the positions of the shapes. Use the positioned layout for that.</p>';
    h += '<h3>Component breakdown</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: component breakdown"><table><thead><tr><th>Component</th><th>Own area (' + esc(S) + ')</th><th>Effect on net area (' + esc(S) + ')</th></tr></thead><tbody>';
    r.comps.forEach(function (c) { var eff = r.mode === 'layout' ? c.contribM2 : (c.op === 'sub' ? -c.areaM2 : c.areaM2); h += '<tr><td>' + esc(c.name) + ' <span class="note">(' + (c.op === 'sub' ? 'subtract' : 'add') + ', ' + esc(r.mode === 'layout' ? (typeOf(c.type) || {}).name : c.shape) + ')</span></td><td class="r">' + fmt(cv(c.areaM2)) + '</td><td class="r">' + (eff < 0 ? '\u2212' : '+') + fmt(cv(Math.abs(eff))) + '</td></tr>'; });
    h += '<tr class="hi"><td>Net area</td><td></td><td class="r">' + fmt(cv(r.areaM2)) + '</td></tr></tbody></table></div>';
    h += '<h3>In other units</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: area in other units"><table><thead><tr><th>Unit</th><th>Net area</th></tr></thead><tbody>'; Object.keys(AU).forEach(function (k) { h += '<tr' + (k === au ? ' class="hi"' : '') + '><td>' + esc(AU[k].name) + ' (' + esc(AU[k].sym) + ')</td><td class="r">' + A.fmt(A.convertArea(r.areaM2, k), $('c-dec').value === 'auto' ? 'auto' : Math.max(+$('c-dec').value, 4)) + '</td></tr>'; });
    h += '</tbody></table></div></section>'; out.innerHTML = h;
    var w = '<ol class="steps"><li>Net area = \u03a3 added \u2212 \u03a3 removed</li>';
    if (r.mode === 'layout') { w += '<li>Sum of added shapes as listed = ' + fmt(cv(r.addSumM2)) + ' ' + esc(S) + '</li>' + (r.overlapAddM2 > 1e-9 * r.addSumM2 ? '<li>Shared region counted once, so overlap removed = \u2212' + fmt(cv(r.overlapAddM2)) + ' ' + esc(S) + '</li>' : '') + '<li>Added region (union) = ' + fmt(cv(r.unionAddM2)) + ' ' + esc(S) + '</li><li>Area actually removed by openings = ' + fmt(cv(r.removedEffM2)) + ' ' + esc(S) + (r.remSumM2 > 0 && Math.abs(r.remSumM2 - r.removedEffM2) > 1e-9 * r.remSumM2 ? ' (of ' + fmt(cv(r.remSumM2)) + ' ' + esc(S) + ' listed)' : '') + '</li>'; } else w += '<li>Added = ' + fmt(cv(r.addM2)) + ' ' + esc(S) + '; removed = ' + fmt(cv(r.subM2)) + ' ' + esc(S) + '</li>';
    w += '<li>Net area = ' + fmt(cv(r.areaM2)) + ' ' + esc(S) + '</li></ol>'; if (r.mode === 'layout') w += '<p class="note">Added shapes are merged and openings are cut out of the merged region, so the order of the list does not change the net area. The effect column shows each shape\u2019s share, with overlaps credited to the shape listed first. The boundary is traced from the edges where inside meets outside.</p>';
    $('c-work').innerHTML = w; $('c-work-card').hidden = false; st.last = { r: r, au: au, unit: unit }; setActions(true);
  }
  function setActions(on) { ['c-copy', 'c-csv'].forEach(function (id) { $(id).disabled = !on; }); }
  function reportText() { var s = st.last; if (!s) return ''; var r = s.r, cv = function (m2) { return A.convertArea(m2, s.au); }, L = ['Elecmetric Composite Area Calculator (' + (r.mode === 'layout' ? 'positioned layout' : 'quick sum') + ')'];
    r.comps.forEach(function (c) { L.push((c.op === 'sub' ? '  \u2212 ' : '  + ') + c.name + ': ' + fmt(cv(c.areaM2)) + ' ' + AU[s.au].sym + (r.mode === 'layout' ? ' (effect ' + fmt(cv(c.contribM2)) + ')' : '')); }); L.push('Net area = ' + fmt(cv(r.areaM2)) + ' ' + AU[s.au].sym);
    if (r.mode === 'layout' && r.outerM !== null && r.outerM !== undefined) { L.push('External boundary = ' + fmt(A.convertLength(r.outerM, s.unit)) + ' ' + s.unit); L.push('Edges of openings = ' + fmt(A.convertLength(r.openingsM, s.unit)) + ' ' + s.unit); } return L.join('\n'); }
  function csvText() { var s = st.last; if (!s) return ''; var r = s.r, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = ['Component,Operation,Own area (m2),Effect on net area (m2)'];
    r.comps.forEach(function (c) { L.push([q(c.name), c.op === 'sub' ? 'subtract' : 'add', parseFloat(c.areaM2.toPrecision(12)), parseFloat((r.mode === 'layout' ? c.contribM2 : (c.op === 'sub' ? -c.areaM2 : c.areaM2)).toPrecision(12))].join(',')); }); L.push(['Net area', '', '', parseFloat(r.areaM2.toPrecision(12))].join(','));
    if (r.mode === 'layout' && r.outerM !== null && r.outerM !== undefined) { L.push(['External boundary (m)', '', '', parseFloat(r.outerM.toPrecision(12))].join(',')); L.push(['Edges of openings (m)', '', '', parseFloat(r.openingsM.toPrecision(12))].join(',')); } return L.join('\r\n') + '\r\n'; }
  function flash(t) { var n = $('c-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }

  /* ---------- diagram ---------- */
  function drawLayout(r) {
    var svg = $('c-svg'), W = 360, H = 280, P = 24; svg.textContent = ''; $('c-draw').hidden = st.tab !== 'layout' || !r; if (!r) return;
    var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; r.polys.forEach(function (p) { p.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); });
    var bw = Math.max(x1 - x0, 1e-9), bh = Math.max(y1 - y0, 1e-9), sc = Math.min((W - 2 * P) / bw, (H - 2 * P) / bh), ox = (W - bw * sc) / 2 - x0 * sc, oy = (H + bh * sc) / 2 + y0 * sc, X = function (x) { return (ox + x * sc).toFixed(2); }, Y = function (y) { return (oy - y * sc).toFixed(2); };
    var e = function (n, a) { var el = document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { el.setAttribute(k, a[k]); }); svg.appendChild(el); return el; };
    var defs = document.createElementNS(NS, 'defs'); defs.innerHTML = '<pattern id="c-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" class="chl"/></pattern>'; svg.appendChild(defs);
    var path = function (p) { return 'M' + p.map(function (q) { return X(q[0]) + ' ' + Y(q[1]); }).join('L') + 'Z'; };
    r.comps.forEach(function (c, i) { if (c.op === 'add') e('path', { d: path(r.polys[i]), class: 'cad' }); }); r.comps.forEach(function (c, i) { if (c.op === 'sub') { e('path', { d: path(r.polys[i]), class: 'csb' }); e('path', { d: path(r.polys[i]), fill: 'url(#c-hatch)', stroke: 'none' }); } });
    e('path', { d: r.segments.map(function (s) { return 'M' + X(s[0][0]) + ' ' + Y(s[0][1]) + 'L' + X(s[1][0]) + ' ' + Y(s[1][1]); }).join(''), class: 'cnb', fill: 'none' });
    var u = $('c-unit').value, t = function (x, y, txt, a) { var el = e('text', { x: x, y: y, class: 'ct', 'text-anchor': a }); el.textContent = txt; };
    var tl = function (v) { return String(parseFloat((v / LU[u].m).toPrecision(5))); }; t(X(x0), H - 6, tl(x0), 'start'); t(X(x1), H - 6, tl(x1), 'end'); t(4, Y(y1) + 4, tl(y1), 'start'); t(4, Y(y0), tl(y0), 'start');
  }

  /* ---------- wiring ---------- */
  function setTab(t) { st.tab = t; ['layout', 'quick'].forEach(function (k) { $('c-p-' + k).hidden = k !== t; var b = document.querySelector('[data-tab="' + k + '"]'); b.setAttribute('aria-pressed', k === t ? 'true' : 'false'); b.classList.toggle('on', k === t); }); $('c-unit-wrap').hidden = t === 'quick'; run(); }
  function addLayout(type) { var n = st.comps.length + 1; st.comps.push({ type: type, op: st.comps.length ? 'sub' : 'add', name: (st.comps.length ? 'Part ' : 'Base ') + n, vals: {} }); renderLayout(); run(); var f = $('c-n-' + (st.comps.length - 1)); if (f) f.focus(); }
  function init() {
    unitOpts($('c-unit'), 'm'); renderLayout(); renderQuick();
    Array.prototype.forEach.call(document.querySelectorAll('[data-tab]'), function (b) { b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); }); });
    $('c-add').addEventListener('click', function () { addLayout($('c-addtype').value); });
    $('c-qadd').addEventListener('click', function () { st.quick.push({ op: st.quick.length ? 'sub' : 'add', shape: 'rectangle', vals: {}, unit: 'm', angle: 'deg' }); renderQuick(); run(); });
    ['c-unit', 'c-aunit', 'c-dec'].forEach(function (id) { $(id).addEventListener('change', run); });
    $('c-reset').addEventListener('click', function () { st.comps = []; st.quick = []; renderLayout(); renderQuick(); run(); });
    $('c-copy').addEventListener('click', function () { var t = reportText(); if (t && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('c-csv').addEventListener('click', function () { var t = csvText(); if (!t) return; try { var b = new Blob([t], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-composite-area.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    Array.prototype.forEach.call(document.querySelectorAll('[data-preset]'), function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-preset'); if (k === 'quickL') { st.quick = [{ op: 'add', shape: 'rectangle', vals: { l: '10', w: '8' }, unit: 'm', angle: 'deg' }, { op: 'sub', shape: 'rectangle', vals: { l: '4', w: '3' }, unit: 'm', angle: 'deg' }]; renderQuick(); setTab('quick'); } else { st.comps = JSON.parse(JSON.stringify(PRESETS[k])); renderLayout(); setTab('layout'); } }); });
    setTab('layout');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
