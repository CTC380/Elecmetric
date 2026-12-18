/* Elecmetric Video Streaming Bandwidth Calculator (Mode 07): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_video_page.js.
   Aggregate = sum of (streams x (video + audio bitrate)); required capacity = aggregate x (1 + protocol overhead) x (1 + safety margin).
   Bitrates are always the user's or the manufacturer's: nothing is assumed from a resolution name. Exact arithmetic. User labels are escaped. Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['uc', 'over', 'marg', 'link', 'linku', 'rh', 'rd'], el = {}; ids.forEach(function (k) { el[k] = $('bw-' + k); }); var box = $('bw-groups'); if (!el.uc || !box) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify'), H = E.fromInt(100), ONE = E.fromInt(1), MAXG = 10;
  var GROUPS = [['rate', 'base', 'bit/s and byte/s'], ['rate', 'si', 'SI rates (powers of 1000)'], ['rate', 'iec', 'IEC binary rates (powers of 1024)']];
  var UC = { stream: { c: 'Concurrent viewers', n: 'Each viewer receives one stream, so the count is the number of viewers watching at the same moment. Adaptive players change bitrate with conditions, so use the bitrate the players actually select.' },
    conf: { c: 'Streams on this link', n: 'Enter the number of streams crossing the link in the direction you are sizing. Upstream and downstream are different directions with different counts. How many streams a participant receives depends on the conferencing system, which is not modelled here.' },
    live: { c: 'Concurrent viewers', n: 'A live broadcast needs the contribution link (the one stream you send out) and the distribution to viewers sized separately. Calculate each with its own bitrate.' },
    cctv: { c: 'Cameras', n: 'Use each camera\u2019s configured bitrate. It depends on codec, resolution, frame rate, scene activity and whether the stream is constant or variable bitrate. Many cameras send no audio, so the audio bitrate can be zero.' },
    vod: { c: 'Concurrent viewers', n: 'On-demand viewers start and stop at different times, so enter the number you expect to be watching at the same moment, not the number of subscribers.' } };
  var PORTS = [[10, 'Mbit/s'], [100, 'Mbit/s'], [1, 'Gbit/s'], [2.5, 'Gbit/s'], [5, 'Gbit/s'], [10, 'Gbit/s'], [25, 'Gbit/s'], [40, 'Gbit/s'], [100, 'Gbit/s']].map(function (p) { return E.toBits(E.parseDecimal(String(p[0])).q, E.unit(p[1])); });
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(sel, val) { sel.innerHTML = ''; GROUPS.forEach(function (g) { var it = E.UNITS.filter(function (u) { return u.cat === 'rate' && u.fam === g[1]; }); var og = document.createElement('optgroup'); og.label = g[2]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : ''); og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  fill(el.linku, 'Gbit/s');
  function inp(cls, val, ph, mode) { var i = document.createElement('input'); i.type = 'text'; i.className = 'ns-in ' + cls; i.value = val; i.autocomplete = 'off'; i.spellcheck = false; if (mode) i.inputMode = mode; if (ph) i.placeholder = ph; i.addEventListener('input', render); return i; }
  function addGroup(g) {
    if (box.children.length >= MAXG) return; var row = document.createElement('div'); row.className = 'grow';
    var u = document.createElement('select'); u.className = 'ns-sel gu'; fill(u, g.u || 'Mbit/s'); u.addEventListener('change', render);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'btn2 frm'; x.textContent = '\u00d7'; x.title = 'Remove this group'; x.onclick = function () { if (box.children.length > 1) { row.remove(); renum(); render(); } };
    [inp('gl', g.l || '', 'e.g. 1080p camera'), inp('gn', g.n, '', 'numeric'), inp('gv', g.v, '', 'decimal'), inp('ga', g.a === undefined ? '0' : g.a, '', 'decimal'), u, x].forEach(function (n) { row.appendChild(n); }); box.appendChild(row); renum();
  }
  function renum() { var rows = [].slice.call(box.children), m = rows.length > 1; rows.forEach(function (r, k) { var p = m ? 'Group ' + (k + 1) + ' ' : ''; r.querySelector('.gl').setAttribute('aria-label', p + 'label (optional)'); r.querySelector('.gn').setAttribute('aria-label', p + 'number of streams'); r.querySelector('.gv').setAttribute('aria-label', p + 'video bitrate'); r.querySelector('.ga').setAttribute('aria-label', p + 'audio bitrate'); r.querySelector('.gu').setAttribute('aria-label', p + 'bitrate unit'); r.querySelector('.frm').hidden = !m; }); $('bw-addgroup').disabled = rows.length >= MAXG; }
  function setGroups(list) { box.innerHTML = ''; list.forEach(addGroup); }
  var DEF = { uc: 'stream', over: '0', marg: '0', link: '', linku: 'Gbit/s', rh: '', rd: '' };
  function fmt(q, s) { return E.formatQ(q, s || 10); }
  function rt(bps, id) { var u = E.unit(id || 'Mbit/s'); return fmt(E.div(bps, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function best(bps) { var b = E.unit('bit/s'); ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'].forEach(function (id) { if (E.cmp(bps, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function bt(bps) { return rt(bps, best(bps).id); }
  function dtx(bits) { var u = E.bestByteUnit(bits); return fmt(E.div(bits, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function pct(f) { return fmt(E.mul(f, H), 6).shown + '%'; }
  function fail(m, node) { if (node) node.classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function opt(k, name, o) { var v = el[k].value; if (v.trim() === '') return undefined; var p = E.parseBounded(v, name, o); if (!p.ok) return fail(p.error.indexOf(name) === 0 ? p.error : name + ': ' + p.error, el[k]); return p.q; }

  function render() {
    ids.forEach(function (k) { el[k].classList.remove('bad'); }); [].forEach.call(box.querySelectorAll('input'), function (n) { n.classList.remove('bad'); });
    var uc = UC[el.uc.value]; $('bw-cnt-h').textContent = uc.c; $('bw-ucnote').textContent = uc.n;
    var groups = [], rows = [].slice.call(box.children), multi = rows.length > 1;
    for (var k = 0; k < rows.length; k++) {
      var r = rows[k], pre = multi ? 'Group ' + (k + 1) + ': ' : '', nI = r.querySelector('.gn'), vI = r.querySelector('.gv'), aI = r.querySelector('.ga'), un = E.unit(r.querySelector('.gu').value);
      var n = E.parseCount(nI.value, uc.c, 1000000); if (!n.ok) return fail(pre + (nI.value.trim() === '' ? uc.c + ': enter a number.' : n.error), nI);
      var v = E.parseBounded(vI.value, 'Video bitrate', { min: 0, max: 1e15, minExcl: true }); if (!v.ok) return fail(pre + (vI.value.trim() === '' ? 'Video bitrate: enter a value.' : v.error), vI);
      var a = aI.value.trim() === '' ? { ok: true, q: E.fromInt(0) } : E.parseBounded(aI.value, 'Audio bitrate', { min: 0, max: 1e15 }); if (!a.ok) return fail(pre + a.error, aI);
      groups.push({ n: Number(n.q.n), nq: n.q, label: r.querySelector('.gl').value.trim().slice(0, 60), videoBps: E.toBits(v.q, un), audioBps: E.toBits(a.q, un), vq: v.q, aq: a.q, u: un });
    }
    var ov = opt('over', 'Protocol overhead allowance', { min: 0, max: 1000 }); if (ov === null) return; var mg = opt('marg', 'Safety margin', { min: 0, max: 1000 }); if (mg === null) return;
    var lk = opt('link', 'Link capacity', { min: 0, max: 1e15, minExcl: true }); if (lk === null) return; var rh = opt('rh', 'Recording hours per day', { min: 0, max: 24, minExcl: true }); if (rh === null) return; var rd = opt('rd', 'Retention days', { min: 0, max: 36500, minExcl: true }); if (rd === null) return;
    msg.textContent = '';
    var over = E.div(ov === undefined ? E.fromInt(0) : ov, H), marg = E.div(mg === undefined ? E.fromInt(0) : mg, H), link = lk === undefined ? null : E.toBits(lk, E.unit(el.linku.value));
    var B = E.streamBudget(groups, over, marg), ZERO = E.isZero(B.streams);
    var h = '<section class="card res"><div class="big"><span class="rbig"><span class="tile">Aggregate stream bitrate: <b>' + esc(bt(B.payload)) + '</b></span> <span class="tile">Required capacity: <b>' + esc(bt(B.required)) + '</b></span></span></div>';
    h += '<p class="sub">' + esc(fmt(B.streams, 12).shown) + ' stream' + (E.eq(B.streams, ONE) ? '' : 's') + (over.n || marg.n ? ', with ' + esc(pct(over)) + ' protocol overhead and a ' + esc(pct(marg)) + ' safety margin on top.' : ', before any protocol overhead or safety margin.') + '</p>';
    h += '<p class="note bwn"><b>Bitrates here are yours, not defaults.</b> A resolution such as 1080p or 4K does not have one fixed bitrate: it depends on the codec, frame rate, content and encoder settings. Use the bitrate you configured or the manufacturer or service publishes. The overhead and margin are your own allowances, not standards.</p>';
    h += '<p class="note bwn">' + esc(uc.n) + '</p></section>';
    h += '<h3>Stream groups</h3><div class="tw"><table class="ns-t"><thead><tr><th>Group</th><th>Streams</th><th>Bitrate per stream</th><th>Group total</th><th>Data per stream per hour</th></tr></thead><tbody>' + groups.map(function (g, i) { var p = B.per[i];
      return '<tr><td>' + esc(g.label || 'Group ' + (i + 1)) + '</td><td class="r">' + esc(fmt(g.nq, 12).shown) + '</td><td class="r">' + esc(bt(p.each)) + (E.isZero(g.audioBps) ? '' : ' <small>(video ' + esc(bt(g.videoBps)) + ' + audio ' + esc(bt(g.audioBps)) + ')</small>') + '</td><td class="r">' + esc(bt(p.total)) + '</td><td class="r">' + esc(dtx(E.mul(p.each, E.fromInt(3600)))) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var sm = [['Total streams', fmt(B.streams, 12).shown], ['Aggregate stream bitrate', rt(B.payload, 'Mbit/s') + ' = ' + rt(B.payload, 'MB/s')], ['Added for protocol overhead (' + pct(over) + ')', bt(E.sub(B.withOverhead, B.payload))], ['Added for safety margin (' + pct(marg) + ')', bt(E.sub(B.required, B.withOverhead))],
      ['Required capacity', rt(B.required, 'Mbit/s') + ' = ' + rt(B.required, 'Gbit/s') + ' = ' + rt(B.required, 'MB/s')]];
    if (!ZERO) { var ps = E.smallestAtLeast(B.required, PORTS); sm.push(['Average required per stream', bt(E.div(B.required, B.streams))], ['Smallest common port speed at or above this', ps ? bt(ps) : 'above 100 Gbit/s']); }
    if (link) { var u = E.div(B.required, link); sm.push(['Link capacity', bt(link)], ['Required capacity as a share of the link', pct(u)], [E.cmp(B.required, link) <= 0 ? 'Spare capacity' : 'Shortfall', bt(E.cmp(B.required, link) <= 0 ? E.sub(link, B.required) : E.sub(B.required, link))]);
      if (!ZERO) { var avg = E.div(B.required, B.streams), fit = E.div(link, avg); sm.push(['Streams of the average size that fit in the link', (fit.n / fit.d).toString()]); } }
    var payloadBitsPerDay = null;
    if (rh) { payloadBitsPerDay = E.mul(B.payload, E.mul(rh, E.fromInt(3600))); sm.push(['Recorded data per day (' + fmt(rh, 6).shown + ' h, stream bitrate only)', dtx(payloadBitsPerDay)]); if (rd) sm.push(['Recorded data over ' + fmt(rd, 8).shown + ' days', dtx(E.mul(payloadBitsPerDay, rd))]); }
    h += '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + sm.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note">Common port speeds are nominal Ethernet rates, shown for orientation. Other traffic on the link is not included. Recording estimates use the stream bitrate only and exclude container, index and file-system overhead.</p>';
    out.innerHTML = h;
    steps.innerHTML = '<ol class="steps">' + groups.map(function (g, i) { return '<li>' + esc(g.label || 'Group ' + (i + 1)) + ': ' + esc(fmt(g.nq, 12).shown) + ' \u00d7 (' + esc(fmt(g.vq, 12).shown + ' + ' + fmt(g.aq, 12).shown + ' ' + g.u.sym) + ') = ' + esc(bt(B.per[i].total)) + '.</li>'; }).join('') +
      '<li>Aggregate = sum of the groups = ' + esc(fmt(B.payload, 20).shown) + ' bit/s = ' + esc(bt(B.payload)) + '.</li><li>With overhead = aggregate \u00d7 (1 + ' + esc(pct(over)) + ') = ' + esc(bt(B.withOverhead)) + '.</li><li>Required capacity = \u00d7 (1 + ' + esc(pct(marg)) + ') = ' + esc(bt(B.required)) + '.</li></ol><p class="note">Exact arithmetic. Rounding is for display only.</p>';
    var ok = function (b) { return b ? '\u2713' : '\u2717'; }, sumG = groups.reduce(function (a, g, i) { return E.addQ(a, B.per[i].total); }, E.fromInt(0));
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(sumG, B.payload)) + ' The group totals add up to the aggregate exactly.</li><li>' + ok(E.eq(B.required, E.mul(E.mul(B.payload, E.addQ(ONE, over)), E.addQ(ONE, marg)))) + ' Required capacity = aggregate \u00d7 (1 + overhead) \u00d7 (1 + margin), recalculated independently.</li><li>' + ok(E.cmp(B.required, B.payload) >= 0) + ' Required capacity is never below the aggregate stream bitrate.</li></ul>';
  }
  ids.forEach(function (k) { el[k].addEventListener('input', render); el[k].addEventListener('change', render); });
  $('bw-addgroup').addEventListener('click', function () { addGroup({ n: '1', v: '5' }); render(); });
  function setAll(o) { ids.forEach(function (k) { el[k].value = o[k] !== undefined ? o[k] : DEF[k]; }); setGroups(o.groups || [{ n: '20', v: '5', a: '0', u: 'Mbit/s' }]); }
  $('bw-reset').addEventListener('click', function () { setAll({}); render(); });
  function copy(text, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1200); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); } }
  $('bw-copyall').addEventListener('click', function (e) { var r = out.querySelector('.rbig'); if (r) copy(r.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) { var b = e.target.closest('.chipb[data-ex]'); if (!b) return; setAll(JSON.parse(b.dataset.ex)); render(); });
  setAll({}); render();
})();
