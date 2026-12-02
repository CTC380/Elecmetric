/* Elecmetric Area Calculator client (Mode 01). Uses the AREA engine (tools/area_engine.js), inlined into the page before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.AREA, SH = E.SHAPES, LU = E.LENGTH_UNITS, AU = E.AREA_UNITS, SVGNS = 'http://www.w3.org/2000/svg';
  var SYM = { d1: 'd\u2081', d2: 'd\u2082', t: '\u03b8', C: 'C' };
  var CATS = ['Quadrilaterals', 'Triangles', 'Circle family', 'Polygons'];
  var SAMPLE = {
    square: { a: '5' }, rectangle: { l: '8', w: '5' }, parallelogram: { b: '10', h: '6' }, trapezoid: { a: '8', b: '12', h: '5' }, rhombus: { d1: '10', d2: '8' }, kite: { d1: '6', d2: '10' },
    triangle: { b: '10', h: '6' }, 'right-triangle': { a: '3', b: '4' }, equilateral: { a: '4' }, heron: { a: '13', b: '14', c: '15' }, sas: { a: '5', b: '7', C: '60' },
    circle: { r: '7' }, semicircle: { r: '4' }, quarter: { r: '4' }, sector: { r: '6', t: '60' }, segment: { r: '6', t: '90' }, ellipse: { a: '5', b: '3' }, annulus: { R: '5', r: '3' }, polygon: { n: '6', s: '2' }
  };
  var st = { shape: 'rectangle', vals: {}, units: {}, angle: 'deg', master: 'm', areaUnit: 'same', dec: '4', last: null };
  var HKEY = 'elecmetric.area.history.v1';

  /* ---------- shape library ---------- */
  function buildLibrary() {
    var host = $('a-lib'); host.textContent = '';
    CATS.forEach(function (c) {
      var g = document.createElement('div'); g.className = 'lib-g'; g.setAttribute('data-cat', c);
      var h = document.createElement('span'); h.className = 'ns-l'; h.textContent = c; g.appendChild(h);
      var row = document.createElement('div'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', c);
      SH.filter(function (s) { return s.cat === c; }).forEach(function (s) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'chipb shp'; b.textContent = s.name; b.setAttribute('data-shape', s.id); b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { setShape(s.id); }); row.appendChild(b);
      });
      g.appendChild(row); host.appendChild(g);
    });
  }
  function filterLibrary() {
    var q = $('a-find').value.trim().toLowerCase(), any = false;
    Array.prototype.forEach.call($('a-lib').querySelectorAll('.shp'), function (b) {
      var s = E.BY_ID[b.getAttribute('data-shape')], hit = !q || (s.name + ' ' + s.cat + ' ' + s.formula).toLowerCase().indexOf(q) >= 0; b.hidden = !hit; if (hit) any = true;
    });
    Array.prototype.forEach.call($('a-lib').querySelectorAll('.lib-g'), function (g) { g.hidden = !g.querySelector('.shp:not([hidden])'); });
    $('a-nomatch').hidden = any;
  }

  /* ---------- form ---------- */
  function unitOptions(sel, cur) { sel.textContent = ''; Object.keys(LU).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LU[k].name; if (k === cur) o.selected = true; sel.appendChild(o); }); }
  function buildForm() {
    var sh = E.BY_ID[st.shape], host = $('a-fields'); host.textContent = '';
    sh.fields.forEach(function (f) {
      var wrap = document.createElement('div'), lab = document.createElement('label'), row = document.createElement('div');
      lab.className = 'ns-l'; lab.htmlFor = 'a-f-' + f.id; lab.textContent = f.label; wrap.appendChild(lab); row.className = 'dwrap';
      var inp = document.createElement('input'); inp.className = 'in'; inp.id = 'a-f-' + f.id; inp.setAttribute('inputmode', f.kind === 'int' ? 'numeric' : 'decimal'); inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-describedby', 'a-msg');
      inp.value = st.vals[f.id] !== undefined ? st.vals[f.id] : ''; inp.addEventListener('input', function () { st.vals[f.id] = inp.value; run(); });
      row.appendChild(inp);
      if (f.kind === 'len') {
        var u = document.createElement('select'); u.className = 'sel'; u.id = 'a-u-' + f.id; u.setAttribute('aria-label', f.label + ' unit'); u.style.maxWidth = '9.5em'; unitOptions(u, st.units[f.id] || st.master);
        u.addEventListener('change', function () { st.units[f.id] = u.value; run(); }); row.appendChild(u);
      } else if (f.kind === 'ang') {
        var a = document.createElement('select'); a.className = 'sel'; a.id = 'a-ang'; a.setAttribute('aria-label', 'Angle unit'); a.style.maxWidth = '9.5em';
        [['deg', 'degrees (\u00b0)'], ['rad', 'radians (rad)']].forEach(function (p) { var o = document.createElement('option'); o.value = p[0]; o.textContent = p[1]; if (p[0] === st.angle) o.selected = true; a.appendChild(o); });
        a.addEventListener('change', function () { st.angle = a.value; run(); }); row.appendChild(a);
      }
      wrap.appendChild(row); if (f.hint) { var n = document.createElement('p'); n.className = 'note'; n.style.margin = '2px 0 0'; n.textContent = f.hint; wrap.appendChild(n); }
      host.appendChild(wrap);
    });
    $('a-shape-name').textContent = sh.name; $('a-formula').textContent = sh.formula; $('a-pformula').textContent = sh.perim;
    Array.prototype.forEach.call(document.querySelectorAll('.shp'), function (b) { var on = b.getAttribute('data-shape') === st.shape; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.classList.toggle('on', on); });
  }
  function setShape(id, vals, angle) {
    if (id !== st.shape || vals) st.vals = {}; st.shape = id; if (vals) Object.keys(vals).forEach(function (k) { st.vals[k] = vals[k]; }); if (angle) st.angle = angle; buildForm(); run();
  }
  function collect() {
    var sh = E.BY_ID[st.shape], vals = {}, units = {};
    sh.fields.forEach(function (f) { var el = $('a-f-' + f.id); vals[f.id] = el ? el.value : ''; if (f.kind === 'len') units[f.id] = ($('a-u-' + f.id) || {}).value || st.master; });
    return { vals: vals, units: units };
  }

  /* ---------- results ---------- */
  function areaUnitFor(r) {
    if (st.areaUnit !== 'same') return st.areaUnit;
    var m = { mm: 'mm2', cm: 'cm2', m: 'm2', km: 'km2', in: 'in2', ft: 'ft2', yd: 'yd2', mi: 'mi2' };
    return r.sameUnit ? m[r.sameUnit] : 'm2';
  }
  function perimUnitFor(r) { return r.sameUnit || st.master || 'm'; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function run() {
    var c = collect(), msg = $('a-msg'), out = $('a-out');
    var any = Object.keys(c.vals).some(function (k) { return String(c.vals[k]).trim() !== ''; });
    var r = E.solve(st.shape, c.vals, { units: c.units, angle: st.angle, unit: st.master });
    draw(c);
    Array.prototype.forEach.call(document.querySelectorAll('#a-fields .in'), function (el) { el.classList.remove('bad'); });
    if (!any) { msg.className = 'msg hint'; msg.textContent = 'Enter the dimensions to see the area. A fraction such as 3/4 or 1 1/2 is accepted.'; out.textContent = ''; $('a-work-card').hidden = true; st.last = null; setActions(false); return; }
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; $('a-work-card').hidden = true; st.last = null; setActions(false); markBad(r.error); return; }
    msg.className = 'msg hint'; msg.textContent = '';
    var dec = st.dec, au = areaUnitFor(r), pu = perimUnitFor(r), area = E.convertArea(r.areaM2, au), A = AU[au].sym;
    var h = '<section class="card res" aria-label="Result"><div class="sub">' + esc(r.shape.name) + '</div><div class="big">Area = ' + E.fmt(area, dec) + ' ' + esc(A) + '</div>';
    if (r.exact) h += '<div class="sub">Exact: ' + esc(r.exact) + '</div>';
    if (r.perimM !== null) h += '<div class="pair"><div class="box"><span class="note">' + (r.id === 'circle' ? 'Circumference' : 'Perimeter') + (r.approx ? ' (approximate)' : '') + '</span><br><b>' + E.fmt(E.convertLength(r.perimM, pu), dec) + ' ' + esc(LU[pu].name.replace(/^.*\(|\)$/g, '')) + '</b>' + (r.perimExact ? '<br><span class="note">Exact: ' + esc(r.perimExact) + '</span>' : '') + '</div><div class="box"><span class="note">Area in m\u00b2</span><br><b>' + E.fmt(r.areaM2, dec) + ' m\u00b2</b></div></div>';
    else h += '<p class="note" style="margin-top:8px">' + esc(r.perimNote || 'Perimeter is not determined by these inputs.') + '</p>';
    if (r.perimM !== null && r.perimNote) h += '<p class="note" style="margin-top:8px">' + esc(r.perimNote) + '</p>';
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: area in other units"><table><thead><tr><th>Unit</th><th>Area</th></tr></thead><tbody>';
    Object.keys(AU).forEach(function (k) { h += '<tr' + (k === au ? ' class="hi"' : '') + '><td>' + esc(AU[k].name) + ' (' + esc(AU[k].sym) + ')</td><td class="r">' + E.fmt(E.convertArea(r.areaM2, k), dec === 'auto' ? 'auto' : Math.max(+dec, 4)) + '</td></tr>'; });
    h += '</tbody></table></div><p class="note">Every row uses the squared length factor, for example 1 m\u00b2 = 10.7639 ft\u00b2 because 1 ft = 0.3048 m.</p></section>';
    out.innerHTML = h;
    var w = '<ol class="steps"><li>' + esc(r.formula) + '</li>'; r.steps.forEach(function (s) { w += '<li>' + esc(s) + '</li>'; });
    w += '<li>Area = ' + E.fmt(area, dec) + ' ' + esc(A) + (r.exact ? '  (exact: ' + esc(r.exact) + ')' : '') + '</li>';
    if (au !== 'm2') w += '<li>= ' + E.fmt(r.areaM2, dec) + ' m\u00b2 \u00f7 ' + trimF(AU[au].m2) + ' m\u00b2 per ' + esc(A) + '</li>';
    w += '</ol>'; $('a-work').innerHTML = w; $('a-work-card').hidden = false;
    st.last = { r: r, area: area, au: au, pu: pu, c: c }; setActions(true);
  }
  function trimF(x) { return String(parseFloat(x.toPrecision(10))); }
  function markBad(m) { var sh = E.BY_ID[st.shape]; sh.fields.forEach(function (f) { var key = f.label.replace(/ \(optional.*$/, ''); if (m.indexOf(key) === 0 || (f.id === 'n' && /sides/.test(m) && /whole/.test(m)) || (f.kind === 'ang' && /angle/.test(m))) { var el = $('a-f-' + f.id); if (el) el.classList.add('bad'); } }); }
  function setActions(on) { ['a-copy', 'a-csv', 'a-save'].forEach(function (id) { $(id).disabled = !on; }); }

  function resultText() {
    var s = st.last; if (!s) return ''; var r = s.r, dec = st.dec, L = [];
    L.push('Elecmetric Area Calculator: ' + r.shape.name);
    r.inputs.forEach(function (i) { L.push(i.label + ' = ' + trimF(i.value) + (i.kind === 'len' ? ' ' + i.unit : (i.kind === 'ang' ? (i.unit === 'deg' ? '\u00b0' : ' rad') : ''))); });
    L.push('Formula: ' + r.formula); L.push('Area = ' + E.fmt(s.area, dec) + ' ' + AU[s.au].sym + (r.exact ? ' (exact: ' + r.exact + ')' : ''));
    if (r.perimM !== null) L.push((r.id === 'circle' ? 'Circumference' : 'Perimeter') + (r.approx ? ' (approximate)' : '') + ' = ' + E.fmt(E.convertLength(r.perimM, s.pu), dec) + ' ' + s.pu);
    Object.keys(AU).forEach(function (k) { L.push('  ' + AU[k].name + ': ' + E.fmt(E.convertArea(r.areaM2, k), 'auto')); });
    return L.join('\n');
  }
  function csvText() {
    var s = st.last; if (!s) return ''; var r = s.r, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = [['Field', 'Value', 'Unit'].join(',')];
    L.push(['Shape', q(r.shape.name), ''].join(','));
    r.inputs.forEach(function (i) { L.push([q(i.label), trimF(i.value), i.kind === 'len' ? i.unit : (i.kind === 'ang' ? i.unit : '')].join(',')); });
    L.push(['Formula', q(r.formula), ''].join(',')); if (r.exact) L.push(['Exact area', q(r.exact), ''].join(','));
    if (r.perimM !== null) L.push([r.approx ? 'Perimeter (approximate)' : 'Perimeter', parseFloat(E.convertLength(r.perimM, s.pu).toPrecision(12)), s.pu].join(','));
    Object.keys(AU).forEach(function (k) { L.push(['Area', parseFloat(E.convertArea(r.areaM2, k).toPrecision(12)), AU[k].sym].join(',')); });
    return L.join('\r\n') + '\r\n';
  }
  function flash(t) { var n = $('a-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }

  /* ---------- history ---------- */
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  var histMem = [];
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* storage unavailable: kept in memory for this visit */ } }
  function renderHist() {
    var h = loadHist(), host = $('a-hist'); host.textContent = '';
    $('a-hist-card').hidden = !h.length; if (!h.length) return;
    h.forEach(function (e, i) {
      var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.name + ': ' + e.text; b.title = 'Load this calculation';
      b.addEventListener('click', function () { st.units = e.units || {}; st.angle = e.angle || 'deg'; setShape(e.shape, e.vals, e.angle); }); li.appendChild(b); host.appendChild(li);
    });
  }

  /* ---------- diagram ---------- */
  function el(n, a, txt) { var e = document.createElementNS(SVGNS, n); Object.keys(a || {}).forEach(function (k) { if (a[k] !== undefined) e.setAttribute(k, a[k]); }); if (txt !== undefined) e.textContent = txt; return e; }
  function draw(c) {
    var sh = E.BY_ID[st.shape], svg = $('a-svg'), W = 360, H = 240, PX = 66, PY = 34; svg.textContent = '';
    var DV = {}, ENT = {}, m = {};
    sh.fields.forEach(function (f) {
      var raw = E.parseNumber(c.vals[f.id]), ok = isFinite(raw) && raw > 0, def = { a: 4, b: 3, c: 3.5, d: 3.5, h: 2, l: 5, w: 3, r: 2, R: 3, s: 2.5, d1: 4, d2: 5, t: 60, C: 60, n: 6 }[f.id] || 3;
      if (f.kind === 'len') { m[f.id] = ok ? raw * LU[c.units[f.id] || st.master].m : null; DV[f.id] = ok ? m[f.id] : null; }
      else if (f.kind === 'ang') { DV[f.id] = ok ? (st.angle === 'deg' ? raw * Math.PI / 180 : raw) : def * Math.PI / 180; }
      else DV[f.id] = ok ? Math.max(3, Math.min(60, Math.round(raw))) : def;
      ENT[f.id] = ok ? raw : null; if (f.kind === 'len' && !ok) DV[f.id] = null;
    });
    /* fall back to a sample set when any required length is missing, so the picture is always proportionate */
    var base = {}; var need = sh.fields.filter(function (f) { return f.kind === 'len' && !f.opt; });
    var missing = need.some(function (f) { return DV[f.id] === null; });
    var smp = SAMPLE[st.shape] || {};
    need.forEach(function (f) { base[f.id] = missing ? (E.parseNumber(smp[f.id]) || 3) : DV[f.id]; });
    sh.fields.forEach(function (f) { if (f.kind === 'len' && f.opt) base[f.id] = DV[f.id]; });
    var d = function (id) { return base[id]; };
    var prims = [], th = DV.t || DV.C || Math.PI / 3, a, b, cc, x, y;
    function T(id) { var f = sh.fields.filter(function (q) { return q.id === id; })[0], s = SYM[id] || id; if (!f) return s; if (ENT[id] === null || missing) return s; return s + ' = ' + trimF(ENT[id]) + (f.kind === 'len' ? ' ' + (c.units[id] || st.master) : (st.angle === 'deg' ? '\u00b0' : ' rad')); }
    var poly = function (pts, cls) { prims.push({ t: 'poly', pts: pts, cls: cls || 'sf' }); }, line = function (p, q, cls) { prims.push({ t: 'line', a: p, b: q, cls: cls || 'sd' }); };
    var lbl = function (id, x, y, nx, ny, txt) { prims.push({ t: 'lbl', x: x, y: y, nx: nx, ny: ny, text: txt || T(id) }); };
    var rt = function (x, y, sx, sy, k) { poly([[x, y], [x + sx * k, y], [x + sx * k, y + sy * k], [x, y + sy * k]], 'sm'); };
    switch (st.shape) {
      case 'square': a = d('a'); poly([[0, 0], [a, 0], [a, a], [0, a]]); lbl('a', a / 2, 0, 0, -1); lbl('a', a, a / 2, 1, 0); break;
      case 'rectangle': poly([[0, 0], [d('l'), 0], [d('l'), d('w')], [0, d('w')]]); lbl('l', d('l') / 2, 0, 0, -1); lbl('w', d('l'), d('w') / 2, 1, 0); break;
      case 'parallelogram': { b = d('b'); y = d('h'); x = d('s') ? Math.sqrt(Math.max(0, d('s') * d('s') - y * y)) : y * 0.5; poly([[0, 0], [b, 0], [b + x, y], [x, y]]); line([x, y], [x, 0]); rt(x, 0, 1, 1, Math.min(b, y) * 0.12); lbl('b', b / 2, 0, 0, -1); lbl('h', x, y / 2, -1, 0); if (d('s')) lbl('s', b + x / 2, y / 2, 1, 0); break; }
      case 'trapezoid': { a = d('a'); b = d('b'); y = d('h'); var tl = (a - b) / 2; if (d('c') && d('d')) { var pl = Math.sqrt(Math.max(0, d('c') * d('c') - y * y)), pr = Math.sqrt(Math.max(0, d('d') * d('d') - y * y)), sg = [[1, 1], [1, -1], [-1, 1], [-1, -1]], k; for (k = 0; k < 4; k++) if (Math.abs(a - (b + sg[k][0] * pl + sg[k][1] * pr)) <= 1e-6 * Math.max(a, 1)) { tl = sg[k][0] * pl; break; } }
        var hx = tl + b / 2; poly([[0, 0], [a, 0], [tl + b, y], [tl, y]]); line([hx, y], [hx, 0]); rt(hx, 0, 1, 1, Math.min(a, y) * 0.1); lbl('a', a / 2, 0, 0, -1); lbl('b', tl + b / 2, y, 0, 1); lbl('h', hx, y / 2, 1, 0); if (d('c') && d('d')) { lbl('c', tl / 2, y / 2, -1, 0); lbl('d', (a + tl + b) / 2, y / 2, 1, 0); } break; }
      case 'rhombus': a = d('d1'); b = d('d2'); poly([[0, b / 2], [a / 2, 0], [a, b / 2], [a / 2, b]]); line([0, b / 2], [a, b / 2]); line([a / 2, 0], [a / 2, b]); lbl('d1', a * 0.75, b / 2, 0, 1); lbl('d2', a / 2, b * 0.25, 1, 0); break;
      case 'kite': { a = d('d1'); b = d('d2'); var sp = 0.4; if (d('a') && d('b') && d('a') > a / 2 && d('b') > a / 2) { var u1 = Math.sqrt(d('a') * d('a') - a * a / 4), u2 = Math.sqrt(d('b') * d('b') - a * a / 4); if (Math.abs(u1 + u2 - b) <= 1e-6 * b) sp = u1 / b; } y = b * (1 - sp);
        poly([[a / 2, b], [a, y], [a / 2, 0], [0, y]]); line([0, y], [a, y]); line([a / 2, 0], [a / 2, b]); lbl('d1', a * 0.75, y, 0, 1); lbl('d2', a / 2, y + (b - y) * 0.45, -1, 0); if (d('a') && d('b')) { lbl('a', 0.75 * a, (b + y) / 2, 1, 1); lbl('b', 0.75 * a, y / 2, 1, -1); } break; }
      case 'triangle': b = d('b'); y = d('h'); x = 0.3 * b; poly([[0, 0], [b, 0], [x, y]]); line([x, y], [x, 0]); rt(x, 0, 1, 1, Math.min(b, y) * 0.1); lbl('b', b / 2, 0, 0, -1); lbl('h', x, y / 2, 1, 0); break;
      case 'right-triangle': a = d('a'); b = d('b'); poly([[0, 0], [a, 0], [0, b]]); rt(0, 0, 1, 1, Math.min(a, b) * 0.12); lbl('a', a / 2, 0, 0, -1); lbl('b', 0, b / 2, -1, 0); lbl('', a / 2, b / 2, 1, 1, missing || ENT.a === null || ENT.b === null ? 'c' : 'c = ' + trimF(Math.hypot(ENT.a * LU[c.units.a || st.master].m, ENT.b * LU[c.units.b || st.master].m) / LU[c.units.a || st.master].m) + ' ' + (c.units.a || st.master)); break;
      case 'equilateral': a = d('a'); poly([[0, 0], [a, 0], [a / 2, a * Math.sqrt(3) / 2]]); lbl('a', a / 2, 0, 0, -1); break;
      case 'heron': { a = d('a'); b = d('b'); cc = d('c'); if (!(a + b > cc && a + cc > b && b + cc > a)) { a = 4; b = 5; cc = 6; } x = (b * b + cc * cc - a * a) / (2 * cc); y = Math.sqrt(Math.max(0, b * b - x * x)); poly([[0, 0], [cc, 0], [x, y]]); lbl('c', cc / 2, 0, 0, -1); lbl('a', (cc + x) / 2, y / 2, 1, 1); lbl('b', x / 2, y / 2, -1, 1); break; }
      case 'sas': { a = d('a'); b = d('b'); var tC = th; x = b * Math.cos(tC); y = b * Math.sin(tC); poly([[0, 0], [a, 0], [x, y]]); prims.push({ t: 'arc', cx: 0, cy: 0, r: Math.min(a, b) * 0.22, a0: 0, a1: tC, cls: 'sm', mode: 'open' }); lbl('a', a / 2, 0, 0, -1); lbl('b', x / 2, y / 2, -1, 1); lbl('C', Math.min(a, b) * 0.3 * Math.cos(tC / 2), Math.min(a, b) * 0.3 * Math.sin(tC / 2), 1, 0.2); break; }
      case 'circle': a = d('r'); prims.push({ t: 'circ', cx: 0, cy: 0, r: a, cls: 'sf' }); line([0, 0], [a, 0]); lbl('r', a / 2, 0, 0, 1); break;
      case 'semicircle': a = d('r'); prims.push({ t: 'arc', cx: 0, cy: 0, r: a, a0: 0, a1: Math.PI, cls: 'sf', mode: 'chord' }); line([0, 0], [a * Math.cos(Math.PI / 3), a * Math.sin(Math.PI / 3)]); lbl('r', a * 0.25, a * 0.43, -1, 1); break;
      case 'quarter': a = d('r'); prims.push({ t: 'arc', cx: 0, cy: 0, r: a, a0: 0, a1: Math.PI / 2, cls: 'sf', mode: 'pie' }); lbl('r', a / 2, 0, 0, -1); lbl('r', 0, a / 2, -1, 0); break;
      case 'sector': a = d('r'); prims.push({ t: 'arc', cx: 0, cy: 0, r: a, a0: 0, a1: th, cls: 'sf', mode: 'pie' }); prims.push({ t: 'arc', cx: 0, cy: 0, r: a * 0.22, a0: 0, a1: th, cls: 'sm', mode: 'open' }); lbl('r', a / 2, 0, 0, -1); lbl('t', a * 0.34 * Math.cos(th / 2), a * 0.34 * Math.sin(th / 2), 1, 0.2); break;
      case 'segment': { a = d('r'); var a0 = Math.PI / 2 - th / 2, a1 = Math.PI / 2 + th / 2; prims.push({ t: 'arc', cx: 0, cy: 0, r: a, a0: a0, a1: a1, cls: 'sf', mode: 'chord' }); line([0, 0], [a * Math.cos(a0), a * Math.sin(a0)]); line([0, 0], [a * Math.cos(a1), a * Math.sin(a1)]); lbl('r', a * Math.cos(a0) / 2, a * Math.sin(a0) / 2, 1, 0); lbl('t', 0, a * 0.18, 0, -0.2); break; }
      case 'ellipse': a = d('a'); b = d('b'); prims.push({ t: 'ell', cx: 0, cy: 0, rx: a, ry: b }); line([0, 0], [a, 0]); line([0, 0], [0, b]); lbl('a', a / 2, 0, 0, -1); lbl('b', 0, b / 2, -1, 0); break;
      case 'annulus': { var R = d('R'), rr = d('r'); if (!(R > rr)) { R = 3; rr = 1.5; } prims.push({ t: 'ring', R: R, r: rr }); line([0, 0], [R, 0]); line([0, 0], [0, rr]); lbl('R', R, 0, 1, 0); lbl('r', 0, rr / 2, -1, 0); break; }
      case 'polygon': { var n = DV.n, Rr = 1 / (2 * Math.sin(Math.PI / n)), pts = [], k2; for (k2 = 0; k2 < n; k2++) { var ak = -Math.PI / 2 - Math.PI / n + 2 * Math.PI * k2 / n; pts.push([Rr * Math.cos(ak), Rr * Math.sin(ak)]); } poly(pts); lbl('s', 0, -Rr * Math.cos(Math.PI / n), 0, -1); lbl('n', 0, 0, 0, 0, 'n = ' + n); break; }
    }
    /* bounds in shape units */
    var x0 = 1e18, x1 = -1e18, y0 = 1e18, y1 = -1e18, ext = function (px, py) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; };
    prims.forEach(function (p) {
      if (p.t === 'poly') p.pts.forEach(function (q) { ext(q[0], q[1]); }); else if (p.t === 'line') { ext(p.a[0], p.a[1]); ext(p.b[0], p.b[1]); }
      else if (p.t === 'circ') { ext(p.cx - p.r, p.cy - p.r); ext(p.cx + p.r, p.cy + p.r); } else if (p.t === 'ring') { ext(-p.R, -p.R); ext(p.R, p.R); } else if (p.t === 'ell') { ext(-p.rx, -p.ry); ext(p.rx, p.ry); }
      else if (p.t === 'arc') { var i, q2; for (i = 0; i <= 48; i++) { q2 = p.a0 + (p.a1 - p.a0) * i / 48; ext(p.cx + p.r * Math.cos(q2), p.cy + p.r * Math.sin(q2)); } if (p.mode === 'pie') ext(p.cx, p.cy); }
    });
    var bw = Math.max(x1 - x0, 1e-9), bh = Math.max(y1 - y0, 1e-9), sc = Math.min((W - 2 * PX) / bw, (H - 2 * PY) / bh), ox = (W - bw * sc) / 2 - x0 * sc, oy = (H + bh * sc) / 2 + y0 * sc;
    var X = function (q) { return +(ox + q * sc).toFixed(2); }, Y = function (q) { return +(oy - q * sc).toFixed(2); };
    var arcPath = function (p) { var sx = X(p.cx + p.r * Math.cos(p.a0)), sy = Y(p.cy + p.r * Math.sin(p.a0)), ex = X(p.cx + p.r * Math.cos(p.a1)), ey = Y(p.cy + p.r * Math.sin(p.a1)), lg = (p.a1 - p.a0) > Math.PI + 1e-9 ? 1 : 0, rpx = +(p.r * sc).toFixed(2), s = 'M' + sx + ' ' + sy + 'A' + rpx + ' ' + rpx + ' 0 ' + lg + ' 0 ' + ex + ' ' + ey; if (p.mode === 'pie') s = 'M' + X(p.cx) + ' ' + Y(p.cy) + 'L' + sx + ' ' + sy + s.slice(s.indexOf('A')) + 'Z'; else if (p.mode === 'chord') s += 'Z'; return s; };
    var labels = [];
    prims.forEach(function (p) {
      if (p.t === 'poly') svg.appendChild(el('path', { d: 'M' + p.pts.map(function (q) { return X(q[0]) + ' ' + Y(q[1]); }).join('L') + 'Z', class: p.cls }));
      else if (p.t === 'line') svg.appendChild(el('line', { x1: X(p.a[0]), y1: Y(p.a[1]), x2: X(p.b[0]), y2: Y(p.b[1]), class: p.cls }));
      else if (p.t === 'circ') svg.appendChild(el('circle', { cx: X(p.cx), cy: Y(p.cy), r: +(p.r * sc).toFixed(2), class: p.cls }));
      else if (p.t === 'ring') svg.appendChild(el('path', { d: ['M', X(-p.R), Y(0), 'a', p.R * sc, p.R * sc, 0, 1, 0, 2 * p.R * sc, 0, 'a', p.R * sc, p.R * sc, 0, 1, 0, -2 * p.R * sc, 0, 'Z', 'M', X(-p.r), Y(0), 'a', p.r * sc, p.r * sc, 0, 1, 0, 2 * p.r * sc, 0, 'a', p.r * sc, p.r * sc, 0, 1, 0, -2 * p.r * sc, 0, 'Z'].join(' '), class: 'sf', 'fill-rule': 'evenodd' }));
      else if (p.t === 'ell') svg.appendChild(el('ellipse', { cx: X(0), cy: Y(0), rx: +(p.rx * sc).toFixed(2), ry: +(p.ry * sc).toFixed(2), class: 'sf' }));
      else if (p.t === 'arc') svg.appendChild(el('path', { d: arcPath(p), class: p.cls, fill: p.mode === 'open' ? 'none' : undefined }));
      else if (p.t === 'lbl') labels.push(p);
    });
    labels.forEach(function (p) { var nl = Math.hypot(p.nx, p.ny) || 1, off = (p.nx === 0 && p.ny === 0) ? 0 : 13, px = X(p.x) + off * p.nx / nl, py = Y(p.y) - off * p.ny / nl + 4, anc = p.nx > 0.3 ? 'start' : (p.nx < -0.3 ? 'end' : 'middle'); svg.appendChild(el('text', { x: px, y: py, 'text-anchor': anc, class: 'st' }, p.text)); });
    svg.setAttribute('aria-label', 'Diagram of the ' + sh.name.toLowerCase() + ' with its dimensions labelled' + (missing ? ' (sample proportions until you enter values)' : ', drawn to scale'));
    $('a-scale').textContent = missing ? 'Sample proportions. Enter your dimensions and the drawing will follow them.' : 'Drawn to scale from your dimensions.';
  }

  /* ---------- wiring ---------- */
  function init() {
    buildLibrary(); buildForm(); filterLibrary();
    $('a-find').addEventListener('input', filterLibrary);
    $('a-master').addEventListener('change', function () { st.master = this.value; Array.prototype.forEach.call(document.querySelectorAll('#a-fields select[id^="a-u-"]'), function (s) { s.value = st.master; }); Object.keys(st.units).forEach(function (k) { st.units[k] = st.master; }); run(); });
    $('a-aunit').addEventListener('change', function () { st.areaUnit = this.value; run(); });
    $('a-dec').addEventListener('change', function () { st.dec = this.value; run(); });
    $('a-copy').addEventListener('click', function () { var t = resultText(); if (!t) return; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed. Select the working text instead.'); }); else flash('Copy is not available in this browser.'); });
    $('a-csv').addEventListener('click', function () { var t = csvText(); if (!t) return; try { var b = new Blob([t], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-area-' + st.shape + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    $('a-save').addEventListener('click', function () { var s = st.last; if (!s) return; var h = loadHist(); h.unshift({ shape: st.shape, name: s.r.shape.name, vals: s.c.vals, units: s.c.units, angle: st.angle, text: E.fmt(s.area, st.dec) + ' ' + AU[s.au].sym }); saveHist(h.slice(0, 10)); renderHist(); flash('Saved to history.'); });
    $('a-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
    $('a-reset').addEventListener('click', function () { st.vals = {}; st.units = {}; st.angle = 'deg'; buildForm(); run(); });
    $('a-sample').addEventListener('click', function () { setShape(st.shape, SAMPLE[st.shape]); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { var p = b.getAttribute('data-try').split('|'); setShape(p[0], JSON.parse(p[1]), p[2]); }); });
    renderHist(); run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
