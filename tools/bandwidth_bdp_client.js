/* Elecmetric Bandwidth-Delay Product Calculator (Mode 09): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_bdp_page.js.
   BDP = bandwidth x round-trip time. An optional window gives the window/RTT ceiling on throughput. Loss and congestion control are not modelled.
   Exact arithmetic. Only engine output is written with innerHTML. Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['bw', 'bwu', 'rtt', 'rttu', 'win', 'winu', 'mss'], el = {}; ids.forEach(function (k) { el[k] = $('bw-' + k); }); if (!el.bw || !el.rtt) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify'), H = E.fromInt(100), ONE = E.fromInt(1), EIGHT = E.fromInt(8);
  var GROUPS = [['rate', 'base', 'bit/s and byte/s'], ['rate', 'si', 'SI rates (powers of 1000)'], ['rate', 'iec', 'IEC binary rates (powers of 1024)'], ['qty', 'base', 'Bits and bytes'], ['qty', 'si', 'SI (powers of 1000)'], ['qty', 'iec', 'IEC binary (powers of 1024)']];
  var RTTS = [['1', 'ms'], ['5', 'ms'], ['10', 'ms'], ['20', 'ms'], ['50', 'ms'], ['100', 'ms'], ['200', 'ms'], ['300', 'ms']];
  var BWS = [['10', 'Mbit/s'], ['100', 'Mbit/s'], ['1', 'Gbit/s'], ['10', 'Gbit/s'], ['100', 'Gbit/s']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(sel, cat, val) { sel.innerHTML = ''; GROUPS.forEach(function (g) { if (g[0] !== cat) return; var it = E.UNITS.filter(function (u) { return u.cat === cat && u.fam === g[1]; }); if (!it.length) return; var og = document.createElement('optgroup'); og.label = g[2]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : ''); og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  function fillTime(sel, val) { sel.innerHTML = ''; E.TIMEUNITS.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.id + ' \u2013 ' + u.name; sel.appendChild(o); }); sel.value = val; }
  fill(el.bwu, 'rate', 'Mbit/s'); fillTime(el.rttu, 'ms'); fill(el.winu, 'qty', 'KiB');
  var DEF = { bw: '100', bwu: 'Mbit/s', rtt: '50', rttu: 'ms', win: '', winu: 'KiB', mss: '' };
  var NAMES = { bw: 'Bandwidth', rtt: 'Round-trip time', win: 'Window size', mss: 'Segment payload size' };
  function fmt(q, s) { return E.formatQ(q, s || 10); }
  function rt(bps, id) { var u = E.unit(id || 'Mbit/s'); return fmt(E.div(bps, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function best(bps) { var b = E.unit('bit/s'); ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'].forEach(function (id) { if (E.cmp(bps, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function bt(bps) { return rt(bps, best(bps).id); }
  function bestIec(bits) { var b = E.unit('B'); ['KiB', 'MiB', 'GiB', 'TiB'].forEach(function (id) { if (E.cmp(bits, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function dt(bits, u) { u = u || E.bestByteUnit(bits); return fmt(E.div(bits, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function pct(f) { return fmt(E.mul(f, H), 6).shown + '%'; }
  function dur(q) { return E.formatDuration(q).text; }
  function fail(m, node) { if (node) node.classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function field(k, o, optional) { var v = el[k].value; if (v.trim() === '') return optional ? undefined : fail(NAMES[k] + ': enter a value.', el[k]); var p = E.parseBounded(v, NAMES[k], o); if (!p.ok) return fail(p.error.indexOf(NAMES[k]) === 0 ? p.error : NAMES[k] + ': ' + p.error, el[k]); return p.q; }

  function render() {
    ids.forEach(function (k) { el[k].classList.remove('bad'); });
    var b = field('bw', { min: 0, max: 1e18, minExcl: true }); if (!b) return; var rtv = field('rtt', { min: 0, max: 1e12, minExcl: true }); if (!rtv) return;
    var wv = field('win', { min: 0, max: 1e18, minExcl: true }, true); if (wv === null) return; var mv = field('mss', { min: 0, max: 1e9, minExcl: true }, true); if (mv === null) return;
    msg.textContent = '';
    var rate = E.toBits(b, E.unit(el.bwu.value)), rtt = E.toSeconds(rtv, el.rttu.value), B = E.bdp(rate, rtt), bytes = E.div(B, EIGHT), iu = bestIec(B), su = E.bestByteUnit(B);
    var h = '<section class="card res"><div class="big"><span class="rbig">Bandwidth-delay product: <b>' + esc(dt(B, su)) + '</b> <span class="tile">(' + esc(fmt(B, 15).shown) + ' bit)</span></span> <button type="button" class="btn2" data-copy="' + esc(fmt(bytes, 15).plain + ' B') + '" aria-label="Copy result in bytes">Copy bytes</button></div>';
    h += '<p class="sub">' + esc(rt(rate, 'Mbit/s')) + ' \u00d7 ' + esc(dur(rtt)) + ' = ' + esc(fmt(bytes, 15).shown) + ' bytes = ' + esc(dt(B, iu)) + '.</p>';
    h += '<p class="note bwn"><b>The BDP is the amount of data that must be in flight to keep the link full.</b> A sender must be allowed to have at least this much unacknowledged data outstanding, and the receiver must advertise a window at least this large, or the connection cannot use the whole link.</p>';
    var tooBig = E.cmp(bytes, E.fromInt(E.TCP_WINDOW_NO_SCALING.toString())) > 0;
    if (tooBig) h += '<p class="note bwn"><b>This is more than 65,535 bytes.</b> The TCP window field is 16 bits, so a window larger than 65,535 bytes needs the window scaling option (RFC 7323), which allows windows up to 1,073,725,440 bytes (65,535 \u00d7 2\u00b9\u2074).' + (E.cmp(bytes, E.fromInt(E.TCP_WINDOW_MAX_SCALED.toString())) > 0 ? ' This BDP is even above that largest scaled window, so one TCP connection cannot fill the link on its own.' : '') + '</p>';
    h += '</section>';
    var rows = [['Bandwidth', rt(rate, 'bit/s') + ' = ' + rt(rate, 'Mbit/s')], ['Round-trip time', dur(rtt) === fmt(rtt, 12).shown + ' s' ? dur(rtt) : dur(rtt) + ' (' + fmt(rtt, 12).shown + ' s)'], ['BDP in bits', fmt(B, 20).shown + ' bit'], ['BDP in bytes', fmt(bytes, 20).shown + ' B'], ['BDP, decimal', dt(B, E.unit('kB')) + ' = ' + dt(B, E.unit('MB'))], ['BDP, binary', dt(B, E.unit('KiB')) + ' = ' + dt(B, E.unit('MiB'))]];
    var seg = null; if (mv !== undefined) { seg = E.div(bytes, mv); rows.push(['Segment payload size', fmt(mv, 10).shown + ' B'], ['Segments in flight to fill the link', E.ceilQ(seg).toString() + ' (' + fmt(seg, 8).shown + ' exactly; rounded up)']); }
    var W = null, limited = false;
    if (wv !== undefined) { W = E.toBits(wv, E.unit(el.winu.value)); var wr = E.windowRate(W, rtt), cap = E.cmp(wr, rate) < 0 ? wr : rate; limited = E.cmp(wr, rate) < 0;
      rows.push(['Window size', dt(W) + ' (' + fmt(E.div(W, EIGHT), 15).shown + ' B)'], ['Highest rate the window allows (window \u00f7 RTT)', rt(wr, 'Mbit/s')], ['Achievable rate (smaller of window rate and bandwidth)', rt(cap, 'Mbit/s')], ['Share of the link that could be used', pct(E.div(cap, rate))], ['Limited by', limited ? 'the window (it is smaller than the BDP)' : 'the link bandwidth (the window is at least the BDP)']);
      if (limited) rows.push(['Window needed to fill the link', dt(B) + ' (' + fmt(bytes, 15).shown + ' B)']); }
    h += '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (W) h += '<p class="note">The window figure is an upper bound from the window size and the round-trip time only. Real TCP throughput also falls with packet loss and congestion control, which are not modelled here. See the Network Throughput calculator (Mode 05) to compare with a measured rate.</p>';
    h += '<h3>BDP at ' + esc(rt(rate, 'Mbit/s')) + ' for other round-trip times</h3><div class="tw"><table class="ns-t"><thead><tr><th>Round-trip time</th><th>BDP</th><th>In bytes</th></tr></thead><tbody>' + RTTS.map(function (r) { var q = E.bdp(rate, E.toSeconds(E.parseDecimal(r[0]).q, r[1])); return '<tr><td>' + esc(r[0] + ' ' + r[1]) + '</td><td class="r">' + esc(dt(q)) + '</td><td class="r">' + esc(fmt(E.div(q, EIGHT), 12).shown) + ' B</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<h3>BDP at ' + esc(dur(rtt)) + ' for other bandwidths</h3><div class="tw"><table class="ns-t"><thead><tr><th>Bandwidth</th><th>BDP</th><th>In bytes</th></tr></thead><tbody>' + BWS.map(function (r) { var u = E.unit(r[1]), q = E.bdp(E.toBits(E.parseDecimal(r[0]).q, u), rtt); return '<tr><td>' + esc(r[0] + ' ' + u.short) + '</td><td class="r">' + esc(dt(q)) + '</td><td class="r">' + esc(fmt(E.div(q, EIGHT), 12).shown) + ' B</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note">The round-trip times and bandwidths in these tables are illustrative values for comparison. Measure your own round-trip time, for example with ping.</p>';
    out.innerHTML = h;
    steps.innerHTML = '<ol class="steps"><li>Bandwidth R = ' + esc(fmt(b, 15).shown + ' ' + E.unit(el.bwu.value).sym) + ' = ' + esc(fmt(rate, 20).shown) + ' bit/s.</li><li>Round-trip time T = ' + esc(fmt(rtv, 15).shown + ' ' + el.rttu.value) + ' = ' + esc(fmt(rtt, 15).shown) + ' s.</li><li>BDP = R \u00d7 T = ' + esc(fmt(rate, 20).shown) + ' \u00d7 ' + esc(fmt(rtt, 15).shown) + ' = ' + esc(fmt(B, 20).shown) + ' bit.</li><li>In bytes = ' + esc(fmt(B, 20).shown) + ' \u00f7 8 = ' + esc(fmt(bytes, 20).shown) + ' B.</li>' + (seg ? '<li>Segments in flight = BDP \u00f7 segment size = ' + esc(fmt(bytes, 15).shown) + ' \u00f7 ' + esc(fmt(mv, 10).shown) + ' = ' + esc(fmt(seg, 10).shown) + ', rounded up to ' + esc(E.ceilQ(seg).toString()) + '.</li>' : '') + (W ? '<li>Window rate = window \u00f7 RTT = ' + esc(fmt(W, 20).shown) + ' \u00f7 ' + esc(fmt(rtt, 15).shown) + ' = ' + esc(rt(E.windowRate(W, rtt), 'Mbit/s')) + '.</li>' : '') + '</ol><p class="note">Exact arithmetic. Rounding is for display only.</p>';
    var ok = function (x) { return x ? '\u2713' : '\u2717'; };
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(E.div(B, rtt), rate)) + ' BDP \u00f7 RTT returns the bandwidth exactly.</li><li>' + ok(E.eq(E.div(B, rate), rtt)) + ' BDP \u00f7 bandwidth returns the round-trip time exactly.</li><li>' + ok(E.eq(E.mul(bytes, EIGHT), B)) + ' Bytes \u00d7 8 returns the BDP in bits exactly.</li></ul>';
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
