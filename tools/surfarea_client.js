/* Elecmetric Surface Area Calculator, Mode 01: page script. Inlined by tools/surfarea_page.js after tools/surfarea_engine.js. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, root = $('ns');
  var cur = 'cylinder', vals = {}, units = {}, opts = {}, last = null, hist = [], view = { yaw: -0.6, pitch: 0.45 }, timer = 0;
  var EX = { cube: { a: '4' }, 'rectangular-prism': { l: '3', w: '4', h: '5' }, 'triangular-prism': { a: '3', b: '4', c: '5', L: '10' }, 'pentagonal-prism': { a: '4', h: '10' }, 'hexagonal-prism': { a: '4', h: '10' }, 'regular-prism': { n: '8', a: '3', h: '10' },
    sphere: { r: '5' }, hemisphere: { r: '5' }, cylinder: { r: '3', h: '10' }, cone: { r: '3', h: '4' }, 'conical-frustum': { R: '6', r: '3', h: '4' }, capsule: { r: '1', h: '4' }, 'spherical-cap': { R: '5', h: '2' }, torus: { R: '5', r: '1.5' }, ellipsoid: { a: '5', b: '3', c: '2' },
    'square-pyramid': { a: '4', h: '3' }, 'regular-pyramid': { n: '6', a: '4', h: '9' }, 'triangular-pyramid': { AB: '5', AC: '5', AD: '5', BC: '5', BD: '5', CD: '5' },
    'regular-tetrahedron': { a: '5' }, 'regular-octahedron': { a: '5' }, 'regular-icosahedron': { a: '5' }, 'regular-dodecahedron': { a: '5' }, 'hollow-cylinder': { R: '5', r: '4', L: '10' } };
  var ALIAS = { cube: 'box dice square', 'rectangular-prism': 'cuboid box brick rectangular tank block', 'triangular-prism': 'wedge ramp', sphere: 'ball globe', hemisphere: 'dome half sphere', cylinder: 'tank can drum pipe circular', cone: 'funnel', 'conical-frustum': 'truncated cone bucket', capsule: 'pill stadium', 'spherical-cap': 'dome segment', torus: 'ring doughnut donut', ellipsoid: 'spheroid egg oval', 'square-pyramid': 'pyramid', 'regular-pyramid': 'pyramid hexagonal pentagonal', 'triangular-pyramid': 'tetrahedron pyramid irregular', 'regular-tetrahedron': 'platonic', 'regular-octahedron': 'platonic', 'regular-icosahedron': 'platonic', 'regular-dodecahedron': 'platonic', 'hollow-cylinder': 'pipe tube annulus sleeve bore' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shape() { return S.BY_ID[cur]; }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }

  function shapeButtons() {
    var q = $('sa-search').value.trim().toLowerCase(), html = '', any = false;
    S.GROUPS.forEach(function (g) {
      var items = S.SHAPES.filter(function (s) { return s.group === g && (!q || (s.name + ' ' + (ALIAS[s.id] || '') + ' ' + s.id.replace(/-/g, ' ')).toLowerCase().indexOf(q) >= 0); });
      if (!items.length) return; any = true;
      html += '<div class="sa-grp"><span class="ns-l">' + esc(g) + '</span><div>' + items.map(function (s) { return '<button type="button" class="chipb' + (s.id === cur ? ' on' : '') + '" data-shape="' + s.id + '" aria-pressed="' + (s.id === cur) + '">' + esc(s.name) + '</button>'; }).join('') + '</div></div>';
    });
    $('sa-shapes').innerHTML = any ? html : '<p class="note">No solid matches \u201c' + esc(q) + '\u201d. Try cube, cylinder, cone, pyramid or pipe.</p>';
  }
  function buildForm() {
    var s = shape(), o = opts, h = '';
    $('sa-title').textContent = s.name; $('sa-note').textContent = s.note;
    $('sa-formulas').innerHTML = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: formulas"><table><tbody>' + s.formulas.map(function (f) { return '<tr><th scope="row">' + esc(f[0]) + '</th><td><code>' + esc(f[1]) + '</code></td></tr>'; }).join('') + '</tbody></table></div>';
    $('sa-opts').innerHTML = s.options.filter(function (p) { return S.visible(p, o); }).map(function (p) { return '<div class="ns-f"><label class="ns-l" for="sa-o-' + p.k + '">' + esc(p.label) + '</label><select class="ns-sel" id="sa-o-' + p.k + '" data-opt="' + p.k + '">' + p.choices.map(function (c) { return '<option value="' + c[0] + '"' + (o[p.k] === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select></div>'; }).join('');
    s.inputs.filter(function (p) { return S.visible(p, o); }).forEach(function (p) {
      h += '<div class="sa-row"><div class="ns-f"><label class="ns-l" for="sa-v-' + p.k + '">' + esc(p.label) + '</label><input class="ns-in" id="sa-v-' + p.k + '" data-k="' + p.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(vals[p.k] === undefined ? '' : vals[p.k]) + '"></div>' +
        (p.kind === 'len' ? '<div class="ns-f"><label class="ns-l" for="sa-u-' + p.k + '">Unit</label><select class="ns-sel sa-u" id="sa-u-' + p.k + '" data-u="' + p.k + '">' + selOpts(S.LEN_NAMES, units[p.k] || $('sa-allunit').value) + '</select></div>' : '<div class="ns-f"><span class="ns-l">Whole number</span><span class="sa-nu">3 to ' + S.NMAX + '</span></div>') + '</div>';
    });
    $('sa-fields').innerHTML = h;
  }
  function readInputs() { Array.prototype.forEach.call($('sa-fields').querySelectorAll('input[data-k]'), function (el) { vals[el.dataset.k] = el.value; }); Array.prototype.forEach.call($('sa-fields').querySelectorAll('select[data-u]'), function (el) { units[el.dataset.u] = el.value; }); }
  function dec() { return parseInt($('sa-dec').value, 10) || 4; }
  function sym(r) { return S.AREA_SYM[r.outUnit]; }

  function render() {
    readInputs(); var s = shape(), r, err = $('sa-err'), out = $('sa-out');
    Array.prototype.forEach.call($('sa-fields').querySelectorAll('input[data-k]'), function (el) { el.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
    var shownKeys = s.inputs.filter(function (p) { return S.visible(p, opts); }), emptyAll = shownKeys.every(function (p) { return !String(vals[p.k] === undefined ? '' : vals[p.k]).trim(); });
    var firstLen = shownKeys.filter(function (p) { return p.kind === 'len'; })[0], fu = firstLen ? (units[firstLen.k] || $('sa-allunit').value) : 'cm';
    var auto = $('sa-outunit').querySelector('option[value="auto"]'); if (auto) auto.textContent = 'Same as the first length (' + S.AREA_SYM[S.SQ[fu]] + ')';
    if (emptyAll) { err.textContent = ''; out.innerHTML = '<p class="note">Enter the dimensions to see the surface area.</p>'; $('sa-steps').innerHTML = ''; last = null; drawViz(null); return; }
    r = S.compute(cur, vals, { units: units, unit: $('sa-allunit').value, outUnit: $('sa-outunit').value, options: opts });
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; $('sa-steps').innerHTML = ''; last = null; drawViz(null); var bad = shownKeys.filter(function (p) { return r.error.indexOf(p.label.replace(/ \(.*\)$/, '')) === 0; })[0]; if (bad && $('sa-v-' + bad.k)) { $('sa-v-' + bad.k).classList.add('bad'); $('sa-v-' + bad.k).setAttribute('aria-invalid', 'true'); } return; }
    err.textContent = ''; last = r; var d = dec(), u = sym(r), h = '';
    h += '<div class="sa-tiles">' + r.rows.map(function (row, i) { return '<div class="sa-tile' + (i === 0 ? ' main' : '') + '"><div class="sa-v">' + S.fixed(row[2], d) + '</div><div class="sa-k">' + esc(row[1]) + ' <span class="sa-u2">' + u + '</span></div></div>'; }).join('') + '</div>';
    if (r.pi !== null && r.pi !== undefined) h += '<p class="note">In terms of \u03c0: total = ' + S.fmt(r.pi) + '\u03c0 ' + u + '</p>';
    if (r.approximate) h += '<p class="note sa-warn" role="status">Approximate result (Thomsen formula). Choose the exact method for the true value.</p>';
    if (r.derived && r.derived.length) h += '<p class="ns-facts">' + r.derived.map(function (x) { return x[0] + ' <b>' + S.fixed(x[1], d + 2) + '</b> ' + (x[2] === 'vol' ? S.LEN_SYM[r.work] + '\u00b3' : S.LEN_SYM[r.work]); }).join('') + '</p>';
    h += '<h3>Surface breakdown</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: surface breakdown"><table><thead><tr><th>Surface</th><th>Formula</th><th>Each</th><th>Number</th><th>Area (' + u + ')</th></tr></thead><tbody>' +
      r.parts.map(function (p) { return '<tr><td>' + esc(p.label) + '</td><td><code>' + esc(p.expr) + '</code></td><td class="n">' + S.fixed(p.each, d) + '</td><td class="n">' + p.count + '</td><td class="n">' + S.fixed(p.area, d) + '</td></tr>'; }).join('') + '<tr class="cu"><td colspan="4"><b>Total surface area</b></td><td class="n"><b>' + S.fixed(r.total, d) + '</b></td></tr></tbody></table></div>';
    if (r.compare) h += '<h3>Ellipsoid methods compared</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ellipsoid methods"><table><thead><tr><th>Method</th><th>Area (' + u + ')</th><th>Difference from exact</th></tr></thead><tbody>' + r.compare.map(function (c) { return '<tr><td>' + esc(c[0]) + '</td><td class="n">' + S.fixed(c[1], d) + '</td><td class="n">' + (c[2] === 0 ? '\u2014' : (c[2] >= 0 ? '+' : '') + (c[2] * 100).toPrecision(3) + '%') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    out.innerHTML = h;
    var mixed = false, uu = null; shownKeys.forEach(function (p) { if (p.kind === 'len') { var x = units[p.k] || $('sa-allunit').value; if (uu === null) uu = x; else if (x !== uu) mixed = true; } });
    var st = (mixed ? ['All lengths are converted to ' + S.LEN_SYM[r.work] + ' first (' + shownKeys.filter(function (p) { return p.kind === 'len'; }).map(function (p) { return p.k + ' = ' + S.fmt(r.dims[p.k]) + ' ' + S.LEN_SYM[r.work]; }).join(', ') + '), so every area is in ' + S.AREA_SYM[S.SQ[r.work]] + ' before any unit change.'] : []).concat(r.steps);
    if (r.outUnit !== S.SQ[r.work]) st.push('Converted from ' + S.AREA_SYM[S.SQ[r.work]] + ' to ' + S.AREA_SYM[r.outUnit] + ': 1 ' + S.LEN_SYM[r.work] + '\u00b2 = ' + S.fmt(r.workFactor * r.workFactor / S.AREA[r.outUnit], 10) + ' ' + S.AREA_SYM[r.outUnit]);
    $('sa-steps').innerHTML = '<ol class="steps">' + st.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' + (r.notes.length ? '<p class="note">' + esc(r.notes.join(' ')) + '</p>' : '');
    drawViz(r);
  }

  /* ---------- wireframe ---------- */
  function drawViz(r) {
    var svg = $('sa-viz'), cap = $('sa-vizcap'); if (!r) { svg.innerHTML = ''; cap.textContent = ''; return; }
    var m = S.mesh(cur, r), cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), P = [], i, mx = 1e-300, W = 320, H = 240;
    for (i = 0; i < m.v.length; i++) { var p = m.v[i], x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy, y2 = p[1] * cp - z1 * sp; P.push([x1, y2]); mx = Math.max(mx, Math.abs(x1), Math.abs(y2)); }
    var k = Math.min(W, H) * 0.44 / mx, d = '';
    m.e.forEach(function (e) { d += 'M' + (W / 2 + P[e[0]][0] * k).toFixed(1) + ' ' + (H / 2 - P[e[0]][1] * k).toFixed(1) + 'L' + (W / 2 + P[e[1]][0] * k).toFixed(1) + ' ' + (H / 2 - P[e[1]][1] * k).toFixed(1); });
    svg.innerHTML = '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>';
    var us = S.LEN_SYM[r.work]; svg.setAttribute('aria-label', 'Wireframe of the ' + shape().name.toLowerCase() + ', drawn to scale, about ' + S.fmt(m.size[0], 4) + ' by ' + S.fmt(m.size[2], 4) + ' by ' + S.fmt(m.size[1], 4) + ' ' + us);
    cap.textContent = 'Drawn to scale. Bounding box ' + S.fmt(m.size[0], 4) + ' \u00d7 ' + S.fmt(m.size[2], 4) + ' \u00d7 ' + S.fmt(m.size[1], 4) + ' ' + us + ' (width \u00d7 depth \u00d7 height). Drag to turn it.';
  }
  function turn(dy, dp) { view.yaw += dy; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch + dp)); if (last) drawViz(last); }

  function reportText() {
    if (!last) return ''; var r = last, d = dec(), u = sym(r), s = shape(), lines = ['Elecmetric Surface Area Calculator: ' + s.name, 'Inputs: ' + s.inputs.filter(function (p) { return S.visible(p, opts); }).map(function (p) { return p.k + ' = ' + vals[p.k] + (p.kind === 'len' ? ' ' + S.LEN_SYM[units[p.k] || $('sa-allunit').value] : ''); }).join(', ')];
    Object.keys(opts).forEach(function (k) { var op = s.options.filter(function (p) { return p.k === k && S.visible(p, opts); })[0]; if (op) lines.push(op.label + ': ' + op.choices.filter(function (c) { return c[0] === opts[k]; })[0][1]); });
    r.rows.forEach(function (row) { lines.push(row[1] + ': ' + S.fixed(row[2], d) + ' ' + u); });
    lines.push('', 'Individual surfaces:'); r.parts.forEach(function (p) { lines.push('  ' + p.label + ' (' + p.expr + '): ' + (p.count > 1 ? p.count + ' \u00d7 ' + S.fixed(p.each, d) + ' = ' : '') + S.fixed(p.area, d) + ' ' + u); });
    lines.push('', 'Working:'); r.steps.forEach(function (x, i) { lines.push('  ' + (i + 1) + '. ' + x); }); if (r.approximate) lines.push('', 'Note: approximate (Thomsen formula).'); lines.push('', 'elecmetric.com'); return lines.join('\n');
  }
  function copy(t) { var done = function () { $('sa-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function histRender() { $('sa-hist').innerHTML = hist.length ? '<h3>History (this visit only)</h3><ul class="sa-h">' + hist.map(function (h, i) { return '<li><button type="button" class="chipb" data-hist="' + i + '">' + esc(h.label) + '</button></li>'; }).join('') + '</ul>' : ''; }

  function pick(id, example) {
    cur = id; opts = S.defaults(id); var keep = {}; if (example) vals = JSON.parse(JSON.stringify(EX[id] || {})); else { Object.keys(vals).forEach(function (k) { keep[k] = vals[k]; }); vals = keep; }
    if (example) { units = {}; } shapeButtons(); buildForm(); render();
  }
  function init() {
    $('sa-allunit').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('sa-outunit').innerHTML = '<option value="auto" selected>Same as the first length</option>' + selOpts(S.AREA_NAMES, '');
    $('sa-dec').innerHTML = [2, 3, 4, 6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join('');
    vals = JSON.parse(JSON.stringify(EX[cur])); opts = S.defaults(cur); shapeButtons(); buildForm(); render();
  }
  $('sa-search').addEventListener('input', shapeButtons);
  root.addEventListener('input', function (e) { if (e.target.dataset && e.target.dataset.k !== undefined) { clearTimeout(timer); timer = setTimeout(render, 120); } });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.opt) { readInputs(); opts[t.dataset.opt] = t.value; buildForm(); render(); }
    else if (t.id === 'sa-allunit') { Array.prototype.forEach.call($('sa-fields').querySelectorAll('select[data-u]'), function (el) { el.value = t.value; units[el.dataset.u] = t.value; }); render(); }
    else if (t.dataset.u || t.id === 'sa-outunit' || t.id === 'sa-dec') render();
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.k !== undefined) { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.shape) { pick(b.dataset.shape, true); return; }
    if (b.dataset.hist !== undefined) { var h = hist[+b.dataset.hist]; cur = h.id; vals = JSON.parse(JSON.stringify(h.vals)); units = JSON.parse(JSON.stringify(h.units)); opts = JSON.parse(JSON.stringify(h.opts)); shapeButtons(); buildForm(); render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'calc') render();
    else if (a === 'example') pick(cur, true);
    else if (a === 'reset') { vals = {}; units = {}; opts = S.defaults(cur); $('sa-outunit').value = 'auto'; buildForm(); render(); }
    else if (a === 'copy') { if (last) copy(reportText()); else $('sa-note2').textContent = 'Nothing to copy yet'; }
    else if (a === 'save') { if (last) { readInputs(); hist.unshift({ id: cur, vals: JSON.parse(JSON.stringify(vals)), units: JSON.parse(JSON.stringify(units)), opts: JSON.parse(JSON.stringify(opts)), label: shape().name + ': ' + S.fixed(last.total, 2) + ' ' + sym(last) }); hist = hist.slice(0, 8); histRender(); $('sa-note2').textContent = 'Added to history'; } }
    else if (a === 'rotl') turn(-0.3, 0); else if (a === 'rotr') turn(0.3, 0); else if (a === 'rotu') turn(0, 0.25); else if (a === 'rotd') turn(0, -0.25); else if (a === 'vreset') { view = { yaw: -0.6, pitch: 0.45 }; if (last) drawViz(last); }
  });
  var drag = null, vz = $('sa-viz');
  vz.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; try { vz.setPointerCapture(e.pointerId); } catch (x) {} });
  vz.addEventListener('pointermove', function (e) { if (!drag) return; turn((e.clientX - drag.x) * 0.012, (e.clientY - drag.y) * 0.012); drag = { x: e.clientX, y: e.clientY }; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { vz.addEventListener(ev, function () { drag = null; }); });
  vz.addEventListener('keydown', function (e) { var m = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (m) { e.preventDefault(); turn(m[0], m[1]); } });
  init();
})();
