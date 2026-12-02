/* Elecmetric Surface Area Calculator, Mode 08: Engineering Surface Analysis. Page script, inlined by tools/surfarea8_page.js after tools/surfarea_engine.js, tools/surfarea6_engine.js and
   tools/surfarea8_engine.js. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, E = window.SURF8, C6 = window.SURF6, root = $('ns');
  var cur = 'tank', vals = {}, o = {}, ex = { material: 'steel', density: '', tUnit: 'mm' }, co = { coats: '2', cov: '', covUnit: 'm2/L', eff: '100', waste: '0', pack: '' }, last = null, timer = 0;
  var EX = { tank: { l: '200', w: '100', h: '150', n: '20', pw: '60', ph: '120', pt: '5', rc: '30', lc: '150' }, enclosure: { l: '80', w: '40', h: '180', cut: '200', t: '2', allow: '10' }, vessel: { r: '50', h: '200', ti: '5' }, cable: { ds: '2', ti: '1', L: '100' }, foundation: { l: '200', w: '100', h: '80', e: '30' }, bundle: { n: '50', do: '2.5', tw: '0.2', L: '300', Ds: '40', Ls: '' } };
  var EXO = { tank: { cons: 'yes' }, enclosure: { mount: 'floor' }, vessel: { ends: 'both', foot: 'floor' }, cable: { n: '19' }, foundation: { wall: 'no' }, bundle: {} };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  function dec() { return parseInt($('en-dec').value, 10) || 4; }
  function tpl() { return E.TB[cur]; }
  function ctx() { var c = {}, k; for (k in o) c[k] = o[k]; c.rad = cur === 'tank' && parseFloat(vals.n) > 0 ? 'yes' : 'no'; return c; }
  function shapeButtons() { var groups = {}, h = ''; E.TEMPLATES.forEach(function (t) { (groups[t.group] = groups[t.group] || []).push(t); }); Object.keys(groups).forEach(function (g) { h += '<div class="en-grp"><span class="ns-l">' + esc(g) + '</span><div>' + groups[g].map(function (t) { return '<button type="button" class="chipb' + (t.id === cur ? ' on' : '') + '" data-shape="' + t.id + '" aria-pressed="' + (t.id === cur) + '">' + esc(t.name) + '</button>'; }).join('') + '</div></div>'; }); $('en-shapes').innerHTML = h; }
  function buildForm() {
    var t = tpl(), h = '', cx = ctx(), u = S.LEN_SYM[$('en-unit').value];
    $('en-title').textContent = t.name; $('en-note').textContent = t.note;
    var opts = t.options.map(function (p) { return '<div class="ns-f"><label class="ns-l" for="en-o-' + p.k + '">' + esc(p.label) + '</label><select class="ns-sel" id="en-o-' + p.k + '" data-opt="' + p.k + '">' + p.choices.map(function (c) { return '<option value="' + c[0] + '"' + (o[p.k] === c[0] ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select></div>'; }).join('');
    if (cur === 'enclosure') { var mats = {}; Object.keys(E.MATERIALS).forEach(function (k) { mats[k] = E.MATERIALS[k][0] + (E.MATERIALS[k][1] ? ' (' + E.MATERIALS[k][1] + ' kg/m\u00b3)' : ''); }); opts += '<div class="ns-f"><label class="ns-l" for="en-x-material">Sheet material</label><select class="ns-sel" id="en-x-material" data-x="material">' + selOpts(mats, ex.material) + '</select></div>' + (ex.material === 'custom' ? '<div class="ns-f"><label class="ns-l" for="en-x-density">Density, kg/m\u00b3</label><input class="ns-in" id="en-x-density" data-x="density" type="text" inputmode="decimal" value="' + esc(ex.density) + '"></div>' : '') + '<div class="ns-f"><label class="ns-l" for="en-x-tUnit">Sheet thickness unit</label><select class="ns-sel" id="en-x-tUnit" data-x="tUnit">' + selOpts({ mm: 'Millimetres (mm)', cm: 'Centimetres (cm)', 'in': 'Inches (in)' }, ex.tUnit) + '</select></div>'; }
    $('en-opts').innerHTML = opts;
    t.inputs.concat(cur === 'enclosure' ? E.SHEET_FIELDS : []).filter(function (p) { return E.visible(p, cx); }).forEach(function (p) { var lab = p.label + (p.kind === 'area0' ? ' in ' + u + '\u00b2' : ''); if (p.k === 't') lab = 'Sheet thickness in ' + ex.tUnit + ' (optional)'; h += '<div class="ns-f"><label class="ns-l" for="en-v-' + p.k + '">' + esc(lab) + '</label><input class="ns-in" id="en-v-' + p.k + '" data-k="' + p.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(vals[p.k] === undefined ? '' : vals[p.k]) + '"></div>'; });
    $('en-fields').innerHTML = h;
  }
  function read() { Array.prototype.forEach.call($('en-fields').querySelectorAll('input[data-k]'), function (el) { vals[el.dataset.k] = el.value; }); Array.prototype.forEach.call($('en-opts').querySelectorAll('[data-x]'), function (el) { ex[el.dataset.x] = el.value; }); Array.prototype.forEach.call($('en-coat').querySelectorAll('[data-c]'), function (el) { co[el.dataset.c] = el.value; }); }
  function fmtRow(r, d, au) { var x = r.value; if (r.kind === 'kg') return S.fixed(x, Math.max(2, d - 1)) + ' kg'; if (r.kind === 'mm2') return S.fixed(x, d) + ' mm\u00b2'; if (r.kind === 'pct') return S.fixed(x, 2) + ' %'; if (r.kind === 'len') return S.fixed(x, d) + ' ' + S.LEN_SYM[$('en-unit').value]; return S.fixed(x, d) + ' ' + au; }
  function render() {
    read(); var t = tpl(), r, err = $('en-err'), out = $('en-out'), cx = ctx(), shown = t.inputs.filter(function (p) { return E.visible(p, cx); });
    Array.prototype.forEach.call(root.querySelectorAll('.bad'), function (el) { el.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
    var fu = $('en-unit').value, auto = $('en-outunit').querySelector('option[value="auto"]'); if (auto) auto.textContent = 'Same as the length unit (' + S.AREA_SYM[S.SQ[fu]] + ')';
    var empty = shown.every(function (p) { return !String(vals[p.k] === undefined ? '' : vals[p.k]).trim(); });
    if (empty) { err.textContent = ''; out.innerHTML = '<p class="note">Enter the dimensions to see the surface analysis.</p>'; clearAll(); last = null; return; }
    r = E.compute(cur, vals, { unit: fu, outUnit: $('en-outunit').value, options: o, tUnit: ex.tUnit, material: ex.material, density: ex.density });
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; clearAll(); last = null; var bad = shown.filter(function (p) { return r.error.indexOf(p.label.replace(/ \(.*\)$/, '')) === 0; })[0]; if (bad && $('en-v-' + bad.k)) { $('en-v-' + bad.k).classList.add('bad'); $('en-v-' + bad.k).setAttribute('aria-invalid', 'true'); } return; }
    err.textContent = ''; last = r; var d = dec(), au = S.AREA_SYM[r.outUnit];
    out.innerHTML = '<div class="sa-tiles">' + r.rows.map(function (row, i) { return '<div class="sa-tile' + (i === 0 ? ' main' : '') + '"><div class="sa-v">' + esc(fmtRow(row, d, au).split(' ')[0]) + '</div><div class="sa-k">' + esc(row.kind === 'area' ? row.label : row.label.replace(/ \([^)]*\)$/, '')) + ' <span class="sa-u2">' + esc(fmtRow(row, d, au).split(' ').slice(1).join(' ')) + '</span></div></div>'; }).join('') + '</div>';
    $('en-comps').innerHTML = '<h3>Component by component</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: components"><table><thead><tr><th>Component</th><th>Formula</th><th>Number</th><th>Area (' + au + ')</th><th>Counted in the coating area</th></tr></thead><tbody>' + r.comps.map(function (c) { return '<tr><td>' + esc(c.label) + '</td><td><code>' + esc(c.note) + '</code></td><td class="n">' + c.count + '</td><td class="n">' + S.fixed(c.area, d) + '</td><td>' + (c.coated ? 'Yes' : 'No') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    $('en-model').innerHTML = '<h3>Geometric model and assumptions</h3><ul>' + r.model.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    $('en-thermal').innerHTML = '<p class="en-warn"><b>Areas only.</b> ' + esc(r.thermalNote) + '</p>';
    $('en-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>'; renderCoat(r);
  }
  function clearAll() { $('en-comps').innerHTML = ''; $('en-model').innerHTML = ''; $('en-thermal').innerHTML = ''; $('en-steps').innerHTML = ''; $('en-coat').querySelector('.en-coatout').innerHTML = ''; }
  function renderCoat(r) {
    var box = $('en-coat').querySelector('.en-coatout'), d = dec(); if (!String(co.cov).trim()) { box.innerHTML = '<p class="note">Enter the manufacturer\u2019s coverage per coat to estimate the material.</p>'; last.coat = null; return; }
    var q = C6.compute({ app: 'paint', lines: [{ type: 'area', areaUnit: 'm2', values: { a: r.coatAreaM2 } }], p: { coats: co.coats, cov: co.cov, covUnit: co.covUnit, eff: co.eff, waste: co.waste, pack: co.pack, qtyUnit: C6.COV[co.covUnit].qty } });
    if (!q.ok) { box.innerHTML = '<p class="note ns-msg">' + esc(q.error) + '</p>'; last.coat = null; return; } last.coat = q;
    box.innerHTML = '<div class="sa-tiles"><div class="sa-tile main"><div class="sa-v">' + S.fixed(q.quantity, d) + '</div><div class="sa-k">' + esc(r.coatLabel) + ' needs <span class="sa-u2">' + C6.QTY_SYM[q.qtyUnit] + '</span></div></div>' + (q.packs !== undefined ? '<div class="sa-tile"><div class="sa-v">' + q.packs + '</div><div class="sa-k">Whole containers of ' + S.fmt(q.pack) + ' ' + C6.QTY_SYM[q.qtyUnit] + '</div></div>' : '') + '<div class="sa-tile"><div class="sa-v">' + S.fixed(r.coatAreaM2, d) + '</div><div class="sa-k">Area coated <span class="sa-u2">m\u00b2</span></div></div></div><p class="note">The same quantity method as the Surface Coating and Material mode: area \u00d7 coats \u00f7 coverage, \u00f7 efficiency, \u00d7 (1 + wastage).</p>';
  }
  function reportText() {
    if (!last) return ''; var r = last, d = dec(), au = S.AREA_SYM[r.outUnit], L = ['Elecmetric Engineering Surface Analysis: ' + r.name, 'Length unit: ' + S.LEN_SYM[r.unit] + (r.id === 'enclosure' ? '; sheet thickness unit: ' + ex.tUnit : ''), ''];
    r.rows.forEach(function (row) { L.push(row.label + ': ' + fmtRow(row, d, au)); }); L.push('', 'Components:'); r.comps.forEach(function (c) { L.push('  ' + c.label + (c.note ? ' (' + c.note + ')' : '') + ': ' + S.fixed(c.area, d) + ' ' + au + (c.coated ? '' : '  [not in the coating area]')); });
    L.push('', 'Geometric model and assumptions:'); r.model.forEach(function (x, i) { L.push('  ' + (i + 1) + '. ' + x); }); L.push('', 'Working:'); r.steps.forEach(function (x, i) { L.push('  ' + (i + 1) + '. ' + x); });
    if (r.coat) { L.push('', 'Coating estimate: ' + S.fixed(r.coat.quantity, d) + ' ' + C6.QTY_SYM[r.coat.qtyUnit] + ' for ' + S.fixed(r.coatAreaM2, d) + ' m\u00b2, ' + r.coat.coats + ' coats' + (r.coat.packs !== undefined ? ', ' + r.coat.packs + ' containers' : '')); } L.push('', r.thermalNote, 'elecmetric.com'); return L.join('\n');
  }
  function copy(t) { var done = function () { $('en-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function pick(id, example) { cur = id; o = E.defaults(id); if (example) { vals = JSON.parse(JSON.stringify(EX[id])); Object.keys(EXO[id]).forEach(function (k) { o[k] = EXO[id][k]; }); } shapeButtons(); buildForm(); render(); }
  function init() {
    $('en-unit').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('en-outunit').innerHTML = '<option value="auto" selected>Same as the length unit</option>' + selOpts(S.AREA_NAMES, '');
    $('en-dec').innerHTML = [2, 3, 4, 6, 8].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join('');
    var covs = {}; Object.keys(C6.COV).forEach(function (k) { if (C6.COV[k].kind === 'liquid') covs[k] = C6.COV[k].name; });
    $('en-coat').querySelector('.en-coatin').innerHTML = '<div class="en-grid"><div class="ns-f"><label class="ns-l" for="en-c-coats">Number of coats</label><input class="ns-in" id="en-c-coats" data-c="coats" type="text" inputmode="numeric" value="' + co.coats + '"></div><div class="ns-f"><label class="ns-l" for="en-c-cov">Coverage per coat (from the data sheet)</label><input class="ns-in" id="en-c-cov" data-c="cov" type="text" inputmode="decimal" value="' + co.cov + '"></div><div class="ns-f"><label class="ns-l" for="en-c-covUnit">Coverage unit</label><select class="ns-sel" id="en-c-covUnit" data-c="covUnit">' + selOpts(covs, co.covUnit) + '</select></div><div class="ns-f"><label class="ns-l" for="en-c-eff">Application efficiency, %</label><input class="ns-in" id="en-c-eff" data-c="eff" type="text" inputmode="decimal" value="' + co.eff + '"></div><div class="ns-f"><label class="ns-l" for="en-c-waste">Wastage, %</label><input class="ns-in" id="en-c-waste" data-c="waste" type="text" inputmode="decimal" value="' + co.waste + '"></div><div class="ns-f"><label class="ns-l" for="en-c-pack">Container size (optional)</label><input class="ns-in" id="en-c-pack" data-c="pack" type="text" inputmode="decimal" value="' + co.pack + '"></div></div>';
    pick('tank', true);
  }
  root.addEventListener('input', function (e) { var t = e.target; if (t.dataset && (t.dataset.k !== undefined || t.dataset.c !== undefined || t.dataset.x === 'density')) { clearTimeout(timer); timer = setTimeout(function () { var before = ctx().rad; read(); if (cur === 'tank' && ctx().rad !== before) { buildForm(); } render(); }, 150); } });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.opt) { read(); o[t.dataset.opt] = t.value; buildForm(); render(); }
    else if (t.dataset.x !== undefined) { read(); buildForm(); render(); }
    else if (t.dataset.c !== undefined) { read(); render(); }
    else if (t.id === 'en-unit' || t.id === 'en-outunit' || t.id === 'en-dec') { read(); buildForm(); render(); }
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.shape) { read(); pick(b.dataset.shape, true); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'calc') render(); else if (a === 'example') pick(cur, true); else if (a === 'reset') { vals = {}; o = E.defaults(cur); buildForm(); render(); }
    else if (a === 'copy') { if (last) { read(); copy(reportText()); } else $('en-note2').textContent = 'Nothing to copy yet'; }
  });
  init();
})();
