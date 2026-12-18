/* Elecmetric Website Bandwidth Calculator (Mode 03): page script, inlined after tools/bandwidth_engine.js by tools/bandwidth_web_page.js.
   Monthly data = page views x (transferred size x (1 - browser-cache saving) + media) x (1 + bots) x (1 + growth) x allowance factor.
   Exact arithmetic. Origin traffic = delivered traffic x (1 - CDN hit ratio). Only engine output is written with innerHTML. Nothing leaves the browser. */
(function () {
  var E = window.BandwidthEngine; if (!E) return;
  var $ = function (id) { return document.getElementById(id); };
  var ids = ['basis', 'pv', 'vis', 'ppv', 'size', 'sizeu', 'fac', 'days', 'cache', 'media', 'mediau', 'bots', 'grow', 'hit', 'peak', 'plan', 'planu'], el = {};
  ids.forEach(function (k) { el[k] = $('bw-' + k); }); if (!el.pv) return;
  var msg = $('bw-msg'), out = $('bw-out'), steps = $('bw-steps'), ver = $('bw-verify');
  var GROUPS = [['base', 'Bits and bytes'], ['si', 'SI (powers of 1000)'], ['iec', 'IEC binary (powers of 1024)']];
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fill(sel, val) { sel.innerHTML = ''; GROUPS.forEach(function (g) { var it = E.UNITS.filter(function (u) { return u.cat === 'qty' && u.fam === g[0] && u.unit === 'byte'; }); if (!it.length) return; var og = document.createElement('optgroup'); og.label = g[1]; it.forEach(function (u) { var o = document.createElement('option'); o.value = u.id; o.textContent = u.sym + ' \u2013 ' + u.name; og.appendChild(o); }); sel.appendChild(og); }); sel.value = val; }
  fill(el.sizeu, 'MB'); fill(el.mediau, 'MB'); fill(el.planu, 'GB');
  var DEF = { basis: 'pv', pv: '100000', vis: '500', ppv: '2.5', size: '2', sizeu: 'MB', fac: '1.2', days: '30', cache: '0', media: '0', mediau: 'MB', bots: '0', grow: '0', hit: '0', peak: '1', plan: '', planu: 'GB' };
  var NAMES = { pv: 'Page views per month', vis: 'Daily visitors', ppv: 'Pages per visit', size: 'Average transferred page size', fac: 'Traffic allowance factor', days: 'Billing period (days)', cache: 'Browser cache saving', media: 'Extra media per page view', bots: 'Bot and crawler traffic', grow: 'Traffic growth allowance', hit: 'CDN cache-hit ratio', peak: 'Peak-to-average multiplier', plan: 'Hosting plan allowance' };
  function fmt(q, s) { return E.formatQ(q, s || 12); }
  function pct(f) { return E.formatQ(E.mul(f, E.fromInt(100)), 8).shown + '%'; }
  function byteText(bits, u) { u = u || E.bestByteUnit(bits); return fmt(E.div(bits, E.fromInt(u.factor)), 10).shown + ' ' + u.sym; }
  function fail(m, k) { if (k && el[k]) el[k].classList.add('bad'); msg.textContent = m; out.innerHTML = ''; steps.innerHTML = '<p class="note">Enter valid values to see the working.</p>'; ver.innerHTML = '<p class="note">Checks appear once there is a result.</p>'; return null; }
  function num(k, o, empty) { var v = el[k].value; if (v.trim() === '') return empty === undefined ? fail(NAMES[k] + ': enter a value.', k) : empty; var p = E.parseBounded(v, NAMES[k], o); if (!p.ok) return fail(p.error.indexOf(NAMES[k]) === 0 ? p.error : NAMES[k] + ': ' + p.error, k); return p.q; }

  function render() {
    ids.forEach(function (k) { el[k].classList.remove('bad'); });
    var visitors = el.basis.value === 'vis'; $('bw-pvbox').hidden = visitors; $('bw-visbox').hidden = !visitors;
    var days = num('days', { min: 0, max: 366, minExcl: true }); if (!days) return;
    var pv;
    if (visitors) { var v = num('vis', { min: 0, max: 1e12 }); if (!v) return; var pp = num('ppv', { min: 0, max: 1e6 }); if (!pp) return; pv = E.mul(E.mul(v, pp), days); }
    else { pv = num('pv', { min: 0, max: 1e15 }); if (!pv) return; }
    var sz = num('size', { min: 0, max: 1e12 }); if (!sz) return;
    var fac = num('fac', { min: 0, max: 1000, minExcl: true }); if (!fac) return;
    var cache = num('cache', { min: 0, max: 100 }, E.fromInt(0)); if (!cache) return;
    var media = num('media', { min: 0, max: 1e12 }, E.fromInt(0)); if (!media) return;
    var bots = num('bots', { min: 0, max: 10000 }, E.fromInt(0)); if (!bots) return;
    var grow = num('grow', { min: 0, max: 10000 }, E.fromInt(0)); if (!grow) return;
    var hit = num('hit', { min: 0, max: 100 }, E.fromInt(0)); if (!hit) return;
    var peak = num('peak', { min: 1, max: 1000 }, E.fromInt(1)); if (!peak) return;
    var plan = el.plan.value.trim() === '' ? null : num('plan', { min: 0, max: 1e15, }, null); if (plan === undefined) return; if (el.plan.value.trim() !== '' && !plan) return;
    if (plan && E.isZero(plan)) { el.plan.classList.add('bad'); return fail('Hosting plan allowance must be greater than zero, or left empty.', 'plan'); }
    msg.textContent = '';
    var h100 = E.fromInt(100), pc = function (q) { return E.div(q, h100); };
    var sizeBits = E.toBits(sz, E.unit(el.sizeu.value)), mediaBits = E.toBits(media, E.unit(el.mediau.value));
    var T = E.websiteTraffic({ pv: pv, sizeBits: sizeBits, cache: pc(cache), mediaBits: mediaBits, bots: pc(bots), growth: pc(grow), factor: fac, hit: pc(hit), days: days });
    var bu = E.bestByteUnit(T.total), one = E.fromInt(1), Mbit = E.fromInt(1000000);
    var h = '<section class="card res"><div class="big"><span class="rbig">Estimated monthly data transfer: <b>' + esc(byteText(T.total, bu)) + '</b></span> <button type="button" class="btn2" data-copy="' + esc(fmt(E.div(T.total, E.fromInt(bu.factor)), 10).plain + ' ' + bu.sym) + '" aria-label="Copy result">Copy</button></div>';
    h += '<p class="sub">For ' + esc(fmt(pv, 12).shown) + ' page views over ' + esc(fmt(days, 6).shown) + ' days: ' + esc(byteText(T.total, E.unit('GB'))) + ' = ' + esc(byteText(T.total, E.unit('GiB'))) + '. Average ' + esc(fmt(E.div(T.avg, Mbit), 6).shown) + ' Mbit/s over the period.</p>';
    h += '<p class="note bwn"><b>Page views are not bytes.</b> This estimate uses the bytes actually transferred per page view that you enter. Resources served from the visitor\u2019s browser cache are not transferred again, and content served by a CDN does not reach your origin server. Both are handled separately below.</p>';
    if (E.cmp(fac, one) < 0) h += '<p class="note bwn"><b>Allowance factor below 1.</b> A factor under 1 lowers the estimate. Use 1 or more for a safety margin.</p>';
    h += '</section>';
    var rows = [['Human page-view data', 'page views \u00d7 (size \u00d7 (1 \u2212 cache) + media)', T.human], ['With bots and crawlers', '\u00d7 (1 + ' + pct(pc(bots)) + ')', T.withBots], ['With growth allowance', '\u00d7 (1 + ' + pct(pc(grow)) + ')', T.withGrowth], ['Total delivered (with allowance factor)', '\u00d7 ' + fmt(fac, 8).shown, T.total]];
    h += '<h3>Where the total comes from</h3><div class="tw"><table class="ns-t"><thead><tr><th>Stage</th><th>Rule</th><th>Running total</th></tr></thead><tbody>' + rows.map(function (r, i) { return '<tr' + (i === 3 ? ' class="me"' : '') + '><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td class="r">' + esc(byteText(r[2], bu)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    var peakBps = E.mul(T.avg, peak), rate = [['Data per page view (after cache saving, with media)', byteText(T.perView)], ['Data per day (average)', byteText(T.daily)], ['Average bandwidth, all delivered traffic', fmt(E.div(T.avg, Mbit), 8).shown + ' Mbit/s'],
      ['Served by the CDN (' + pct(pc(hit)) + ' hit ratio)', byteText(T.cdn, bu)], ['Reaching the origin server', byteText(T.origin, bu)], ['Average bandwidth at the origin', fmt(E.div(T.avgOrigin, Mbit), 8).shown + ' Mbit/s']];
    if (E.cmp(peak, one) > 0) rate.push(['Estimated peak bandwidth (average \u00d7 ' + fmt(peak, 8).shown + ')', fmt(E.div(peakBps, Mbit), 8).shown + ' Mbit/s'], ['Estimated peak at the origin', fmt(E.div(E.mul(T.avgOrigin, peak), Mbit), 8).shown + ' Mbit/s']);
    if (plan) { var pb = E.toBits(plan, E.unit(el.planu.value)), used = E.div(E.mul(T.origin, h100), pb); rate.push(['Hosting plan allowance', byteText(pb)], ['Origin traffic as a share of the plan', fmt(used, 6).shown + '%'], [E.cmp(T.origin, pb) <= 0 ? 'Headroom' : 'Over the plan by', byteText(E.cmp(T.origin, pb) <= 0 ? E.sub(pb, T.origin) : E.sub(T.origin, pb))]); }
    h += '<h3>Rates, origin and plan</h3><div class="tw"><table class="ns-t"><thead><tr><th>Item</th><th>Value</th></tr></thead><tbody>' + rate.map(function (r) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (plan) h += '<p class="note">The plan comparison uses origin traffic, because that is what most hosting plans count. Check how your host measures bandwidth.</p>';
    h += '<p class="note">Average bandwidth is not peak capacity. Traffic is bursty, so use the peak multiplier for busy periods. See Monthly Hosting Bandwidth (Mode 04).</p>';
    var us = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'KiB', 'MiB', 'GiB', 'TiB'].map(function (id) { var u = E.unit(id); return '<tr><td><b>' + esc(u.sym) + '</b> ' + esc(u.name) + '</td><td class="r">' + esc(fmt(E.div(T.total, E.fromInt(u.factor)), 10).shown) + '</td></tr>'; }).join('');
    h += '<h3>Total delivered traffic in other units</h3><div class="tw"><table class="ns-t"><thead><tr><th>Unit</th><th>Value</th></tr></thead><tbody>' + us + '</tbody></table></div>';
    out.innerHTML = h;
    var q = function (x) { return esc(fmt(x, 20).shown); };
    steps.innerHTML = '<ol class="steps"><li>Page views PV = ' + (visitors ? esc(fmt(E.parseDecimal(el.vis.value).q, 12).shown + ' visitors/day \u00d7 ' + fmt(E.parseDecimal(el.ppv.value).q, 12).shown + ' pages \u00d7 ' + fmt(days, 12).shown + ' days = ') : '') + q(pv) + '.</li>' +
      '<li>Per page view = size \u00d7 (1 \u2212 cache saving) + media = ' + esc(byteText(sizeBits)) + ' \u00d7 ' + esc(fmt(E.sub(one, pc(cache)), 10).shown) + ' + ' + esc(byteText(mediaBits)) + ' = ' + esc(byteText(T.perView)) + '.</li>' +
      '<li>Human data = PV \u00d7 per view = ' + esc(byteText(T.human)) + '.</li><li>With bots = \u00d7 ' + esc(fmt(E.addQ(one, pc(bots)), 10).shown) + ' = ' + esc(byteText(T.withBots)) + '; with growth = \u00d7 ' + esc(fmt(E.addQ(one, pc(grow)), 10).shown) + ' = ' + esc(byteText(T.withGrowth)) + '.</li>' +
      '<li>Total delivered = \u00d7 allowance factor ' + esc(fmt(fac, 10).shown) + ' = ' + esc(byteText(T.total)) + '.</li><li>Origin = total \u00d7 (1 \u2212 CDN hit ratio ' + esc(pct(pc(hit))) + ') = ' + esc(byteText(T.origin)) + '.</li>' +
      '<li>Average bandwidth = total \u00d7 8 \u00f7 (days \u00d7 86,400 s) = ' + esc(fmt(E.div(T.avg, Mbit), 10).shown) + ' Mbit/s.</li></ol><p class="note">Exact arithmetic. Rounding is for display only. This is a planning estimate, not a measurement of real traffic.</p>';
    var ok = function (b) { return b ? '\u2713' : '\u2717'; };
    var bytesRoute = E.mul(E.mul(E.mul(E.mul(E.mul(pv, E.addQ(E.mul(E.div(sizeBits, E.fromInt(8)), E.sub(one, pc(cache))), E.div(mediaBits, E.fromInt(8)))), E.addQ(one, pc(bots))), E.addQ(one, pc(grow))), fac), E.fromInt(8));
    ver.innerHTML = '<ul class="vlist"><li>' + ok(E.eq(bytesRoute, T.total)) + ' Independent route: calculating in bytes and converting to bits gives the same exact total.</li>' +
      '<li>' + ok(E.eq(E.mul(T.avg, T.secs), T.total)) + ' Average bandwidth \u00d7 period returns the total exactly.</li>' +
      '<li>' + ok(E.eq(E.addQ(T.cdn, T.origin), T.total)) + ' CDN traffic + origin traffic = total delivered.</li></ul>';
  }
  ids.forEach(function (k) { el[k].addEventListener('input', render); el[k].addEventListener('change', render); });
  function setAll(o) { ids.forEach(function (k) { el[k].value = o[k] !== undefined ? o[k] : DEF[k]; }); }
  $('bw-reset').addEventListener('click', function () { setAll({}); render(); });
  function copy(text, b) { var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1200); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done); else { var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); done(); } }
  out.addEventListener('click', function (e) { var b = e.target.closest('button[data-copy]'); if (b) copy(b.dataset.copy, b); });
  $('bw-copyall').addEventListener('click', function (e) { var r = out.querySelector('.rbig'); if (!r) return; copy(r.textContent.replace(/\s+/g, ' ').trim(), e.currentTarget); });
  document.querySelector('.ns-try').addEventListener('click', function (e) { var b = e.target.closest('.chipb[data-ex]'); if (!b) return; setAll(JSON.parse(b.dataset.ex)); render(); });
  setAll({}); render();
})();
