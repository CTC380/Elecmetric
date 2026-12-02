/* Elecmetric Surface Area Calculator, Mode 05: Composite Solid Surface Calculator. Page script, inlined by tools/surfarea5_page.js after tools/surfarea_engine.js and tools/surfarea5_engine.js.
   Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, C = window.SURF5, root = $('ns');
  var mode = 'stack', rows = [], bv = {}, bo = { face: 'top', shape: 'round', depthMode: 'through' }, off = {}, last = null, view = { yaw: -0.6, pitch: 0.45 }, timer = 0, drag = null;
  var BEX = { boss: { l: '10', w: '8', h: '5', r: '2', hc: '3', n: '1' }, cutout: { l: '10', w: '8', h: '5', d: '2', a: '2', b: '3', dp: '2', n: '1' } };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  function dec() { return parseInt($('cs-dec').value, 10) || 4; }
  function loadPreset(key) { var p = C.PRESETS.filter(function (x) { return x[0] === key; })[0]; if (!p) return; rows = p[2].map(function (s) { return { type: s[0], dims: JSON.parse(JSON.stringify(s[1])) }; }); off = {}; }

  var BLABEL = { boss: [['l', 'Block length l'], ['w', 'Block width w'], ['h', 'Block height h'], ['r', 'Boss radius r'], ['hc', 'Boss height'], ['n', 'Number of bosses']], cutout: [['l', 'Block length l'], ['w', 'Block width w'], ['h', 'Block height h']] };
  function blockFields() {
    var list = mode === 'boss' ? BLABEL.boss.slice() : BLABEL.cutout.slice();
    if (mode === 'cutout') { if (bo.shape === 'round') list.push(['d', 'Hole diameter d']); else { list.push(['a', 'Hole width a']); list.push(['b', 'Hole length b']); } if (bo.depthMode === 'blind') list.push(['dp', 'Hole depth']); list.push(['n', 'Number of holes']); }
    return list;
  }
  function buildUI() {
    var h = '';
    $('cs-modes').innerHTML = [['stack', 'Axial stack of solids'], ['boss', 'Block with bosses'], ['cutout', 'Block with cut-outs']].map(function (m) { return '<button type="button" class="chipb' + (m[0] === mode ? ' on' : '') + '" data-mode="' + m[0] + '" aria-pressed="' + (m[0] === mode) + '">' + m[1] + '</button>'; }).join('');
    $('cs-stackbox').hidden = mode !== 'stack'; $('cs-blockbox').hidden = mode === 'stack';
    if (mode === 'stack') {
      h = '<p class="note">Sections are listed from the bottom up and share one axis. Each section sits on the one before it.</p>';
      rows.forEach(function (r, i) {
        var t = C.TB[r.type];
        h += '<div class="cs-row" data-row="' + i + '"><span class="cs-n">' + (i + 1) + '</span><div class="ns-f"><label class="ns-l" for="cs-t-' + i + '">Solid</label><select class="ns-sel" id="cs-t-' + i + '" data-type="' + i + '">' + C.TYPES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === r.type ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
          t.fields.map(function (fk) { return '<div class="ns-f"><label class="ns-l" for="cs-v-' + i + '-' + fk + '">' + esc(t.labels[fk]) + '</label><input class="ns-in" id="cs-v-' + i + '-' + fk + '" data-r="' + i + '" data-f="' + fk + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(r.dims[fk] === undefined ? '' : r.dims[fk]) + '"></div>'; }).join('') + '<button type="button" class="btn2 cs-x" data-del="' + i + '" aria-label="Remove section ' + (i + 1) + '"' + (rows.length < 2 ? ' disabled' : '') + '>Remove</button></div>';
      });
      h += '<div class="ns-act"><button type="button" class="btn2" data-act="add"' + (rows.length >= C.MAXSEC ? ' disabled' : '') + '>Add a section on top</button></div>';
      $('cs-stack').innerHTML = h;
      $('cs-preset').innerHTML = '<option value="">Choose a ready-made composite...</option>' + C.PRESETS.map(function (p) { return '<option value="' + p[0] + '">' + esc(p[1]) + '</option>'; }).join('');
    } else {
      var f = blockFields(), opt = '<div class="sa-opts"><div class="ns-f"><label class="ns-l" for="cs-face">' + (mode === 'boss' ? 'Face carrying the boss' : 'Face with the opening') + '</label><select class="ns-sel" id="cs-face"><option value="top"' + (bo.face === 'top' ? ' selected' : '') + '>Top (length \u00d7 width)</option><option value="front"' + (bo.face === 'front' ? ' selected' : '') + '>Front (length \u00d7 height)</option><option value="side"' + (bo.face === 'side' ? ' selected' : '') + '>Side (width \u00d7 height)</option></select></div>';
      if (mode === 'cutout') opt += '<div class="ns-f"><label class="ns-l" for="cs-shape">Hole shape</label><select class="ns-sel" id="cs-shape"><option value="round"' + (bo.shape === 'round' ? ' selected' : '') + '>Round</option><option value="rect"' + (bo.shape === 'rect' ? ' selected' : '') + '>Rectangular</option></select></div><div class="ns-f"><label class="ns-l" for="cs-depth">Depth</label><select class="ns-sel" id="cs-depth"><option value="through"' + (bo.depthMode === 'through' ? ' selected' : '') + '>Through (all the way)</option><option value="blind"' + (bo.depthMode === 'blind' ? ' selected' : '') + '>Blind (to a depth)</option></select></div>';
      opt += '</div>'; $('cs-block').innerHTML = opt + '<div class="sa-fields">' + f.map(function (p) { return '<div class="ns-f"><label class="ns-l" for="cs-b-' + p[0] + '">' + esc(p[1]) + '</label><input class="ns-in" id="cs-b-' + p[0] + '" data-b="' + p[0] + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(bv[p[0]] === undefined ? '' : bv[p[0]]) + '"></div>'; }).join('') + '</div>';
    }
  }
  function readInputs() {
    if (mode === 'stack') { Array.prototype.forEach.call($('cs-stack').querySelectorAll('input[data-r]'), function (el) { rows[+el.dataset.r].dims[el.dataset.f] = el.value; }); }
    else Array.prototype.forEach.call($('cs-block').querySelectorAll('input[data-b]'), function (el) { bv[el.dataset.b] = el.value; });
  }
  function opts() { var ex = Object.keys(off).filter(function (k) { return off[k]; }); return { unit: $('cs-unit').value, outUnit: $('cs-outunit').value, exclude: ex, face: bo.face, shape: bo.shape, depthMode: bo.depthMode }; }
  function compute() { var o = opts(); if (mode === 'stack') return C.stack(rows, o); return (mode === 'boss' ? C.boss : C.cutout)(bv, o); }
  function render() {
    readInputs(); var r = compute(), err = $('cs-err'), out = $('cs-out'); var auto = $('cs-outunit').querySelector('option[value="auto"]'); if (auto) auto.textContent = 'Same as the length unit (' + S.AREA_SYM[S.SQ[$('cs-unit').value]] + ')';
    Array.prototype.forEach.call(root.querySelectorAll('.bad'), function (el) { el.classList.remove('bad'); });
    var emptyAll = mode === 'stack' ? rows.every(function (s) { return Object.keys(s.dims).every(function (k) { return !String(s.dims[k]).trim(); }); }) : Object.keys(bv).every(function (k) { return !String(bv[k]).trim(); });
    if (emptyAll) { err.textContent = ''; out.innerHTML = '<p class="note">Enter the dimensions to see the exposed surface.</p>'; clearAll(); last = null; drawViz(null); return; }
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; clearAll(); last = null; drawViz(null); var mm = /^Section (\d+)/.exec(r.error); if (mm && rows[+mm[1] - 1]) { Array.prototype.forEach.call($('cs-stack').querySelectorAll('input[data-r="' + (mm[1] - 1) + '"]'), function (el) { el.classList.add('bad'); }); } return; }
    err.textContent = ''; last = r; var d = dec(), u = S.AREA_SYM[r.outUnit], v = r.values, over = v.naive - v.allFaces;
    out.innerHTML = '<div class="sa-tiles"><div class="sa-tile main"><div class="sa-v">' + S.fixed(v.total, d) + '</div><div class="sa-k">Total exposed area' + (v.total < v.allFaces - 1e-12 * v.allFaces ? ' (selected faces)' : '') + ' <span class="sa-u2">' + u + '</span></div></div><div class="sa-tile"><div class="sa-v">' + S.fixed(v.naive, d) + '</div><div class="sa-k">' + (mode === 'cutout' ? 'Uncut block, for comparison' : 'Separate solids added up (wrong)') + ' <span class="sa-u2">' + u + '</span></div></div><div class="sa-tile"><div class="sa-v">' + S.fixed(v.shared, d) + '</div><div class="sa-k">' + (mode === 'cutout' ? 'Opening area removed' : 'Hidden joining faces removed') + ' <span class="sa-u2">' + u + '</span></div></div>' + (mode === 'cutout' ? '<div class="sa-tile"><div class="sa-v">' + S.fixed(v.gained, d) + '</div><div class="sa-k">Hole walls and floors added <span class="sa-u2">' + u + '</span></div></div>' : '') + '</div>' +
      (mode === 'cutout' ? '' : '<p class="note">Adding up the separate solids would overstate the exposed area by ' + S.fixed(over, d) + ' ' + u + ' (' + (over / v.allFaces * 100).toFixed(1) + '%). The joining faces are inside the composite.</p>');
    var all = v.allFaces;
    $('cs-surfaces').innerHTML = '<h3>Exposed faces: tick the ones you need</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: exposed faces"><table><thead><tr><th>Include</th><th>Face</th><th>Area (' + u + ')</th><th>Share</th></tr></thead><tbody>' + r.surfaces.map(function (q) { return '<tr><td><input type="checkbox" data-s="' + q.id + '" id="cs-s-' + q.id + '"' + (q.included ? ' checked' : '') + ' aria-label="Include ' + esc(q.label) + '"></td><td><label for="cs-s-' + q.id + '">' + esc(q.label) + '</label></td><td class="n">' + S.fixed(q.area, d) + '</td><td class="n">' + (q.area / all * 100).toFixed(1) + '%</td></tr>'; }).join('') + '<tr class="cu"><td></td><td><b>Total of the faces ticked</b></td><td class="n"><b>' + S.fixed(v.total, d) + '</b></td><td></td></tr></tbody></table></div>';
    var jt = r.joints && mode === 'stack' && r.joints.length ? '<h3>Joints</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: joints"><table><thead><tr><th>Joint</th><th>Contact area (each side)</th><th>Removed from both</th><th>Step ring left exposed</th></tr></thead><tbody>' + r.joints.map(function (j) { return '<tr><td>Section ' + (j.i + 1) + ' to ' + (j.i + 2) + '</td><td class="n">' + S.fixed(j.contact, d) + '</td><td class="n">' + S.fixed(2 * j.contact, d) + '</td><td class="n">' + (j.step > 0 ? S.fixed(j.step, d) : '\u2014') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '';
    $('cs-comp').innerHTML = jt + '<h3>Component by component</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: components"><table><thead><tr><th>Component</th>' + (mode === 'cutout' ? '' : '<th>As a separate closed solid</th>') + '<th>Exposed in the composite</th><th>Share</th></tr></thead><tbody>' + r.components.map(function (c) { return '<tr><td>' + esc(c.label) + '</td>' + (mode === 'cutout' ? '' : '<td class="n">' + S.fixed(c.closed, d) + '</td>') + '<td class="n">' + S.fixed(c.exposed, d) + '</td><td class="n">' + (c.exposed / all * 100).toFixed(1) + '%</td></tr>'; }).join('') + '</tbody></table></div>';
    $('cs-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'; drawViz(r);
  }
  function clearAll() { $('cs-surfaces').innerHTML = ''; $('cs-comp').innerHTML = ''; $('cs-steps').innerHTML = ''; }
  function drawViz(r) {
    var svg = $('cs-viz'), cap = $('cs-vizcap'); if (!r) { svg.innerHTML = ''; cap.textContent = ''; return; }
    var m = C.mesh(r), cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch), P = [], i, mx = 1e-300, W = 320, H = 240;
    for (i = 0; i < m.v.length; i++) { var p = m.v[i], x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy, y2 = p[1] * cp - z1 * sp; P.push([x1, y2]); mx = Math.max(mx, Math.abs(x1), Math.abs(y2)); }
    var k = Math.min(W, H) * 0.44 / mx, d = ''; m.e.forEach(function (e) { d += 'M' + (W / 2 + P[e[0]][0] * k).toFixed(1) + ' ' + (H / 2 - P[e[0]][1] * k).toFixed(1) + 'L' + (W / 2 + P[e[1]][0] * k).toFixed(1) + ' ' + (H / 2 - P[e[1]][1] * k).toFixed(1); });
    svg.innerHTML = '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>'; var us = S.LEN_SYM[r.unit];
    svg.setAttribute('aria-label', 'Wireframe of the composite solid, drawn to scale'); cap.textContent = 'Drawn to scale. Bounding box ' + S.fmt(m.size[0], 4) + ' \u00d7 ' + S.fmt(m.size[2], 4) + ' \u00d7 ' + S.fmt(m.size[1], 4) + ' ' + us + ' (width \u00d7 depth \u00d7 height). Drag to turn it.';
  }
  function turn(dy, dp) { view.yaw += dy; view.pitch = Math.max(-1.45, Math.min(1.45, view.pitch + dp)); if (last) drawViz(last); }
  function reportText() {
    if (!last) return ''; var r = last, d = dec(), u = S.AREA_SYM[r.outUnit], L = ['Elecmetric Composite Solid Surface Calculator: ' + (mode === 'stack' ? 'axial stack' : mode === 'boss' ? 'block with bosses' : 'block with cut-outs'), 'Length unit: ' + S.LEN_SYM[r.unit], 'Total exposed area: ' + S.fixed(r.values.total, d) + ' ' + u, 'Separate solids added up (not the answer): ' + S.fixed(r.values.naive, d) + ' ' + u, 'Hidden joining faces removed: ' + S.fixed(r.values.shared, d) + ' ' + u, '', 'Exposed faces:'];
    r.surfaces.forEach(function (q) { L.push('  [' + (q.included ? 'x' : ' ') + '] ' + q.label + ': ' + S.fixed(q.area, d) + ' ' + u); }); L.push('', 'Working:'); r.steps.forEach(function (x, i) { L.push('  ' + (i + 1) + '. ' + x); }); L.push('', 'elecmetric.com'); return L.join('\n');
  }
  function copy(t) { var done = function () { $('cs-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function setMode(m) { mode = m; off = {}; if (m !== 'stack') { bv = JSON.parse(JSON.stringify(BEX[m])); bo = { face: 'top', shape: 'round', depthMode: 'through' }; } buildUI(); render(); }
  function init() {
    $('cs-unit').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('cs-outunit').innerHTML = '<option value="auto" selected>Same as the length unit</option>' + selOpts(S.AREA_NAMES, '');
    $('cs-dec').innerHTML = [2, 3, 4, 6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join(''); loadPreset('capsule'); buildUI(); render();
  }
  root.addEventListener('input', function (e) { var t = e.target; if (t.dataset && (t.dataset.r !== undefined || t.dataset.b !== undefined)) { clearTimeout(timer); timer = setTimeout(render, 150); } });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.type !== undefined) { readInputs(); var i = +t.dataset.type, ty = t.value, dims = {}; C.TB[ty].fields.forEach(function (fk) { dims[fk] = rows[i].dims[fk] || ''; }); rows[i] = { type: ty, dims: dims }; off = {}; buildUI(); render(); }
    else if (t.id === 'cs-preset') { if (t.value) { loadPreset(t.value); buildUI(); render(); t.value = ''; } }
    else if (t.dataset.s !== undefined) { off[t.dataset.s] = !t.checked; render(); }
    else if (t.id === 'cs-face') { readInputs(); bo.face = t.value; render(); } else if (t.id === 'cs-shape') { readInputs(); bo.shape = t.value; off = {}; buildUI(); render(); } else if (t.id === 'cs-depth') { readInputs(); bo.depthMode = t.value; off = {}; buildUI(); render(); }
    else if (t.id === 'cs-unit' || t.id === 'cs-outunit' || t.id === 'cs-dec') render();
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.mode) { setMode(b.dataset.mode); return; }
    if (b.dataset.del !== undefined) { readInputs(); rows.splice(+b.dataset.del, 1); off = {}; buildUI(); render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'add') { readInputs(); var lastR = rows[rows.length - 1], R = lastR && C.TB[lastR.type].fields.indexOf('R1') >= 0 ? lastR.dims.R1 : ''; rows.push({ type: 'cyl', dims: { R1: R, H: '' } }); off = {}; buildUI(); render(); }
    else if (a === 'calc') render(); else if (a === 'example') { if (mode === 'stack') loadPreset('capsule'); else { bv = JSON.parse(JSON.stringify(BEX[mode])); off = {}; } buildUI(); render(); }
    else if (a === 'reset') { if (mode === 'stack') rows = [{ type: 'cyl', dims: { R1: '', H: '' } }]; else bv = {}; off = {}; buildUI(); render(); }
    else if (a === 'copy') { if (last) copy(reportText()); else $('cs-note2').textContent = 'Nothing to copy yet'; }
    else if (a === 'rotl') turn(-0.3, 0); else if (a === 'rotr') turn(0.3, 0); else if (a === 'rotu') turn(0, 0.25); else if (a === 'rotd') turn(0, -0.25); else if (a === 'vreset') { view = { yaw: -0.6, pitch: 0.45 }; if (last) drawViz(last); }
  });
  var vz = $('cs-viz');
  vz.addEventListener('pointerdown', function (e) { drag = { x: e.clientX, y: e.clientY }; try { vz.setPointerCapture(e.pointerId); } catch (x) {} });
  vz.addEventListener('pointermove', function (e) { if (!drag) return; turn((e.clientX - drag.x) * 0.012, (e.clientY - drag.y) * 0.012); drag = { x: e.clientX, y: e.clientY }; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { vz.addEventListener(ev, function () { drag = null; }); });
  vz.addEventListener('keydown', function (e) { var m = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, 0.2], ArrowDown: [0, -0.2] }[e.key]; if (m) { e.preventDefault(); turn(m[0], m[1]); } });
  init();
})();
