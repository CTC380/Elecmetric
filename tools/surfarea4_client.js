/* Elecmetric Surface Area Calculator, Mode 04: Hollow Object & Internal Surface Calculator. Page script, inlined by tools/surfarea4_page.js after tools/surfarea_engine.js and tools/surfarea4_engine.js.
   Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, C = window.SURF4, root = $('ns');
  var cur = 'pipe', vals = {}, units = {}, o = {}, last = null, timer = 0;
  var EX = { pipe: { R: '5', t: '1', L: '10' }, annular: { R: '10', t: '4', T: '2', n: '6', d: '1.5' }, sphere: { R: '5', t: '1' }, concentric: { a: '3', t1: '0.3', b: '4', t2: '0.4', L: '100' }, box: { l: '10', w: '6', h: '4', t: '0.5' } };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  function dec() { return parseInt($('ho-dec').value, 10) || 4; }
  function ob() { return C.BY[cur]; }
  function ctx() { var c = {}, k; for (k in o) c[k] = o[k]; c.holes = cur === 'annular' && parseFloat(vals.n) > 0 ? 'yes' : 'no'; return c; }
  function shapeButtons() { $('ho-shapes').innerHTML = C.OBJ.map(function (c) { return '<button type="button" class="chipb' + (c.id === cur ? ' on' : '') + '" data-shape="' + c.id + '" aria-pressed="' + (c.id === cur) + '">' + esc(c.name) + '</button>'; }).join(''); }
  function buildForm() {
    var b = ob(), h = '', cx = ctx();
    $('ho-title').textContent = b.name; $('ho-note').textContent = b.note;
    $('ho-formulas').innerHTML = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: formulas"><table><tbody>' + b.formulas.map(function (f) { return '<tr><th scope="row">' + esc(f[0]) + '</th><td><code>' + esc(f[1]) + '</code></td></tr>'; }).join('') + '</tbody></table></div>';
    $('ho-opts').innerHTML = b.options.map(function (p) { return '<div class="ns-f"><label class="ns-l" for="ho-o-' + p.k + '">' + esc(p.label) + '</label><select class="ns-sel" id="ho-o-' + p.k + '" data-opt="' + p.k + '">' + p.choices.map(function (c) { return '<option value="' + c[0] + '"' + (o[p.k] === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select></div>'; }).join('');
    b.inputs.filter(function (p) { return C.visible(p, cx); }).forEach(function (p) {
      h += '<div class="sa-row"><div class="ns-f"><label class="ns-l" for="ho-v-' + p.k + '">' + esc(p.label) + '</label><input class="ns-in" id="ho-v-' + p.k + '" data-k="' + p.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(vals[p.k] === undefined ? '' : vals[p.k]) + '"></div>' +
        (p.kind === 'len' ? '<div class="ns-f"><label class="ns-l" for="ho-u-' + p.k + '">Unit</label><select class="ns-sel" id="ho-u-' + p.k + '" data-u="' + p.k + '">' + selOpts(S.LEN_NAMES, units[p.k] || $('ho-allunit').value) + '</select></div>' : '<div class="ns-f"><span class="ns-l">Whole number</span><span class="sa-nu">0 to 1000</span></div>') + '</div>';
    });
    $('ho-fields').innerHTML = h;
  }
  function readInputs() { Array.prototype.forEach.call($('ho-fields').querySelectorAll('input[data-k]'), function (el) { vals[el.dataset.k] = el.value; }); Array.prototype.forEach.call($('ho-fields').querySelectorAll('select[data-u]'), function (el) { units[el.dataset.u] = el.value; }); }
  function render() {
    readInputs(); var b = ob(), r, err = $('ho-err'), out = $('ho-out'), shown = b.inputs.filter(function (p) { return C.visible(p, ctx()); });
    Array.prototype.forEach.call($('ho-fields').querySelectorAll('input[data-k]'), function (el) { el.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
    var fl = shown.filter(function (p) { return p.kind === 'len'; })[0], fu = units[fl.k] || $('ho-allunit').value, auto = $('ho-outunit').querySelector('option[value="auto"]'); if (auto) auto.textContent = 'Same as the first length (' + S.AREA_SYM[S.SQ[fu]] + ')';
    var empty = shown.every(function (p) { return !String(vals[p.k] === undefined ? '' : vals[p.k]).trim(); });
    if (empty) { err.textContent = ''; out.innerHTML = '<p class="note">Enter the dimensions to see the surfaces.</p>'; $('ho-parts').innerHTML = ''; $('ho-steps').innerHTML = ''; last = null; drawSection(null); return; }
    r = C.compute(cur, vals, { unit: $('ho-allunit').value, units: units, outUnit: $('ho-outunit').value, options: o });
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; $('ho-parts').innerHTML = ''; $('ho-steps').innerHTML = ''; last = null; drawSection(null); var bad = shown.filter(function (p) { return r.error.indexOf(p.label.replace(/ \(.*\)$/, '')) === 0; })[0]; if (bad && $('ho-v-' + bad.k)) { $('ho-v-' + bad.k).classList.add('bad'); $('ho-v-' + bad.k).setAttribute('aria-invalid', 'true'); } return; }
    err.textContent = ''; last = r; var d = dec(), u = S.AREA_SYM[r.outUnit];
    out.innerHTML = '<div class="sa-tiles">' + r.rows.map(function (row) { return '<div class="sa-tile' + (row[0] === 'total' ? ' main' : '') + '"><div class="sa-v">' + S.fixed(row[2], d) + '</div><div class="sa-k">' + esc(row[1]) + ' <span class="sa-u2">' + u + '</span></div></div>'; }).join('') + '</div>' +
      (r.derived.length ? '<p class="ns-facts">' + r.derived.map(function (x) { return esc(x[0]) + ' <b>' + S.fixed(x[1], d + 2) + '</b> ' + (x[2] === 'area' ? S.AREA_SYM[S.SQ[r.work]] : S.LEN_SYM[r.work]); }).join(' \u00b7 ') + '</p>' : '') +
      '<p class="note">' + esc(share(r)) + '</p>';
    $('ho-parts').innerHTML = '<h3>Surface by surface</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: surfaces of the hollow object"><table><thead><tr><th>Surface</th><th>Formula</th><th>Each</th><th>Number</th><th>Area (' + u + ')</th></tr></thead><tbody>' + r.parts.map(function (p) { return '<tr><td>' + esc(p.label) + '</td><td><code>' + esc(p.expr) + '</code></td><td class="n">' + S.fixed(p.each, d) + '</td><td class="n">' + p.count + '</td><td class="n">' + S.fixed(p.area, d) + '</td></tr>'; }).join('') + '<tr class="cu"><td colspan="4"><b>Total material boundary</b></td><td class="n"><b>' + S.fixed(r.values.total, d) + '</b></td></tr></tbody></table></div>';
    var mixed = false, uu = null; shown.forEach(function (p) { if (p.kind === 'len') { var x = units[p.k] || $('ho-allunit').value; if (uu === null) uu = x; else if (x !== uu) mixed = true; } });
    var st = (mixed ? ['All lengths are converted to ' + S.LEN_SYM[r.work] + ' first, so every area is in ' + S.AREA_SYM[S.SQ[r.work]] + ' before any unit change.'] : []).concat(r.steps);
    if (r.outUnit !== S.SQ[r.work]) st.push('Converted from ' + S.AREA_SYM[S.SQ[r.work]] + ' to ' + S.AREA_SYM[r.outUnit] + ': 1 ' + S.LEN_SYM[r.work] + '\u00b2 = ' + S.fmt(r.workFactor * r.workFactor / S.AREA[r.outUnit], 10) + ' ' + S.AREA_SYM[r.outUnit]);
    $('ho-steps').innerHTML = '<ol class="steps">' + st.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'; drawSection(r);
  }
  function share(r) { var v = r.values, t = v.total, p = function (x) { return (x / t * 100).toFixed(1) + '%'; }; return 'Of the total material boundary, the external surface is ' + p(v.external) + ' and the internal surface is ' + p(v.internal) + (v.annulus !== undefined ? ' (of which the annulus-side walls are ' + p(v.annulus) + ')' : '') + (v.ends !== undefined ? ', and the edge faces are ' + p(v.ends) : '') + '. The external, internal and edge surfaces are different quantities. Coating a bore, painting the outside and cutting a face use different numbers.'; }

  /* cross-section drawn to scale */
  function circ(cx, cy, rad) { return 'M' + (cx - rad) + ' ' + cy + 'a' + rad + ' ' + rad + ' 0 1 0 ' + 2 * rad + ' 0a' + rad + ' ' + rad + ' 0 1 0 ' + -2 * rad + ' 0z'; }
  function drawSection(r) {
    var svg = $('ho-section'), cap = $('ho-seccap'); if (!r) { svg.innerHTML = ''; cap.textContent = ''; return; }
    var W = 320, H = 220, cx = W / 2, cy = H / 2, k, d = r.dims, s = '', lab = '', m = r.options, f = function (x) { return x.toFixed(2); }, ink = 'stroke="currentColor" stroke-width="1.2" fill="none"', hat = 'fill="currentColor" fill-opacity=".22" fill-rule="evenodd" stroke="currentColor" stroke-width="1.2"';
    if (cur === 'pipe' || cur === 'annular') { k = 95 / d.R; s = '<path d="' + circ(cx, cy, d.R * k) + circ(cx, cy, d.r * k) + '" ' + hat + '/>'; if (cur === 'annular' && d.n > 0) { var pr = (d.R + d.r) / 2, dr = d.d / 2, i; for (i = 0; i < d.n; i++) { var an = 2 * Math.PI * i / d.n - Math.PI / 2; s += '<circle cx="' + f(cx + pr * k * Math.cos(an)) + '" cy="' + f(cy + pr * k * Math.sin(an)) + '" r="' + f(dr * k) + '" fill="var(--bg,#fff)" stroke="currentColor" stroke-width="1"/>'; } }
      lab = cur === 'pipe' ? 'End view: outer R, bore r, wall t' : 'Face view: outer R, bore r' + (d.n > 0 ? ', ' + d.n + ' holes on the mid-width circle' : ''); }
    else if (cur === 'sphere') { k = 95 / d.R; if (m.form === 'half') { s = '<path d="M' + f(cx - d.R * k) + ' ' + cy + 'A' + f(d.R * k) + ' ' + f(d.R * k) + ' 0 0 0 ' + f(cx + d.R * k) + ' ' + cy + 'L' + f(cx + d.r * k) + ' ' + cy + 'A' + f(d.r * k) + ' ' + f(d.r * k) + ' 0 0 1 ' + f(cx - d.r * k) + ' ' + cy + 'Z" ' + hat + '/>'; lab = 'Section through the centre of the hemispherical shell'; } else { s = '<path d="' + circ(cx, cy, d.R * k) + circ(cx, cy, d.r * k) + '" ' + hat + '/>'; lab = 'Section through the centre of the shell'; } }
    else if (cur === 'concentric') { k = 95 / d.R2; s = '<path d="' + circ(cx, cy, d.R2 * k) + circ(cx, cy, d.b * k) + '" ' + hat + '/><path d="' + circ(cx, cy, d.a * k) + circ(cx, cy, d.r1 * k) + '" ' + hat + '/>'; lab = 'End view: inner tube, annulus gap, outer tube'; }
    else { var pw, ph, iw, ih, ox, oy, on = function (key) { return key; }, cfg = m.cfg, l = d.l, w = d.w, h = d.h, t = d.t, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
      if (cfg === 'tube-l') { pw = d.w; ph = d.h; x0 = t; x1 = t; y0 = t; y1 = t; lab = 'Section across the box section (width \u00d7 height)'; }
      else if (cfg === 'tube-w') { pw = d.l; ph = d.h; x0 = t; x1 = t; y0 = t; y1 = t; lab = 'Section across the box section (length \u00d7 height)'; }
      else if (cfg === 'tube-h') { pw = d.l; ph = d.w; x0 = t; x1 = t; y0 = t; y1 = t; lab = 'Plan section of the box section (length \u00d7 width)'; }
      else { pw = d.l; ph = d.h; x0 = t; x1 = t; y0 = t; y1 = cfg === 'top' ? 0 : t; lab = 'Section through the box (length \u00d7 height)' + (cfg === 'top' ? ', open at the top' : ''); }
      k = Math.min(280 / pw, 190 / ph); var X = cx - pw * k / 2, Y = cy - ph * k / 2; s = '<path d="M' + f(X) + ' ' + f(Y) + 'h' + f(pw * k) + 'v' + f(ph * k) + 'h' + f(-pw * k) + 'zM' + f(X + x0 * k) + ' ' + f(Y + y1 * k) + 'h' + f((pw - x0 - x1) * k) + 'v' + f((ph - y0 - y1) * k) + 'h' + f(-(pw - x0 - x1) * k) + 'z" ' + hat + '/>'; }
    svg.innerHTML = s; svg.setAttribute('aria-label', 'Cross-section of the ' + ob().name.toLowerCase() + ', drawn to scale'); cap.textContent = lab + '. Drawn to scale; hatched area is the wall material.';
  }
  function reportText() {
    if (!last) return ''; var r = last, d = dec(), u = S.AREA_SYM[r.outUnit], L = ['Elecmetric Hollow Object & Internal Surface Calculator: ' + ob().name, 'Inputs: ' + ob().inputs.filter(function (p) { return C.visible(p, ctx()); }).map(function (p) { return p.k + ' = ' + vals[p.k] + (p.kind === 'len' ? ' ' + S.LEN_SYM[units[p.k] || $('ho-allunit').value] : ''); }).join(', ')];
    ob().options.forEach(function (p) { L.push(p.label + ': ' + p.choices.filter(function (c) { return c[0] === r.options[p.k]; })[0][1]); }); r.rows.forEach(function (row) { L.push(row[1] + ': ' + S.fixed(row[2], d) + ' ' + u); }); L.push('', 'Surfaces:');
    r.parts.forEach(function (p) { L.push('  ' + p.label + ' (' + p.expr + '): ' + (p.count > 1 ? p.count + ' \u00d7 ' + S.fixed(p.each, d) + ' = ' : '') + S.fixed(p.area, d) + ' ' + u); }); L.push('', 'Working:'); r.steps.forEach(function (x, i) { L.push('  ' + (i + 1) + '. ' + x); }); L.push('', 'elecmetric.com'); return L.join('\n');
  }
  function copy(t) { var done = function () { $('ho-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function pick(id) { cur = id; o = C.defaults(id); vals = JSON.parse(JSON.stringify(EX[id])); units = {}; shapeButtons(); buildForm(); render(); }
  function init() {
    $('ho-allunit').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('ho-outunit').innerHTML = '<option value="auto" selected>Same as the first length</option>' + selOpts(S.AREA_NAMES, '');
    $('ho-dec').innerHTML = [2, 3, 4, 6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join(''); pick('pipe');
  }
  root.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.k !== undefined) { clearTimeout(timer); timer = setTimeout(function () { var before = ctx().holes; readInputs(); if (cur === 'annular' && ctx().holes !== before) { buildForm(); $('ho-v-' + t.dataset.k).focus(); } render(); }, 150); } });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.opt) { readInputs(); o[t.dataset.opt] = t.value; buildForm(); render(); }
    else if (t.id === 'ho-allunit') { Array.prototype.forEach.call($('ho-fields').querySelectorAll('select[data-u]'), function (el) { el.value = t.value; units[el.dataset.u] = t.value; }); render(); }
    else if (t.dataset.u || t.id === 'ho-outunit' || t.id === 'ho-dec') render();
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.k !== undefined) { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.shape) { pick(b.dataset.shape); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'calc') render(); else if (a === 'example') pick(cur); else if (a === 'reset') { vals = {}; units = {}; o = C.defaults(cur); buildForm(); render(); } else if (a === 'copy') { if (last) copy(reportText()); else $('ho-note2').textContent = 'Nothing to copy yet'; }
  });
  init();
})();
