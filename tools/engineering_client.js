/* Elecmetric Engineering Area client (Mode 08). Uses AREA, CONV, POLY, MAT and ENG engines inlined before this script. Nothing is sent anywhere. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, A = window.AREA, C = window.CONV, E = window.ENG, LU = A.LENGTH_UNITS;
  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }, tf = function (x) { return String(parseFloat(x.toPrecision(10))); };
  var st = { id: 'building-floor', values: {}, rows: [], last: null };
  var fmt = function (x) { return A.fmt(x, $('e-dec').value); };
  function lenOptions(sel, cur) { sel.textContent = ''; Object.keys(LU).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LU[k].name; if (k === cur) o.selected = true; sel.appendChild(o); }); }
  function tpl() { return E.BY_ID[st.id]; }
  function cell(c, i, val, onChange) {
    var w = document.createElement('div'); w.style.minWidth = '7em';
    if (c.kind === 'sel') { var s = document.createElement('select'); s.className = 'sel'; s.setAttribute('aria-label', c.label); c.options.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); }); s.value = val !== undefined && val !== '' ? val : c.def; s.addEventListener('change', function () { onChange(s.value); }); w.appendChild(s); if (val === undefined || val === '') onChange(s.value); return w; }
    var inp = document.createElement('input'); inp.className = 'in'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', c.label); if (c.kind !== 'text') inp.setAttribute('inputmode', 'decimal'); inp.value = val !== undefined ? val : (c.def !== undefined && c.kind === 'int' ? String(c.def) : ''); inp.addEventListener('input', function () { onChange(inp.value); }); w.appendChild(inp);
    if (c.kind === 'int' && val === undefined) onChange(inp.value); return w;
  }
  /* ---------- form ---------- */
  function build() {
    var t = tpl(), host = $('e-fields'); host.textContent = ''; $('e-desc').textContent = t.desc; $('e-calc').textContent = t.calc;
    var small = t.fields.some(function (f) { return f.small; }) || (t.rows && t.rows.cols.some(function (c) { return c.small; })); $('e-small-wrap').hidden = !small;
    t.fields.forEach(function (f) {
      var w = document.createElement('div'), lab = document.createElement('label'); lab.className = 'ns-l'; lab.htmlFor = 'e-f-' + f.id; lab.textContent = f.label + (f.small ? '  (' + 'small-dimension unit' + ')' : ''); w.appendChild(lab);
      if (f.kind === 'poly') { var ta = document.createElement('textarea'); ta.className = 'in'; ta.id = 'e-f-' + f.id; ta.rows = 7; ta.spellcheck = false; ta.value = st.values[f.id] || ''; ta.addEventListener('input', function () { st.values[f.id] = ta.value; run(); }); w.appendChild(ta); }
      else if (f.kind === 'sel') { var s = document.createElement('select'); s.className = 'sel'; s.id = 'e-f-' + f.id; f.options.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; s.appendChild(op); }); s.value = st.values[f.id] !== undefined ? st.values[f.id] : f.def; st.values[f.id] = s.value; s.addEventListener('change', function () { st.values[f.id] = s.value; run(); }); w.appendChild(s); }
      else { var inp = document.createElement('input'); inp.className = 'in'; inp.id = 'e-f-' + f.id; inp.autocomplete = 'off'; inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('aria-describedby', 'e-msg'); inp.value = st.values[f.id] !== undefined ? st.values[f.id] : (f.def !== undefined ? String(f.def) : ''); if (inp.value !== '') st.values[f.id] = inp.value; inp.addEventListener('input', function () { st.values[f.id] = inp.value; run(); }); w.appendChild(inp); }
      host.appendChild(w);
    });
    renderRows();
  }
  function renderRows() {
    var t = tpl(), host = $('e-rows'); host.textContent = ''; $('e-rowcard').hidden = !t.rows; if (!t.rows) return;
    $('e-rowlabel').textContent = t.rows.label; $('e-addrow').textContent = t.rows.addLabel; $('e-addrow').disabled = st.rows.length >= t.rows.max;
    var tb = document.createElement('table'), th = '<thead><tr>' + t.rows.cols.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('') + '<th></th></tr></thead>'; tb.innerHTML = th; var body = document.createElement('tbody'); tb.appendChild(body);
    st.rows.forEach(function (r, i) {
      var tr = document.createElement('tr'); t.rows.cols.forEach(function (c) { var td = document.createElement('td'); td.appendChild(cell(c, i, r[c.id], function (v) { r[c.id] = v; if (c.kind !== 'sel' || true) run(); })); tr.appendChild(td); });
      var td = document.createElement('td'), b = document.createElement('button'); b.type = 'button'; b.className = 'btn2'; b.textContent = 'Remove'; b.setAttribute('aria-label', 'Remove row ' + (i + 1)); b.addEventListener('click', function () { st.rows.splice(i, 1); renderRows(); run(); }); td.appendChild(b); tr.appendChild(td); body.appendChild(tr);
    });
    var w = document.createElement('div'); w.className = 'tw'; w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', 'Scrollable table: ' + t.rows.label); w.appendChild(tb); host.appendChild(w);
    $('e-addrow').onclick = function () { st.rows.push({}); renderRows(); run(); };
  }
  function setTemplate(id, sample) {
    st.id = id; st.values = {}; st.rows = []; var t = tpl(); $('e-app').value = id;
    if (sample) { Object.keys(t.sample.values || {}).forEach(function (k) { st.values[k] = t.sample.values[k]; }); st.rows = (t.sample.rows || []).map(function (r) { var o = {}; Object.keys(r).forEach(function (k) { o[k] = r[k]; }); return o; }); if (t.sample.unitSmall) $('e-small').value = t.sample.unitSmall; }
    if (t.rows && !st.rows.length && t.rows.min > 0) { st.rows.push({}); }
    build(); run();
  }
  /* ---------- results ---------- */
  function run() {
    var t = tpl(), msg = $('e-msg'), out = $('e-out'), plan = $('e-plan').value, small = $('e-small').value;
    var anyVal = t.fields.some(function (f) { return String(st.values[f.id] === undefined ? '' : st.values[f.id]).trim() !== '' && !(f.def !== undefined && String(st.values[f.id]) === String(f.def)); }) || st.rows.some(function (r) { return Object.keys(r).some(function (k) { var c = t.rows.cols.filter(function (q) { return q.id === k; })[0]; return String(r[k]).trim() !== '' && !(c && (c.kind === 'sel' || (c.def !== undefined && String(r[k]) === String(c.def)))); }); });
    if (!anyVal) { msg.className = 'msg hint'; msg.textContent = 'Enter the dimensions to see the result, or choose Use sample values.'; out.textContent = ''; $('e-work-card').hidden = true; st.last = null; setActions(false); return; }
    var r = E.solve(st.id, st.values, st.rows, { plan: plan, small: small });
    if (!r.ok) { msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; $('e-work-card').hidden = true; st.last = null; setActions(false); return; }
    msg.className = r.warnings.length ? 'msg' : 'msg hint'; msg.textContent = r.warnings.join(' ');
    var au = $('e-aunit').value === 'same' ? ({ mm: 'mm2', cm: 'cm2', m: 'm2', km: 'km2', in: 'in2', ft: 'ft2', yd: 'yd2', mi: 'mi2' }[plan]) : $('e-aunit').value, AU = C.BY_ID[au], conv = function (m2) { return C.convert(m2, 'm2', au).value; };
    var val = function (it) {
      if (it.kind === 'area') return fmt(conv(it.value)) + ' ' + AU.sym; if (it.kind === 'len') return fmt(A.convertLength(it.value, plan)) + ' ' + plan; if (it.kind === 'vol') return fmt(it.value) + ' m³ (' + fmt(it.value / 0.028316846592) + ' ft³)';
      if (it.kind === 'pct') return fmt(it.value) + '%'; if (it.kind === 'num') return Number.isInteger(it.value) ? String(it.value) : fmt(it.value); return String(it.value);
    };
    var h = '<section class="card res" aria-label="Result"><div class="sub">' + esc(r.name) + '</div><div class="big">' + esc(r.primaryLabel) + ' = ' + esc(fmt(conv(r.primaryM2)) + ' ' + AU.sym) + '</div>';
    h += '<h3>Quantities</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: quantities"><table><tbody>' + r.items.map(function (it) { return '<tr><td>' + esc(it.label) + '</td><td class="r">' + esc(val(it)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note">Plan lengths are shown in ' + esc(LU[plan].name) + '. This is a calculation from the figures you entered. It does not replace the design, the drawings or the applicable standard.</p></section>'; out.innerHTML = h;
    $('e-work').innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' + (r.notes.length ? '<h3>Notes for this application</h3><ul>' + r.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : ''); $('e-work-card').hidden = false;
    st.last = { r: r, val: val, plan: plan }; setActions(true);
  }
  function setActions(on) { ['e-copy', 'e-csv'].forEach(function (id) { $(id).disabled = !on; }); }
  function plain() { var s = st.last, L = ['Elecmetric Engineering Area Calculator: ' + s.r.name]; s.r.items.forEach(function (it) { L.push('  ' + it.label + ': ' + s.val(it)); }); L.push('Calculation only. Check against the design and the applicable standard.'); return L.join('\n'); }
  function csv() { var s = st.last, q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }, L = ['Application,Item,Value,Kind']; s.r.items.forEach(function (it) { L.push([q(s.r.name), q(it.label), typeof it.value === 'number' ? parseFloat(it.value.toPrecision(12)) : q(it.value), it.kind === 'area' ? 'm2' : it.kind === 'len' ? 'm' : it.kind === 'vol' ? 'm3' : it.kind === 'pct' ? '%' : ''].join(',')); }); return L.join('\r\n') + '\r\n'; }
  function flash(t) { var n = $('e-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function init() {
    var sel = $('e-app'); E.GROUPS.forEach(function (g) { var og = document.createElement('optgroup'); og.label = g; E.TEMPLATES.filter(function (t) { return t.group === g; }).forEach(function (t) { var o = document.createElement('option'); o.value = t.id; o.textContent = t.name; og.appendChild(o); }); sel.appendChild(og); });
    lenOptions($('e-plan'), 'm'); lenOptions($('e-small'), 'mm'); var ao = $('e-aunit'); ao.innerHTML = '<option value="same">Same as the plan unit</option>' + C.UNITS.map(function (u) { return '<option value="' + u.id + '">' + esc(u.name) + '</option>'; }).join('');
    sel.addEventListener('change', function () { setTemplate(sel.value, false); }); ['e-plan', 'e-small', 'e-aunit', 'e-dec'].forEach(function (id) { $(id).addEventListener('change', run); });
    $('e-sample').addEventListener('click', function () { setTemplate(st.id, true); }); $('e-reset').addEventListener('click', function () { setTemplate(st.id, false); });
    $('e-copy').addEventListener('click', function () { var t = plain(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Result copied.'); }, function () { flash('Copy failed.'); }); else flash('Copy is not available in this browser.'); });
    $('e-csv').addEventListener('click', function () { try { var b = new Blob([csv()], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = 'elecmetric-engineering-area-' + st.id + '.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('CSV downloaded.'); } catch (e) { flash('Download is not available in this browser.'); } });
    Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { setTemplate(b.getAttribute('data-try'), true); }); });
    setTemplate('building-floor', false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
