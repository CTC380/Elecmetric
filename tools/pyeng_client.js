/* Elecmetric Right Triangle Calculator: page script for Mode 08 (Engineering Applications). Inlined by tools/pyeng_page.js after the engines of Modes 01 to 06 and pyeng_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythEng, KEY = 'elecmetric.pyth.mode08.history';
  var app = 'panel', err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('pe-dia'), UO = $('pe-uo'), PL = $('pe-pl'), H = [], last = null, timer = 0;
  var DEFAULTS = { panel: { W: '600', H: '800', uW: 'mm', uH: 'mm', uM: 'mm', uT: 'mm', uout: 'mm' }, cabinet: { A: '1200', B: '900', uA: 'mm', uB: 'mm', uM1: 'mm', uM2: 'mm', uT: 'mm', uout: 'mm' }, transformer: { L: '2.4', W: '1.6', H: '2.2' }, foundation: { A: '3.6', B: '4.8' }, tray: { X: '12', Y: '5' }, routing: { x1: '2', y1: '3', x2: '14', y2: '8' }, bracket: { A: '300', B: '400', uA: 'mm', uB: 'mm', uC: 'mm', uout: 'mm' }, room: { L: '6', W: '4', H: '3', X: '7.5', K: '0.1' } };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d\u221a(])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.i && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function fieldsOf(a) { return P.APPS[a].fields.map(function (f) { return f[0]; }); }
  function el(a, k) { return $('pe-' + a + '-' + k); }
  function input() {
    var s = { app: app, uout: UO.value, places: PL.value }; fieldsOf(app).forEach(function (k) { s[k] = el(app, k).value; var u = el(app, 'u' + k); if (u) s['u' + k] = u.value; }); if (app === 'routing') s.uP = el(app, 'uP').value; return s;
  }
  function setInput(s) {
    app = s.app || 'panel'; showApp(); fieldsOf(app).forEach(function (k) { el(app, k).value = s[k] || ''; var u = el(app, 'u' + k); if (u) u.value = s['u' + k] || s.uout || 'm'; }); if (app === 'routing') el(app, 'uP').value = s.uP || s.uout || 'm'; UO.value = s.uout || 'm'; PL.value = String(s.places || '4');
  }
  function showApp() { P.ORDER.forEach(function (a) { $('pe-p-' + a).hidden = a !== app; var b = document.querySelector('#ns .pe-apps [data-app="' + a + '"]'); if (b) b.setAttribute('aria-pressed', String(a === app)); }); $('ns-q').textContent = P.APPS[app].name + ': ' + P.APPS[app].calc; }

  /* ---------- sketches ---------- */
  function ln(p, q, cls, extra) { return '<line class="' + cls + '" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"' + (extra || '') + '/>'; }
  function short(x) { return !x ? '' : x.exact.length <= 14 ? x.exact + (x.decimalExact ? '' : ' \u2248 ' + x.decimal) : '\u2248 ' + x.decimal; }
  function sketchRect(g, r) {
    var W = 560, Hh = 290, padL = 40, padR = 160, padT = 40, padB = 50, big = Math.max(g.L, g.W), l = Math.max(g.L, big * 0.07), w = Math.max(g.W, big * 0.07), s = Math.min((W - padL - padR) / l, (Hh - padT - padB) / w), x0 = padL, y0 = Hh - padB, x1 = x0 + l * s, y1 = y0 - w * s;
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(r.sentence) + '"><rect class="pd-fill" x="' + x0 + '" y="' + y1 + '" width="' + (x1 - x0) + '" height="' + (y0 - y1) + '"/>' +
      ln([x0, y0], [x1, y0], 'pd-given') + ln([x0, y1], [x1, y1], 'pd-given') + ln([x0, y0], [x0, y1], 'pd-given') + ln([x1, y0], [x1, y1], 'pd-given') + ln([x0, y0], [x1, y1], 'pd-miss') + ln([x0, y1], [x1, y0], 'pd-miss', ' stroke-dasharray="7 5"');
    svg += '<text x="' + (x0 + x1) / 2 + '" y="' + (y1 - 12) + '" text-anchor="middle" class="pd-miss-t">' + esc(mn('D = ' + short(g.labelD) + ' ' + r.unit + '  (both diagonals)')) + '</text>';
    if (g.measured) svg += '<text x="' + (x1 + 12) + '" y="' + ((y0 + y1) / 2) + '" text-anchor="start">' + esc(mn('measured: ' + [].concat(g.measured).join(' and ') + ' ' + r.unit)) + '</text>';
    dia.innerHTML = svg + '</svg><p class="note">Drawn to scale. Both diagonals of a rectangle are equal and cross at their midpoints; the dashed line is the second diagonal.</p>';
  }
  function sketchBox(g, r) {
    var W = 640, Hh = 330, padL = 70, padR = 190, padT = 46, padB = 50, q = 0.35, big = Math.max(g.L, g.W, g.H), l = Math.max(g.L, big * 0.07), w = Math.max(g.W, big * 0.07), h = Math.max(g.H, big * 0.07);
    var s = Math.min((W - padL - padR) / (l + q * w), (Hh - padT - padB) / (h + q * w)), x0 = padL, y0 = Hh - padB, fl = l * s, fh = h * s, dx = q * w * s, dy = q * w * s;
    var A = [x0, y0], B = [x0 + fl, y0], C = [x0 + fl, y0 - fh], D = [x0, y0 - fh], A2 = [A[0] + dx, A[1] - dy], B2 = [B[0] + dx, B[1] - dy], C2 = [C[0] + dx, C[1] - dy], D2 = [D[0] + dx, D[1] - dy];
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(r.sentence) + '"><polygon class="pd-fill" points="' + A + ' ' + B + ' ' + C + ' ' + D + '"/><polygon class="pd-fill" points="' + D + ' ' + C + ' ' + C2 + ' ' + D2 + '"/><polygon class="pd-fill" points="' + B + ' ' + B2 + ' ' + C2 + ' ' + C + '"/>' +
      ln(A, B, 'pd-given') + ln(D, C, 'pd-given') + ln(D2, C2, 'pd-given') + ln(A2, B2, 'pd-given', ' stroke-dasharray="5 4"') + ln(A, D, 'pd-given') + ln(B, C, 'pd-given') + ln(B2, C2, 'pd-given') + ln(A2, D2, 'pd-given', ' stroke-dasharray="5 4"') + ln(A, A2, 'pd-given', ' stroke-dasharray="5 4"') + ln(B, B2, 'pd-given') + ln(C, C2, 'pd-given') + ln(D, D2, 'pd-given') +
      ln(A, B2, 'pd-ra', ' stroke-dasharray="3 4"') + ln(A, C2, 'pd-miss', ' stroke-width="4.5"') + '<circle cx="' + A[0] + '" cy="' + A[1] + '" r="4" fill="currentColor"/><circle cx="' + C2[0] + '" cy="' + C2[1] + '" r="4" fill="currentColor"/>' +
      '<text x="' + (C2[0] + 12) + '" y="' + (C2[1] - 4) + '" text-anchor="start" class="pd-miss-t">' + esc(mn(r.app === 'routing' || r.app === 'tray' ? 'D = ' + short(r.data.D) + ' ' + r.unit : 'D = ' + short(g.labelD) + ' ' + r.unit)) + '</text><text x="' + (A[0] - 10) + '" y="' + (A[1] + 20) + '" text-anchor="end">start</text></svg>';
    dia.innerHTML = svg + '<p class="note">An oblique sketch scaled from the exact lengths; the depth is drawn at 45\u00b0 and reduced to 0.35 of its length. The straight line is the thick orange line; the dotted line is the diagonal of the base.' + (g.flat ? ' The displacement is level, so the box is flat.' : '') + '</p>';
  }
  function sketchTri(g, r) {
    var W = 560, Hh = 300, padL = 150, padR = 130, padT = 40, padB = 56, big = Math.max(g.a, g.b), a = Math.max(g.a, big * 0.1), b = Math.max(g.b, big * 0.1), s = Math.min((W - padL - padR) / b, (Hh - padT - padB) / a), x0 = padL, y0 = Hh - padB, x1 = x0 + b * s, y1 = y0 - a * s, L = g.labels, gv = g.given || [];
    function cls(k) { return gv.indexOf(k) >= 0 ? 'pd-given' : 'pd-miss'; } function tcl(k) { return gv.indexOf(k) >= 0 ? '' : 'pd-miss-t'; }
    var ra = Math.min(16, b * s * 0.25, a * s * 0.25), hx = Math.min(W - 8 - 120, (x0 + x1) / 2 + 14);
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(r.sentence) + '"><polygon class="pd-fill" points="' + x0 + ',' + y0 + ' ' + x1 + ',' + y0 + ' ' + x0 + ',' + y1 + '"/>' + ln([x0, y0], [x1, y0], cls('b')) + ln([x0, y0], [x0, y1], cls('a')) + ln([x1, y0], [x0, y1], cls('c')) + '<path class="pd-ra" d="M' + (x0 + ra) + ' ' + y0 + ' V' + (y0 - ra) + ' H' + x0 + '"/>' +
      '<text x="' + (x0 + x1) / 2 + '" y="' + (y0 + 24) + '" text-anchor="middle" class="' + tcl('b') + '">' + esc(mn('horizontal ' + short(L.horizontal) + ' ' + r.unit)) + '</text><text x="' + (x0 - 12) + '" y="' + (y0 + y1) / 2 + '" text-anchor="end" class="' + tcl('a') + '">' + esc(mn('vertical ' + short(L.vertical) + ' ' + r.unit)) + '</text><text x="' + hx + '" y="' + ((y0 + y1) / 2 - 8) + '" class="' + tcl('c') + '">' + esc(mn('brace ' + short(L.brace) + ' ' + r.unit)) + '</text></svg>';
    dia.innerHTML = svg + '<p class="note">Drawn to scale. Calculated values are orange.</p>';
  }
  function sketchCorner(g, r) {
    var W = 560, Hh = 330, padL = 90, padR = 140, padT = 40, padB = 60, big = Math.max(g.a, g.b), a = Math.max(g.a, big * 0.12), b = Math.max(g.b, big * 0.12), dev = g.theta - Math.PI / 2, k = 1, devDeg = Math.abs(dev) * 180 / Math.PI, meas = !!g.measured;
    if (meas && devDeg > 1e-9) k = Math.max(1, Math.min(60, 7 / devDeg)); var th = Math.PI / 2 + dev * k, bx = b * Math.cos(th), by = b * Math.sin(th), minx = Math.min(0, bx), maxx = Math.max(a, bx, 0), maxy = Math.max(b, by), s = Math.min((W - padL - padR) / (maxx - minx), (Hh - padT - padB) / maxy), x0 = padL - minx * s, y0 = Hh - padB;
    function P2(x, y) { return [x0 + x * s, y0 - y * s]; } var O = P2(0, 0), A = P2(a, 0), Bi = P2(0, b), Br = P2(bx, by), ra = Math.min(18, a * s * 0.25, b * s * 0.25), end = meas ? Br : Bi;
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + esc(r.sentence) + '">' + (meas ? '<polygon class="pd-fill" points="' + O + ' ' + A + ' ' + Br + '"/>' + ln(O, Bi, 'pd-ra', ' stroke-dasharray="4 4"') + ln(A, Bi, 'pd-ra', ' stroke-dasharray="4 4"') : '<polygon class="pd-fill" points="' + O + ' ' + A + ' ' + Bi + '"/>') + ln(O, A, 'pd-given') + ln(O, end, 'pd-given') + ln(A, end, 'pd-miss') + (meas ? '' : '<path class="pd-ra" d="M' + (O[0] + ra) + ' ' + O[1] + ' V' + (O[1] - ra) + ' H' + O[0] + '"/>') +
      '<text x="' + (A[0] + 12) + '" y="' + ((A[1] + end[1]) / 2) + '" text-anchor="start" class="pd-miss-t">' + esc(mn(meas ? 'M = ' + g.measured + ' ' + g.unit + ' (D = ' + short(g.required) + ')' : 'D = ' + short(g.required) + ' ' + g.unit)) + '</text><text x="' + (O[0] - 10) + '" y="' + (O[1] + 18) + '" text-anchor="end">' + (meas && g.thetaDeg ? esc(mn((g.thetaDeg.exact ? '' : '\u2248 ') + g.thetaDeg.deg + '\u00b0')) : '90\u00b0') + '</text></svg>';
    dia.innerHTML = svg + '<p class="note">' + (meas ? 'Solid lines are your measurements; dashed lines are the ideal square corner. ' + (k > 1.05 ? 'The angle error is exaggerated ' + Math.round(k) + ' times in the drawing so that it can be seen; the figures are exact.' : '') : 'The corner is exactly 90\u00b0 when the diagonal between the two marks equals D.') + '</p>';
  }
  function sketch(r) { var g = r.geom; if (!g) { dia.innerHTML = ''; return; } if (g.kind === 'rect') sketchRect(g, r); else if (g.kind === 'box') sketchBox(g, r); else if (g.kind === 'tri') sketchTri(g, r); else sketchCorner(g, r); }

  function fail(r) {
    err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    Array.prototype.forEach.call(document.querySelectorAll('#pe-p-' + app + ' .ns-in'), function (i) { i.classList.remove('bad'); i.setAttribute('aria-invalid', 'false'); }); if (r.field && el(app, r.field)) { el(app, r.field).classList.add('bad'); el(app, r.field).setAttribute('aria-invalid', 'true'); }
    out.innerHTML = r.impossible ? '<div class="res"><div class="big"><span class="rbig">Impossible dimensions</span>' + flag('check the values', true) + '</div></div>' : ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the values to see the working.</p>'; dia.innerHTML = '';
  }
  function render() {
    var s = input(), r = P.solve(s);
    if (!r.ok) return fail(r);
    err.textContent = ''; err.classList.remove('ns-hint'); Array.prototype.forEach.call(document.querySelectorAll('#pe-p-' + app + ' .ns-in'), function (i) { i.classList.remove('bad'); i.setAttribute('aria-invalid', 'false'); });
    var good = r.verdict === 'exact' || r.verdict === 'within' || r.verdict === 'fits', badv = r.verdict === 'long' || r.verdict === 'short' || r.verdict === 'out' || r.verdict === 'nofit';
    var rows = r.rows.map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + (good ? '\u2713 ' : '') + esc(mn(r.title)) + '</span>' + flag(r.appName + ': ' + r.calc.toLowerCase(), badv) + cp(r.title, 'Copy the headline') + '</div></div>';
    out.innerHTML = big + '<h3>Results</h3>' + table(['Quantity', 'Value', 'Note'], rows) + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + '<p class="note">' + esc(r.notes[0]) + '</p><p class="note ns-limit"><b>Engineering limit.</b> ' + esc(r.limitation) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button><a class="btn2" href="../' + esc(r.mode.slug) + '/">Open in Mode ' + esc(r.mode.n) + ': ' + esc(r.mode.name) + '</a></div>';
    sketch(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\n' + P.LIMITATION + '\n\nCalculated in the browser by Elecmetric Right Triangle Calculator, Mode 08 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'engineering-measurement.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.app) { var d = DEFAULTS[b.dataset.app] || {}; setInput(Object.assign({ app: b.dataset.app, uout: 'm', places: PL.value }, d)); render(); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setInput(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setInput(Object.assign({}, ex, { places: PL.value })); render(); } return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'reset') { setInput(Object.assign({ app: app, uout: 'm', places: '4' }, DEFAULTS[app] || {})); render(); }
  });
  P.ORDER.forEach(function (a) { Array.prototype.forEach.call(document.querySelectorAll('#pe-p-' + a + ' input'), function (i) { i.addEventListener('input', render); i.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); }); Array.prototype.forEach.call(document.querySelectorAll('#pe-p-' + a + ' select'), function (i) { i.addEventListener('change', render); }); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setInput(Object.assign({ app: 'panel', uout: 'm', places: '4' }, DEFAULTS.panel)); render();
})();
