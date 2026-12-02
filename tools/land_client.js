/* Elecmetric Land Area & Plot Measurement client (Mode 05). Uses AREA, POLY and LAND engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, E = window.LAND, LU = A.LENGTH_UNITS, NS = 'http://www.w3.org/2000/svg';
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }, tf = function (x) { return String(parseFloat(x.toPrecision(10))); };
  var st = { type: 'rectangle', vals: {}, units: {}, master: 'ft', rows: [], std: ['m2', 'ft2', 'yd2', 'acre', 'ha'], regional: [], custom: { name: '', value: '', per: 'ft2' }, last: null };
  var SAMPLE = { rectangle: { l: '60', w: '40' }, square: { a: '50' }, triangle: { a: '60', b: '80', c: '100' }, trapezoid: { a: '90', b: '60', h: '20', c: '25', d: '25' }, quad: { ab: '30', bc: '40', cd: '50', da: '40', ac: '50' }, coords: { text: '0, 0\n60, 0\n60, 40\n0, 40' } };
  var STDKEYS = ['m2', 'ft2', 'yd2', 'acre', 'ha', 'km2', 'are', 'cm2', 'mm2'];
  function unitOpts(sel, cur) { sel.textContent = ''; Object.keys(LU).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LU[k].name; if (k === cur) o.selected = true; sel.appendChild(o); }); }
  function pt() { return E.PLOTS.filter(function (p) { return p.id === st.type; })[0]; }

  /* ---------- plot form ---------- */
  function buildForm() {
    var host = $('l-fields'), coords = st.type === 'coords'; host.textContent = ''; $('l-coord').hidden = !coords; $('l-munit-wrap').hidden = false;
    if (coords) { $('l-text').value = st.vals.text || ''; return; }
    pt().fields.forEach(function (f) {
      var w = document.createElement('div'), lab = document.createElement('label'), row = document.createElement('div'), inp = document.createElement('input'), u = document.createElement('select');
      lab.className = 'ns-l'; lab.htmlFor = 'l-f-' + f[0]; lab.textContent = f[1]; row.className = 'dwrap'; inp.className = 'in'; inp.id = 'l-f-' + f[0]; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('aria-describedby', 'l-msg'); inp.value = st.vals[f[0]] !== undefined ? st.vals[f[0]] : '';
      inp.addEventListener('input', function () { st.vals[f[0]] = inp.value; run(); }); u.className = 'sel'; u.id = 'l-u-' + f[0]; u.style.maxWidth = '9.5em'; u.setAttribute('aria-label', f[1] + ' unit'); unitOpts(u, st.units[f[0]] || st.master); u.addEventListener('change', function () { st.units[f[0]] = u.value; run(); });
      row.appendChild(inp); row.appendChild(u); w.appendChild(lab); w.appendChild(row); host.appendChild(w);
    });
  }
  function setType(t, vals) { if (t !== st.type || vals) st.vals = {}; st.type = t; if (vals) Object.keys(vals).forEach(function (k) { st.vals[k] = vals[k]; }); $('l-type').value = t; buildForm(); run(); }
  function collect() { var vals = {}, units = {}; if (st.type === 'coords') { vals.text = $('l-text').value; return { vals: vals, units: units }; } pt().fields.forEach(function (f) { var e = $('l-f-' + f[0]); vals[f[0]] = e ? e.value : ''; units[f[0]] = ($('l-u-' + f[0]) || {}).value || st.master; }); return { vals: vals, units: units }; }

  /* ---------- additions and exclusions ---------- */
  var KINDS = [['rect', 'Rectangle (length × width)'], ['circle', 'Circle (radius)'], ['tri', 'Triangle (base × height)'], ['direct', 'Area entered directly']];
  function renderRows() {
    var host = $('l-rows'); host.textContent = '';
    st.rows.forEach(function (r, i) {
      var card = document.createElement('div'); card.className = 'card'; card.style.cssText = 'margin:8px 0;padding:10px';
      var flds = { rect: [['l', 'Length'], ['w', 'Width']], circle: [['r', 'Radius']], tri: [['b', 'Base'], ['h', 'Height']], direct: [['value', 'Area']] }[r.kind];
      var h = '<div class="dwrap"><input class="in" id="r-n-' + i + '" aria-label="Name" value="' + esc(r.name) + '"><select class="sel" id="r-o-' + i + '" aria-label="Add or exclude" style="max-width:10em"><option value="sub"' + (r.op === 'sub' ? ' selected' : '') + '>Exclude</option><option value="add"' + (r.op === 'add' ? ' selected' : '') + '>Add</option></select><select class="sel" id="r-k-' + i + '" aria-label="Kind" style="max-width:15em">' + KINDS.map(function (k) { return '<option value="' + k[0] + '"' + (k[0] === r.kind ? ' selected' : '') + '>' + k[1] + '</option>'; }).join('') + '</select><button type="button" class="btn2" id="r-x-' + i + '" aria-label="Remove">Remove</button></div><div class="opts" style="margin-top:8px">' + flds.map(function (f) { return '<div><label class="ns-l" for="r-f-' + i + '-' + f[0] + '">' + f[1] + '</label><input class="in" id="r-f-' + i + '-' + f[0] + '" inputmode="decimal" autocomplete="off"></div>'; }).join('') + '<div><label class="ns-l" for="r-u-' + i + '">Unit</label><select class="sel" id="r-u-' + i + '"></select></div></div>';
      card.innerHTML = h; host.appendChild(card);
      var us = $('r-u-' + i); if (r.kind === 'direct') { us.innerHTML = '<optgroup label="Standard">' + STDKEYS.map(function (k) { return '<option value="std:' + k + '">' + esc(E.STD_NAMES[k]) + '</option>'; }).join('') + '</optgroup><optgroup label="Regional (definitions differ by state)">' + E.REGIONAL.map(function (u) { return '<option value="regional:' + u.id + '">' + esc(u.name + ' (' + u.region + ')') + '</option>'; }).join('') + '</optgroup><option value="custom:custom">Custom unit (defined below)</option>'; us.value = r.uk + ':' + r.uid; } else { unitOpts(us, r.unit || st.master); }
      $('r-n-' + i).addEventListener('input', function () { r.name = this.value; run(); }); $('r-o-' + i).addEventListener('change', function () { r.op = this.value; run(); }); $('r-k-' + i).addEventListener('change', function () { r.kind = this.value; r.vals = {}; renderRows(); run(); }); $('r-x-' + i).addEventListener('click', function () { st.rows.splice(i, 1); renderRows(); run(); });
      us.addEventListener('change', function () { if (r.kind === 'direct') { var p = this.value.split(':'); r.uk = p[0]; r.uid = p[1]; } else r.unit = this.value; run(); });
      flds.forEach(function (f) { var e = $('r-f-' + i + '-' + f[0]); e.value = r.vals[f[0]] !== undefined ? r.vals[f[0]] : ''; e.addEventListener('input', function () { r.vals[f[0]] = this.value; run(); }); });
    });
  }
  function rowsInput() { return st.rows.map(function (r) { var o = { op: r.op, kind: r.kind, name: r.name, unit: r.unit }; Object.keys(r.vals).forEach(function (k) { o[k] = r.vals[k]; }); if (r.kind === 'direct') o.unitSpec = r.uk === 'custom' ? { kind: 'custom', custom: st.custom } : { kind: r.uk, id: r.uid }; return o; }); }

  /* ---------- unit selection ---------- */
  function renderUnits() {
    var h = ''; STDKEYS.forEach(function (k) { h += '<label class="chk"><input type="checkbox" data-std="' + k + '"' + (st.std.indexOf(k) >= 0 ? ' checked' : '') + '> ' + esc(E.STD_NAMES[k]) + '</label> '; }); $('l-std').innerHTML = h;
    var r = ''; E.REGIONAL.forEach(function (u) { r += '<tr><td><label class="chk"><input type="checkbox" data-reg="' + u.id + '"' + (st.regional.indexOf(u.id) >= 0 ? ' checked' : '') + '> ' + esc(u.name) + '</label></td><td>' + esc(u.region) + '</td><td>' + esc(u.def) + '</td></tr>'; }); $('l-reg').innerHTML = r;
    var p = ''; E.PRESETS.forEach(function (x) { p += '<button type="button" class="chipb" data-preset="' + x.id + '">' + esc(x.name) + '</button>'; }); $('l-presets').innerHTML = p;
    Array.prototype.forEach.call(document.querySelectorAll('[data-std]'), function (c) { c.addEventListener('change', function () { var k = c.getAttribute('data-std'), i = st.std.indexOf(k); if (c.checked && i < 0) st.std.push(k); if (!c.checked && i >= 0) st.std.splice(i, 1); fillPrimary(); run(); }); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-reg]'), function (c) { c.addEventListener('change', function () { var k = c.getAttribute('data-reg'), i = st.regional.indexOf(k); if (c.checked && i < 0) st.regional.push(k); if (!c.checked && i >= 0) st.regional.splice(i, 1); fillPrimary(); run(); }); });
    Array.prototype.forEach.call(document.querySelectorAll('#l-presets [data-preset]'), function (b) { b.addEventListener('click', function () { var x = E.PRESETS.filter(function (q) { return q.id === b.getAttribute('data-preset'); })[0]; st.regional = x.units.slice(); renderUnits(); fillPrimary(); run(); }); });
  }
  function fillPrimary() {
    var sel = $('l-primary'), cur = sel.value || 'std:ft2'; sel.textContent = '';
    STDKEYS.forEach(function (k) { var o = document.createElement('option'); o.value = 'std:' + k; o.textContent = E.STD_NAMES[k]; sel.appendChild(o); });
    st.regional.forEach(function (id) { var u = E.REGIONAL.filter(function (q) { return q.id === id; })[0]; var o = document.createElement('option'); o.value = 'regional:' + id; o.textContent = u.name + ' (' + u.region.split(',')[0] + ')'; sel.appendChild(o); });
    if (Array.prototype.some.call(sel.options, function (o) { return o.value === cur; })) sel.value = cur; else sel.value = 'std:ft2';
  }

  /* ---------- run ---------- */
  function run() {
    var msg = $('l-msg'), out = $('l-out'), c = collect(), any = st.type === 'coords' ? c.vals.text.trim() !== '' : Object.keys(c.vals).some(function (k) { return String(c.vals[k]).trim() !== ''; });
    st.custom = { name: $('l-cname').value, value: $('l-cval').value, per: $('l-cper').value };
    if (!any) { msg.className = 'msg hint'; msg.textContent = 'Choose the plot type and enter its dimensions. A fraction such as 3/4 is accepted.'; out.textContent = ''; $('l-work-card').hidden = true; draw(null); st.last = null; setActions(false); return; }
    var res = E.plot(st.type, c.vals, { units: c.units, unit: st.master });
    if (!res.ok) { msg.className = 'msg'; msg.textContent = res.error; out.textContent = ''; $('l-work-card').hidden = true; draw(null); st.last = null; setActions(false); return; }
    draw(res); var nr = E.net(res, rowsInput(), { unit: st.master });
    if (!nr.ok) { msg.className = 'msg'; msg.textContent = nr.error; out.textContent = ''; $('l-work-card').hidden = true; st.last = null; setActions(false); return; }
    var warns = (res.warnings || []).concat(nr.warnings); msg.className = warns.length ? 'msg' : 'msg hint'; msg.textContent = warns.join(' ');
    var dec = $('l-dec').value, fmt = function (x) { return A.fmt(x, dec); }, pr = $('l-primary').value.split(':'); if (!E.unitToM2({ kind: pr[0], id: pr[1] })) pr = ['std', 'ft2']; var pm = E.unitToM2({ kind: pr[0], id: pr[1] }), pname = pr[0] === 'std' ? E.STD_NAMES[pr[1]] : E.REGIONAL.filter(function (u) { return u.id === pr[1]; })[0].name;
    var sel = { std: st.std, regional: st.regional, custom: (st.custom.value && E.unitToM2({ kind: 'custom', custom: st.custom })) ? st.custom : null }, conv = E.convertAll(nr.netM2, sel), perim = res.perimM === null ? null : res.perimM, mu = st.master;
    var h = '<section class="card res" aria-label="Result"><div class="sub">' + esc(res.name) + (nr.rows.length ? ' (net of additions and exclusions)' : '') + '</div><div class="big">Net area = ' + fmt(nr.netM2 / pm) + ' ' + esc(pname) + '</div>';
    h += '<div class="pair"><div class="box"><span class="note">Perimeter</span><br><b>' + (perim === null ? 'needs more inputs' : fmt(A.convertLength(perim, mu)) + ' ' + esc(mu)) + '</b></div><div class="box"><span class="note">Plot area (before changes)</span><br><b>' + fmt(res.areaM2 / pm) + ' ' + esc(pname) + '</b></div></div>';
    if (res.perimNote) h += '<p class="note">' + esc(res.perimNote) + '</p>';
    if (nr.rows.length) { h += '<h3>Additions and exclusions</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: additions and exclusions"><table><thead><tr><th>Item</th><th>Area (' + esc(pname) + ')</th></tr></thead><tbody><tr><td>Plot</td><td class="r">' + fmt(res.areaM2 / pm) + '</td></tr>'; nr.rows.forEach(function (x) { h += '<tr><td>' + esc(x.name) + ' <span class="note">(' + (x.op === 'sub' ? 'exclude' : 'add') + ')</span></td><td class="r">' + (x.op === 'sub' ? '\u2212' : '+') + fmt(x.areaM2 / pm) + '</td></tr>'; }); h += '<tr class="hi"><td>Net area</td><td class="r">' + fmt(nr.netM2 / pm) + '</td></tr></tbody></table></div>'; }
    h += '<h3>Net area in other units</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: net area in other units"><table><thead><tr><th>Unit</th><th>Area</th><th>Definition used</th></tr></thead><tbody>';
    conv.forEach(function (x) { h += '<tr><td>' + esc(x.name) + (x.region ? ' <span class="note">(' + esc(x.region) + ')</span>' : '') + '</td><td class="r">' + A.fmt(x.value, dec === 'auto' ? 'auto' : Math.max(+dec, 4)) + '</td><td>' + esc(x.def || 'Squared length factor') + '</td></tr>'; });
    h += '</tbody></table></div>' + (st.regional.length || sel.custom ? '<p class="note">Regional units are not the same everywhere. These are the definitions listed above, and the land records of your district take precedence.</p>' : '') + '<p class="note">This is a calculation from the dimensions you entered. It is not a legal survey, and it does not replace the area stated in a title deed or revenue record.</p></section>'; out.innerHTML = h;
    var w = '<ol class="steps"><li>' + esc(res.steps[0]) + '</li>'; res.steps.slice(1).forEach(function (s) { w += '<li>' + esc(s) + '</li>'; }); if (res.parts) res.parts.forEach(function (p) { w += '<li>' + esc(p.label) + ' = ' + fmt(p.m2 / E.STD.ft2) + ' ft² = ' + fmt(p.m2) + ' m²</li>'; });
    w += '<li>Plot area = ' + fmt(res.areaM2) + ' m² = ' + fmt(res.areaM2 / E.STD.ft2) + ' ft²</li>'; if (nr.rows.length) w += '<li>Net area = plot + additions \u2212 exclusions = ' + fmt(nr.netM2) + ' m²</li>'; w += '<li>1 ft² = 0.09290304 m², 1 yd² (gaj) = 9 ft², 1 acre = 43,560 ft² = 4,046.8564224 m²; areas use squared length factors</li></ol>'; $('l-work').innerHTML = w; $('l-work-card').hidden = false;
    st.last = { res: res, nr: nr, conv: conv, pname: pname, pm: pm, mu: mu, perim: perim, dec: dec }; setActions(true);
  }
  function setActions(on) { ['l-copy', 'l-csv', 'l-report'].forEach(function (id) { $(id).disabled = !on; }); }
  function plain() {
    var s = st.last, L = ['Elecmetric Land Area & Plot Measurement', 'Plot type: ' + s.res.name]; s.res.inputs.forEach(function (i) { L.push('  ' + i.label + ': ' + i.text); });
    L.push('Plot area = ' + A.fmt(s.res.areaM2, 6) + ' m\u00b2'); s.nr.rows.forEach(function (x) { L.push('  ' + (x.op === 'sub' ? '\u2212 ' : '+ ') + x.name + ': ' + A.fmt(x.areaM2, 6) + ' m\u00b2'); }); L.push('Net area = ' + A.fmt(s.nr.netM2, 6) + ' m\u00b2'); if (s.perim !== null) L.push('Perimeter = ' + A.fmt(A.convertLength(s.perim, s.mu), 6) + ' ' + s.mu);
    s.conv.forEach(function (x) { L.push('  ' + x.name + ': ' + A.fmt(x.value, 6) + (x.def ? '   [' + x.def + ']' : '')); }); L.push('Not a legal survey. Regional units vary; confirm with local land records.'); return L.join('\n');
  }
  function csv() { var s = st.last, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = ['Item,Value,Unit,Definition']; L.push(['Plot type', q(s.res.name), '', ''].join(',')); s.res.inputs.forEach(function (i) { L.push([q(i.label), q(i.text), '', ''].join(',')); });
    L.push(['Plot area', parseFloat(s.res.areaM2.toPrecision(12)), 'm2', ''].join(',')); s.nr.rows.forEach(function (x) { L.push([q(x.name + (x.op === 'sub' ? ' (exclude)' : ' (add)')), parseFloat(x.areaM2.toPrecision(12)), 'm2', ''].join(',')); }); L.push(['Net area', parseFloat(s.nr.netM2.toPrecision(12)), 'm2', ''].join(',')); if (s.perim !== null) L.push(['Perimeter', parseFloat(A.convertLength(s.perim, s.mu).toPrecision(12)), s.mu, ''].join(','));
    s.conv.forEach(function (x) { L.push([q(x.name), parseFloat(x.value.toPrecision(12)), '', q(x.def || '')].join(',')); }); return L.join('\r\n') + '\r\n'; }
  function reportHtml() {
    var s = st.last, d = new Date(), ds = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2), t = function (rows, head) { return '<table><thead><tr>' + head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (x, i) { return '<td' + (i === 1 ? ' class="r"' : '') + '>' + esc(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'; };
    var inRows = s.res.inputs.map(function (i) { return [i.label, i.text]; }), adj = s.nr.rows.map(function (x) { return [x.name + (x.op === 'sub' ? ' (exclude)' : ' (add)'), (x.op === 'sub' ? '\u2212' : '+') + A.fmt(x.areaM2, 4) + ' m\u00b2']; }), cv = s.conv.map(function (x) { return [x.name + (x.region ? ' (' + x.region + ')' : ''), A.fmt(x.value, 4), x.def || 'Squared length factor']; });
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plot measurement report</title><style>body{font:15px/1.5 system-ui,Arial,sans-serif;max-width:780px;margin:24px auto;padding:0 16px;color:#0a2347}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 6px;border-bottom:2px solid #c9a227;padding-bottom:3px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #c8d0dc;padding:6px 8px;text-align:left;font-size:14px}th{background:#eef2f8}td.r{text-align:right;font-variant-numeric:tabular-nums}.big{font-size:20px;font-weight:700}.note{color:#445;font-size:13px}@media print{body{margin:0}}</style></head><body><h1>Plot measurement report</h1><p class="note">Prepared with the Elecmetric Land Area &amp; Plot Measurement Calculator on ' + ds + '</p><h2>Plot</h2><p><b>' + esc(s.res.name) + '</b></p>' + t(inRows.length ? inRows : [['Dimensions', 'as entered']], ['Dimension', 'Value']) + '<h2>Result</h2><p class="big">Net area = ' + A.fmt(s.nr.netM2 / s.pm, 4) + ' ' + esc(s.pname) + '</p><p>Plot area before additions and exclusions: ' + A.fmt(s.res.areaM2, 4) + ' m\u00b2 (' + A.fmt(s.res.areaM2 / E.STD.ft2, 4) + ' ft\u00b2)<br>Perimeter: ' + (s.perim === null ? 'not determined by these inputs' : A.fmt(A.convertLength(s.perim, s.mu), 4) + ' ' + esc(s.mu)) + '</p>' + (adj.length ? '<h2>Additions and exclusions</h2>' + t(adj, ['Item', 'Area']) : '') + '<h2>Net area in other units</h2>' + t(cv, ['Unit', 'Area', 'Definition used']) + '<h2>Notes</h2><p class="note">This report is a calculation from the dimensions entered. It is not a legal survey and does not replace the area in a title deed or revenue record. Regional land units are defined differently in different places; confirm the definition with the local land records before relying on any regional figure. Square units are converted with squared length factors.</p></body></html>';
  }
  function download(name, mime, text) { try { var b = new Blob([text], { type: mime }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); return true; } catch (e) { return false; } }
  function flash(t) { var n = $('l-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }

  /* ---------- diagram ---------- */
  function draw(res) {
    var svg = $('l-svg'), W = 360, H = 260, P = 34; svg.textContent = ''; $('l-draw').hidden = !res; if (!res) return;
    var pts = res.points, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pts.forEach(function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var bw = Math.max(x1 - x0, 1e-9), bh = Math.max(y1 - y0, 1e-9), sc = Math.min((W - 2 * P - 40) / bw, (H - 2 * P) / bh), ox = (W - bw * sc) / 2 - x0 * sc, oy = (H + bh * sc) / 2 + y0 * sc, X = function (x) { return ox + x * sc; }, Y = function (y) { return oy - y * sc; };
    var e = function (n, a, t) { var el = document.createElementNS(NS, n); Object.keys(a).forEach(function (k) { el.setAttribute(k, a[k]); }); if (t !== undefined) el.textContent = t; svg.appendChild(el); return el; };
    e('path', { d: 'M' + pts.map(function (q) { return X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1); }).join('L') + 'Z', class: 'lp' });
    if (res.type === 'quad') e('line', { x1: X(pts[0][0]), y1: Y(pts[0][1]), x2: X(pts[2][0]), y2: Y(pts[2][1]), class: 'ld' });
    var cx = 0, cy = 0; pts.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length; var mu = st.master, lab = res.labels;
    pts.forEach(function (q, i) { var dx = X(q[0]) - X(cx), dy = Y(q[1]) - Y(cy), l = Math.hypot(dx, dy) || 1; e('text', { x: X(q[0]) + 11 * dx / l, y: Y(q[1]) + 11 * dy / l + 4, class: 'lt', 'text-anchor': 'middle' }, lab ? lab[i] : String(i + 1)); });
    if (res.sides && pts.length <= 8) pts.forEach(function (q, i) { var n = pts[(i + 1) % pts.length], mx = (X(q[0]) + X(n[0])) / 2, my = (Y(q[1]) + Y(n[1])) / 2, dx = mx - X(cx), dy = my - Y(cy), l = Math.hypot(dx, dy) || 1; e('text', { x: mx + 14 * dx / l, y: my + 14 * dy / l + 4, class: 'ls', 'text-anchor': 'middle' }, tf(parseFloat((A.convertLength(res.sides[i], mu)).toPrecision(5))) + ' ' + mu); });
  }

  /* ---------- wiring ---------- */
  function init() {
    var ts = $('l-type'); E.PLOTS.forEach(function (p) { var o = document.createElement('option'); o.value = p.id; o.textContent = p.name; ts.appendChild(o); }); unitOpts($('l-master'), 'ft'); renderUnits(); fillPrimary(); buildForm(); renderRows();
    ts.addEventListener('change', function () { setType(this.value); });
    $('l-text').addEventListener('input', function () { st.vals.text = this.value; run(); });
    $('l-master').addEventListener('change', function () { st.master = this.value; st.units = {}; Array.prototype.forEach.call(document.querySelectorAll('#l-fields select[id^="l-u-"]'), function (s) { s.value = st.master; }); run(); });
    ['l-dec', 'l-primary', 'l-cname', 'l-cval', 'l-cper'].forEach(function (id) { $(id).addEventListener(id === 'l-cname' || id === 'l-cval' ? 'input' : 'change', run); });
    $('l-addrow').addEventListener('click', function () { st.rows.push({ op: 'sub', kind: 'rect', name: 'Exclusion ' + (st.rows.length + 1), vals: {}, unit: st.master, uk: 'std', uid: 'ft2' }); renderRows(); run(); });
    $('l-sample').addEventListener('click', function () { setType(st.type, SAMPLE[st.type]); });
    $('l-reset').addEventListener('click', function () { st.vals = {}; st.units = {}; st.rows = []; st.regional = []; $('l-cname').value = ''; $('l-cval').value = ''; renderRows(); renderUnits(); fillPrimary(); buildForm(); run(); });
    $('l-copy').addEventListener('click', function () { var t = plain(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('l-csv').addEventListener('click', function () { flash(download('elecmetric-plot-measurement.csv', 'text/csv;charset=utf-8', csv()) ? 'CSV downloaded.' : 'Download is not available in this browser.'); });
    $('l-report').addEventListener('click', function () { flash(download('elecmetric-plot-measurement-report.html', 'text/html;charset=utf-8', reportHtml()) ? 'Report downloaded. Open it to print or save as PDF.' : 'Download is not available in this browser.'); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { var p = b.getAttribute('data-try').split('|'); st.rows = []; renderRows(); if (p[2]) { st.regional = p[2].split(','); renderUnits(); fillPrimary(); } setType(p[0], SAMPLE[p[0]]); if (p[1] === 'excl') { st.rows = [{ op: 'sub', kind: 'rect', name: 'Road strip', vals: { l: '60', w: '5' }, unit: 'ft', uk: 'std', uid: 'ft2' }, { op: 'sub', kind: 'circle', name: 'Well', vals: { r: '4' }, unit: 'ft', uk: 'std', uid: 'ft2' }]; renderRows(); run(); } }); });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
