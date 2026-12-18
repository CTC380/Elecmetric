/* Elecmetric Network Capacity Planner (Mode 08): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_plan_page.js.
   Traffic sources of three kinds: users or devices (share active at once), polled or event messages (industrial/SCADA), constant flows (CCTV, multicast, server links).
   peak = sum(source average x its peak-to-average ratio); required = peak x (1 + overhead) x (1 + spare). Exact arithmetic. User labels are escaped. Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['over', 'spare', 'link', 'linku'], el = {}; ids.forEach(function (k) { el[k] = $('bw-' + k); }); var box = $('bw-src'); if (!el.over || !box) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify'), H = E.fromInt(100), ONE = E.fromInt(1), ZERO = E.fromInt(0), MAXS = 8;
  var KINDS = { user: 'Users or devices (share active at once)', poll: 'Polled or event messages (industrial, SCADA)', flow: 'Constant flows (CCTV, multicast, server links)' };
  var NOUN = { user: 'Users or devices', poll: 'Devices polled', flow: 'Flows' };
  var GROUPS = [['base', 'bit/s and byte/s'], ['si', 'SI rates (powers of 1000)'], ['iec', 'IEC binary rates (powers of 1024)']];
  var PORTS = [[10, 'Mbit/s'], [100, 'Mbit/s'], [1, 'Gbit/s'], [2.5, 'Gbit/s'], [5, 'Gbit/s'], [10, 'Gbit/s'], [25, 'Gbit/s'], [40, 'Gbit/s'], [100, 'Gbit/s']].map(function (p) { return E.toBits(E.parseDecimal(String(p[0])).q, E.unit(p[1])); });
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fillRate(sel, val) { sel.innerHTML = ''; GROUPS.forEach(function (g) { var it = E.UNITS.filter(function (u) { return u.cat === 'rate' && u.fam === g[0]; }), og = document.createElement('optgroup'); og.label = g[1]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + (u.short && u.short !== u.sym ? ' (' + u.short + ')' : ''); og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  function fillTime(sel, val) { sel.innerHTML = ''; E.TIMEUNITS.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.id; sel.appendChild(o); }); sel.value = val; }
  fillRate(el.linku, 'Gbit/s');
  function fld(cls, label, val, kinds, extra) { var d = document.createElement('div'); d.className = 'sf ' + cls + 'w'; d.dataset.kinds = kinds; var l = document.createElement('label'); l.className = 'ns-l'; l.textContent = label; var i = document.createElement('input'); i.type = 'text'; i.className = 'ns-in ' + cls; i.value = val; i.autocomplete = 'off'; i.spellcheck = false; i.inputMode = 'decimal'; i.addEventListener('input', render); d.appendChild(l); d.appendChild(i); if (extra) { var w = document.createElement('div'); w.className = 'pair'; w.appendChild(i); w.appendChild(extra); extra.addEventListener('change', render); d.appendChild(w); } return d; }
  function addSource(o) {
    if (box.children.length >= MAXS) return; var s = document.createElement('div'); s.className = 'src'; s.dataset.k = o.k || 'user';
    var top = document.createElement('div'); top.className = 'srow1';
    var lab = document.createElement('input'); lab.type = 'text'; lab.className = 'ns-in sl'; lab.value = o.l || ''; lab.placeholder = 'Label (optional)'; lab.addEventListener('input', render);
    var ks = document.createElement('select'); ks.className = 'ns-sel sk'; Object.keys(KINDS).forEach(function (k) { var op = document.createElement('option'); op.value = k; op.textContent = KINDS[k]; ks.appendChild(op); }); ks.value = s.dataset.k;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'btn2 frm'; x.textContent = '\u00d7'; x.title = 'Remove this source'; x.onclick = function () { if (box.children.length > 1) { s.remove(); renum(); render(); } };
    top.appendChild(lab); top.appendChild(ks); top.appendChild(x); s.appendChild(top);
    var g = document.createElement('div'); g.className = 'sgrid';
    var ru = document.createElement('select'); ru.className = 'ns-sel ru'; fillRate(ru, o.u || 'Mbit/s'); var cu = document.createElement('select'); cu.className = 'ns-sel cu'; fillTime(cu, o.cu || 's');
    g.appendChild(fld('n', 'Count', o.n || '1', 'user poll flow')); g.appendChild(fld('act', 'Active at the same time (%)', o.act === undefined ? '100' : o.act, 'user'));
    g.appendChild(fld('rate', 'Rate', o.rate || '1', 'user flow', ru));
    g.appendChild(fld('msgs', 'Messages per device per cycle', o.msgs || '1', 'poll')); g.appendChild(fld('size', 'Message size on the wire (bytes)', o.size || '100', 'poll')); g.appendChild(fld('cyc', 'Cycle period', o.cyc || '1', 'poll', cu));
    g.appendChild(fld('ev', 'Event messages per device per hour (optional)', o.ev || '', 'poll')); g.appendChild(fld('evs', 'Event message size (bytes)', o.evs || '', 'poll'));
    g.appendChild(fld('pk', 'Peak-to-average ratio', o.pk || '1', 'user poll flow'));
    s.appendChild(g); ks.addEventListener('change', function () { s.dataset.k = ks.value; render(); }); box.appendChild(s); renum();
  }
  function renum() { var rows = [].slice.call(box.children), m = rows.length > 1; rows.forEach(function (s, k) { var p = 'Source ' + (k + 1) + ' '; s.querySelector('.sl').setAttribute('aria-label', p + 'label'); s.querySelector('.sk').setAttribute('aria-label', p + 'type'); s.querySelector('.frm').hidden = !m;
      [].forEach.call(s.querySelectorAll('.sf'), function (f) { var i = f.querySelector('input'); f.querySelector('label').setAttribute('for', ''); i.setAttribute('aria-label', p + f.querySelector('label').textContent); }); s.querySelector('.ru').setAttribute('aria-label', p + 'rate unit'); s.querySelector('.cu').setAttribute('aria-label', p + 'cycle unit'); }); $('bw-addsrc').disabled = rows.length >= MAXS; }
  function showKinds() { [].forEach.call(box.children, function (s) { var k = s.dataset.k; [].forEach.call(s.querySelectorAll('.sf'), function (f) { f.hidden = f.dataset.kinds.split(' ').indexOf(k) < 0; });
      s.querySelector('.nw label').textContent = NOUN[k]; s.querySelector('.ratew label').textContent = k === 'flow' ? 'Bitrate per flow' : 'Average rate per active user or device'; }); }
  function setSources(list) { box.innerHTML = ''; list.forEach(addSource); }
  var DEF = { over: '0', spare: '0', link: '', linku: 'Gbit/s' };
  function fmt(q, s) { return E.formatQ(q, s || 10); }
  function rt(bps, id) { var u = E.unit(id || 'Mbit/s'); return fmt(E.div(bps, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function best(bps) { var b = E.unit('bit/s'); ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s', 'Tbit/s'].forEach(function (id) { if (E.cmp(bps, E.fromInt(E.unit(id).factor)) >= 0) b = E.unit(id); }); return b; }
  function bt(bps) { return rt(bps, best(bps).id); }
  function pct(f) { return fmt(E.mul(f, H), 6).shown + '%'; }
  function fail(m, node) { if (node) node.classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function glob(k, name, o) { var v = el[k].value; if (v.trim() === '') return undefined; var p = E.parseBounded(v, name, o); if (!p.ok) return fail(p.error.indexOf(name) === 0 ? p.error : name + ': ' + p.error, el[k]); return p.q; }

  function render() {
    showKinds(); ids.forEach(function (k) { el[k].classList.remove('bad'); }); [].forEach.call(box.querySelectorAll('input'), function (n) { n.classList.remove('bad'); });
    var src = [], rows = [].slice.call(box.children);
    for (var i = 0; i < rows.length; i++) {
      var s = rows[i], k = s.dataset.k, pre = 'Source ' + (i + 1) + ': ', q = function (c) { return s.querySelector('.' + c); }, fl = function (c, name, o) { var n = q(c); if (n.value.trim() === '') { return fail(pre + name + ': enter a value.', n); } var p = E.parseBounded(n.value, name, o); if (!p.ok) return fail(pre + (p.error.indexOf(name) === 0 ? p.error : name + ': ' + p.error), n); return p.q; };
      var n = q('n'), cnt = E.parseCount(n.value, NOUN[k], 10000000); if (!cnt.ok) return fail(pre + (n.value.trim() === '' ? NOUN[k] + ': enter a number.' : cnt.error), n);
      var pk = fl('pk', 'Peak-to-average ratio', { min: 1, max: 1000 }); if (!pk) return; var o = { n: Number(cnt.q.n) }, extra;
      if (k === 'user') { var act = fl('act', 'Active share', { min: 0, max: 100 }); if (!act) return; var r = fl('rate', 'Rate', { min: 0, max: 1e15, minExcl: true }); if (!r) return; o.act = E.div(act, H); o.rate = E.toBits(r, E.unit(q('ru').value)); extra = pct(o.act) + ' active'; }
      else if (k === 'flow') { var r2 = fl('rate', 'Bitrate per flow', { min: 0, max: 1e15, minExcl: true }); if (!r2) return; o.rate = E.toBits(r2, E.unit(q('ru').value)); extra = ''; }
      else { var ms = fl('msgs', 'Messages per cycle', { min: 0, max: 1e6 }); if (!ms) return; var sz = fl('size', 'Message size', { min: 0, max: 1e9, minExcl: true }); if (!sz) return; var cy = fl('cyc', 'Cycle period', { min: 0, max: 1e12, minExcl: true }); if (!cy) return;
        o.msgs = ms; o.sizeBytes = sz; o.cycleSec = E.toSeconds(cy, q('cu').value); var evI = q('ev'), esI = q('evs');
        if (evI.value.trim() !== '') { var ev = fl('ev', 'Events per hour', { min: 0, max: 1e9 }); if (!ev) return; if (!E.isZero(ev)) { var es = fl('evs', 'Event message size', { min: 0, max: 1e9, minExcl: true }); if (!es) return; o.eventsPerHour = ev; o.eventBytes = es; } } extra = ''; }
      src.push({ k: k, o: o, label: q('sl').value.trim().slice(0, 60), avg: E.sourceAverage(k, o), peakMult: pk, pk: pk, n: cnt.q });
    }
    var ov = glob('over', 'Protocol overhead allowance', { min: 0, max: 1000 }); if (ov === null) return; var sp = glob('spare', 'Spare capacity', { min: 0, max: 1000 }); if (sp === null) return; var lk = glob('link', 'Link capacity', { min: 0, max: 1e15, minExcl: true }); if (lk === null) return;
    msg.textContent = '';
    var over = E.div(ov === undefined ? ZERO : ov, H), spare = E.div(sp === undefined ? ZERO : sp, H), link = lk === undefined ? null : E.toBits(lk, E.unit(el.linku.value));
    var P = E.planTotals(src, over, spare), zero = E.isZero(P.peak);
    var h = '<section class="card res"><div class="big"><span class="rbig"><span class="tile">Average: <b>' + esc(bt(P.avgOver)) + '</b></span> <span class="tile">Peak: <b>' + esc(bt(P.peakOver)) + '</b></span> <span class="tile">Required capacity: <b>' + esc(bt(P.required)) + '</b></span></span></div>';
    h += '<p class="sub">Average and peak include the ' + esc(pct(over)) + ' protocol overhead allowance. Required capacity adds ' + esc(pct(spare)) + ' spare capacity on top of the peak' + (zero ? '' : ', so at the peak the link would be ' + esc(pct(E.div(ONE, E.addQ(ONE, spare)))) + ' used') + '.</p>';
    h += '<p class="note bwn"><b>Sources are assumed to peak together.</b> The peak adds each source\u2019s own peak, which is the conservative case. If your sources peak at different times, the real combined peak is lower. The peak ratios, overhead and spare capacity are your own planning inputs and nothing here is assumed.</p></section>';
    h += '<h3>Traffic sources</h3><div class="tw"><table class="ns-t"><thead><tr><th>Source</th><th>Type</th><th>Count</th><th>Average</th><th>Peak</th><th>Share of the peak</th></tr></thead><tbody>' + src.map(function (x, i) { var p = P.per[i]; return '<tr><td>' + esc(x.label || 'Source ' + (i + 1)) + '</td><td>' + esc(KINDS[x.k].split(' (')[0]) + '</td><td class="r">' + esc(fmt(x.n, 12).shown) + '</td><td class="r">' + esc(bt(p.avg)) + '</td><td class="r">' + esc(bt(p.peak)) + '</td><td class="r">' + esc(zero ? '0%' : pct(E.div(p.peak, P.peak))) + '</td></tr>'; }).join('') + '</tbody></table></div><p class="note">Source figures are before the overhead allowance, which applies to the totals below.</p>';
    var sm = [['Aggregate average (before overhead)', bt(P.avg)], ['Aggregate peak (before overhead)', bt(P.peak)], ['Average with overhead (' + pct(over) + ')', bt(P.avgOver)], ['Peak with overhead', bt(P.peakOver)], ['Spare capacity added (' + pct(spare) + ' of the peak)', bt(E.sub(P.required, P.peakOver))], ['Required capacity', rt(P.required, 'Mbit/s') + ' = ' + rt(P.required, 'Gbit/s') + ' = ' + rt(P.required, 'MB/s')]];
    if (!zero) { var ps = E.smallestAtLeast(P.required, PORTS); sm.push(['Smallest common port speed at or above this', ps ? bt(ps) : 'above 100 Gbit/s']); }
    if (link) { sm.push(['Link capacity', bt(link)], ['Average use of the link (with overhead)', pct(E.div(P.avgOver, link))], ['Peak use of the link (with overhead)', pct(E.div(P.peakOver, link))], [E.cmp(P.required, link) <= 0 ? 'Required capacity fits the link; spare' : 'Required capacity exceeds the link by', bt(E.cmp(P.required, link) <= 0 ? E.sub(link, P.required) : E.sub(P.required, link))]); }
    h += '<h3>Summary</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + sm.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    h += '<p class="note">Common port speeds are nominal Ethernet rates, shown for orientation. Latency, packet loss, queueing and the topology of the network are not modelled.</p>';
    out.innerHTML = h;
    steps.innerHTML = '<ol class="steps">' + src.map(function (x, i) { var d = x.k === 'user' ? esc(fmt(x.n, 12).shown) + ' \u00d7 ' + esc(pct(x.o.act)) + ' active \u00d7 ' + esc(bt(x.o.rate)) : x.k === 'flow' ? esc(fmt(x.n, 12).shown) + ' \u00d7 ' + esc(bt(x.o.rate)) : esc(fmt(x.n, 12).shown) + ' devices \u00d7 ' + esc(fmt(x.o.msgs, 8).shown) + ' msg \u00d7 ' + esc(fmt(x.o.sizeBytes, 8).shown) + ' B \u00d7 8 \u00f7 ' + esc(fmt(x.o.cycleSec, 8).shown) + ' s' + (x.o.eventsPerHour ? ' + events' : '');
      return '<li>' + esc(x.label || 'Source ' + (i + 1)) + ': average = ' + d + ' = ' + esc(bt(x.avg)) + '; peak = average \u00d7 ' + esc(fmt(x.pk, 8).shown) + ' = ' + esc(bt(P.per[i].peak)) + '.</li>'; }).join('') +
      '<li>Aggregate average = ' + esc(bt(P.avg)) + '; aggregate peak = ' + esc(bt(P.peak)) + '.</li><li>With overhead \u00d7 (1 + ' + esc(pct(over)) + '): average ' + esc(bt(P.avgOver)) + ', peak ' + esc(bt(P.peakOver)) + '.</li><li>Required capacity = peak with overhead \u00d7 (1 + ' + esc(pct(spare)) + ') = ' + esc(bt(P.required)) + '.</li></ol><p class="note">Exact arithmetic. Rounding is for display only.</p>';
    var ok = function (b) { return b ? '\u2713' : '\u2717'; }, sa = src.reduce(function (a, x) { return E.addQ(a, x.avg); }, ZERO);
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(sa, P.avg)) + ' The source averages add up to the aggregate average exactly.</li><li>' + ok(E.eq(P.required, E.mul(E.mul(P.peak, E.addQ(ONE, over)), E.addQ(ONE, spare)))) + ' Required capacity = peak \u00d7 (1 + overhead) \u00d7 (1 + spare), recalculated independently.</li><li>' + ok(E.cmp(P.peak, P.avg) >= 0 && E.cmp(P.required, P.peakOver) >= 0) + ' Average \u2264 peak \u2264 required capacity.</li></ul>';
  }
  ids.forEach(function (k) { el[k].addEventListener('input', render); el[k].addEventListener('change', render); });
  $('bw-addsrc').addEventListener('click', function () { addSource({ k: 'user', n: '1' }); render(); });
  function setAll(o) { ids.forEach(function (k) { el[k].value = o[k] !== undefined ? o[k] : DEF[k]; }); setSources(o.src || [{ k: 'user', l: 'Office users', n: '200', act: '30', rate: '2', u: 'Mbit/s', pk: '3' }]); }
  $('bw-reset').addEventListener('click', function () { setAll({}); render(); });
  function copy(text, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1200); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); } }
  $('bw-copyall').addEventListener('click', function (e) { var r = out.querySelector('.rbig'); if (r) copy(r.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) { var b = e.target.closest('.chipb[data-ex]'); if (!b) return; setAll(JSON.parse(b.dataset.ex)); render(); });
  setAll({}); render();
})();
