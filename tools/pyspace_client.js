/* Elecmetric Right Triangle Calculator: page script for Mode 05 (3D Space Diagonal Calculator). Inlined by tools/pyspace_page.js after quad_engine.js, sqrt_engine.js, pyth_engine.js, pytri_engine.js and pyspace_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythSpace, K = ['L', 'W', 'H', 'D'], KEY = 'elecmetric.pyth.mode05.history';
  var F = {}, U = {}; K.forEach(function (k) { F[k] = $('ps-' + k); U[k] = $('ps-u' + k); });
  var UO = $('ps-uo'), PL = $('ps-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('ps-dia');
  var H = [], last = null, timer = 0, DEF = { L: '3', W: '4', H: '12', D: '' }, mem = { L: '3', W: '4', H: '12', D: '13' };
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
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(field) { K.forEach(function (k) { var b = k === field; F[k].classList.toggle('bad', b); F[k].setAttribute('aria-invalid', String(b)); }); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function preview() {
    var s = state(), miss = K.filter(function (k) { return s[k].trim() === ''; });
    $('ns-q').textContent = miss.length === 1 ? (miss[0] === 'D' ? 'D = \u221a(L\u00b2 + W\u00b2 + H\u00b2)' : miss[0] + ' = \u221a(D\u00b2 \u2212 the other two squares)') : 'D\u00b2 = L\u00b2 + W\u00b2 + H\u00b2';
    Array.prototype.forEach.call(document.querySelectorAll('#ns .py-find .chipb'), function (b) { b.setAttribute('aria-pressed', String(miss.length === 1 && b.dataset.find === miss[0])); });
  }

  /* oblique sketch of the box: front face L x H, depth W drawn at 45 degrees and reduced to 0.35, all scaled from the exact lengths. Space diagonal orange, base-face diagonal dashed. */
  function diagram(r) {
    if (!r) { dia.innerHTML = ''; return; }
    var W = 680, Hh = 340, padL = 170, padR = 150, padT = 46, padB = 56, g = r.geom, q = 0.35, gl = g.L, gw = g.W, gh = g.H, big = Math.max(gl, gw, gh), l = Math.max(gl, big * 0.07), w = Math.max(gw, big * 0.07), h = Math.max(gh, big * 0.07), clamped = l !== gl || w !== gw || h !== gh;
    var s = Math.min((W - padL - padR) / (l + q * w), (Hh - padT - padB) / (h + q * w)), x0 = padL, y0 = Hh - padB, fl = l * s, fh = h * s, dx = q * w * s, dy = q * w * s;
    var A = [x0, y0], B = [x0 + fl, y0], C = [x0 + fl, y0 - fh], D = [x0, y0 - fh], A2 = [A[0] + dx, A[1] - dy], B2 = [B[0] + dx, B[1] - dy], C2 = [C[0] + dx, C[1] - dy], D2 = [D[0] + dx, D[1] - dy];
    function ln(p, p2, cls, extra) { return '<line class="' + cls + '" x1="' + p[0] + '" y1="' + p[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '"' + (extra || '') + '/>'; }
    function short(x) { return x.exact.length <= 14 ? x.exact + (x.decimalExact ? '' : ' \u2248 ' + x.decimal) : '\u2248 ' + x.decimal; }
    function cls(k) { return r.given.indexOf(k) >= 0 ? 'pd-given' : 'pd-miss'; }
    function tcl(k) { return r.given.indexOf(k) >= 0 ? '' : 'pd-miss-t'; }
    var dl = mn('D = ' + short(r.dims.D) + ' ' + r.unit);
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Rectangular box with its space diagonal. ' + esc(r.sentence) + '">' +
      '<polygon class="pd-fill" points="' + A + ' ' + B + ' ' + C + ' ' + D + '"/><polygon class="pd-fill" points="' + D + ' ' + C + ' ' + C2 + ' ' + D2 + '"/><polygon class="pd-fill" points="' + B + ' ' + B2 + ' ' + C2 + ' ' + C + '"/>' +
      ln(A, B, cls('L')) + ln(D, C, cls('L')) + ln(D2, C2, cls('L')) + ln(A2, B2, cls('L'), ' stroke-dasharray="5 4"') +
      ln(A, D, cls('H')) + ln(B, C, cls('H')) + ln(B2, C2, cls('H')) + ln(A2, D2, cls('H'), ' stroke-dasharray="5 4"') +
      ln(A, A2, cls('W'), ' stroke-dasharray="5 4"') + ln(B, B2, cls('W')) + ln(C, C2, cls('W')) + ln(D, D2, cls('W')) +
      ln(A, B2, 'pd-ra', ' stroke-dasharray="3 4"') + ln(A, C2, cls('D'), ' stroke-width="4.5"') +
      '<circle cx="' + A[0] + '" cy="' + A[1] + '" r="4" fill="currentColor"/><circle cx="' + C2[0] + '" cy="' + C2[1] + '" r="4" fill="currentColor"/>' +
      '<text x="' + (A[0] + B[0]) / 2 + '" y="' + (A[1] + 24) + '" text-anchor="middle" class="' + tcl('L') + '">' + esc(mn('L = ' + short(r.dims.L) + ' ' + r.unit)) + '</text>' +
      '<text x="' + (A[0] - 12) + '" y="' + (A[1] + D[1]) / 2 + '" text-anchor="end" class="' + tcl('H') + '">' + esc(mn('H = ' + short(r.dims.H) + ' ' + r.unit)) + '</text>' +
      '<text x="' + (B[0] + dx + 12) + '" y="' + ((B[1] + B2[1]) / 2 + 4) + '" text-anchor="start" class="' + tcl('W') + '">' + esc(mn('W = ' + short(r.dims.W) + ' ' + r.unit)) + '</text>' +
      '<text x="' + (C2[0] + 12) + '" y="' + (C2[1] - 4) + '" text-anchor="start" class="' + tcl('D') + '">' + esc(dl) + '</text>' +
      '<text x="' + (A[0] - 12) + '" y="' + (A[1] - 10) + '" text-anchor="end">corner (0, 0, 0)</text></svg>';
    dia.innerHTML = svg + '<p class="note">An oblique sketch scaled from the exact lengths; the depth W is drawn at 45\u00b0 and reduced to 0.35 of its length, as in any oblique drawing. The space diagonal is the thick orange line, the dotted line is the diagonal of the base.' + (clamped ? ' A very short dimension is drawn with a minimum length so that it stays visible.' : '') + '</p>';
  }
  function fail(r) {
    mark(r.field || null); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = r.impossible ? '<div class="res"><div class="big"><span class="rbig">No such box</span>' + flag('diagonal must be longest', true) + '</div></div>' : '';
    ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter three values to see the working.</p>'; diagram(null); preview();
  }
  function render() {
    var s = state(); K.forEach(function (k) { if (s[k].trim() !== '') mem[k] = s[k].trim(); });
    var r = P.solve(s);
    if (!r.ok) return fail(r);
    mark(null); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var a = r.angles, ang = function (x) { return '<td class="r">' + esc(mn((x.exact ? '' : '\u2248 ') + x.deg + '\u00b0')) + '</td>' + td((x.exact || /\u03c0/.test(x.rad) ? '' : '\u2248 ') + x.rad) + td((x.exact ? '' : '\u2248 ') + x.dms); };
    var angRows = [['With edge L', a.edgeL], ['With edge W', a.edgeW], ['With edge H', a.edgeH], ['With the L \u00d7 W face (base)', a.faceLW], ['With the L \u00d7 H face (front)', a.faceLH], ['With the W \u00d7 H face (side)', a.faceWH]].map(function (x) { return '<tr>' + td(x[0], 'l') + ang(x[1]) + '</tr>'; });
    var props = r.rows.map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var br = [['Length L', r.dims.L, r.squares.L], ['Width W', r.dims.W, r.squares.W], ['Height H', r.dims.H, r.squares.H]].map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1].exact + ' ' + r.unit + (x[1].decimalExact ? '' : ' \u2248 ' + x[1].decimal), 'r') + td(x[2] + ' ' + r.unit + '\u00b2') + '</tr>'; });
    br.push('<tr>' + td('Sum of squares', 'l') + td('', 'r') + td(r.squares.D + ' ' + r.unit + '\u00b2') + '</tr>'); br.push('<tr>' + td('Space diagonal D = \u221a(sum)', 'l') + td(r.dims.D.exact + ' ' + r.unit + (r.dims.D.decimalExact ? '' : ' \u2248 ' + r.dims.D.decimal), 'r') + td('') + '</tr>');
    var ou = r.otherUnits.map(function (o) { return '<tr>' + td(o.unit, 'l') + td(o.exact + ' ' + o.unit + (o.decimalExact ? '' : ' \u2248 ' + o.decimal + ' ' + o.unit), 'r') + '</tr>'; });
    var fv = r.found === 'D' ? r.dims.D : r.dims[r.found];
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.title)) + '</span>' + flag(fv.decimalExact ? 'exact' : 'irrational', false) + cp(fv.exact + ' ' + r.unit, 'Copy the exact result') + '</div>' +
      '<div class="sub">' + (fv.decimalExact ? 'Decimal (exact): ' : 'Decimal \u2248 ') + esc(fv.decimal) + ' ' + esc(r.unit) + ' \u00b7 volume ' + esc(mn(r.volume.exact + ' ' + r.unit + '\u00b3')) + '</div></div>';
    out.innerHTML = big + '<h3>Dimensions, diagonals and properties</h3>' + table(['Quantity', 'Result', 'Formula or note'], props) + '<h3>Measurement breakdown</h3>' + table(['Measurement', 'Value', 'Squared'], br) +
      '<h3>Angles of the space diagonal</h3>' + table(['Angle', 'Degrees', 'Radians', 'Degrees, minutes, seconds'], angRows) + '<h3>Space diagonal in other units</h3>' + table(['Unit', 'Space diagonal D'], ou) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Right Triangle Calculator, Mode 05 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'space-diagonal.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function find(k) { K.forEach(function (x) { if (x === k) F[x].value = ''; else if (F[x].value.trim() === '') F[x].value = mem[x] || DEF[x] || '1'; }); render(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setState({ L: ex.L, W: ex.W, H: ex.H, D: ex.D, uL: ex.uL, uW: ex.uW, uH: ex.uH, uD: ex.uD || ex.uout, uout: ex.uout, places: PL.value }); render(); } return; }
    if (b.dataset.find) { find(b.dataset.find); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { K.forEach(function (k) { F[k].value = ''; }); render(); F.L.focus(); return; }
    if (b.dataset.act === 'reset') { mem = { L: '3', W: '4', H: '12', D: '13' }; setState({ L: DEF.L, W: DEF.W, H: DEF.H, D: DEF.D, uout: 'm', places: '4' }); render(); F.L.focus(); }
  });
  K.forEach(function (k) { F[k].addEventListener('input', render); U[k].addEventListener('change', render); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setState({ L: DEF.L, W: DEF.W, H: DEF.H, D: DEF.D, uout: 'm', places: '4' }); render();
})();
