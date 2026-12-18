/* Elecmetric Monthly Hosting Bandwidth Calculator (Mode 04): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_month_page.js.
   Two directions of R = S x 8 / T: monthly data to average bandwidth, or average bandwidth to monthly data. Exact arithmetic. Average is not peak:
   an optional peak-to-average multiplier and an optional port speed show the capacity needed in busy periods. Only engine output is written with innerHTML. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['dir', 'data', 'datau', 'rate', 'rateu', 'days', 'peak', 'port', 'portu'], el = {};
  ids.forEach(function (k) { el[k] = $('bw-' + k); }); if (!el.dir || !el.days) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify');
  var GROUPS = [['qty', 'base', 'Bits and bytes'], ['qty', 'si', 'SI (powers of 1000)'], ['qty', 'iec', 'IEC binary (powers of 1024)'], ['rate', 'base', 'bit/s and byte/s'], ['rate', 'si', 'SI rates (powers of 1000)'], ['rate', 'iec', 'IEC binary rates (powers of 1024)']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(sel, cat, val, bytesOnly) { sel.innerHTML = ''; GROUPS.forEach(function (g) { if (g[0] !== cat) return; var it = E.UNITS.filter(function (u) { return u.cat === cat && u.fam === g[1] && (!bytesOnly || u.unit === 'byte'); }); if (!it.length) return; var og = document.createElement('optgroup'); og.label = g[2]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : '') + ' \u2013 ' + u.name; og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  fill(el.datau, 'qty', 'TB', true); fill(el.rateu, 'rate', 'Mbit/s'); fill(el.portu, 'rate', 'Mbit/s');
  var DEF = { dir: 'data', data: '1', datau: 'TB', rate: '10', rateu: 'Mbit/s', days: '30', peak: '1', port: '', portu: 'Mbit/s' };
  var NAMES = { data: 'Monthly data', rate: 'Average bandwidth', days: 'Billing period (days)', peak: 'Peak-to-average multiplier', port: 'Port or plan speed' };
  var MBIT = E.fromInt(1000000), ONE = E.fromInt(1);
  function fmt(q, s) { return E.formatQ(q, s || 12); }
  function rateText(bps, id) { var u = E.unit(id || 'Mbit/s'); return fmt(E.div(bps, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function bestRate(bps) { var ids = ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'], b = E.unit('bit/s'); ids.forEach(function (id) { if (E.cmp(bps, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function dataText(bits, id) { var u = id ? E.unit(id) : E.bestByteUnit(bits); return fmt(E.div(bits, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function fail(m, k) { if (k && el[k]) el[k].classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function num(k, o, empty) { var v = el[k].value; if (v.trim() === '') return empty === undefined ? fail(NAMES[k] + ': enter a value.', k) : empty; var p = E.parseBounded(v, NAMES[k], o); if (!p.ok) return fail(p.error.indexOf(NAMES[k]) === 0 ? p.error : NAMES[k] + ': ' + p.error, k); return p.q; }

  function render() {
    ids.forEach(function (k) { el[k].classList.remove('bad'); });
    var fromData = el.dir.value === 'data'; $('bw-databox').hidden = !fromData; $('bw-ratebox').hidden = fromData;
    var days = num('days', { min: 0, max: 3660, minExcl: true }); if (!days) return;
    var bits, rate;
    if (fromData) { var d = num('data', { min: 0, max: 1e18 }); if (!d) return; bits = E.toBits(d, E.unit(el.datau.value)); rate = E.averageRate(bits, days); }
    else { var r = num('rate', { min: 0, max: 1e18 }); if (!r) return; rate = E.toBits(r, E.unit(el.rateu.value)); bits = E.dataForRate(rate, days); }
    var peak = num('peak', { min: 1, max: 1000 }, ONE); if (!peak) return;
    var port = null; if (el.port.value.trim() !== '') { var pp = num('port', { min: 0, max: 1e18, minExcl: true }); if (!pp) return; port = E.toBits(pp, E.unit(el.portu.value)); }
    msg.textContent = '';
    var secs = E.periodSeconds(days), peakRate = E.mul(rate, peak), br = bestRate(rate), bu = E.bestByteUnit(bits);
    var big = fromData ? 'Average bandwidth: <b>' + esc(rateText(rate, br.id)) + '</b>' : 'Monthly data: <b>' + esc(dataText(bits, bu.id)) + '</b>';
    var h = '<section class="card res"><div class="big"><span class="rbig">' + big + '</span> <button type="button" class="btn2" data-copy="' + esc(fromData ? fmt(E.div(rate, E.fromInt(br.factor)), 10).plain + ' ' + br.sym : fmt(E.div(bits, E.fromInt(bu.factor)), 10).plain + ' ' + bu.sym) + '" aria-label="Copy result">Copy</button></div>';
    h += '<p class="sub">' + esc(dataText(bits, bu.id)) + ' over ' + esc(fmt(days, 8).shown) + ' days (' + esc(fmt(secs, 12).shown) + ' s) = ' + esc(rateText(rate, 'Mbit/s')) + ' = ' + esc(rateText(rate, 'MB/s')) + ' on average.</p>';
    h += '<p class="note bwn"><b>Average bandwidth is not the capacity you need.</b> It spreads the month evenly, but real traffic arrives in bursts, so the busy-hour rate is higher. ' + (E.cmp(peak, ONE) > 0 ? 'Your peak multiplier of ' + esc(fmt(peak, 8).shown) + ' gives ' + esc(rateText(peakRate, 'Mbit/s')) + ' as the estimated busy-period rate.' : 'Enter a peak-to-average multiplier to estimate the busy-period rate.') + '</p></section>';
    var rows = [['Data in the period', dataText(bits, bu.id) + ' (' + dataText(bits, 'GiB') + ')'], ['Billing period', fmt(days, 8).shown + ' days = ' + fmt(secs, 12).shown + ' seconds'], ['Average data per day', dataText(E.div(bits, days))], ['Average data per hour', dataText(E.div(bits, E.mul(days, E.fromInt(24))))],
      ['Average bandwidth', rateText(rate, 'bit/s') + ' = ' + rateText(rate, 'kbit/s') + ' = ' + rateText(rate, 'Mbit/s') + ' = ' + rateText(rate, 'Gbit/s')], ['Average in bytes per second', rateText(rate, 'kB/s') + ' = ' + rateText(rate, 'MB/s') + ' = ' + rateText(rate, 'MiB/s')]];
    if (E.cmp(peak, ONE) > 0) rows.push(['Estimated peak bandwidth (average \u00d7 ' + fmt(peak, 8).shown + ')', rateText(peakRate, 'Mbit/s') + ' = ' + rateText(peakRate, 'MB/s')]);
    h += '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var ports = [['10', 'Mbit/s'], ['100', 'Mbit/s'], ['1', 'Gbit/s'], ['10', 'Gbit/s']].map(function (p) { return E.toBits(E.parseDecimal(p[0]).q, E.unit(p[1])); }), labels = ['10 Mbps', '100 Mbps', '1 Gbps', '10 Gbps'];
    if (port) { ports.push(port); labels.push('Your port (' + fmt(E.div(port, E.fromInt(bestRate(port).factor)), 8).shown + ' ' + bestRate(port).short + ')'); }
    var pc = function (a, b) { return fmt(E.mul(E.div(a, b), E.fromInt(100)), 4).shown + '%'; };
    h += '<h3>What a port can carry in this period</h3><div class="tw"><table class="ns-t"><thead><tr><th>Port speed</th><th>Most data at 100% use</th><th>Your average uses</th><th>Your peak needs</th></tr></thead><tbody>' + ports.map(function (pt, i) {
      var cap = E.dataForRate(pt, days), mine = port && i === ports.length - 1, over = E.cmp(peakRate, pt) > 0;
      return '<tr' + (mine ? ' class="cu"' : '') + '><td>' + esc(labels[i]) + '</td><td class="r">' + esc(dataText(cap)) + '</td><td class="r">' + esc(pc(rate, pt)) + '</td><td class="r">' + esc(pc(peakRate, pt)) + (over ? ' \u26a0' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="note">A port can never carry more than its rate \u00d7 time. \u26a0 marks a port the estimated peak would exceed. Nominal port speeds, decimal units. Some providers bill on a percentile of busy periods instead of the monthly total, which this calculator does not model.</p>';
    if (port) h += '<p class="note bwn">' + (E.cmp(peakRate, port) > 0 ? '<b>The estimated peak is above your port speed</b> (' + esc(pc(peakRate, port)) + ' of it), so a busy period would saturate the port.' : 'The estimated peak uses ' + esc(pc(peakRate, port)) + ' of your port speed.') + ' Average use is ' + esc(pc(rate, port)) + '.</p>';
    out.innerHTML = h;
    var q = function (x, s) { return esc(fmt(x, s || 20).shown); };
    steps.innerHTML = '<ol class="steps"><li>Period T = ' + q(days) + ' days \u00d7 24 \u00d7 3,600 = ' + q(secs) + ' s.</li>' + (fromData ?
      '<li>Data S = ' + esc(dataText(bits, el.datau.value)) + ' = ' + q(bits) + ' bit (1 byte = 8 bits).</li><li>Average bandwidth R = S \u00f7 T = ' + q(bits) + ' \u00f7 ' + q(secs) + ' = ' + q(rate, 12) + ' bit/s = ' + esc(rateText(rate, 'Mbit/s')) + '.</li>' :
      '<li>Average bandwidth R = ' + esc(rateText(rate, el.rateu.value)) + ' = ' + q(rate) + ' bit/s.</li><li>Data S = R \u00d7 T = ' + q(rate) + ' \u00d7 ' + q(secs) + ' = ' + q(bits) + ' bit = ' + esc(dataText(bits, bu.id)) + '.</li>') +
      (E.cmp(peak, ONE) > 0 ? '<li>Peak estimate = R \u00d7 ' + q(peak) + ' = ' + esc(rateText(peakRate, 'Mbit/s')) + '.</li>' : '') + '</ol><p class="note">Exact arithmetic. Rounding is for display only. The peak is only the multiplier you enter, not a forecast.</p>';
    var ok = function (b) { return b ? '\u2713' : '\u2717'; };
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(E.mul(rate, secs), bits)) + ' Average bandwidth \u00d7 period returns the data exactly.</li><li>' + ok(E.eq(E.averageRate(E.div(bits, ONE), days), rate)) + ' Converting back from the data to the rate gives the same exact rate.</li>' +
      '<li>' + ok(E.eq(E.div(E.mul(E.div(bits, E.fromInt(8)), E.fromInt(8)), secs), rate)) + ' Independent route through bytes (bytes \u00d7 8 \u00f7 seconds) gives the same rate.</li></ul>';
  }
  ids.forEach(function (k) { el[k].addEventListener('input', render); el[k].addEventListener('change', render); });
  function setAll(o) { ids.forEach(function (k) { el[k].value = o[k] !== undefined ? o[k] : DEF[k]; }); }
  $('bw-reset').addEventListener('click', function () { setAll({}); render(); });
  function copy(text, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1200); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); } }
  out.addEventListener('click', function (e) { var b = e.target.closest('button[data-copy]'); if (b) copy(b.dataset.copy, b); });
  $('bw-copyall').addEventListener('click', function (e) { var r = out.querySelector('.rbig'); if (r) copy(r.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) { var b = e.target.closest('.chipb[data-ex]'); if (!b) return; setAll(JSON.parse(b.dataset.ex)); render(); });
  setAll({}); render();
})();
