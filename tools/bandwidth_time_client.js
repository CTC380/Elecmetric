/* Elecmetric Download & Upload Time Calculator (Mode 02): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_time_page.js.
   T = S x 8 / R with exact arithmetic. Two separate results: theoretical time at the link rate, and practical time from an assumed efficiency or an
   expected throughput. Only engine output is written with innerHTML; raw user text is never echoed. Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var dirS = $('bw-dir'), filesBox = $('bw-files'), rate = $('bw-rate'), rateu = $('bw-rateu'), model = $('bw-model'), eff = $('bw-eff'), thr = $('bw-thr'), thru = $('bw-thru'),
    msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify');
  if (!filesBox || !rate) return;
  var MAXFILES = 20;
  var SPEEDS = [['1', 'Mbit/s'], ['5', 'Mbit/s'], ['10', 'Mbit/s'], ['25', 'Mbit/s'], ['50', 'Mbit/s'], ['100', 'Mbit/s'], ['200', 'Mbit/s'], ['300', 'Mbit/s'], ['500', 'Mbit/s'], ['1', 'Gbit/s'], ['2.5', 'Gbit/s'], ['5', 'Gbit/s'], ['10', 'Gbit/s']];
  var GROUPS = [['qty', 'base', 'Bits and bytes'], ['qty', 'si', 'SI (powers of 1000)'], ['qty', 'iec', 'IEC binary (powers of 1024)'], ['rate', 'base', 'bit/s and byte/s'], ['rate', 'si', 'SI rates (powers of 1000)'], ['rate', 'iec', 'IEC binary rates (powers of 1024)']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function lab(u) { return u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : ''); }
  function fill(sel, cat, val) {
    sel.innerHTML = '';
    GROUPS.forEach(function (g) {
      if (g[0] !== cat) return;
      var items = E.UNITS.filter(function (u) { return u.cat === cat && u.fam === g[1]; }); if (!items.length) return;
      var og = document.createElement('optgroup'); og.label = g[2];
      items.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = lab(u); og.appendChild(o); }); sel.appendChild(og);
    });
    if (val) sel.value = val;
  }
  fill(rateu, 'rate', 'Mbit/s'); fill(thru, 'rate', 'Mbit/s');

  function addRow(val, unitId) {
    if (filesBox.children.length >= MAXFILES) return;
    var n = filesBox.children.length + 1, row = document.createElement('div'); row.className = 'frow';
    var i = document.createElement('input'); i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.spellcheck = false; i.className = 'ns-in fv'; i.value = val; i.setAttribute('aria-label', 'File size');
    var u = document.createElement('select'); u.className = 'ns-sel fu'; fill(u, 'qty', unitId); u.setAttribute('aria-label', 'File size unit');
    var x = document.createElement('button'); x.type = 'button'; x.className = 'btn2 frm'; x.textContent = '\u00d7'; x.setAttribute('aria-label', 'Remove this file'); x.title = 'Remove this file';
    x.onclick = function () { if (filesBox.children.length > 1) { row.remove(); renumber(); render(); } };
    [i, u].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
    row.appendChild(i); row.appendChild(u); row.appendChild(x); filesBox.appendChild(row); renumber();
  }
  function renumber() {
    var rows = [].slice.call(filesBox.children), multi = rows.length > 1;
    rows.forEach(function (r, k) { var s = multi ? 'File ' + (k + 1) : 'File'; r.querySelector('.fv').setAttribute('aria-label', s + ' size'); r.querySelector('.fu').setAttribute('aria-label', s + ' size unit'); r.querySelector('.frm').hidden = !multi; });
    $('bw-addfile').disabled = rows.length >= MAXFILES;
  }
  function setFiles(list) { filesBox.innerHTML = ''; list.forEach(function (f) { addRow(f[0], f[1]); }); }

  function showModel() { var t = model.value === 'thr'; $('bw-effbox').hidden = t; $('bw-thrbox').hidden = !t; $('bw-thru-box').hidden = !t; }
  function pre(n, m) { return m.indexOf(n) === 0 ? m : n + ': ' + m; }
  function err(m) { msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; }
  function fmtS(q) { return E.formatQ(q, 10); }
  function dur(q) { return E.formatDuration(q); }
  function dirWord() { return dirS.value === 'up' ? 'Upload' : 'Download'; }

  function render() {
    showModel(); var inputs = [].slice.call(document.querySelectorAll('#bw-files .fv')), units = [].slice.call(document.querySelectorAll('#bw-files .fu'));
    // file sizes
    var totalBits = E.fromInt(0), per = [], bad = false;
    for (var k = 0; k < inputs.length; k++) {
      inputs[k].classList.remove('bad'); var p = E.parseDecimal(inputs[k].value), u = E.unit(units[k].value);
      if (!p.ok) { inputs[k].classList.add('bad'); err((inputs.length > 1 ? 'File ' + (k + 1) + ': ' : 'File size: ') + (inputs[k].value.trim() === '' ? 'enter a size.' : p.error)); bad = true; break; }
      var b = E.toBits(p.q, u); per.push({ q: p.q, u: u, bits: b }); totalBits = E.addQ(totalBits, b);
    }
    if (bad) return;
    rate.classList.remove('bad'); var pr = E.parsePositive(rate.value, 'Link speed');
    if (!pr.ok) { rate.classList.add('bad'); err(rate.value.trim() === '' ? 'Link speed: enter a speed.' : pre('Link speed', pr.error)); return; }
    var ru = E.unit(rateu.value), R = E.toBits(pr.q, ru), tTheory = E.transferSeconds(totalBits, R, null);
    var effF, thrR = null, tu = null, practicalNote = '';
    if (model.value === 'thr') {
      thr.classList.remove('bad'); var pt = E.parsePositive(thr.value, 'Throughput');
      if (!pt.ok) { thr.classList.add('bad'); err(thr.value.trim() === '' ? 'Expected throughput: enter a rate.' : pre('Throughput', pt.error)); return; }
      tu = E.unit(thru.value); thrR = E.toBits(pt.q, tu);
      if (E.cmp(thrR, R) > 0) { thr.classList.add('bad'); err('The expected throughput is higher than the link speed. Check the units (Mbit/s is not MB/s) or enter the correct link speed.'); return; }
      effF = E.div(thrR, R);
    } else {
      eff.classList.remove('bad'); var pe = E.parseEfficiency(eff.value);
      if (!pe.ok) { eff.classList.add('bad'); err(eff.value.trim() === '' ? 'Efficiency: enter a percentage.' : pre('Efficiency', pe.error)); return; }
      effF = pe.frac;
    }
    msg.textContent = '';
    var tPrac = E.transferSeconds(totalBits, R, effF), effPct = E.formatQ(E.mul(effF, E.fromInt(100)), 6), same = E.eq(tTheory, tPrac);
    var effRate = E.mul(R, effF), D = dirWord(), dT = dur(tTheory), dP = dur(tPrac);
    var bytes = E.div(totalBits, E.fromInt(8)), nfiles = per.length;

    var h = '<section class="card res"><div class="big"><span class="rbig"><span class="tile">Theoretical ' + D.toLowerCase() + ' time: <b>' + esc(dT.text) + '</b></span> <span class="tile">Practical ' + D.toLowerCase() + ' time: <b>' + esc(dP.text) + '</b></span></span></div>';
    h += '<p class="sub">Theoretical = full link rate, no overhead (' + esc(fmtS(tTheory).plain) + ' s). Practical = ' + (model.value === 'thr' ? 'the expected throughput you entered' : 'the efficiency you assumed') + ' (' + esc(fmtS(tPrac).plain) + ' s).' + (same ? ' They are equal because the practical rate equals the link rate.' : '') + '</p>';
    h += '<p class="note bwn"><b>The theoretical time is a lower bound, not a prediction.</b> A ' + esc(E.formatQ(pr.q, 12).shown + ' ' + ru.short) + ' subscription does not always deliver that rate as usable file-transfer speed. Headers, retransmissions, congestion, server limits and disk speed all reduce it.' + (dirS.value === 'up' ? ' Many connections have a lower upload speed than download speed, so enter the upload rate.' : '') + '</p>';
    if (ru.unit === 'byte') h += '<p class="note bwn"><b>Bytes per second.</b> You entered ' + esc(ru.sym) + '. 1 byte = 8 bits, so this link is ' + esc(E.formatQ(E.div(R, E.fromInt(1000000)), 12).shown) + ' Mbit/s.</p>';
    h += '</section>';
    var rows = [['Direction', D], ['Total data', E.formatQ(bytes, 12).shown + ' B (' + E.formatQ(totalBits, 12).shown + ' bit)' + (nfiles > 1 ? ', ' + nfiles + ' files' : '')], ['Link speed', E.formatQ(R, 12).shown + ' bit/s (' + E.formatQ(pr.q, 12).shown + ' ' + ru.sym + ')'],
      ['Theoretical time', dT.text + ' (' + fmtS(tTheory).plain + ' s)'], ['Practical rate', E.formatQ(effRate, 10).shown + ' bit/s (' + effPct.shown + '% of the link speed)'], ['Practical time', dP.text + ' (' + fmtS(tPrac).plain + ' s)'],
      ['Extra time from the assumption', same ? 'none' : dur(E.sub(tPrac, tTheory)).text]];
    h += '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (nfiles > 1) {
      h += '<h3>Each file</h3><div class="tw"><table class="ns-t"><thead><tr><th>File</th><th>Size</th><th>Theoretical</th><th>Practical</th></tr></thead><tbody>' + per.map(function (f, i) {
        return '<tr><td>' + (i + 1) + '</td><td class="r">' + esc(E.formatQ(f.q, 12).shown + ' ' + f.u.sym) + '</td><td class="r">' + esc(dur(E.transferSeconds(f.bits, R, null)).text) + '</td><td class="r">' + esc(dur(E.transferSeconds(f.bits, R, effF)).text) + '</td></tr>'; }).join('') +
        '<tr class="me"><td><b>Total</b></td><td class="r">' + esc(E.formatQ(bytes, 12).shown + ' B') + '</td><td class="r">' + esc(dT.text) + '</td><td class="r">' + esc(dP.text) + '</td></tr></tbody></table></div><p class="note">Files are sent one after another at the same rate. Sending them in parallel shares the link and does not add speed.</p>';
    }
    h += '<h3>The same data at other link speeds</h3><div class="tw"><table class="ns-t"><thead><tr><th>Link speed</th><th>Theoretical</th><th>Practical (' + esc(effPct.shown) + '%)</th></tr></thead><tbody>' + SPEEDS.map(function (s) {
      var u = E.unit(s[1]), r = E.toBits(E.parseDecimal(s[0]).q, u), mine = E.eq(r, R);
      return '<tr' + (mine ? ' class="cu"' : '') + '><td>' + esc(s[0] + ' ' + u.short) + '</td><td class="r">' + esc(dur(E.transferSeconds(totalBits, r, null)).text) + '</td><td class="r">' + esc(dur(E.transferSeconds(totalBits, r, effF)).text) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="note">Nominal link rates for comparison, not guaranteed speeds. The practical column applies the same efficiency to each rate.</p>';
    out.innerHTML = h;

    var S = E.formatQ(totalBits, 30).shown, Rt = E.formatQ(R, 30).shown;
    steps.innerHTML = '<ol class="steps">' +
      '<li>Total size S = ' + esc(S) + ' bit' + (nfiles > 1 ? ' (sum of ' + nfiles + ' files, each converted to bits)' : '') + '. Each unit is converted to bits: 1 byte = 8 bits.</li>' +
      '<li>Link speed R = ' + esc(E.formatQ(pr.q, 20).shown) + ' ' + esc(ru.sym) + ' = ' + esc(Rt) + ' bit/s.</li>' +
      '<li>Theoretical time T = S \u00f7 R = ' + esc(S) + ' \u00f7 ' + esc(Rt) + ' = ' + esc(fmtS(tTheory).plain) + ' s = ' + esc(dT.text) + '.</li>' +
      (model.value === 'thr' ? '<li>Practical rate = expected throughput = ' + esc(E.formatQ(thrR, 20).shown) + ' bit/s (' + esc(effPct.shown) + '% of R).</li>' : '<li>Practical rate = R \u00d7 efficiency = ' + esc(Rt) + ' \u00d7 ' + esc(E.formatQ(effF, 12).shown) + ' = ' + esc(E.formatQ(effRate, 20).shown) + ' bit/s.</li>') +
      '<li>Practical time = S \u00f7 practical rate = ' + esc(fmtS(tPrac).plain) + ' s = ' + esc(dP.text) + '.</li></ol>' +
      '<p class="note">Exact arithmetic throughout. The time is rounded to the millisecond only for display. Latency, connection set-up, retransmissions and congestion are not modelled.</p>';
    // checks: independent route in bytes, and back-calculation
    var viaBytes = E.div(bytes, E.div(R, E.fromInt(8))), back = E.mul(E.mul(R, effF), tPrac);
    var ok = function (b) { return b ? '\u2713' : '\u2717'; };
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(viaBytes, tTheory)) + ' Independent route: total bytes \u00f7 (link speed in bytes per second) gives the same exact time.</li>' +
      '<li>' + ok(E.eq(back, totalBits)) + ' Back-calculation: practical rate \u00d7 practical time returns the total size exactly.</li>' +
      '<li>' + ok(E.cmp(tPrac, tTheory) >= 0) + ' The practical time is never shorter than the theoretical time.</li></ul>';
  }

  [dirS, rate, rateu, model, eff, thr, thru].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  $('bw-addfile').addEventListener('click', function () { addRow('1', 'GB'); render(); });
  function defaults() { dirS.value = 'down'; setFiles([['1', 'GB']]); rate.value = '100'; rateu.value = 'Mbit/s'; model.value = 'eff'; eff.value = '100'; thr.value = '80'; thru.value = 'Mbit/s'; }
  $('bw-reset').addEventListener('click', function () { defaults(); render(); });
  function copy(text, el) {
    var done = function () { var o = el.textContent; el.textContent = 'Copied'; setTimeout(function () { el.textContent = o; }, 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); }
  }
  $('bw-copyall').addEventListener('click', function (e) { var b = out.querySelector('.rbig'); if (!b) { msg.textContent = msg.textContent || 'Enter valid values first.'; return; } copy(b.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) {
    var b = e.target.closest('.chipb[data-ex]'); if (!b) return; var j = JSON.parse(b.dataset.ex);
    defaults(); dirS.value = j.d || 'down'; setFiles(j.f); rate.value = j.r[0]; rateu.value = j.r[1];
    if (j.thr) { model.value = 'thr'; thr.value = j.thr[0]; thru.value = j.thr[1]; } else { model.value = 'eff'; eff.value = j.e || '100'; }
    render();
  });
  defaults(); render();
})();
