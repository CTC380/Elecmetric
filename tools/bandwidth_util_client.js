/* Elecmetric Bandwidth Utilization Calculator (Mode 06): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_util_page.js.
   Utilization = consumed bandwidth / link capacity, exact. Average and peak are separate; the target maximum utilization is only what the user enters.
   Only engine output is written with innerHTML (bar widths are clamped numbers). Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['cap', 'capu', 'basis', 'used', 'usedu', 'data', 'datau', 'time', 'timeu', 'peak', 'peaku', 'target'], el = {};
  ids.forEach(function (k) { el[k] = $('bw-' + k); }); if (!el.cap || !el.used) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify'), H = E.fromInt(100), ZERO = E.fromInt(0), ONE = E.fromInt(1);
  var GROUPS = [['qty', 'base', 'Bits and bytes'], ['qty', 'si', 'SI (powers of 1000)'], ['qty', 'iec', 'IEC binary (powers of 1024)'], ['rate', 'base', 'bit/s and byte/s'], ['rate', 'si', 'SI rates (powers of 1000)'], ['rate', 'iec', 'IEC binary rates (powers of 1024)']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(sel, cat, val) { sel.innerHTML = ''; GROUPS.forEach(function (g) { if (g[0] !== cat) return; var it = E.UNITS.filter(function (u) { return u.cat === cat && u.fam === g[1]; }); if (!it.length) return; var og = document.createElement('optgroup'); og.label = g[2]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : '') + ' \u2013 ' + u.name; og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  function fillTime(sel, val) { sel.innerHTML = ''; E.TIMEUNITS.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.id + ' \u2013 ' + u.name; sel.appendChild(o); }); sel.value = val; }
  fill(el.capu, 'rate', 'Mbit/s'); fill(el.usedu, 'rate', 'Mbit/s'); fill(el.peaku, 'rate', 'Mbit/s'); fill(el.datau, 'qty', 'GB'); fillTime(el.timeu, 's');
  var DEF = { cap: '100', capu: 'Mbit/s', basis: 'rate', used: '65', usedu: 'Mbit/s', data: '', datau: 'GB', time: '', timeu: 's', peak: '', peaku: 'Mbit/s', target: '' };
  var NAMES = { cap: 'Link capacity', used: 'Average consumed bandwidth', data: 'Data transferred', time: 'Period', peak: 'Peak consumed bandwidth', target: 'Target maximum utilization' };
  function fmt(q, s) { return E.formatQ(q, s || 10); }
  function rt(bps, id) { var u = E.unit(id || 'Mbit/s'); return fmt(E.div(bps, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function best(bps) { var b = E.unit('bit/s'); ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'].forEach(function (id) { if (E.cmp(bps, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function bt(bps) { return rt(bps, best(bps).id); }
  function pct(f) { return fmt(E.mul(f, H), 6).shown + '%'; }
  function fail(m, node) { if (node) node.classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function field(k, o, optional) { var v = el[k].value; if (v.trim() === '') return optional ? undefined : fail(NAMES[k] + ': enter a value.', el[k]); var p = E.parseBounded(v, NAMES[k], o); if (!p.ok) return fail(p.error.indexOf(NAMES[k]) === 0 ? p.error : NAMES[k] + ': ' + p.error, el[k]); return p.q; }
  function barPct(f) { var n = parseFloat(E.formatQ(E.mul(f, H), 8).plain); if (!isFinite(n)) n = 0; return Math.max(0, Math.min(100, n)); }

  function render() {
    ids.forEach(function (k) { el[k].classList.remove('bad'); });
    var fromRate = el.basis.value === 'rate'; $('bw-ratebox').hidden = !fromRate; $('bw-databox').hidden = fromRate;
    var c = field('cap', { min: 0, max: 1e18, minExcl: true }); if (!c) return; var cap = E.toBits(c, E.unit(el.capu.value)), used, usedNote = '';
    if (fromRate) { var u = field('used', { min: 0, max: 1e18 }); if (!u) return; used = E.toBits(u, E.unit(el.usedu.value)); }
    else { var d = field('data', { min: 0, max: 1e18 }); if (!d) return; var tv = field('time', { min: 0, max: 1e12, minExcl: true }); if (!tv) return; used = E.throughput(E.toBits(d, E.unit(el.datau.value)), E.toSeconds(tv, el.timeu.value)); usedNote = 'Average consumed bandwidth = data \u00f7 period = ' + rt(used, 'Mbit/s') + '.'; }
    var pk = field('peak', { min: 0, max: 1e18 }, true); if (pk === null) return; var peak = pk === undefined ? null : E.toBits(pk, E.unit(el.peaku.value));
    if (peak && E.cmp(peak, used) < 0) return fail('The peak consumed bandwidth cannot be below the average. Enter the highest rate you observed.', el.peak);
    var tg = field('target', { min: 0, max: 100, minExcl: true }, true); if (tg === null) return; var target = tg === undefined ? null : E.div(tg, H);
    msg.textContent = '';
    var U = E.utilization(used, cap), remain = E.cmp(used, cap) <= 0 ? E.sub(cap, used) : ZERO, over = E.cmp(used, cap) > 0, PU = peak ? E.utilization(peak, cap) : null, gf = E.growthFactor(cap, used);
    var big = '<span class="tile">Link utilization: <b>' + esc(pct(U)) + '</b></span> <span class="tile">Remaining: <b>' + esc(bt(remain)) + '</b></span>' + (PU ? ' <span class="tile">Peak utilization: <b>' + esc(pct(PU)) + '</b></span>' : '');
    var h = '<section class="card res"><div class="big"><span class="rbig">' + big + '</span></div>';
    var tick = function (f, cls, label) { return f === null ? '' : '<span class="mk ' + cls + '" style="left:' + barPct(f) + '%" title="' + esc(label) + '"></span>'; };
    h += '<div class="ubar" role="img" aria-label="' + esc('Average utilization ' + pct(U) + (PU ? ', peak ' + pct(PU) : '') + (target ? ', target ' + pct(target) : '')) + '"><span class="fill' + (over ? ' over' : '') + '" style="width:' + barPct(U) + '%"></span>' + tick(PU, 'pk', 'Peak ' + (PU ? pct(PU) : '')) + tick(target, 'tg', 'Target ' + (target ? pct(target) : '')) + '</div>';
    h += '<p class="note">Bar: average utilization' + (PU ? ', peak marker' : '') + (target ? ', target marker' : '') + '. The bar is capped at 100% of the link.</p>';
    if (over) h += '<p class="note bwn"><b>Consumed bandwidth is above the link capacity.</b> A link cannot carry more than its capacity, so either traffic is being queued or dropped, or the figures or units are wrong (Mbit/s is not MB/s).</p>';
    h += '<p class="note bwn"><b>Utilization is a ratio of rates over the same period.</b> A long average hides short bursts that fill the link. Enter a peak value to see the busiest case. For a full-duplex link, check each direction separately against its own capacity.</p></section>';
    var rows = [['Link capacity', rt(cap, 'bit/s') + ' = ' + rt(cap, 'Mbit/s')], ['Average consumed bandwidth', rt(used, 'bit/s') + ' = ' + rt(used, 'Mbit/s') + ' = ' + rt(used, 'MB/s')], ['Average utilization', pct(U)], ['Remaining capacity (average)', bt(remain) + ' (' + (over ? '0%' : pct(E.sub(ONE, U))) + ' of the link)'],
      ['Traffic can grow by (average, before 100%)', gf ? '\u00d7 ' + fmt(gf, 6).shown + (E.cmp(gf, ONE) < 0 ? ' (already over capacity)' : '') : 'no limit while nothing is consumed']];
    if (peak) rows.push(['Peak consumed bandwidth', rt(peak, 'Mbit/s')], ['Peak utilization', pct(PU)], ['Remaining capacity at peak', E.cmp(peak, cap) <= 0 ? bt(E.sub(cap, peak)) + ' (' + pct(E.sub(ONE, PU)) + ' of the link)' : '0']);
    if (target) { var tcap = E.mul(cap, target); rows.push(['Target maximum utilization (your limit)', pct(target) + ' = ' + bt(tcap)], ['Room before the target (average)', E.cmp(used, tcap) <= 0 ? bt(E.sub(tcap, used)) : 'target exceeded by ' + bt(E.sub(used, tcap))], ['Traffic can grow by (average, before the target)', gf ? '\u00d7 ' + fmt(E.div(tcap, used), 6).shown : 'no limit while nothing is consumed']);
      if (peak) rows.push(['Peak against the target', E.cmp(peak, tcap) <= 0 ? 'within the target' : 'above the target by ' + bt(E.sub(peak, tcap))]); }
    h += '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note">The target is a limit you choose for planning. No threshold is assumed here.</p>';
    out.innerHTML = h;
    steps.innerHTML = '<ol class="steps"><li>Link capacity C = ' + esc(fmt(cap, 20).shown) + ' bit/s.</li><li>Consumed bandwidth B = ' + esc(fmt(used, 20).shown) + ' bit/s. ' + esc(usedNote) + '</li><li>Utilization = B \u00f7 C \u00d7 100 = ' + esc(fmt(used, 20).shown) + ' \u00f7 ' + esc(fmt(cap, 20).shown) + ' \u00d7 100 = ' + esc(pct(U)) + '.</li><li>Remaining = C \u2212 B = ' + esc(bt(remain)) + '.</li>' + (PU ? '<li>Peak utilization = peak \u00f7 C \u00d7 100 = ' + esc(pct(PU)) + '.</li>' : '') + (target ? '<li>Room before target = C \u00d7 ' + esc(pct(target)) + ' \u2212 B.</li>' : '') + '</ol><p class="note">Exact arithmetic. Rounding is for display only.</p>';
    var ok = function (b) { return b ? '\u2713' : '\u2717'; };
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(E.mul(U, cap), used)) + ' Utilization \u00d7 capacity returns the consumed bandwidth exactly.</li>' + (over ? '' : '<li>' + ok(E.eq(E.addQ(remain, used), cap)) + ' Remaining + consumed = capacity.</li>') + '<li>' + ok(E.eq(E.div(E.div(used, E.fromInt(8)), E.div(cap, E.fromInt(8))), U)) + ' Independent route in bytes per second gives the same utilization.</li></ul>';
  }
  ids.forEach(function (k) { el[k].addEventListener('input', render); el[k].addEventListener('change', render); });
  function setAll(o) { ids.forEach(function (k) { el[k].value = o[k] !== undefined ? o[k] : DEF[k]; }); }
  $('bw-reset').addEventListener('click', function () { setAll({}); render(); });
  function copy(text, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1200); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); } }
  $('bw-copyall').addEventListener('click', function (e) { var r = out.querySelector('.rbig'); if (r) copy(r.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) { var b = e.target.closest('.chipb[data-ex]'); if (!b) return; setAll(JSON.parse(b.dataset.ex)); render(); });
  setAll({}); render();
})();
