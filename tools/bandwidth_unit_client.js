/* Elecmetric Data Unit Converter (Mode 01): page script. Inlined into calculators/data-unit-converter/index.html by tools/bandwidth_unit_page.js
   after tools/bandwidth_engine.js. Reads the form, calls BandwidthEngine and writes the result, table, working and checks.
   No calculator input leaves the browser. Only engine output (never raw user text) is written with innerHTML. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var v = $('bw-v'), f = $('bw-from'), t = $('bw-to'), pr = $('bw-prec'), msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify');
  if (!v || !f || !t) return;
  var DEFAULT_TO = { qty: 'Mbit', rate: 'MB/s' };
  var GROUPS = [
    ['qty', 'base', 'Data quantity: bit and byte'], ['qty', 'si', 'Data quantity: SI prefixes (powers of 1000)'], ['qty', 'iec', 'Data quantity: IEC binary prefixes (powers of 1024)'],
    ['rate', 'base', 'Data rate: bit/s and byte/s'], ['rate', 'si', 'Data rate: SI prefixes (powers of 1000)'], ['rate', 'iec', 'Data rate: IEC binary prefixes (powers of 1024)']
  ];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function lab(u) { return u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : '') + ' \u2013 ' + u.name; }
  function fill(sel, cat, keep) {
    sel.innerHTML = '';
    GROUPS.forEach(function (g) {
      if (cat && g[0] !== cat) return;
      var items = E.UNITS.filter(function (u) { return u.cat === g[0] && u.fam === g[1]; }); if (!items.length) return;
      var og = document.createElement('optgroup'); og.label = g[2];
      items.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = lab(u); og.appendChild(o); });
      sel.appendChild(og);
    });
    if (keep && E.unit(keep) && (!cat || E.unit(keep).cat === cat)) sel.value = keep;
  }
  fill(f, null, 'MiB'); fill(t, 'qty', 'Mbit');
  function sig() { return pr.value === 'exact' ? 30 : parseInt(pr.value, 10); }
  function fmt(q) { return E.formatQ(q, sig()); }
  function unitText(x, u) { return x.shown + ' ' + u.sym; }
  function pill(u) { return u.fam === 'si' ? ' <span class="ns-flag">SI</span>' : u.fam === 'iec' ? ' <span class="ns-flag r">IEC</span>' : ''; }
  function bitsPer(u) { return E.formatQ(E.fromInt(u.factor), 40).shown; }
  function sizeLabel(u) { return bitsPer(u) + (u.cat === 'qty' ? ' bit' : ' bit/s'); }

  function note(h) { return '<p class="note bwn">' + h + '</p>'; }
  function render() {
    var fu = E.unit(f.value), tu = E.unit(t.value), r = E.convert(v.value, f.value, t.value);
    v.classList.toggle('bad', !r.ok); v.setAttribute('aria-invalid', r.ok ? 'false' : 'true');
    if (!r.ok) { msg.textContent = (v.value.trim() === '' ? '' : r.error); out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter a value to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return; }
    msg.textContent = '';
    var o = fmt(r.out), inp = E.formatQ(r.input, 30), rate = fu.cat === 'rate';
    var h = '<section class="card res"><div class="big" id="bw-big"><span class="rbig">' + esc(inp.shown) + ' ' + esc(fu.sym) + ' = ' + esc(o.shown) + ' ' + esc(tu.sym) + '</span> <button type="button" class="btn2" data-copy="' + esc(o.plain) + '" aria-label="Copy result value">Copy</button></div>';
    h += '<p class="sub">' + (o.exact ? 'Exact value.' : 'Rounded to ' + sig() + ' significant digits; the exact value is a longer decimal. Choose Exact for up to 30 digits.') + ' Result: <b>' + esc(o.plain) + '</b> ' + esc(tu.sym) + '</p>';
    if (r.familyMix) {
      var si = fu.fam === 'si' ? fu : tu, ie = fu.fam === 'iec' ? fu : tu;
      var tw = E.siTwin(ie.id), ex = tw ? E.binaryExcessPercent(tw.id, ie.id) : null;
      h += note('<b>SI and IEC are different units.</b> ' + esc(ie.sym) + ' is not ' + esc(tw ? tw.sym : si.sym) + '.' + (ex ? ' ' + esc(ie.sym) + ' is ' + esc(E.formatQ(ex, 8).plain) + '% larger than ' + esc(tw.sym) + '.' : '') + ' This converter never treats them as equal.');
    }
    if (fu.unit !== tu.unit) h += note('<b>Bits and bytes.</b> 1 byte = 8 bits' + (rate ? ', so 8 Mbit/s = 1 MB/s' : '') + '. A lower-case <code>b</code> is a bit and an upper-case <code>B</code> is a byte.');
    h += note(rate
      ? '<b>A data rate is a speed, not a size.</b> These values describe a link rate or a measured rate. Real file-transfer speed is usually lower because of protocol overhead and network conditions.'
      : '<b>A data quantity is a size, not a speed.</b> To relate a size, a time and a rate, use the transfer-time calculator (Mode 02).');
    h += '</section>';
    var rows = E.table(r.input, f.value).map(function (x) {
      var cls = x.unit.id === fu.id ? 'cu' : x.unit.id === tu.id ? 'me' : '', q = fmt(x.q);
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td><b>' + esc(x.unit.sym) + '</b>' + (x.unit.short && x.unit.short !== x.unit.sym ? ' <small>' + esc(x.unit.short) + '</small>' : '') + pill(x.unit) + '</td><td>' + esc(x.unit.name) + '</td><td class="r">' + (q.exact ? '' : '\u2248 ') + esc(q.shown) + '</td><td class="r"><small>1 unit = ' + esc(sizeLabel(x.unit)) + '</small></td></tr>';
    }).join('');
    h += '<h3>' + esc(inp.shown + ' ' + fu.sym + ' in every ' + (rate ? 'data rate' : 'data quantity') + ' unit') + '</h3><div class="tw"><table class="ns-t"><thead><tr><th>Unit</th><th>Name</th><th>Value</th><th>Size of one unit</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    h += '<p class="note">Highlighted: your input unit and the unit you chose. Values marked \u2248 are rounded to ' + sig() + ' significant digits.</p>';
    out.innerHTML = h;

    var u1 = bitsPer(fu), u2 = bitsPer(tu), base = rate ? 'bit/s' : 'bit';
    steps.innerHTML = '<ol class="steps">' +
      '<li>Input: ' + esc(inp.shown) + ' ' + esc(fu.sym) + '. By definition 1 ' + esc(fu.sym) + ' = ' + esc(u1) + ' ' + base + '.</li>' +
      '<li>Target: 1 ' + esc(tu.sym) + ' = ' + esc(u2) + ' ' + base + '.</li>' +
      '<li>Value in ' + base + ' = ' + esc(inp.shown) + ' \u00d7 ' + esc(u1) + ' = ' + esc(E.formatQ(E.mul(r.input, E.fromInt(fu.factor)), 40).shown) + ' ' + base + '.</li>' +
      '<li>Result = ' + esc(E.formatQ(E.mul(r.input, E.fromInt(fu.factor)), 40).shown) + ' \u00f7 ' + esc(u2) + ' = ' + esc(o.shown) + ' ' + esc(tu.sym) + (o.exact ? '' : ' (rounded)') + '.</li></ol>' +
      '<p class="note">All arithmetic uses exact whole numbers and fractions of any length. Rounding happens only when the result is displayed.</p>';
    var ok = function (b) { return b ? '\u2713' : '\u2717'; };
    ver.innerHTML = '<ul class="vlist"><li>' + ok(r.roundTrip) + ' Exact round trip: converting the exact result back to ' + esc(fu.sym) + ' returns ' + esc(inp.shown) + ' exactly.</li>' +
      '<li>' + ok(r.route2) + ' Independent route: going through the ' + (rate ? 'byte per second' : 'byte') + ' instead of straight to ' + esc(tu.sym) + ' gives the same exact value.</li>' +
      '<li>' + ok(true) + ' Unit definitions follow NIST binary prefixes and IEC 80000-13: SI prefixes are powers of 1000, IEC prefixes are powers of 1024, 1 byte = 8 bits.</li></ul>';
  }

  function setCat(cat, keepTo) { fill(t, cat, keepTo || DEFAULT_TO[cat]); }
  f.addEventListener('change', function () { var c = E.unit(f.value).cat; if (E.unit(t.value).cat !== c) setCat(c); render(); });
  [v, t, pr].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  $('bw-swap').addEventListener('click', function () {
    var a = f.value, b = t.value; f.value = b; setCat(E.unit(b).cat, a); render();
  });
  $('bw-reset').addEventListener('click', function () { v.value = '1'; f.value = 'MiB'; setCat('qty', 'Mbit'); pr.value = '10'; render(); v.focus(); });
  function copy(text, el) {
    var done = function () { var o = el.textContent; el.textContent = 'Copied'; setTimeout(function () { el.textContent = o; }, 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }
  out.addEventListener('click', function (e) { var b = e.target.closest('button[data-copy]'); if (b) copy(b.dataset.copy, b); });
  $('bw-copyall').addEventListener('click', function (e) {
    var r = E.convert(v.value, f.value, t.value); if (!r.ok) { msg.textContent = r.error; return; }
    var o = fmt(r.out); copy(E.formatQ(r.input, 30).plain + ' ' + r.from.sym + ' = ' + o.plain + ' ' + r.to.sym, e.currentTarget);
  });
  document.querySelector('.ns-try').addEventListener('click', function (e) {
    var b = e.target.closest('.chipb[data-ex]'); if (!b) return;
    var j = JSON.parse(b.dataset.ex); f.value = j.f; setCat(E.unit(j.f).cat, j.t); v.value = j.v; render();
  });
  render();
})();
