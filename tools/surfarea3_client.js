/* Elecmetric Surface Area Calculator, Mode 03: Open & Closed Container Surface Calculator. Page script, inlined by tools/surfarea3_page.js after tools/surfarea_engine.js and tools/surfarea3_engine.js.
   Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, C = window.SURF3, root = $('ns');
  var cur = 'cylinder', vals = {}, units = {}, o = { orient: 'vertical', dimsAre: 'inside' }, fst = {}, preset = '', qty = 'outside', last = null, timer = 0;
  var EX = { cylinder: { r: '3', h: '10' }, rectangular: { l: '4', w: '3', h: '5' }, cone: { r: '3', h: '4' }, frustum: { R: '6', r: '3', h: '4' }, hemisphere: { r: '5' } };
  var QN = { outside: 'Outside surface', inside: 'Inside surface', wetted: 'Wetted surface', sheet: 'Sheet material', boundary: 'Wall boundary' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  function dec() { return parseInt($('oc-dec').value, 10) || 4; }
  function cont() { return C.BY[cur]; }
  function lab(p) { return cur === 'cylinder' && o.orient === 'horizontal' && p.k === 'h' ? 'Length L' : p.label; }
  function same(a, b) { return Object.keys(a).every(function (k) { return !!a[k] === !!b[k]; }); }
  function setPreset(key) { var l = C.presets(cur, o.orient), i; for (i = 0; i < l.length; i++) if (l[i][0] === key) { fst = JSON.parse(JSON.stringify(l[i][2])); preset = key; return; } }
  function detect() { var l = C.presets(cur, o.orient), i; for (i = 0; i < l.length; i++) if (same(l[i][2], fst)) { preset = l[i][0]; return; } preset = 'custom'; }

  function shapeButtons() { $('oc-shapes').innerHTML = C.CONT.map(function (c) { return '<button type="button" class="chipb' + (c.id === cur ? ' on' : '') + '" data-shape="' + c.id + '" aria-pressed="' + (c.id === cur) + '">' + esc(c.name) + '</button>'; }).join(''); }
  function buildForm() {
    var c = cont(), h = '';
    $('oc-title').textContent = c.name; $('oc-note').textContent = c.note;
    $('oc-opts').innerHTML = (cur === 'cylinder' ? '<div class="ns-f"><label class="ns-l" for="oc-o-orient">Orientation</label><select class="ns-sel" id="oc-o-orient" data-opt="orient"><option value="vertical"' + (o.orient === 'vertical' ? ' selected' : '') + '>Standing upright</option><option value="horizontal"' + (o.orient === 'horizontal' ? ' selected' : '') + '>Lying on its side</option></select></div>' : '') +
      (c.thick ? '<div class="ns-f"><label class="ns-l" for="oc-o-dimsAre">The dimensions below are</label><select class="ns-sel" id="oc-o-dimsAre" data-opt="dimsAre"><option value="inside"' + (o.dimsAre === 'inside' ? ' selected' : '') + '>Inside dimensions</option><option value="outside"' + (o.dimsAre === 'outside' ? ' selected' : '') + '>Outside dimensions</option></select></div>' : '');
    c.inputs.forEach(function (p) { h += '<div class="sa-row"><div class="ns-f"><label class="ns-l" for="oc-v-' + p.k + '">' + esc(lab(p)) + '</label><input class="ns-in" id="oc-v-' + p.k + '" data-k="' + p.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(vals[p.k] === undefined ? '' : vals[p.k]) + '"></div><div class="ns-f"><label class="ns-l" for="oc-u-' + p.k + '">Unit</label><select class="ns-sel" id="oc-u-' + p.k + '" data-u="' + p.k + '">' + selOpts(S.LEN_NAMES, units[p.k] || $('oc-allunit').value) + '</select></div></div>'; });
    $('oc-fields').innerHTML = h; $('oc-wall').hidden = !c.thick; $('oc-nowall').hidden = c.thick;
    var pl = C.presets(cur, o.orient); $('oc-preset').innerHTML = pl.map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === preset ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '<option value="custom"' + (preset === 'custom' ? ' selected' : '') + '>Custom: choose the faces</option>';
  }
  function readInputs() { Array.prototype.forEach.call($('oc-fields').querySelectorAll('input[data-k]'), function (el) { vals[el.dataset.k] = el.value; }); Array.prototype.forEach.call($('oc-fields').querySelectorAll('select[data-u]'), function (el) { units[el.dataset.u] = el.value; }); }
  function opts() { return { unit: $('oc-allunit').value, units: units, outUnit: $('oc-outunit').value, orient: o.orient, dimsAre: o.dimsAre, t: cont().thick ? $('oc-t').value : '0', tUnit: $('oc-tu').value, fill: $('oc-fill').value, waste: $('oc-waste').value, faces: fst }; }
  function present(r) { return r.faces.filter(function (f) { return f.included; }).map(function (f) { return f.label.toLowerCase(); }); }
  function says(r) {
    var c = cont(), name = c.name.toLowerCase().replace(/ \(.*\)$/, ''), pres = present(r), open = r.faces.filter(function (f) { return !f.included; }).map(function (f) { return f.label.toLowerCase(); }), cfg = 'with the ' + pres.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' present' + (open.length ? ', and the ' + open.join(', ').replace(/, ([^,]*)$/, ' and $1') + ' left open' : ', and nothing left open');
    var q = { outside: 'the outside (external) surface of the ' + name + ', ' + cfg + '. Coating that is applied outside, insulation and painting use this number.',
      inside: 'the inside surface of the ' + name + ', ' + cfg + ': every inner face present. A lining or an internal coating applied to the whole interior uses this number.',
      wetted: 'the inside surface wetted by liquid filled to ' + S.fmt(r.fill) + '% of the inside height, for the ' + name + ', ' + cfg + '. A full container is wetted all over.',
      sheet: 'the sheet or plate to make the faces present of the ' + name + ', cut to the outside size, plus ' + S.fmt(r.waste) + '% for seams and waste. This is a purchasing area, not a coating area.',
      boundary: 'the whole boundary of the wall material of the ' + name + ': outside + inside + the rim round each opening. It is the surface of the wall as a solid.' };
    return 'You are calculating ' + q[qty];
  }
  function render() {
    readInputs(); var r, err = $('oc-err'), out = $('oc-out'), c = cont();
    Array.prototype.forEach.call($('oc-fields').querySelectorAll('input[data-k]'), function (el) { el.classList.remove('bad'); el.removeAttribute('aria-invalid'); });
    var fl = c.inputs[0], fu = units[fl.k] || $('oc-allunit').value, auto = $('oc-outunit').querySelector('option[value="auto"]'); if (auto) auto.textContent = 'Same as the first length (' + S.AREA_SYM[S.SQ[fu]] + ')';
    var empty = c.inputs.every(function (p) { return !String(vals[p.k] === undefined ? '' : vals[p.k]).trim(); });
    if (empty) { err.textContent = ''; out.innerHTML = '<p class="note">Enter the dimensions to see the surface areas.</p>'; $('oc-faces').innerHTML = faceTable(null); $('oc-steps').innerHTML = ''; $('oc-says').textContent = ''; last = null; return; }
    r = C.compute(cur, vals, opts());
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; $('oc-steps').innerHTML = ''; $('oc-says').textContent = ''; $('oc-faces').innerHTML = faceTable(null); last = null; var bad = c.inputs.filter(function (p) { return r.error.indexOf(p.label.replace(/ \(.*\)$/, '')) === 0; })[0]; if (bad && $('oc-v-' + bad.k)) { $('oc-v-' + bad.k).classList.add('bad'); $('oc-v-' + bad.k).setAttribute('aria-invalid', 'true'); } return; }
    err.textContent = ''; last = r; if (qty === 'boundary' && !r.thick) qty = 'outside';
    var d = dec(), u = S.AREA_SYM[r.outUnit], keys = ['outside', 'inside', 'wetted', 'sheet'].concat(r.thick ? ['boundary', 'rim'] : []), names = { rim: 'Rim (edge faces at the openings)' };
    $('oc-qty').innerHTML = ['outside', 'inside', 'wetted', 'sheet', 'boundary'].map(function (k) { var dis = k === 'boundary' && !r.thick; return '<button type="button" class="chipb' + (k === qty ? ' on' : '') + '" data-q="' + k + '" aria-pressed="' + (k === qty) + '"' + (dis ? ' disabled aria-disabled="true" title="Needs a wall thickness"' : '') + '>' + QN[k] + '</button>'; }).join('');
    $('oc-says').textContent = says(r);
    out.innerHTML = '<div class="sa-tiles">' + keys.map(function (k) { return '<div class="sa-tile' + (k === qty ? ' main' : '') + '"><div class="sa-v">' + S.fixed(r.values[k], d) + '</div><div class="sa-k">' + esc(names[k] || QN[k]) + ' <span class="sa-u2">' + u + '</span></div></div>'; }).join('') + '</div>' +
      (r.thick ? '' : '<p class="note">Thin wall: the inside and outside areas are the same. Enter a wall thickness to separate them.</p>') +
      '<p class="ns-facts">Wetted at <b>' + S.fmt(r.fill) + '%</b> of the inside height' + (r.waste ? '; sheet allowance <b>' + S.fmt(r.waste) + '%</b>' : '') + '</p>';
    $('oc-faces').innerHTML = faceTable(r);
    $('oc-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
  }
  function faceTable(r) {
    var c = cont(), fl = C.faces(cur, o.orient), d = dec(), u = r ? S.AREA_SYM[r.outUnit] : '', to = 0, ti = 0;
    var rows = fl.map(function (f) { var x = r ? r.faces.filter(function (q) { return q.id === f[0]; })[0] : null, locked = r && r.thick && f[2] === 'wall' || (!r && cont().thick && false); if (x && x.included) { to += x.out; ti += x.inn; }
      return '<tr><td><label><input type="checkbox" data-f="' + f[0] + '"' + (fst[f[0]] ? ' checked' : '') + '> ' + esc(f[1]) + '</label></td><td class="n">' + (x ? S.fixed(x.out, d) : '') + '</td><td class="n">' + (x ? S.fixed(x.inn, d) : '') + '</td></tr>'; }).join('');
    return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: faces of the container"><table><thead><tr><th>Face (tick if present)</th><th>Outside area' + (u ? ' (' + u + ')' : '') + '</th><th>Inside area' + (u ? ' (' + u + ')' : '') + '</th></tr></thead><tbody>' + rows + '<tr class="cu"><td><b>Faces present</b></td><td class="n"><b>' + (r ? S.fixed(to, d) : '') + '</b></td><td class="n"><b>' + (r ? S.fixed(ti, d) : '') + '</b></td></tr></tbody></table></div>';
  }
  function reportText() {
    if (!last) return ''; var r = last, d = dec(), u = S.AREA_SYM[r.outUnit], L = ['Elecmetric Open & Closed Container Surface Calculator: ' + cont().name, 'Inputs: ' + cont().inputs.map(function (p) { return p.k + ' = ' + vals[p.k] + ' ' + S.LEN_SYM[units[p.k] || $('oc-allunit').value]; }).join(', ') + (r.thick ? ', wall thickness ' + $('oc-t').value + ' ' + S.LEN_SYM[$('oc-tu').value] + ' (' + r.dimsAre + ' dimensions)' : ', thin wall'), says(r), ''];
    Object.keys(r.values).forEach(function (k) { L.push((QN[k] || 'Rim') + ': ' + S.fixed(r.values[k], d) + ' ' + u); }); L.push('', 'Faces:'); r.faces.forEach(function (f) { L.push('  ' + f.label + ': ' + (f.included ? 'present, outside ' + S.fixed(f.out, d) + ', inside ' + S.fixed(f.inn, d) + ' ' + u : 'open')); }); L.push('', 'Working:'); r.steps.forEach(function (x, i) { L.push('  ' + (i + 1) + '. ' + x); }); L.push('', 'elecmetric.com'); return L.join('\n');
  }
  function copy(t) { var done = function () { $('oc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function pick(id, ex) { cur = id; o = { orient: 'vertical', dimsAre: 'inside' }; if (ex) { vals = JSON.parse(JSON.stringify(EX[id])); units = {}; $('oc-t').value = ''; } setPreset(C.presets(id, 'vertical')[0][0]); shapeButtons(); buildForm(); render(); }
  function init() {
    $('oc-allunit').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('oc-tu').innerHTML = selOpts(S.LEN_NAMES, 'cm'); $('oc-outunit').innerHTML = '<option value="auto" selected>Same as the first length</option>' + selOpts(S.AREA_NAMES, '');
    $('oc-dec').innerHTML = [2, 3, 4, 6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join('');
    vals = JSON.parse(JSON.stringify(EX.cylinder)); setPreset('open-top'); shapeButtons(); buildForm(); render();
  }
  root.addEventListener('input', function (e) {
    var t = e.target; if (t.id === 'oc-fillr') { $('oc-fill').value = t.value; } if (t.id === 'oc-fill') { $('oc-fillr').value = Math.max(0, Math.min(100, parseFloat(t.value) || 0)); }
    if ((t.dataset && t.dataset.k !== undefined) || t.id === 'oc-t' || t.id === 'oc-fill' || t.id === 'oc-fillr' || t.id === 'oc-waste') { clearTimeout(timer); timer = setTimeout(render, 120); }
  });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.opt) { readInputs(); o[t.dataset.opt] = t.value; if (t.dataset.opt === 'orient') { setPreset(C.presets(cur, o.orient)[0][0]); } buildForm(); render(); }
    else if (t.id === 'oc-preset') { if (t.value !== 'custom') { setPreset(t.value); render(); } }
    else if (t.dataset.f) { fst[t.dataset.f] = t.checked; detect(); $('oc-preset').value = preset; render(); }
    else if (t.id === 'oc-allunit') { Array.prototype.forEach.call($('oc-fields').querySelectorAll('select[data-u]'), function (el) { el.value = t.value; units[el.dataset.u] = t.value; }); $('oc-tu').value = t.value; render(); }
    else if (t.dataset.u || t.id === 'oc-outunit' || t.id === 'oc-dec' || t.id === 'oc-tu') render();
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.shape) { pick(b.dataset.shape, true); return; }
    if (b.dataset.q) { qty = b.dataset.q; render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'calc') render(); else if (a === 'example') pick(cur, true); else if (a === 'reset') { vals = {}; units = {}; $('oc-t').value = ''; $('oc-fill').value = '100'; $('oc-fillr').value = 100; $('oc-waste').value = '0'; setPreset(C.presets(cur, o.orient)[0][0]); buildForm(); render(); }
    else if (a === 'copy') { if (last) copy(reportText()); else $('oc-note2').textContent = 'Nothing to copy yet'; }
  });
  init();
})();
