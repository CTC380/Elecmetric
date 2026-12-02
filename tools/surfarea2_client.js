/* Elecmetric Surface Area Calculator, Mode 02: Total, Lateral & Curved Surface Area. Page script, inlined by tools/surfarea2_page.js after tools/surfarea_engine.js.
   The same engine as Mode 01 (window.SURF); this mode adds the surface analysis: share of each surface, presets (total, lateral, curved, bases) and a chooser that adds up only the surfaces you pick. Nothing typed is sent or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, root = $('ns');
  var IDS = ['cube', 'rectangular-prism', 'cylinder', 'cone', 'conical-frustum', 'sphere', 'hemisphere', 'square-pyramid', 'regular-pyramid', 'triangular-prism', 'regular-prism', 'spherical-cap', 'capsule'];
  var SH = IDS.map(function (id) { return S.BY_ID[id]; }), cur = 'cylinder', vals = {}, units = {}, opts = {}, last = null, sel = [], selKey = '', view = { yaw: -0.6, pitch: 0.45 }, timer = 0;
  var EX = { cube: { a: '4' }, 'rectangular-prism': { l: '3', w: '4', h: '5' }, cylinder: { r: '3', h: '10' }, cone: { r: '3', h: '4' }, 'conical-frustum': { R: '6', r: '3', h: '4' }, sphere: { r: '5' }, hemisphere: { r: '5' }, 'square-pyramid': { a: '4', h: '3' }, 'regular-pyramid': { n: '6', a: '4', h: '9' }, 'triangular-prism': { a: '3', b: '4', c: '5', L: '10' }, 'regular-prism': { n: '8', a: '3', h: '10' }, 'spherical-cap': { R: '5', h: '2' }, capsule: { r: '1', h: '4' } };
  var ALIAS = { cube: 'box dice', 'rectangular-prism': 'cuboid box brick tank', cylinder: 'tank can drum pipe', cone: 'funnel', 'conical-frustum': 'truncated cone bucket', sphere: 'ball globe', hemisphere: 'dome half sphere', 'square-pyramid': 'pyramid', 'regular-pyramid': 'pyramid hexagonal pentagonal', 'triangular-prism': 'wedge ramp', 'regular-prism': 'hexagonal pentagonal octagonal', 'spherical-cap': 'dome segment', capsule: 'pill stadium' };
  var COLORS = ['#c2410c', '#1d4ed8', '#15803d', '#a16207', '#7e22ce', '#be123c'];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function shape() { return S.BY_ID[cur]; }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  function dec() { return parseInt($('tl-dec').value, 10) || 4; }

  function shapeButtons() {
    var q = $('tl-search').value.trim().toLowerCase(), items = SH.filter(function (s) { return !q || (s.name + ' ' + (ALIAS[s.id] || '')).toLowerCase().indexOf(q) >= 0; });
    $('tl-shapes').innerHTML = items.length ? items.map(function (s) { return '<button type="button" class="chipb' + (s.id === cur ? ' on' : '') + '" data-shape="' + s.id + '" aria-pressed="' + (s.id === cur) + '">' + esc(s.name) + '</button>'; }).join('') : '<p class="note">No solid matches \u201c' + esc(q) + '\u201d. Try cube, cylinder, cone, sphere or pyramid.</p>';
  }
  function buildForm() {
    var s = shape(), h = '';
    $('tl-title').textContent = s.name; $('tl-note').textContent = s.note;
    $('tl-opts').innerHTML = s.options.filter(function (p) { return S.visible(p, opts); }).map(function (p) { return '<div class="ns-f"><label class="ns-l" for="tl-o-' + p.k + '">' + esc(p.label) + '</label><select class="ns-sel" id="tl-o-' + p.k + '" data-opt="' + p.k + '">' + p.choices.map(function (c) { return '<option value="' + c[0] + '"' + (opts[p.k] === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select></div>'; }).join('');
    s.inputs.filter(function (p) { return S.visible(p, opts); }).forEach(function (p) {
      h += '<div class="sa-row"><div class="ns-f"><label class="ns-l" for="tl-v-' + p.k + '">' + esc(p.label) + '</label><input class="ns-in" id="tl-v-' + p.k + '" data-k="' + p.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(vals[p.k] === undefined ? '' : vals[p.k]) + '"></div>' +
        (p.kind === 'len' ? '<div class="ns-f"><label class="ns-l" for="tl-u-' + p.k + '">Unit</label><select class="ns-sel" id="tl-u-' + p.k + '" data-u="' + p.k + '">' + selOpts(S.LEN_NAMES, units[p.k] || $('tl-allunit').value) + '</select></div>' : '<div class="ns-f"><span class="ns-l">Whole number</span><span class="sa-nu">3 to ' + S.NMAX + '</span></div>') + '</div>';
    });
    $('tl-fields').innerHTML = h;
  }
  function readInputs() { Array.prototype.forEach.call($('tl-fields').querySelectorAll('input[data-k]'), function (el) { vals[el.dataset.k] = el.value; }); Array.prototype.forEach.call($('tl-fields').querySelectorAll('select[data-u]'), function (el) { units[el.dataset.u] = el.value; }); }
  function readSel() { Array.prototype.forEach.call($('tl-sel').querySelectorAll('select[data-p]'), function (el) { sel[+el.dataset.p] = +el.value; }); }
  function preset(r, kind) { return r.parts.map(function (p) { var all = p.count; if (kind === 'total') return all; if (kind === 'lateral') return p.key === 'base' ? 0 : all; if (kind === 'curved') return p.key === 'curved' ? all : 0; if (kind === 'bases') return p.key === 'base' ? all : 0; return all; }); }
  function nm(l) { return l.replace(/ \(\d+ faces?\)$/, '').replace(/ and top\b/, ''); }
  function describe(r) {
    var items = [], i; for (i = 0; i < r.parts.length; i++) if (sel[i] > 0) items.push((r.parts[i].count > 1 ? sel[i] + ' \u00d7 ' : '') + nm(r.parts[i].label).toLowerCase());
    return items.length ? items.join(' + ') : 'nothing selected';
  }

  function render() {
    readInputs(); var s = shape(), r, err = $('tl-err'), out = $('tl-out');
    Array.prototype.forEach.call($('tl-fields').querySelectorAll('input[data-k]'), function (el) { el.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
    var shown = s.inputs.filter(function (p) { return S.visible(p, opts); }), empty = shown.every(function (p) { return !String(vals[p.k] === undefined ? '' : vals[p.k]).trim(); });
    var fl = shown.filter(function (p) { return p.kind === 'len'; })[0], fu = fl ? (units[fl.k] || $('tl-allunit').value) : 'cm', auto = $('tl-outunit').querySelector('option[value="auto"]'); if (auto) auto.textContent = 'Same as the first length (' + S.AREA_SYM[S.SQ[fu]] + ')';
    if (empty) { err.textContent = ''; out.innerHTML = '<p class="note">Enter the dimensions to see the surface analysis.</p>'; $('tl-sel').innerHTML = ''; $('tl-steps').innerHTML = ''; last = null; drawViz(null); return; }
    r = S.compute(cur, vals, { units: units, unit: $('tl-allunit').value, outUnit: $('tl-outunit').value, options: opts });
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; $('tl-sel').innerHTML = ''; $('tl-steps').innerHTML = ''; last = null; drawViz(null); var bad = shown.filter(function (p) { return r.error.indexOf(p.label.replace(/ \(.*\)$/, '')) === 0; })[0]; if (bad && $('tl-v-' + bad.k)) { $('tl-v-' + bad.k).classList.add('bad'); $('tl-v-' + bad.k).setAttribute('aria-invalid', 'true'); } return; }
    err.textContent = ''; last = r; var d = dec(), u = S.AREA_SYM[r.outUnit], key = cur + '|' + JSON.stringify(opts) + '|' + r.parts.length;
    if (key !== selKey || sel.length !== r.parts.length) { sel = preset(r, 'total'); selKey = key; } else readSel();
    var tiles = r.rows.map(function (row) { return [row[1], row[2]]; });
    r.parts.forEach(function (p) { if (p.key === 'base' && p.count > 1) tiles.push([nm(p.label) + ', each', p.each]); });
    var h = '<div class="sa-tiles">' + tiles.map(function (t, i) { return '<div class="sa-tile' + (i === 0 ? ' main' : '') + '"><div class="sa-v">' + S.fixed(t[1], d) + '</div><div class="sa-k">' + esc(t[0]) + ' <span class="sa-u2">' + u + '</span></div></div>'; }).join('') + '</div>';
    if (r.values.lateral === undefined) h += '<p class="note">This solid has no separate lateral surface' + (r.values.base === undefined ? ' and no flat base' : '') + ': its surface is ' + (r.values.curved !== undefined ? 'curved' : 'made of faces') + ' all the way round.</p>';
    if (r.pi !== null && r.pi !== undefined) h += '<p class="note">In terms of \u03c0: total = ' + S.fmt(r.pi) + '\u03c0 ' + u + '</p>';
    var bar = '<div class="tl-bar" role="img" aria-label="Share of the total surface area by surface">' + r.parts.map(function (p, i) { var pc = p.area / r.total * 100; return '<span style="width:' + pc.toFixed(3) + '%;background:' + COLORS[i % COLORS.length] + '" title="' + esc(p.label) + ' ' + pc.toFixed(1) + '%"></span>'; }).join('') + '</div>';
    h += '<h3>Where the total comes from</h3>' + bar;
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: surfaces of the solid"><table><thead><tr><th>Surface</th><th>Formula</th><th>Each</th><th>Number</th><th>Area (' + u + ')</th><th>Share</th></tr></thead><tbody>' + r.parts.map(function (p, i) { return '<tr><td><span class="tl-sw" style="background:' + COLORS[i % COLORS.length] + '"></span>' + esc(nm(p.label)) + '</td><td><code>' + esc(p.expr) + '</code></td><td class="n">' + S.fixed(p.each, d) + '</td><td class="n">' + p.count + '</td><td class="n">' + S.fixed(p.area, d) + '</td><td class="n">' + (p.area / r.total * 100).toFixed(1) + '%</td></tr>'; }).join('') + '<tr class="cu"><td colspan="4"><b>Total surface area</b></td><td class="n"><b>' + S.fixed(r.total, d) + '</b></td><td class="n"><b>100%</b></td></tr></tbody></table></div>';
    out.innerHTML = h; renderSel(r);
    var mixed = false, uu = null; shown.forEach(function (p) { if (p.kind === 'len') { var x = units[p.k] || $('tl-allunit').value; if (uu === null) uu = x; else if (x !== uu) mixed = true; } });
    var st = (mixed ? ['All lengths are converted to ' + S.LEN_SYM[r.work] + ' first, so every area is in ' + S.AREA_SYM[S.SQ[r.work]] + ' before any unit change.'] : []).concat(r.steps);
    if (r.outUnit !== S.SQ[r.work]) st.push('Converted from ' + S.AREA_SYM[S.SQ[r.work]] + ' to ' + S.AREA_SYM[r.outUnit] + ': 1 ' + S.LEN_SYM[r.work] + '\u00b2 = ' + S.fmt(r.workFactor * r.workFactor / S.AREA[r.outUnit], 10) + ' ' + S.AREA_SYM[r.outUnit]);
    $('tl-steps').innerHTML = '<ol class="steps">' + st.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'; drawViz(r);
  }
  function renderSel(r) {
    var d = dec(), u = S.AREA_SYM[r.outUnit], tot = 0, i;
    var can = { total: true, lateral: r.values.lateral !== undefined, curved: r.values.curved !== undefined, bases: r.values.base !== undefined };
    var pb = [['total', 'Total'], ['lateral', 'Lateral only'], ['curved', 'Curved only'], ['bases', 'Base(s) only']].map(function (b) { return '<button type="button" class="chipb" data-preset="' + b[0] + '"' + (can[b[0]] ? '' : ' disabled aria-disabled="true"') + '>' + b[1] + '</button>'; }).join('');
    for (i = 0; i < r.parts.length; i++) tot += r.parts[i].each * sel[i];
    var rows = r.parts.map(function (p, i) { var o = ''; for (var k = 0; k <= p.count; k++) o += '<option value="' + k + '"' + (sel[i] === k ? ' selected' : '') + '>' + k + '</option>'; return '<tr><td><label for="tl-p-' + i + '">' + esc(nm(p.label)) + '</label></td><td class="n">' + S.fixed(p.each, d) + '</td><td><select class="ns-sel" id="tl-p-' + i + '" data-p="' + i + '" aria-label="Number of ' + esc(p.label) + ' included, out of ' + p.count + '">' + o + '</select> of ' + p.count + '</td><td class="n">' + S.fixed(p.each * sel[i], d) + '</td></tr>'; }).join('');
    $('tl-sel').innerHTML = '<h3>Choose the surfaces you need</h3><p class="note">Paint the walls only? Wrap a closed box? Cover a tank with one lid? Tick off what applies, or start from a preset.</p><div class="sa-hist" style="display:flex;flex-wrap:wrap">' + pb + '</div>' +
      '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: choose surfaces"><table><thead><tr><th>Surface</th><th>Area of one</th><th>Included</th><th>Area included (' + u + ')</th></tr></thead><tbody>' + rows + '<tr class="cu"><td colspan="3"><b>Selected surface area</b></td><td class="n"><b id="tl-seltot">' + S.fixed(tot, d) + '</b></td></tr></tbody></table></div>' +
      '<p class="note" id="tl-seltext">Selected: ' + esc(describe(r)) + ' = ' + S.fixed(tot, d) + ' ' + u + ' (' + (tot / r.total * 100).toFixed(1) + '% of the total).</p>';
  }

  function drawViz(r) {
    var svg = $('tl-viz'), cap = $('tl-vizcap'); if (!r) { svg.innerHTML = ''; cap.textContent = ''; return; }
    var m = S.mesh(cur, r), cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), P = [], i, mx = 1e-300, W = 320, H = 240;
    for (i = 0; i < m.v.length; i++) { var p = m.v[i], x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy, y2 = p[1] * cp - z1 * sp; P.push([x1, y2]); mx = Math.max(mx, Math.abs(x1), Math.abs(y2)); }
    var k = Math.min(W, H) * 0.44 / mx, d = ''; m.e.forEach(function (e) { d += 'M' + (W / 2 + P[e[0]][0] * k).toFixed(1) + ' ' + (H / 2 - P[e[0]][1] * k).toFixed(1) + 'L' + (W / 2 + P[e[1]][0] * k).toFixed(1) + ' ' + (H / 2 - P[e[1]][1] * k).toFixed(1); });
    svg.innerHTML = '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>'; var us = S.LEN_SYM[r.work];
    svg.setAttribute('aria-label', 'Wireframe of the ' + shape().name.toLowerCase() + ', drawn to scale'); cap.textContent = 'Drawn to scale. Bounding box ' + S.fmt(m.size[0], 4) + ' \u00d7 ' + S.fmt(m.size[2], 4) + ' \u00d7 ' + S.fmt(m.size[1], 4) + ' ' + us + '. Drag to turn it.';
  }
  function turn(dy, dp) { view.yaw += dy; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch + dp)); if (last) drawViz(last); }
  function reportText() {
    if (!last) return ''; var r = last, d = dec(), u = S.AREA_SYM[r.outUnit], s = shape(), tot = 0, i; for (i = 0; i < r.parts.length; i++) tot += r.parts[i].each * sel[i];
    var L = ['Elecmetric Total, Lateral & Curved Surface Area: ' + s.name, 'Inputs: ' + s.inputs.filter(function (p) { return S.visible(p, opts); }).map(function (p) { return p.k + ' = ' + vals[p.k] + (p.kind === 'len' ? ' ' + S.LEN_SYM[units[p.k] || $('tl-allunit').value] : ''); }).join(', ')];
    r.rows.forEach(function (row) { L.push(row[1] + ': ' + S.fixed(row[2], d) + ' ' + u); }); L.push('', 'Surfaces:'); r.parts.forEach(function (p) { L.push('  ' + p.label + ' (' + p.expr + '): ' + (p.count > 1 ? p.count + ' \u00d7 ' + S.fixed(p.each, d) + ' = ' : '') + S.fixed(p.area, d) + ' ' + u + ' (' + (p.area / r.total * 100).toFixed(1) + '%)'); });
    L.push('', 'Selected surfaces: ' + describe(r) + ' = ' + S.fixed(tot, d) + ' ' + u, '', 'Working:'); r.steps.forEach(function (x, k) { L.push('  ' + (k + 1) + '. ' + x); }); L.push('', 'elecmetric.com'); return L.join('\n');
  }
  function copy(t) { var done = function () { $('tl-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function pick(id) { cur = id; opts = S.defaults(id); vals = JSON.parse(JSON.stringify(EX[id])); units = {}; shapeButtons(); buildForm(); render(); }
  function init() {
    $('tl-allunit').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('tl-outunit').innerHTML = '<option value="auto" selected>Same as the first length</option>' + selOpts(S.AREA_NAMES, '');
    $('tl-dec').innerHTML = [2, 3, 4, 6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join('');
    vals = JSON.parse(JSON.stringify(EX[cur])); opts = S.defaults(cur); shapeButtons(); buildForm(); render();
  }
  $('tl-search').addEventListener('input', shapeButtons);
  root.addEventListener('input', function (e) { if (e.target.dataset && e.target.dataset.k !== undefined) { clearTimeout(timer); timer = setTimeout(render, 120); } });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.opt) { readInputs(); opts[t.dataset.opt] = t.value; selKey = ''; buildForm(); render(); }
    else if (t.dataset.p !== undefined) { readSel(); if (last) renderSel(last); }
    else if (t.id === 'tl-allunit') { Array.prototype.forEach.call($('tl-fields').querySelectorAll('select[data-u]'), function (el) { el.value = t.value; units[el.dataset.u] = t.value; }); render(); }
    else if (t.dataset.u || t.id === 'tl-outunit' || t.id === 'tl-dec') render();
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.k !== undefined) { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.shape) { pick(b.dataset.shape); return; }
    if (b.dataset.preset) { if (last) { sel = preset(last, b.dataset.preset); renderSel(last); } return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'calc') render(); else if (a === 'example') pick(cur); else if (a === 'reset') { vals = {}; units = {}; opts = S.defaults(cur); selKey = ''; buildForm(); render(); }
    else if (a === 'copy') { if (last) { readSel(); copy(reportText()); } else $('tl-note2').textContent = 'Nothing to copy yet'; }
    else if (a === 'rotl') turn(-0.3, 0); else if (a === 'rotr') turn(0.3, 0); else if (a === 'rotu') turn(0, 0.25); else if (a === 'rotd') turn(0, -0.25); else if (a === 'vreset') { view = { yaw: -0.6, pitch: 0.45 }; if (last) drawViz(last); }
  });
  var drag = null, vz = $('tl-viz');
  vz.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; try { vz.setPointerCapture(e.pointerId); } catch (x) {} });
  vz.addEventListener('pointermove', function (e) { if (!drag) return; turn((e.clientX - drag.x) * 0.012, (e.clientY - drag.y) * 0.012); drag = { x: e.clientX, y: e.clientY }; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { vz.addEventListener(ev, function () { drag = null; }); });
  vz.addEventListener('keydown', function (e) { var m = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (m) { e.preventDefault(); turn(m[0], m[1]); } });
  init();
})();
