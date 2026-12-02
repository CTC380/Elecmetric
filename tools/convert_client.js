/* Elecmetric Area Unit Converter client (Mode 06). Uses AREA, LAND and CONV engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, E = window.LAND, C = window.CONV;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }, tf = function (x) { return String(parseFloat(x.toPrecision(12))); };
  var st = { groups: { 'SI': true, 'Imperial / US': true, 'Indian regional': false }, regional: null, last: null };
  function fillUnits(sel, withCustom, cur) {
    sel.textContent = ''; C.GROUPS.forEach(function (g) { var og = document.createElement('optgroup'); og.label = g === 'Indian regional' ? 'Indian regional (definitions differ by place)' : g; C.UNITS.filter(function (u) { return u.group === g; }).forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.name + (u.sym ? ' (' + u.sym + ')' : ''); og.appendChild(o); }); sel.appendChild(og); });
    if (withCustom) { var o = document.createElement('option'); o.value = 'custom'; o.textContent = 'Custom unit (defined below)'; sel.appendChild(o); } if (cur) sel.value = cur;
  }
  function custom() { return { name: $('v-cname').value.trim(), value: $('v-cval').value, base: $('v-cbase').value }; }
  function shownIds() {
    var ids = [], q = $('v-find').value.trim().toLowerCase();
    C.UNITS.forEach(function (u) { if (!st.groups[u.group]) return; if (u.group === 'Indian regional' && st.regional && st.regional.indexOf(u.id) < 0) return; if (q && (u.name + ' ' + u.sym + ' ' + (u.group === 'Indian regional' ? u.def : '')).toLowerCase().indexOf(q) < 0) return; ids.push(u.id); });
    var cu = custom(); if (cu.value.trim() !== '' && C.factor('custom', cu) !== null && (!q || (cu.name || 'custom').toLowerCase().indexOf(q) >= 0)) ids.push('custom'); return ids;
  }
  function rmode() { return $('v-rmode').value; }
  function fmt(x) { return C.round(x, rmode(), +$('v-rn').value); }
  function run() {
    var msg = $('v-msg'), out = $('v-out'), raw = $('v-value').value, from = $('v-from').value, to = $('v-to').value, cu = custom();
    var needCustom = from === 'custom' || to === 'custom';
    if (raw.trim() === '') { msg.className = 'msg hint'; msg.textContent = 'Enter an area to convert. You can use a fraction such as 3/4, or an exponent such as 2.5e6.'; out.textContent = ''; $('v-lin').hidden = true; st.last = null; setActions(false); return; }
    var main = C.convert(raw, from, to, cu);
    if (!main.ok) { msg.className = 'msg'; msg.textContent = main.error; out.textContent = ''; $('v-lin').hidden = true; st.last = null; setActions(false); return; }
    msg.className = 'msg hint'; msg.textContent = '';
    var ids = shownIds(); if (ids.indexOf(from) < 0) ids.unshift(from); if (ids.indexOf(to) < 0) ids.push(to); if (needCustom && ids.indexOf('custom') < 0) ids.push('custom');
    var tb = C.table(raw, from, ids, cu); if (!tb.ok) { msg.className = 'msg'; msg.textContent = tb.error; return; }
    var fv = A.parseNumber(raw), fromName = from === 'custom' ? (cu.name || 'custom unit') : (fv === 1 ? C.BY_ID[from].sing : C.BY_ID[from].lbl), toName = to === 'custom' ? (cu.name || 'custom unit') : C.BY_ID[to].lbl;
    var h = '<section class="card res" aria-label="Result"><div class="sub">' + esc(tf(fv)) + ' ' + esc(fromName) + ' equals</div><div class="big">' + esc(fmt(main.value)) + ' ' + esc(toName) + '</div><p class="note" style="margin:6px 0 0">1 ' + esc(from === 'custom' ? fromName : C.BY_ID[from].sing) + ' = ' + esc(C.round(main.factor, 'sf', 10)) + ' ' + esc(toName) + '</p></section>';
    h += '<section class="card"><h2 style="margin-top:0">All units</h2><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the area in every selected unit"><table><thead><tr><th>Unit</th><th>Value</th><th>1 unit in m²</th><th>Definition</th><th></th></tr></thead><tbody>';
    tb.rows.forEach(function (r) { h += '<tr' + (r.id === from ? ' class="hi"' : '') + '><td>' + esc(r.name) + (r.group === 'Indian regional' ? ' <span class="note">(regional)</span>' : '') + '</td><td class="r">' + esc(fmt(r.value)) + '</td><td class="r">' + esc(C.round(r.perUnitM2, 'sf', 10)) + '</td><td>' + esc(r.def) + '</td><td><button type="button" class="btn2" data-use="' + esc(r.id) + '" data-val="' + esc(tf(r.value)) + '" aria-label="Use ' + esc(r.name) + ' as the input">Use as input</button></td></tr>'; });
    h += '</tbody></table></div><p class="note">Regional units are defined differently in different places. Each definition used is shown above; confirm it with the local land record before relying on a regional figure.</p></section>'; out.innerHTML = h;
    Array.prototype.forEach.call(out.querySelectorAll('[data-use]'), function (b) { b.addEventListener('click', function () { var id = b.getAttribute('data-use'); if (id === 'custom') $('v-from').value = 'custom'; else $('v-from').value = id; $('v-value').value = b.getAttribute('data-val'); run(); }); });
    var li = C.linearInfo(from, to), lb = $('v-lin'); lb.hidden = false;
    if (li && from !== to) lb.innerHTML = '<b>Why the factor is squared.</b> Between these two units, 1 length unit of the first is ' + esc(C.round(li.linear, 'sf', 8)) + ' length units of the second. The area factor is ' + esc(C.round(li.linear, 'sf', 8)) + '² = ' + esc(C.round(li.squared, 'sf', 8)) + '. Using ' + esc(C.round(li.linear, 'sf', 8)) + ' directly on a square unit would give a wrong answer.';
    else lb.innerHTML = '<b>Square units use squared factors.</b> 1 m = 3.28084 ft, but 1 m² = 3.28084² = 10.7639 ft². Applying the linear factor to a square unit is a common mistake. Defined areas such as the acre, hectare and the regional units are converted from their stated area in square metres.';
    st.last = { rows: tb.rows, from: from, to: to, value: raw, main: main, fromName: fromName, toName: toName }; setActions(true);
  }
  function setActions(on) { ['v-copy', 'v-csv'].forEach(function (id) { $(id).disabled = !on; }); }
  function plain() { var s = st.last, L = ['Elecmetric Area Unit Converter', tf(A.parseNumber(s.value)) + ' ' + s.fromName + ' = ' + fmt(s.main.value) + ' ' + s.toName]; s.rows.forEach(function (r) { L.push('  ' + r.name + ': ' + fmt(r.value) + (r.group === 'Indian regional' ? '   [' + r.def + ']' : '')); }); L.push('Square units use squared length factors. Regional units vary by place.'); return L.join('\n'); }
  function csv() { var s = st.last, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = ['Unit,Value,Square metres per unit,Definition']; s.rows.forEach(function (r) { L.push([q(r.name), parseFloat(r.value.toPrecision(15)), parseFloat(r.perUnitM2.toPrecision(15)), q(r.def)].join(',')); }); return L.join('\r\n') + '\r\n'; }
  function flash(t) { var n = $('v-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function init() {
    fillUnits($('v-from'), true, 'm2'); fillUnits($('v-to'), true, 'ft2'); fillUnits($('v-cbase'), false, 'ft2');
    var ps = $('v-preset'); ps.innerHTML = '<option value="all">All Indian regional units</option>' + E.PRESETS.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('[data-group]'), function (c) { c.addEventListener('change', function () { st.groups[c.getAttribute('data-group')] = c.checked; run(); }); });
    ps.addEventListener('change', function () { var v = ps.value; if (v === 'all') st.regional = null; else st.regional = E.PRESETS.filter(function (p) { return p.id === v; })[0].units.map(function (id) { return 'r-' + id; }); if (!st.groups['Indian regional']) { st.groups['Indian regional'] = true; document.querySelector('[data-group="Indian regional"]').checked = true; } run(); });
    ['v-value', 'v-cname', 'v-cval', 'v-find'].forEach(function (id) { $(id).addEventListener('input', run); }); ['v-from', 'v-to', 'v-cbase', 'v-rmode', 'v-rn'].forEach(function (id) { $(id).addEventListener('change', run); });
    $('v-swap').addEventListener('click', function () { var a = $('v-from').value, b = $('v-to').value, r = C.convert($('v-value').value, a, b, custom()); $('v-from').value = b; $('v-to').value = a; if (r.ok) $('v-value').value = tf(r.value); run(); });
    $('v-reset').addEventListener('click', function () { $('v-value').value = ''; $('v-cname').value = ''; $('v-cval').value = ''; $('v-find').value = ''; $('v-from').value = 'm2'; $('v-to').value = 'ft2'; run(); });
    $('v-copy').addEventListener('click', function () { var t = plain(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('v-csv').addEventListener('click', function () { try { var b = new Blob([csv()], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-area-conversion.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { var p = b.getAttribute('data-try').split('|'); $('v-value').value = p[0]; $('v-from').value = p[1]; $('v-to').value = p[2]; if (p[3]) { st.groups['Indian regional'] = true; document.querySelector('[data-group="Indian regional"]').checked = true; } run(); }); });
    run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
