/* Elecmetric Right Triangle Calculator: page script for Mode 06 (3-4-5 Right-Angle Verification). Inlined by tools/pysquare_page.js after quad_engine.js, sqrt_engine.js, pyth_engine.js, pytri_engine.js and pysquare_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythSquare, K = ['A', 'B', 'M', 'T'], KEY = 'elecmetric.pyth.mode06.history';
  var F = {}, U = {}; K.forEach(function (k) { F[k] = $('pq-' + k); U[k] = $('pq-u' + k); });
  var UO = $('pq-uo'), PL = $('pq-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('pq-dia');
  var H = [], last = null, timer = 0, DEF = { A: '3', B: '4', M: '', T: '' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d\u221a(])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function state() { var s = { uout: UO.value, places: PL.value }; K.forEach(function (k) { s[k] = F[k].value; s['u' + k] = U[k].value; }); return s; }
  function setState(s) { K.forEach(function (k) { F[k].value = s[k] || ''; U[k].value = s['u' + k] || 'm'; }); UO.value = s.uout || 'm'; PL.value = String(s.places || '4'); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.i && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten checks appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(field) { K.forEach(function (k) { var b = k === field; F[k].classList.toggle('bad', b); F[k].setAttribute('aria-invalid', String(b)); }); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function preview() { var s = state(); $('ns-q').textContent = s.M.trim() !== '' ? 'measured M against D = \u221a(A\u00b2 + B\u00b2)' : 'D = \u221a(A\u00b2 + B\u00b2)'; }

  /* corner sketch: first side along the base, second side up; the measured diagonal (orange) joins their ends; the dashed lines are the ideal square corner and the required diagonal.
     A real error is usually too small to see, so the angle error is exaggerated for the drawing only, by the factor stated under it. */
  function diagram(r) {
    if (!r) { dia.innerHTML = ''; return; }
    var W = 560, Hh = 330, padL = 90, padR = 120, padT = 40, padB = 60, g = r.geom, big = Math.max(g.a, g.b), a = Math.max(g.a, big * 0.12), b = Math.max(g.b, big * 0.12);
    var dev = (g.theta - Math.PI / 2), k = 1, devDeg = Math.abs(dev) * 180 / Math.PI;
    if (r.measured && devDeg > 1e-9) k = Math.max(1, Math.min(60, 7 / devDeg));
    var th = Math.PI / 2 + dev * k, bx = b * Math.cos(th), by = b * Math.sin(th), minx = Math.min(0, bx), maxx = Math.max(a, bx, 0), maxy = Math.max(b, by);
    var s = Math.min((W - padL - padR) / (maxx - minx), (Hh - padT - padB) / maxy), x0 = padL - minx * s, y0 = Hh - padB;
    function P2(x, y) { return [x0 + x * s, y0 - y * s]; }
    var O = P2(0, 0), A = P2(a, 0), Bi = P2(0, b), Br = P2(bx, by);
    function ln(p, q, cls, extra) { return '<line class="' + cls + '" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"' + (extra || '') + '/>'; }
    var meas = !!r.measured, ra = Math.min(18, a * s * 0.25, b * s * 0.25);
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Corner with the first side A, the second side B and the diagonal. ' + esc(r.sentence) + '">';
    if (meas) svg += '<polygon class="pd-fill" points="' + O + ' ' + A + ' ' + Br + '"/>' + ln(O, Bi, 'pd-ra', ' stroke-dasharray="4 4"') + ln(A, Bi, 'pd-ra', ' stroke-dasharray="4 4"');
    else svg += '<polygon class="pd-fill" points="' + O + ' ' + A + ' ' + Bi + '"/>';
    svg += ln(O, A, 'pd-given') + ln(O, meas ? Br : Bi, 'pd-given') + ln(A, meas ? Br : Bi, 'pd-miss');
    if (!meas) svg += '<path class="pd-ra" d="M' + (O[0] + ra) + ' ' + O[1] + ' V' + (O[1] - ra) + ' H' + O[0] + '"/>';
    function nice(x) { return x.exact.length <= 14 ? x.exact + (x.decimalExact ? '' : ' \u2248 ' + x.decimal) : '\u2248 ' + x.decimal; }
    svg += '<text x="' + (O[0] + A[0]) / 2 + '" y="' + (O[1] + 24) + '" text-anchor="middle">' + esc(mn('A = ' + r.rows[0][1])) + '</text>' +
      '<text x="' + ((O[0] + (meas ? Br[0] : Bi[0])) / 2 - 12) + '" y="' + (O[1] + (meas ? Br[1] : Bi[1])) / 2 + '" text-anchor="end">' + esc(mn('B = ' + r.rows[1][1])) + '</text>' +
      '<text x="' + (((A[0] + (meas ? Br[0] : Bi[0])) / 2) + 12) + '" y="' + ((A[1] + (meas ? Br[1] : Bi[1])) / 2 - 6) + '" text-anchor="start" class="pd-miss-t">' + esc(mn((meas ? 'M = ' + (r.measured.value) + ' ' + r.unit + '  (required D = ' : 'D = ') + nice(r.required) + ' ' + r.unit + (meas ? ')' : ''))) + '</text>' +
      '<text x="' + (O[0] - 10) + '" y="' + (O[1] + 18) + '" text-anchor="end">' + (meas ? esc(mn((r.measured.theta.exact ? '' : '\u2248 ') + r.measured.theta.deg + '\u00b0')) : '90\u00b0') + '</text></svg>';
    dia.innerHTML = svg + '<p class="note">' + (meas ? 'Solid lines are your measurements; dashed lines show the ideal square corner and the required diagonal. ' + (k > 1.05 ? 'The angle error is exaggerated ' + Math.round(k) + ' times in the drawing so that it can be seen; the figures above are exact. ' : '') : 'The corner is exactly 90\u00b0 when the diagonal between the two marks equals D. ') + 'Drawn from the exact lengths.</p>';
  }
  function fail(r) {
    mark(r.field || null); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = r.impossible ? '<div class="res"><div class="big"><span class="rbig">Impossible measurement</span>' + flag('check the tape', true) + '</div></div>' : '';
    ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the two side lengths to see the working.</p>'; diagram(null); preview();
  }
  function render() {
    var s = state(), r = P.solve(s);
    if (!r.ok) return fail(r);
    mark(null); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var rows = r.rows.map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var good = r.verdict === 'exact' || r.verdict === 'within', bad = r.verdict === 'long' || r.verdict === 'short';
    var big = r.measured ? '<div class="res"><div class="big"><span class="rbig">' + (good ? '\u2713 ' : '') + esc(mn(r.title)) + '</span>' + flag(r.verdict === 'exact' ? 'exact' : r.verdict === 'within' ? 'within tolerance' : r.verdict === 'inexact' ? 'no tolerance given' : 'outside tolerance', bad) + cp(r.title, 'Copy the verdict') + '</div>' +
      '<div class="sub">Required diagonal D = ' + esc(mn(r.required.exact + ' ' + r.unit + (r.required.decimalExact ? '' : ' \u2248 ' + r.required.decimal))) + ' \u00b7 measured ' + esc(mn(r.measured.value + ' ' + r.unit)) + ' \u00b7 deviation ' + esc(mn((r.measured.deviation.decimalExact ? r.measured.deviation.decimal : '\u2248 ' + r.measured.deviation.decimal) + ' ' + r.unit)) + '</div></div>'
      : '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.title)) + '</span>' + flag(r.required.decimalExact ? 'exact' : 'irrational', false) + cp(r.required.exact + ' ' + r.unit, 'Copy the required diagonal') + '</div><div class="sub">Mark ' + esc(mn(r.rows[0][1] + ' and ' + r.rows[1][1])) + ' from the corner; the diagonal between the marks must read ' + esc(mn(r.required.exact + ' ' + r.unit + (r.required.decimalExact ? '' : ' \u2248 ' + r.required.decimal + ' ' + r.unit))) + '.</div></div>';
    var ou = r.otherUnits.map(function (o) { return '<tr>' + td(o.unit, 'l') + td(o.exact + ' ' + o.unit + (o.decimalExact ? '' : ' \u2248 ' + o.decimal + ' ' + o.unit), 'r') + '</tr>'; });
    out.innerHTML = big + '<h3>' + (r.measured ? 'Set-out data and result' : 'Set-out data') + '</h3>' + table(['Quantity', 'Value', 'Note'], rows) + '<h3>Required diagonal in other units</h3>' + table(['Unit', 'Required diagonal D'], ou) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Right Triangle Calculator, Mode 06 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'right-angle-check.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { var u = ex.uout || 'm'; setState({ A: ex.A, B: ex.B, M: ex.M, T: ex.T, uA: ex.uA || u, uB: ex.uB || u, uM: ex.uM || u, uT: ex.uT || u, uout: ex.uout, places: PL.value }); render(); } return; }
    if (b.dataset.preset) { var pr = P.PRESETS[+b.dataset.preset]; setState({ A: pr[1], B: pr[2], M: '', T: '', uA: 'm', uB: 'm', uM: 'm', uT: 'm', uout: 'm', places: PL.value }); render(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { K.forEach(function (k) { F[k].value = ''; }); render(); F.A.focus(); return; }
    if (b.dataset.act === 'reset') { setState({ A: DEF.A, B: DEF.B, M: DEF.M, T: DEF.T, uout: 'm', places: '4' }); render(); F.A.focus(); }
  });
  K.forEach(function (k) { F[k].addEventListener('input', render); U[k].addEventListener('change', render); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setState({ A: DEF.A, B: DEF.B, M: DEF.M, T: DEF.T, uout: 'm', places: '4' }); render();
})();
