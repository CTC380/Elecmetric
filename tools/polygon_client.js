/* Elecmetric Polygon & Irregular Area client (Mode 03). Uses AREA and POLY engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, P = window.POLY, LU = A.LENGTH_UNITS, AU = A.AREA_UNITS, NS = 'http://www.w3.org/2000/svg';
  var SAMPLE = { coords: [['A', '0', '0'], ['B', '10', '0'], ['C', '9', '8'], ['D', '2', '6']], survey: '100, 90\n100, 180\n100.5, 269\n99.5, 1', geo: '0, 0\n0, 1\n1, 1\n1, 0' };
  var st = { mode: 'coords', rows: [], view: null, last: null, drag: -1 };
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }, tf = function (x) { return String(parseFloat(x.toPrecision(10))); };
  var dec = function () { return $('g-dec').value; }, fmt = function (x) { return A.fmt(x, dec()); };
  function unitOpts(sel, cur) { sel.textContent = ''; Object.keys(LU).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LU[k].name; if (k === cur) o.selected = true; sel.appendChild(o); }); }

  /* ---------- vertex table ---------- */
  function renderRows() {
    var tb = $('g-rows'); tb.textContent = '';
    st.rows.forEach(function (r, i) {
      var tr = document.createElement('tr'), td0 = document.createElement('td'); td0.className = 'n'; td0.textContent = String(i + 1); tr.appendChild(td0);
      ['x', 'y'].forEach(function (k) { var td = document.createElement('td'), inp = document.createElement('input'); inp.className = 'in'; inp.id = 'g-' + k + '-' + i; inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('aria-label', 'Point ' + (i + 1) + ' ' + k); inp.autocomplete = 'off'; inp.value = r[k]; inp.addEventListener('input', function () { r[k] = inp.value; run(); }); td.appendChild(inp); tr.appendChild(td); });
      var td3 = document.createElement('td'), b = document.createElement('button'); b.type = 'button'; b.className = 'btn2'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove point ' + (i + 1)); b.addEventListener('click', function () { st.rows.splice(i, 1); renderRows(); run(); }); td3.appendChild(b); tr.appendChild(td3); tb.appendChild(tr);
    });
  }
  function rowPoints() {
    var pts = [], idx = [], i, r, x, y; for (i = 0; i < st.rows.length; i++) { r = st.rows[i]; if (String(r.x).trim() === '' && String(r.y).trim() === '') continue; x = A.parseNumber(r.x); y = A.parseNumber(r.y); if (!isFinite(x) || !isFinite(y)) return { ok: false, error: 'Point ' + (i + 1) + ': x and y must both be numbers.', empty: false }; pts.push([x, y]); idx.push(i); }
    return { ok: true, points: pts, idx: idx, empty: pts.length === 0 };
  }

  /* ---------- run ---------- */
  function run() {
    var msg = $('g-msg'), out = $('g-out'), r, unit = $('g-unit').value, empty = false;
    if (st.mode === 'coords') { var rp = rowPoints(); if (!rp.ok) r = rp; else if (rp.empty) empty = true; else r = P.analyse(rp.points, unit); }
    else if (st.mode === 'survey') { var tx = $('g-survey').value; if (!tx.trim()) empty = true; else r = P.traverse(tx, { unit: unit }); }
    else { var gx = $('g-geo').value; if (!gx.trim()) empty = true; else r = P.geo(gx); }
    if (st.drag < 0) drawGrid(r);
    if (empty) { msg.className = 'msg hint'; msg.textContent = st.mode === 'coords' ? 'Add at least 3 points. Drag a point on the grid to reshape the boundary.' : st.mode === 'survey' ? 'Enter one leg per line as distance, bearing.' : 'Enter one point per line as latitude, longitude.'; out.textContent = ''; $('g-work-card').hidden = true; st.last = null; setActions(false); return; }
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; $('g-work-card').hidden = true; st.last = null; setActions(false); return; }
    var main = r.mode === 'traverse' ? r.adjPolygon : r, warns = (r.warnings || []).concat(r.mode === 'traverse' ? (main.warnings || []) : []), notes = r.notes || [];
    msg.className = warns.length ? 'msg' : 'msg hint'; msg.textContent = warns.join(' ') || notes.join(' ');
    var au = $('g-aunit').value === 'same' ? (r.mode === 'geo' ? 'km2' : { mm: 'mm2', cm: 'cm2', m: 'm2', km: 'km2', in: 'in2', ft: 'ft2', yd: 'yd2', mi: 'mi2' }[unit]) : $('g-aunit').value, pu = r.mode === 'geo' ? 'km' : unit, h = '';
    var area = main.areaM2, shown = area === null ? null : A.convertArea(area, au);
    h += '<section class="card res" aria-label="Result"><div class="sub">' + (r.mode === 'coords' ? 'Polygon from coordinates' : r.mode === 'traverse' ? 'Closed traverse (Bowditch-adjusted)' : 'Polygon from latitude and longitude (approximate)') + '</div>';
    if (shown !== null) h += '<div class="big">Area ' + (r.mode === 'geo' ? '\u2248 ' : '= ') + fmt(shown) + ' ' + esc(AU[au].sym) + '</div>'; else h += '<div class="big">No single enclosed area</div>' + (main.netAreaM2 !== undefined && r.mode !== 'geo' ? '<div class="sub">Net shoelace value: ' + fmt(A.convertArea(main.netAreaM2, au)) + ' ' + esc(AU[au].sym) + ' (not a land area)</div>' : '');
    h += '<div class="pair"><div class="box"><span class="note">Perimeter</span><br><b>' + fmt(A.convertLength(main.perimM, pu)) + ' ' + esc(pu) + '</b></div><div class="box"><span class="note">Points</span><br><b>' + (main.n || r.n) + '</b>' + (main.orientation ? '<br><span class="note">listed ' + esc(main.orientation) + '</span>' : '') + '</div></div>';
    if (main.centroid) h += '<p class="note" style="margin-top:8px">Centroid: (' + tf(main.centroid[0]) + ', ' + tf(main.centroid[1]) + ') ' + esc(unit) + '</p>';
    if (r.mode === 'traverse') {
      var m = r.misclosure, ru = r.rawPolygon.areaM2 === null ? null : A.convertArea(r.rawPolygon.areaM2, au);
      h += '<h3>Closure</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: closure"><table><tbody><tr><td>Misclosure east (\u0394x)</td><td class="r">' + tf(m.dx) + ' ' + esc(unit) + '</td></tr><tr><td>Misclosure north (\u0394y)</td><td class="r">' + tf(m.dy) + ' ' + esc(unit) + '</td></tr><tr><td>Linear misclosure</td><td class="r">' + tf(m.linear) + ' ' + esc(unit) + '</td></tr><tr><td>Precision ratio</td><td class="r">' + (isFinite(m.ratio) ? '1 : ' + Math.round(m.ratio).toLocaleString('en-US') : 'perfect closure') + '</td></tr><tr><td>Area before adjustment</td><td class="r">' + (ru === null ? '\u2013' : fmt(ru) + ' ' + esc(AU[au].sym)) + '</td></tr><tr><td>Area after Bowditch adjustment</td><td class="r">' + (shown === null ? '\u2013' : fmt(shown) + ' ' + esc(AU[au].sym)) + '</td></tr></tbody></table></div>';
    }
    h += '<h3>In other units</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: area in other units"><table><thead><tr><th>Unit</th><th>Area</th></tr></thead><tbody>';
    if (area !== null) Object.keys(AU).forEach(function (k) { h += '<tr' + (k === au ? ' class="hi"' : '') + '><td>' + esc(AU[k].name) + ' (' + esc(AU[k].sym) + ')</td><td class="r">' + A.fmt(A.convertArea(area, k), dec() === 'auto' ? 'auto' : Math.max(+dec(), 4)) + '</td></tr>'; });
    h += '</tbody></table></div></section>'; out.innerHTML = h;
    var w = '';
    if (r.mode === 'coords' && r.areaM2 !== null) {
      w += '<p class="note">Shoelace formula, A = \u00bd |\u03a3 (x\u1d62 y\u1d62\u208a\u2081 \u2212 x\u1d62\u208a\u2081 y\u1d62)|, computed about the first point so large coordinates keep their precision.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: shoelace terms"><table><thead><tr><th>Edge</th><th>Term (' + esc(unit) + '\u00b2)</th></tr></thead><tbody>';
      r.terms.forEach(function (t, i) { w += '<tr><td>' + (i + 1) + ' \u2192 ' + ((i + 1) % r.n + 1) + '</td><td class="r">' + tf(t) + '</td></tr>'; }); w += '<tr class="hi"><td>\u00bd |sum|</td><td class="r">' + tf(r.areaM2 / (LU[unit].m * LU[unit].m)) + '</td></tr></tbody></table></div>';
      if (r.triangles) { w += '<h3>Triangulation check</h3><p class="note">The polygon is split into ' + r.triangles.length + ' triangles and their areas are added. ' + (r.triAgree ? 'The total agrees with the shoelace result.' : 'The total differs from the shoelace result, so check the points.') + '</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: triangles"><table><thead><tr><th>Triangle (points)</th><th>Area (' + esc(unit) + '\u00b2)</th></tr></thead><tbody>'; r.triangles.forEach(function (t) { w += '<tr><td>' + t.v.map(function (q) { return q + 1; }).join(', ') + '</td><td class="r">' + tf(t.area / (LU[unit].m * LU[unit].m)) + '</td></tr>'; }); w += '</tbody></table></div>'; }
    } else if (r.mode === 'traverse') {
      w += '<p class="note">Each leg adds (d sin \u03b8, d cos \u03b8) to east and north, with \u03b8 measured clockwise from north. The Bowditch (compass) rule spreads the misclosure over the legs in proportion to their length, then the shoelace formula gives the area.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: traverse points"><table><thead><tr><th>Point</th><th>Unadjusted (x, y)</th><th>Adjusted (x, y)</th></tr></thead><tbody>';
      r.rawPoints.forEach(function (q, i) { var b = r.adjPoints[i]; w += '<tr><td>' + (i + 1) + '</td><td class="r">' + tf(q[0]) + ', ' + tf(q[1]) + '</td><td class="r">' + tf(b[0]) + ', ' + tf(b[1]) + '</td></tr>'; }); w += '</tbody></table></div>';
    } else if (r.mode === 'geo') { w += '<p class="note">Spherical-excess method on the WGS84 authalic sphere (radius 6,371,007.2 m); edges are great-circle arcs, longitudes wrap across \u00b1180\u00b0. Approximate, typically within about 0.3% of the ellipsoidal area.</p>'; }
    $('g-work').innerHTML = w; $('g-work-card').hidden = !w; st.last = { r: r, main: main, au: au, pu: pu, unit: unit }; setActions(true);
  }
  function setActions(on) { ['g-copy', 'g-csv'].forEach(function (id) { $(id).disabled = !on; }); }
  function reportText() { var s = st.last; if (!s) return ''; var m = s.main, r = s.r, L = ['Elecmetric Polygon & Irregular Area Calculator: ' + (r.mode === 'coords' ? 'coordinates' : r.mode === 'traverse' ? 'closed traverse (Bowditch)' : 'latitude and longitude (approximate)')];
    L.push('Points: ' + (m.n || r.n)); if (m.areaM2 !== null && m.areaM2 !== undefined) L.push('Area = ' + fmt(A.convertArea(m.areaM2, s.au)) + ' ' + AU[s.au].sym); L.push('Perimeter = ' + fmt(A.convertLength(m.perimM, s.pu)) + ' ' + s.pu);
    if (r.mode === 'traverse') L.push('Linear misclosure = ' + tf(r.misclosure.linear) + ' ' + s.unit + ' (1 : ' + Math.round(r.misclosure.ratio) + ')'); if (m.centroid) L.push('Centroid = (' + tf(m.centroid[0]) + ', ' + tf(m.centroid[1]) + ') ' + s.unit); return L.join('\n'); }
  function csvText() { var s = st.last; if (!s) return ''; var m = s.main, r = s.r, L = ['Point,x,y']; var pts = r.mode === 'traverse' ? r.adjPoints : (m.points || []); if (r.mode === 'geo') return ''; pts.forEach(function (q, i) { L.push([i + 1, q[0], q[1]].join(',')); });
    L.push(''); L.push('Quantity,Value,Unit'); if (m.areaM2 !== null && m.areaM2 !== undefined) Object.keys(AU).forEach(function (k) { L.push(['Area', parseFloat(A.convertArea(m.areaM2, k).toPrecision(12)), AU[k].sym].join(',')); }); L.push(['Perimeter', parseFloat(A.convertLength(m.perimM, s.unit).toPrecision(12)), s.unit].join(',')); return L.join('\r\n') + '\r\n'; }
  function flash(t) { var n = $('g-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }

  /* ---------- drawing grid with draggable vertices ---------- */
  function niceStep(span) { var raw = span / 6, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; }
  function fitView(pts) {
    if (!pts.length) return { x0: -1, y0: -1, x1: 11, y1: 9 }; var x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var w = Math.max(x1 - x0, 1e-9), h = Math.max(y1 - y0, 1e-9), s = Math.max(w, h * 1.2); var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, W = s * 1.25, H = W / 1.2; return { x0: cx - W / 2, x1: cx + W / 2, y0: cy - H / 2, y1: cy + H / 2 };
  }
  function drawGrid(r) {
    var svg = $('g-svg'), W = 360, H = 300; svg.textContent = ''; $('g-draw').hidden = st.mode === 'geo'; if (st.mode === 'geo') return;
    var pts = [], adj = null, ridx = []; if (st.mode === 'coords') { var rp = rowPoints(); pts = rp.ok ? rp.points : []; ridx = rp.ok ? rp.idx : []; } else if (r && r.ok) { pts = r.rawPoints; adj = r.adjPoints; }
    var v = st.drag >= 0 && st.view ? st.view : fitView(pts.concat(adj || [])); st.view = v; var sx = W / (v.x1 - v.x0), sy = H / (v.y1 - v.y0), X = function (x) { return (x - v.x0) * sx; }, Y = function (y) { return H - (y - v.y0) * sy; };
    var step = niceStep(v.x1 - v.x0), gx, gy, e = function (n, a, t) { var el = document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { el.setAttribute(k, a[k]); }); if (t !== undefined) el.textContent = t; svg.appendChild(el); return el; };
    e('rect', { x: 0, y: 0, width: W, height: H, class: 'gbg', id: 'g-bg' });
    for (gx = Math.ceil(v.x0 / step) * step; gx <= v.x1; gx += step) { e('line', { x1: X(gx), y1: 0, x2: X(gx), y2: H, class: 'gl' }); e('text', { x: X(gx) + 2, y: H - 3, class: 'gt' }, tf(gx)); }
    for (gy = Math.ceil(v.y0 / step) * step; gy <= v.y1; gy += step) { e('line', { x1: 0, y1: Y(gy), x2: W, y2: Y(gy), class: 'gl' }); e('text', { x: 2, y: Y(gy) - 2, class: 'gt' }, tf(gy)); }
    if (pts.length >= 2) e('path', { d: 'M' + pts.map(function (q) { return X(q[0]).toFixed(2) + ' ' + Y(q[1]).toFixed(2); }).join('L') + (pts.length >= 3 ? 'Z' : ''), class: 'gp' });
    if (adj && adj.length >= 3) e('path', { d: 'M' + adj.map(function (q) { return X(q[0]).toFixed(2) + ' ' + Y(q[1]).toFixed(2); }).join('L') + 'Z', class: 'ga' });
    pts.forEach(function (q, i) {
      var c = e('circle', { cx: X(q[0]), cy: Y(q[1]), r: 7, class: 'gh', tabindex: st.mode === 'coords' ? '0' : '-1', 'aria-label': 'Point ' + (i + 1) + ' (' + tf(q[0]) + ', ' + tf(q[1]) + ')' }); e('text', { x: X(q[0]) + 9, y: Y(q[1]) - 8, class: 'gt2' }, String(i + 1));
      if (st.mode !== 'coords') return;
      c.addEventListener('pointerdown', function (ev) { ev.preventDefault(); st.drag = i; st.view = v; try { c.setPointerCapture(ev.pointerId); } catch (x) { /* ignore */ } });
      c.addEventListener('pointermove', function (ev) {
        if (st.drag !== i) return; var ri = ridx[i], pt = svgPoint(ev), s2 = step / 20, nx = Math.round((v.x0 + pt.x / sx) / s2) * s2, ny = Math.round((v.y0 + (H - pt.y) / sy) / s2) * s2;
        st.rows[ri].x = tf(nx); st.rows[ri].y = tf(ny); var ix = $('g-x-' + ri), iy = $('g-y-' + ri); if (ix) ix.value = st.rows[ri].x; if (iy) iy.value = st.rows[ri].y;
        c.setAttribute('cx', X(nx)); c.setAttribute('cy', Y(ny)); var lab = c.nextSibling; if (lab) { lab.setAttribute('x', X(nx) + 9); lab.setAttribute('y', Y(ny) - 8); }
        var rq = rowPoints(), gp = svg.querySelector('.gp'); if (rq.ok && gp && rq.points.length >= 2) gp.setAttribute('d', 'M' + rq.points.map(function (q) { return X(q[0]).toFixed(2) + ' ' + Y(q[1]).toFixed(2); }).join('L') + (rq.points.length >= 3 ? 'Z' : '')); run();
      });
      var end = function () { if (st.drag === i) { st.drag = -1; st.view = null; run(); } }; c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
      c.addEventListener('keydown', function (ev) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key]; if (!d) return; ev.preventDefault(); var ri = ridx[i], s2 = step / 20; st.rows[ri].x = tf(A.parseNumber(st.rows[ri].x) + d[0] * s2); st.rows[ri].y = tf(A.parseNumber(st.rows[ri].y) + d[1] * s2); var ix = $('g-x-' + ri), iy = $('g-y-' + ri); if (ix) ix.value = st.rows[ri].x; if (iy) iy.value = st.rows[ri].y; run(); var nc = svg.querySelectorAll('.gh')[i]; if (nc) nc.focus(); });
    });
    $('g-bg').addEventListener('click', function (ev) { if (st.mode !== 'coords' || !$('g-clickadd').checked) return; var pt = svgPoint(ev), s2 = step / 20; st.rows.push({ x: tf(Math.round((v.x0 + pt.x / sx) / s2) * s2), y: tf(Math.round((v.y0 + (H - pt.y) / sy) / s2) * s2) }); renderRows(); run(); });
  }
  function svgPoint(ev) { var svg = $('g-svg'), p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; var m = svg.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : { x: 0, y: 0 }; }

  /* ---------- wiring ---------- */
  function setMode(m) {
    st.mode = m; ['coords', 'survey', 'geo'].forEach(function (k) { $('g-p-' + k).hidden = k !== m; var b = document.querySelector('[data-mode="' + k + '"]'); b.setAttribute('aria-pressed', k === m ? 'true' : 'false'); b.classList.toggle('on', k === m); });
    $('g-unit-wrap').hidden = m === 'geo'; st.view = null; run();
  }
  function loadSample() { if (st.mode === 'coords') { st.rows = SAMPLE.coords.map(function (q) { return { x: q[1], y: q[2] }; }); renderRows(); } else if (st.mode === 'survey') $('g-survey').value = SAMPLE.survey; else $('g-geo').value = SAMPLE.geo; run(); }
  function init() {
    unitOpts($('g-unit'), 'm'); renderRows();
    Array.prototype.forEach.call(document.querySelectorAll('[data-mode]'), function (b) { b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); }); });
    $('g-add').addEventListener('click', function () { st.rows.push({ x: '', y: '' }); renderRows(); var i = st.rows.length - 1, el = $('g-x-' + i); if (el) el.focus(); run(); });
    $('g-clear').addEventListener('click', function () { st.rows = []; renderRows(); run(); });
    $('g-apply').addEventListener('click', function () { var p = P.parsePoints($('g-paste').value); if (!p.ok) { $('g-msg').className = 'msg'; $('g-msg').textContent = p.error; return; } st.rows = p.points.map(function (q) { return { x: tf(q[0]), y: tf(q[1]) }; }); renderRows(); st.view = null; run(); });
    ['g-survey', 'g-geo'].forEach(function (id) { $(id).addEventListener('input', run); });
    ['g-unit', 'g-aunit', 'g-dec'].forEach(function (id) { $(id).addEventListener('change', function () { st.view = null; run(); }); });
    $('g-sample').addEventListener('click', loadSample); $('g-reset').addEventListener('click', function () { st.rows = []; $('g-survey').value = ''; $('g-geo').value = ''; $('g-paste').value = ''; renderRows(); run(); });
    $('g-copy').addEventListener('click', function () { var t = reportText(); if (t && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('g-csv').addEventListener('click', function () { var t = csvText(); if (!t) { flash('CSV export is available for coordinate and traverse results.'); return; } try { var b = new Blob([t], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-polygon-area.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { var m = b.getAttribute('data-try'); if (m === 'coords-l') { setMode('coords'); st.rows = [[0, 0], [10, 0], [10, 5], [4, 5], [4, 8], [0, 8]].map(function (q) { return { x: String(q[0]), y: String(q[1]) }; }); renderRows(); run(); } else { setMode(m); loadSample(); } }); });
    setMode('coords');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
