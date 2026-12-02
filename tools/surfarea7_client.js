/* Elecmetric Surface Area Calculator, Mode 07: Surface Area Unit Converter. Page script, inlined by tools/surfarea7_page.js after tools/surfarea7_engine.js.
   Exact integer arithmetic throughout (SURF7). Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, U = window.SURF7, root = $('ns'), B = BigInt, last = null, timer = 0;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function opts() { return { mode: $('uc-mode').value, digits: parseInt($('uc-digits').value, 10), group: $('uc-group').value }; }
  function unitOpts(sel) { return U.UNITS.map(function (u) { return '<option value="' + u.id + '"' + (u.id === sel ? ' selected' : '') + '>' + esc(u.name) + ' (' + esc(u.sym) + ')</option>'; }).join(''); }
  function digitOpts() { var m = $('uc-mode').value, list = m === 'dec' ? [0, 1, 2, 3, 4, 6, 8, 10, 12, 15] : [3, 4, 5, 6, 8, 10, 12, 15, 20], cur = parseInt($('uc-digits').value, 10), want = isFinite(cur) && list.indexOf(cur) >= 0 ? cur : (m === 'dec' ? 4 : 8); $('uc-digits').innerHTML = list.map(function (n) { return '<option value="' + n + '"' + (n === want ? ' selected' : '') + '>' + n + (m === 'dec' ? ' decimal places' : ' significant figures') + '</option>'; }).join(''); }
  function gcd(a, b) { a = a < 0n ? -a : a; while (b) { var t = a % b; a = b; b = t; } return a; }
  function trim(s) { return s.indexOf('.') >= 0 && s.indexOf('e') < 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s; }
  function terminating(fr) { var g = gcd(fr.n, fr.d), d = fr.d / g; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
  function exactStr(fr) { var o = { mode: 'sig', digits: 20, group: 'none' }, s = U.format(fr, o); return s.indexOf('.') >= 0 ? s.replace(/0+$/, '').replace(/\.$/, '') : s; }
  function render() {
    var raw = $('uc-value').value, err = $('uc-err'), out = $('uc-out'), tb = $('uc-table'); $('uc-value').classList.remove('bad'); $('uc-value').removeAttribute('aria-invalid');
    if (!raw.trim()) { err.textContent = ''; out.innerHTML = '<p class="note">Enter an area to convert.</p>'; tb.innerHTML = ''; last = null; return; }
    var x = U.parse(raw); if (x === null) { err.textContent = 'The value must be a plain number such as 245.0442, 1,234.5 or 1.5e4.'; out.innerHTML = ''; tb.innerHTML = ''; last = null; $('uc-value').classList.add('bad'); $('uc-value').setAttribute('aria-invalid', 'true'); return; }
    if (x.n < 0n) { err.textContent = 'An area cannot be negative. Enter 0 or a positive number.'; out.innerHTML = ''; tb.innerHTML = ''; last = null; $('uc-value').classList.add('bad'); $('uc-value').setAttribute('aria-invalid', 'true'); return; }
    err.textContent = ''; var f = $('uc-from').value, t = $('uc-to').value, o = opts(), fu = U.UB[f], tu = U.UB[t], c = U.convert(x, f, t), fa = U.factor(f, t), rows = [];
    var vs = U.format(x, { mode: 'dec', digits: 15, group: o.group }).replace(/0+$/, '').replace(/\.$/, ''); /* the value as typed, exactly */
    out.innerHTML = '<div class="sa-tiles"><div class="sa-tile main"><div class="sa-v">' + esc(U.format(c, o)) + '</div><div class="sa-k">' + esc(vs) + ' ' + esc(fu.sym) + ' = <b>' + esc(tu.name) + ' (' + esc(tu.sym) + ')</b></div></div></div>' +
      '<p class="note">1 ' + esc(fu.sym) + ' = ' + esc(trim(U.format(fa, { mode: 'sig', digits: 12, group: 'none' }))) + ' ' + esc(tu.sym) + (terminating(fa) ? ' (exactly ' + esc(exactStr(fa)) + ')' : ' (to 12 significant figures; the factor does not end)') + '. All factors are exact, and the conversion is done in exact arithmetic with no floating-point error.</p>';
    U.UNITS.forEach(function (u) { var r = U.convert(x, f, u.id), k = U.factor(f, u.id); rows.push([u, U.format(r, o), U.format(k, { mode: 'sig', digits: 10, group: 'none' })]); });
    tb.innerHTML = '<h3>The same area in every unit</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: conversions to every unit"><table><thead><tr><th>Unit</th><th>Value</th><th>1 ' + esc(fu.sym) + ' =</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr' + (r[0].id === t ? ' class="cu"' : '') + '><td>' + esc(r[0].name) + ' (' + esc(r[0].sym) + ')</td><td class="n">' + esc(r[1]) + '</td><td class="n">' + esc(trim(r[2])) + ' ' + esc(r[0].sym) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    last = { value: vs, from: fu, to: tu, rows: rows, result: U.format(c, o) };
  }
  function renderLength() {
    var a = $('uc-l1').value, b = $('uc-l2').value, L = {}; U.LENGTHS.forEach(function (l) { L[l[0]] = l; });
    var A = L[a], Bb = L[b], f = { n: A[2] * Bb[3], d: A[3] * Bb[2] }, sq = { n: f.n * f.n, d: f.d * f.d }, o = { mode: 'sig', digits: 10, group: 'none' };
    $('uc-length').innerHTML = '<p>1 ' + esc(a) + ' = <b>' + esc(trim(U.format(f, o))) + '</b> ' + esc(b) + ', so 1 ' + esc(a) + '\u00b2 = (' + esc(trim(U.format(f, o))) + ')\u00b2 = <b>' + esc(trim(U.format(sq, o))) + '</b> ' + esc(b) + '\u00b2. The area factor is the length factor squared.</p>';
  }
  function batch() {
    var lines = $('uc-batch').value.split(/\r?\n/), t = $('uc-to').value, tu = U.UB[t], o = opts(), rows = [], found = 0, miss = 0;
    lines.forEach(function (ln) { if (!ln.trim()) return; var p = U.parseLine(ln); if (!p) { miss++; rows.push('<tr><td>' + esc(ln.trim()) + '</td><td colspan="2" class="mu">no area and unit found</td></tr>'); return; } var x = U.parse(p.text); if (x === null || x.n < 0n) { miss++; rows.push('<tr><td>' + esc(ln.trim()) + '</td><td colspan="2" class="mu">not a valid area</td></tr>'); return; } found++; rows.push('<tr><td>' + esc(ln.trim()) + '</td><td class="n">' + esc(p.text) + ' ' + esc(U.UB[p.unit].sym) + '</td><td class="n">' + esc(U.format(U.convert(x, p.unit, t), o)) + ' ' + esc(tu.sym) + '</td></tr>'); });
    $('uc-batchout').innerHTML = rows.length ? '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: pasted lines converted"><table><thead><tr><th>Line</th><th>Area found</th><th>In ' + esc(tu.sym) + '</th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div><p class="note">' + found + (found === 1 ? ' area' : ' areas') + ' converted' + (miss ? ', ' + miss + (miss === 1 ? ' line' : ' lines') + ' skipped' : '') + '. When a line holds several areas, the last one is used.</p>' : '<p class="note">Paste some lines first.</p>';
  }
  function report() { if (!last) return ''; var L = ['Elecmetric Surface Area Unit Converter', last.value + ' ' + last.from.sym + ' = ' + last.result + ' ' + last.to.sym, '', 'In every unit:']; last.rows.forEach(function (r) { L.push('  ' + r[0].name + ' (' + r[0].sym + '): ' + r[1]); }); L.push('', 'Exact conversion factors; international acre (4,046.8564224 m\u00b2).', 'elecmetric.com'); return L.join('\n'); }
  function copy(t) { var done = function () { $('uc-note2').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, done); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); done(); } }
  function init() {
    $('uc-from').innerHTML = unitOpts('m2'); $('uc-to').innerHTML = unitOpts('ft2'); $('uc-mode').innerHTML = '<option value="dec">Decimal places</option><option value="sig">Significant figures</option>'; $('uc-group').innerHTML = '<option value="comma">Commas (1,234.5)</option><option value="space">Thin spaces (1\u202f234.5)</option><option value="none">None (1234.5)</option>';
    var lo = U.LENGTHS.map(function (l) { return l[0]; }); $('uc-l1').innerHTML = lo.map(function (x) { return '<option value="' + x + '"' + (x === 'ft' ? ' selected' : '') + '>' + x + '</option>'; }).join(''); $('uc-l2').innerHTML = lo.map(function (x) { return '<option value="' + x + '"' + (x === 'm' ? ' selected' : '') + '>' + x + '</option>'; }).join('');
    $('uc-value').value = '1'; digitOpts(); render(); renderLength();
  }
  root.addEventListener('input', function (e) { if (e.target.id === 'uc-value') { clearTimeout(timer); timer = setTimeout(render, 100); } });
  root.addEventListener('change', function (e) { var t = e.target; if (t.id === 'uc-mode') { digitOpts(); render(); if ($('uc-batchout').innerHTML) batch(); } else if (t.id === 'uc-l1' || t.id === 'uc-l2') renderLength(); else if (t.id === 'uc-from' || t.id === 'uc-to' || t.id === 'uc-digits' || t.id === 'uc-group') { render(); if ($('uc-batchout').innerHTML) batch(); } });
  root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'uc-value') { e.preventDefault(); render(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; var a = b.dataset.act; if (!a) return;
    if (a === 'swap') { var f = $('uc-from').value; $('uc-from').value = $('uc-to').value; $('uc-to').value = f; render(); if ($('uc-batchout').innerHTML) batch(); }
    else if (a === 'copy') { if (last) copy(report()); else $('uc-note2').textContent = 'Nothing to copy yet'; }
    else if (a === 'example') { $('uc-value').value = '245.0442'; $('uc-from').value = 'cm2'; $('uc-to').value = 'in2'; $('uc-mode').value = 'dec'; digitOpts(); render(); }
    else if (a === 'reset') { $('uc-value').value = ''; render(); $('uc-batch').value = ''; $('uc-batchout').innerHTML = ''; }
    else if (a === 'batch') batch();
    else if (a === 'paste') { $('uc-batch').value = 'Total surface area: 245.0442 cm\u00b2\nCurved (lateral) surface area: 188.4956 cm\u00b2\nBase area (all bases): 56.5487 cm\u00b2\nNet area to treat: 100 m\u00b2\nSite: 2.5 acres'; batch(); }
  });
  init();
})();
