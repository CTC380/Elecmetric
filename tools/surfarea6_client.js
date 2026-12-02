/* Elecmetric Surface Area Calculator, Mode 06: Surface Coating & Material Calculator. Page script, inlined by tools/surfarea6_page.js after tools/surfarea_engine.js and tools/surfarea6_engine.js.
   Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, S = window.SURF, C = window.SURF6, root = $('ns');
  var app = 'paint', lines = [], ded = { value: '', unit: 'm2' }, p = {}, last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function selOpts(map, sel) { return Object.keys(map).map(function (k) { return '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(map[k]) + '</option>'; }).join(''); }
  function dec() { return parseInt($('cc-dec').value, 10) || 4; }
  function kind() { return C.APB[app].kind; }
  function newLine(type) { var t = C.LB[type]; return { type: type, unit: 'cm', areaUnit: 'm2', qty: '1', values: {}, opt: t.opt ? t.opt.def : '' }; }
  function defaults(k) {
    if (k === 'liquid') return { coats: '2', method: 'rate', cov: '10', covUnit: 'm2/L', vs: '', dft: '', eff: '100', waste: '0', qtyUnit: 'L', pack: '', price: '' };
    if (k === 'powder') return { coats: '1', method: 'film', cov: '', covUnit: 'm2/kg', dft: '80', density: '1.5', eff: '100', waste: '0', qtyUnit: 'kg', pack: '', price: '' };
    return { layers: '1', waste: '0', pieceW: '', pieceL: '', pieceUnit: 'm', price: '' };
  }
  function appButtons() { $('cc-apps').innerHTML = C.APPS.map(function (a) { return '<button type="button" class="chipb' + (a.id === app ? ' on' : '') + '" data-app="' + a.id + '" aria-pressed="' + (a.id === app) + '">' + esc(a.name) + '</button>'; }).join(''); $('cc-appnote').textContent = C.APB[app].note; $('cc-linesh').textContent = '2. Surfaces: ' + C.APB[app].surf; }
  function fld(id, label, val, extra, hint) { return '<div class="ns-f"><label class="ns-l" for="' + id + '">' + esc(label) + '</label><input class="ns-in" id="' + id + '" data-p="' + id.slice(5) + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(val === undefined ? '' : val) + '"' + (extra || '') + '>' + (hint ? '<span class="cc-h">' + esc(hint) + '</span>' : '') + '</div>'; }
  function sel(id, label, map, val) { return '<div class="ns-f"><label class="ns-l" for="' + id + '">' + esc(label) + '</label><select class="ns-sel" id="' + id + '" data-p="' + id.slice(5) + '">' + selOpts(map, val) + '</select></div>'; }
  function buildLines() {
    var h = '';
    lines.forEach(function (l, i) {
      var t = C.LB[l.type];
      h += '<div class="cc-line" data-line="' + i + '"><div class="ns-f"><label class="ns-l" for="cc-t-' + i + '">Line ' + (i + 1) + '</label><select class="ns-sel" id="cc-t-' + i + '" data-ltype="' + i + '">' + C.LINES.map(function (x) { return '<option value="' + x.id + '"' + (x.id === l.type ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' +
        t.fields.map(function (fd) { return '<div class="ns-f"><label class="ns-l" for="cc-l-' + i + '-' + fd.k + '">' + esc(fd.label) + '</label><input class="ns-in" id="cc-l-' + i + '-' + fd.k + '" data-l="' + i + '" data-f="' + fd.k + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(l.values[fd.k] === undefined ? '' : l.values[fd.k]) + '"></div>'; }).join('') +
        '<div class="ns-f"><label class="ns-l" for="cc-u-' + i + '">Unit</label><select class="ns-sel" id="cc-u-' + i + '" data-lu="' + i + '">' + (l.type === 'area' ? selOpts(C.AREA_IN_NAMES, l.areaUnit) : selOpts(S.LEN_NAMES, l.unit)) + '</select></div>' +
        (t.opt ? '<div class="ns-f"><label class="ns-l" for="cc-o-' + i + '">' + esc(t.opt.label) + '</label><select class="ns-sel" id="cc-o-' + i + '" data-lo="' + i + '">' + t.opt.ch.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === l.opt ? ' selected' : '') + '>' + esc(c[1]) + '</option>'; }).join('') + '</select></div>' : '') +
        '<div class="ns-f"><label class="ns-l" for="cc-q-' + i + '">Number of identical items</label><input class="ns-in" id="cc-q-' + i + '" data-lq="' + i + '" type="text" inputmode="numeric" value="' + esc(l.qty) + '"></div><button type="button" class="btn2 cc-x" data-del="' + i + '"' + (lines.length < 2 ? ' disabled' : '') + ' aria-label="Remove line ' + (i + 1) + '">Remove</button></div>';
    });
    h += '<div class="ns-act"><button type="button" class="btn2" data-act="add"' + (lines.length >= C.MAXLINES ? ' disabled' : '') + '>Add a surface</button></div>';
    $('cc-lines').innerHTML = h; $('cc-deduct').innerHTML = '<div class="cc-ded"><div class="ns-f"><label class="ns-l" for="cc-dv">Area not to be treated (openings, faces against a wall, labels)</label><input class="ns-in" id="cc-dv" data-dv="1" type="text" inputmode="decimal" autocomplete="off" value="' + esc(ded.value) + '" placeholder="0"></div><div class="ns-f"><label class="ns-l" for="cc-du">Unit</label><select class="ns-sel" id="cc-du" data-du="1">' + selOpts(C.AREA_IN_NAMES, ded.unit) + '</select></div></div>';
  }
  function buildParams() {
    var k = kind(), h = '', covs = {}, a;
    if (k === 'sheet') { h = '<div class="cc-grid">' + fld('cc-p-layers', 'Number of layers', p.layers) + fld('cc-p-waste', 'Allowance for overlap, trim and waste, %', p.waste) + sel('cc-p-pieceUnit', 'Roll or sheet size unit', S.LEN_NAMES, p.pieceUnit) + fld('cc-p-pieceW', 'Roll or sheet width', p.pieceW) + fld('cc-p-pieceL', 'Roll or sheet length', p.pieceL) + fld('cc-p-price', 'Price per roll or sheet (optional)', p.price) + '</div><p class="note">Leave the size empty to get the material area only.</p>'; }
    else {
      Object.keys(C.COV).forEach(function (u) { if (C.COV[u].kind === k) covs[u] = C.COV[u].name; }); var q = k === 'liquid' ? { L: 'Litres', gal: 'US gallons' } : { kg: 'Kilograms', lb: 'Pounds' };
      h = '<div class="cc-grid">' + fld('cc-p-coats', 'Number of coats', p.coats) + sel('cc-p-method', 'Coverage comes from', k === 'liquid' ? { rate: 'The data sheet (coverage per coat)', film: 'Volume solids and film thickness' } : { rate: 'The data sheet (coverage per coat)', film: 'Film thickness and powder density' }, p.method);
      if (p.method === 'film') { h += (k === 'liquid' ? fld('cc-p-vs', 'Volume solids, %', p.vs) + fld('cc-p-dft', 'Dry film thickness per coat, \u00b5m', p.dft) : fld('cc-p-dft', 'Film thickness per coat, \u00b5m', p.dft) + fld('cc-p-density', 'Powder density, g/cm\u00b3', p.density)); }
      else h += fld('cc-p-cov', 'Coverage per coat', p.cov) + sel('cc-p-covUnit', 'Coverage unit', covs, p.covUnit);
      h += fld('cc-p-eff', 'Application efficiency, %', p.eff, '', 'Share of the material that ends up on the surface') + fld('cc-p-waste', 'Wastage allowance, %', p.waste, '', 'Added on top, for spills and leftovers') + sel('cc-p-qtyUnit', 'Show the quantity in', q, p.qtyUnit) + fld('cc-p-pack', 'Container size (optional)', p.pack, '', 'In the unit above') + fld('cc-p-price', 'Price per container (optional)', p.price) + '</div>';
    }
    $('cc-params').innerHTML = h;
  }
  function read() {
    Array.prototype.forEach.call($('cc-lines').querySelectorAll('input[data-l]'), function (el) { lines[+el.dataset.l].values[el.dataset.f] = el.value; });
    Array.prototype.forEach.call($('cc-lines').querySelectorAll('input[data-lq]'), function (el) { lines[+el.dataset.lq].qty = el.value; });
    ded.value = $('cc-dv').value; Array.prototype.forEach.call($('cc-params').querySelectorAll('[data-p]'), function (el) { p[el.dataset.p] = el.value; });
  }
  function cfg() { return { app: app, lines: lines, deduct: ded.value.trim() === '' ? null : ded, p: p }; }
  function render() {
    read(); var r = C.compute(cfg()), err = $('cc-err'), out = $('cc-out');
    if (lines.every(function (l) { return Object.keys(l.values).every(function (k) { return !String(l.values[k]).trim(); }); })) { $('cc-err').textContent = ''; $('cc-out').innerHTML = '<p class="note">Enter the surface to treat to see the material needed.</p>'; $('cc-steps').innerHTML = ''; last = null; return; }
    Array.prototype.forEach.call(root.querySelectorAll('.bad'), function (el) { el.classList.remove('bad'); });
    Array.prototype.forEach.call(root.querySelectorAll('.bad'), function (el) { el.classList.remove('bad'); });
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; $('cc-steps').innerHTML = ''; last = null; var m = /^Line (\d+)/.exec(r.error); if (m) Array.prototype.forEach.call($('cc-lines').querySelectorAll('[data-line="' + (m[1] - 1) + '"] input'), function (el) { el.classList.add('bad'); }); return; }
    err.textContent = ''; last = r; var d = dec(), k = r.kind, a = function (x) { return S.fixed(x, d); };
    var tiles = '<div class="sa-tiles"><div class="sa-tile"><div class="sa-v">' + a(r.area) + '</div><div class="sa-k">Net area to treat <span class="sa-u2">m\u00b2</span> (' + a(r.area / 0.09290304) + ' ft\u00b2)</div></div>';
    if (k === 'sheet') { tiles += '<div class="sa-tile main"><div class="sa-v">' + a(r.areaNeeded) + '</div><div class="sa-k">Material area needed <span class="sa-u2">m\u00b2</span></div></div>' + (r.pieces !== undefined ? '<div class="sa-tile main"><div class="sa-v">' + r.pieces + '</div><div class="sa-k">Whole rolls or sheets (' + a(r.pieceTheory) + ' by area)</div></div>' : ''); }
    else { var us = C.QTY_SYM[r.qtyUnit]; tiles += '<div class="sa-tile main"><div class="sa-v">' + a(r.quantity) + '</div><div class="sa-k">' + (k === 'liquid' ? 'Material required' : 'Powder required') + ' <span class="sa-u2">' + us + '</span></div></div>' + (r.packs !== undefined ? '<div class="sa-tile main"><div class="sa-v">' + r.packs + '</div><div class="sa-k">Whole containers of ' + S.fmt(r.pack) + ' ' + us + '</div></div>' : '') + '<div class="sa-tile"><div class="sa-v">' + a(r.theoretical) + '</div><div class="sa-k">Theoretical, before efficiency and wastage <span class="sa-u2">' + us + '</span></div></div>' + (r.eff < 100 ? '<div class="sa-tile"><div class="sa-v">' + a(r.afterEfficiency) + '</div><div class="sa-k">After ' + S.fmt(r.eff) + '% efficiency <span class="sa-u2">' + us + '</span></div></div>' : ''); }
    if (r.cost !== undefined) tiles += '<div class="sa-tile"><div class="sa-v">' + a(r.cost) + '</div><div class="sa-k">Material cost (your price unit)</div></div>';
    tiles += '</div>';
    var tb = '<h3>Area by line</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: area by line"><table><thead><tr><th>Line</th><th>Area of one (m\u00b2)</th><th>Items</th><th>Area (m\u00b2)</th></tr></thead><tbody>' + r.lines.map(function (l, i) { return '<tr><td>' + (i + 1) + '. ' + esc(C.LB[lines[i].type].name) + '</td><td class="n">' + a(l.each) + '</td><td class="n">' + l.qty + '</td><td class="n">' + a(l.area) + '</td></tr>'; }).join('') + (r.deduct ? '<tr><td colspan="3">Less area not to be treated</td><td class="n">\u2212' + a(r.deduct) + '</td></tr>' : '') + '<tr class="cu"><td colspan="3"><b>Net area to treat</b></td><td class="n"><b>' + a(r.area) + '</b></td></tr></tbody></table></div>';
    out.innerHTML = tiles + '<p class="note">' + esc(r.notes.join(' ')) + '</p>' + tb;
    $('cc-steps').innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
  }
  function reportText() {
    if (!last) return ''; var r = last, d = dec(), a = function (x) { return S.fixed(x, d); }, L = ['Elecmetric Surface Coating & Material Calculator: ' + C.APB[app].name, 'Net area to treat: ' + a(r.area) + ' m\u00b2'];
    if (r.kind === 'sheet') { L.push('Material area needed: ' + a(r.areaNeeded) + ' m\u00b2'); if (r.pieces !== undefined) L.push('Whole rolls or sheets: ' + r.pieces); } else { L.push((r.kind === 'liquid' ? 'Material required: ' : 'Powder required: ') + a(r.quantity) + ' ' + C.QTY_SYM[r.qtyUnit]); if (r.packs !== undefined) L.push('Whole containers of ' + S.fmt(r.pack) + ': ' + r.packs); }
    if (r.cost !== undefined) L.push('Material cost: ' + a(r.cost)); L.push('', 'Working:'); r.steps.forEach(function (x, i) { L.push('  ' + (i + 1) + '. ' + x); }); L.push('', r.notes.join(' '), 'elecmetric.com'); return L.join('\n');
  }
  function copy(t) { var done = function () { $('cc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var x = document.createElement('textarea'); x.value = t; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(x); done(); } }
  function setApp(id) { var old = kind(); app = id; if (kind() !== old) p = defaults(kind()); appButtons(); buildParams(); render(); }
  function example() { app = 'paint'; lines = [newLine('area')]; lines[0].values.a = '100'; ded = { value: '', unit: 'm2' }; p = defaults('liquid'); appButtons(); buildLines(); buildParams(); render(); }
  function init() { $('cc-dec').innerHTML = [2, 3, 4, 6].map(function (n) { return '<option value="' + n + '"' + (n === 4 ? ' selected' : '') + '>' + n + ' decimal places</option>'; }).join(''); example(); }
  root.addEventListener('input', function (e) { var t = e.target; if (t.dataset && (t.dataset.l !== undefined || t.dataset.lq !== undefined || t.dataset.p !== undefined || t.dataset.dv !== undefined)) { clearTimeout(timer); timer = setTimeout(render, 150); } });
  root.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.ltype !== undefined) { read(); var i = +t.dataset.ltype, q = lines[i].qty; lines[i] = newLine(t.value); lines[i].qty = q; buildLines(); render(); }
    else if (t.dataset.lu !== undefined) { read(); var l = lines[+t.dataset.lu]; if (l.type === 'area') l.areaUnit = t.value; else l.unit = t.value; render(); }
    else if (t.dataset.lo !== undefined) { read(); lines[+t.dataset.lo].opt = t.value; render(); }
    else if (t.dataset.du !== undefined) { ded.unit = t.value; render(); }
    else if (t.dataset.p === 'method') { read(); buildParams(); render(); }
    else if (t.dataset.p === 'covUnit') { read(); var cu = C.COV[t.value]; if (cu) { p.qtyUnit = cu.qty; } buildParams(); render(); }
    else if (t.dataset.p !== undefined || t.id === 'cc-dec') render();
  });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.app) { read(); setApp(b.dataset.app); return; }
    if (b.dataset.del !== undefined) { read(); lines.splice(+b.dataset.del, 1); buildLines(); render(); return; }
    var a = b.dataset.act; if (!a) return;
    if (a === 'add') { read(); lines.push(newLine('area')); buildLines(); render(); } else if (a === 'calc') render(); else if (a === 'example') example();
    else if (a === 'reset') { lines = [newLine('area')]; ded = { value: '', unit: 'm2' }; p = defaults(kind()); if (kind() === 'liquid') { p.cov = ''; } buildLines(); buildParams(); render(); }
    else if (a === 'copy') { if (last) copy(reportText()); else $('cc-note2').textContent = 'Nothing to copy yet'; }
  });
  init();
})();
