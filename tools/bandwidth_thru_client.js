/* Elecmetric Network Throughput Calculator (Mode 05): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_thru_page.js.
   Keeps three things apart: link capacity (nominal, the bottleneck of the path), measured throughput (all bits moved / time) and application goodput
   (useful payload bits / time). Exact arithmetic. Only engine output is written with innerHTML. Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['calc', 'data', 'datau', 'pay', 'payu', 'time', 'timeu', 'eff', 'need', 'needu'], el = {};
  ids.forEach(function (k) { el[k] = $('bw-' + k); }); var links = $('bw-links'); if (!el.calc || !links) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify'), MAXL = 8, ONE = E.fromInt(1), H = E.fromInt(100);
  var GROUPS = [['qty', 'base', 'Bits and bytes'], ['qty', 'si', 'SI (powers of 1000)'], ['qty', 'iec', 'IEC binary (powers of 1024)'], ['rate', 'base', 'bit/s and byte/s'], ['rate', 'si', 'SI rates (powers of 1000)'], ['rate', 'iec', 'IEC binary rates (powers of 1024)']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(sel, cat, val) { sel.innerHTML = ''; GROUPS.forEach(function (g) { if (g[0] !== cat) return; var it = E.UNITS.filter(function (u) { return u.cat === cat && u.fam === g[1]; }); if (!it.length) return; var og = document.createElement('optgroup'); og.label = g[2]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : '') + ' \u2013 ' + u.name; og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  function fillTime(sel, val) { sel.innerHTML = ''; E.TIMEUNITS.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.id + ' \u2013 ' + u.name; sel.appendChild(o); }); sel.value = val; }
  fill(el.datau, 'qty', 'GB'); fill(el.payu, 'qty', 'GB'); fill(el.needu, 'qty', 'GB'); fillTime(el.timeu, 's');
  var DEF = { calc: 'meas', data: '1', datau: 'GB', pay: '', payu: 'GB', time: '80', timeu: 's', eff: '90', need: '', needu: 'GB' };
  function addLink(v, u) {
    if (links.children.length >= MAXL) return; var row = document.createElement('div'); row.className = 'frow';
    var i = document.createElement('input'); i.type = 'text'; i.inputMode = 'decimal'; i.autocomplete = 'off'; i.spellcheck = false; i.className = 'ns-in lv'; i.value = v;
    var s = document.createElement('select'); s.className = 'ns-sel lu'; fill(s, 'rate', u);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'btn2 frm'; x.textContent = '\u00d7'; x.title = 'Remove this link'; x.setAttribute('aria-label', 'Remove this link');
    x.onclick = function () { if (links.children.length > 1) { row.remove(); renum(); render(); } };
    [i, s].forEach(function (e) { e.addEventListener('input', render); e.addEventListener('change', render); }); row.appendChild(i); row.appendChild(s); row.appendChild(x); links.appendChild(row); renum();
  }
  function renum() { var rows = [].slice.call(links.children), m = rows.length > 1; rows.forEach(function (r, k) { var n = m ? 'Link ' + (k + 1) : 'Link capacity'; r.querySelector('.lv').setAttribute('aria-label', n); r.querySelector('.lu').setAttribute('aria-label', n + ' unit'); r.querySelector('.frm').hidden = !m; }); $('bw-addlink').disabled = rows.length >= MAXL; }
  function setLinks(list) { links.innerHTML = ''; list.forEach(function (l) { addLink(l[0], l[1]); }); }
  function fmt(q, s) { return E.formatQ(q, s || 10); }
  function rateText(bps, id) { var u = E.unit(id); return fmt(E.div(bps, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function bestRate(bps) { var b = E.unit('bit/s'); ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'].forEach(function (id) { if (E.cmp(bps, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function dataText(bits, id) { var u = id ? E.unit(id) : E.bestByteUnit(bits); return fmt(E.div(bits, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function pct(q) { return fmt(E.mul(q, H), 6).shown + '%'; }
  function fail(m, node) { if (node) node.classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function field(k, name, o, optional) { var v = el[k].value; if (v.trim() === '') return optional ? undefined : fail(name + ': enter a value.', el[k]); var p = E.parseBounded(v, name, o); if (!p.ok) return fail(p.error.indexOf(name) === 0 ? p.error : name + ': ' + p.error, el[k]); return p.q; }
  function dur(q) { return E.formatDuration(q).text; }

  function render() {
    ids.forEach(function (k) { el[k].classList.remove('bad'); }); [].forEach.call(links.querySelectorAll('.lv'), function (n) { n.classList.remove('bad'); });
    var meas = el.calc.value === 'meas'; $('bw-measbox').hidden = !meas; $('bw-predbox').hidden = meas;
    // link capacities in series; blank rows ignored; bottleneck = smallest
    var caps = [], lv = links.querySelectorAll('.lv'), lu = links.querySelectorAll('.lu'), multi = lv.length > 1;
    for (var k = 0; k < lv.length; k++) { if (lv[k].value.trim() === '') continue; var nm = multi ? 'Link ' + (k + 1) + ' capacity' : 'Link capacity', p = E.parsePositive(lv[k].value, nm); if (!p.ok) return fail(p.error.indexOf(nm) === 0 ? p.error : nm + ': ' + p.error, lv[k]); caps.push({ i: k, bps: E.toBits(p.q, E.unit(lu[k].value)), q: p.q, u: E.unit(lu[k].value) }); }
    var cap = caps.length ? E.minQ(caps.map(function (c) { return c.bps; })) : null, bott = null; caps.forEach(function (c) { if (!bott && E.eq(c.bps, cap)) bott = c; });
    var h = '', warn = '', summary = [], bigTxt, copyTxt, stepsH, checks = [];
    if (meas) {
      var d = field('data', 'Data transferred', { min: 0, max: 1e18, minExcl: true }); if (!d) return;
      var tv = field('time', 'Duration', { min: 0, max: 1e12, minExcl: true }); if (!tv) return;
      var py = field('pay', 'Useful payload', { min: 0, max: 1e18 }, true); if (py === null) return;
      var bits = E.toBits(d, E.unit(el.datau.value)), secs = E.toSeconds(tv, el.timeu.value), T = E.throughput(bits, secs), pbits = null, G = null;
      if (py !== undefined) { pbits = E.toBits(py, E.unit(el.payu.value)); if (E.cmp(pbits, bits) > 0) return fail('The useful payload cannot be more than the total data moved. Payload is the part of the data the application wanted.', el.pay); G = E.throughput(pbits, secs); }
      msg.textContent = '';
      var bt = bestRate(T); bigTxt = '<span class="tile">Measured throughput: <b>' + esc(rateText(T, bt.id)) + '</b></span>' + (G ? ' <span class="tile">Goodput: <b>' + esc(rateText(G, bestRate(G).id)) + '</b></span>' : '');
      copyTxt = null;
      summary = [['Total data moved', dataText(bits) + ' (' + fmt(bits, 20).shown + ' bit)'], ['Duration', dur(secs) + ' (' + fmt(secs, 15).shown + ' s)'], ['Measured throughput', rateText(T, 'bit/s') + ' = ' + rateText(T, 'Mbit/s') + ' = ' + rateText(T, 'MB/s')]];
      if (G) summary.push(['Useful payload', dataText(pbits)], ['Application goodput', rateText(G, 'bit/s') + ' = ' + rateText(G, 'Mbit/s') + ' = ' + rateText(G, 'MB/s')], ['Overhead and retransmissions (share of data moved)', pct(E.div(E.sub(bits, pbits), bits))]);
      if (cap) { var u = E.div(T, cap); summary.push(['Link capacity' + (multi ? ' (bottleneck of ' + caps.length + ' links)' : ''), rateText(cap, 'Mbit/s')], ['Link utilization by measured throughput', pct(u)], ['Unused capacity', E.cmp(T, cap) <= 0 ? rateText(E.sub(cap, T), 'Mbit/s') : 'none']);
        if (G) summary.push(['Goodput as a share of capacity', pct(E.div(G, cap))]);
        if (E.cmp(T, cap) > 0) warn = '<p class="note bwn"><b>Measured throughput is above the link capacity.</b> That is not possible on a single uncompressed link. Check the units (Mbit/s is not MB/s), the duration and the capacity, or whether compression or a faster path was involved.</p>'; }
      stepsH = '<li>Data moved S = ' + esc(fmt(bits, 20).shown) + ' bit (1 byte = 8 bits). Duration t = ' + esc(fmt(secs, 15).shown) + ' s.</li><li>Throughput = S \u00f7 t = ' + esc(fmt(T, 15).shown) + ' bit/s = ' + esc(rateText(T, 'Mbit/s')) + '.</li>' + (G ? '<li>Goodput = payload \u00f7 t = ' + esc(fmt(pbits, 20).shown) + ' \u00f7 ' + esc(fmt(secs, 15).shown) + ' = ' + esc(fmt(G, 15).shown) + ' bit/s = ' + esc(rateText(G, 'Mbit/s')) + '.</li>' : '') + (cap ? '<li>Utilization = throughput \u00f7 capacity = ' + esc(fmt(T, 15).shown) + ' \u00f7 ' + esc(fmt(cap, 15).shown) + ' = ' + esc(pct(E.div(T, cap))) + '.</li>' : '');
      checks.push([E.eq(E.mul(T, secs), bits), 'Throughput \u00d7 duration returns the data moved exactly.']); if (G) checks.push([E.eq(E.mul(G, secs), pbits), 'Goodput \u00d7 duration returns the useful payload exactly.'], [E.cmp(G, T) <= 0, 'Goodput is never higher than measured throughput.']);
      checks.push([E.eq(E.div(E.mul(E.div(bits, E.fromInt(8)), E.fromInt(8)), secs), T), 'Independent route through bytes (bytes \u00d7 8 \u00f7 seconds) gives the same rate.']);
    } else {
      if (!cap) return fail('Link capacity: enter the capacity of at least one link.', lv[0]);
      var ef = E.parseEfficiency(el.eff.value.trim() === '' ? '' : el.eff.value); if (el.eff.value.trim() === '') return fail('Efficiency: enter a percentage.', el.eff); if (!ef.ok) return fail(ef.error.indexOf('Efficiency') === 0 ? ef.error : 'Efficiency: ' + ef.error, el.eff);
      var nd = field('need', 'Data to move', { min: 0, max: 1e18, minExcl: true }, true); if (nd === null) return;
      msg.textContent = '';
      var Gp = E.mul(cap, ef.frac), bg = bestRate(Gp); bigTxt = '<span class="tile">Expected goodput: <b>' + esc(rateText(Gp, bg.id)) + '</b></span> <span class="tile">of ' + esc(rateText(cap, bestRate(cap).id)) + ' capacity</span>';
      summary = [['Link capacity' + (multi ? ' (bottleneck of ' + caps.length + ' links)' : ''), rateText(cap, 'bit/s') + ' = ' + rateText(cap, 'Mbit/s')], ['Efficiency you assumed', fmt(ef.q, 8).shown + '%'], ['Expected goodput', rateText(Gp, 'bit/s') + ' = ' + rateText(Gp, 'Mbit/s') + ' = ' + rateText(Gp, 'MB/s')], ['Capacity lost to overhead and conditions', rateText(E.sub(cap, Gp), 'Mbit/s') + ' (' + pct(E.sub(ONE, ef.frac)) + ' of capacity)']];
      var nb = null; if (nd !== undefined) { nb = E.toBits(nd, E.unit(el.needu.value)); var t1 = E.div(nb, cap), t2 = E.div(nb, Gp); summary.push(['Data to move', dataText(nb)], ['Time at full link capacity (lower bound)', dur(t1)], ['Time at the expected goodput', dur(t2)]); checks.push([E.eq(E.mul(Gp, E.div(nb, Gp)), nb), 'Expected goodput \u00d7 time returns the data exactly.']); }
      stepsH = '<li>Bottleneck capacity C = ' + (multi ? 'the smallest of ' + caps.length + ' links = ' : '') + esc(fmt(cap, 15).shown) + ' bit/s.</li><li>Expected goodput = C \u00d7 efficiency = ' + esc(fmt(cap, 15).shown) + ' \u00d7 ' + esc(fmt(ef.frac, 12).shown) + ' = ' + esc(fmt(Gp, 15).shown) + ' bit/s = ' + esc(rateText(Gp, 'Mbit/s')) + '.</li>' + (nb ? '<li>Time = data \u00f7 goodput = ' + esc(fmt(nb, 20).shown) + ' \u00f7 ' + esc(fmt(Gp, 15).shown) + ' = ' + esc(dur(E.div(nb, Gp))) + '.</li>' : '');
      checks.push([E.eq(E.div(Gp, cap), ef.frac), 'Goodput \u00f7 capacity returns the efficiency exactly.']);
      warn = '<p class="note bwn"><b>The efficiency is your assumption, not a measurement.</b> It stands for everything between nominal capacity and useful data: headers, retransmissions, congestion and endpoint limits. Measure real transfers to replace it.</p>';
    }
    if (multi && bott) summary.push(['Bottleneck', 'Link ' + (bott.i + 1) + ' at ' + fmt(bott.q, 10).shown + ' ' + bott.u.sym]);
    h = '<section class="card res"><div class="big"><span class="rbig">' + bigTxt + '</span></div>' +
      '<p class="note bwn"><b>Link capacity, throughput and goodput are three different numbers.</b> Capacity is the nominal rate of the link. Throughput is all the bits actually moved divided by time, including headers and retransmissions. Goodput counts only the useful application data. Goodput \u2264 throughput \u2264 capacity.</p>' + warn + '</section>' +
      '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + summary.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '<p class="note">TCP throughput on a real path is also limited by window size and round-trip time. See the Bandwidth-Delay Product calculator (Mode 09). RFC 6349 describes a framework for TCP throughput testing.</p>';
    out.innerHTML = h;
    steps.innerHTML = '<ol class="steps">' + stepsH + '</ol><p class="note">Exact arithmetic. Rounding is for display only.</p>';
    ver.innerHTML = '<ul class="vlist">' + checks.map(function (c) { return '<li>' + (c[0] ? '\u2713' : '\u2717') + ' ' + esc(c[1]) + '</li>'; }).join('') + '</ul>';
  }
  ids.forEach(function (k) { el[k].addEventListener('input', render); el[k].addEventListener('change', render); });
  $('bw-addlink').addEventListener('click', function () { addLink('1', 'Gbit/s'); render(); });
  function setAll(o) { ids.forEach(function (k) { el[k].value = o[k] !== undefined ? o[k] : DEF[k]; }); setLinks(o.links || [['100', 'Mbit/s']]); }
  $('bw-reset').addEventListener('click', function () { setAll({}); render(); });
  function copy(text, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1200); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); } }
  $('bw-copyall').addEventListener('click', function (e) { var r = out.querySelector('.rbig'); if (r) copy(r.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) { var b = e.target.closest('.chipb[data-ex]'); if (!b) return; setAll(JSON.parse(b.dataset.ex)); render(); });
  setAll({}); render();
})();
