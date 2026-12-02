/* Elecmetric Right Triangle Calculator: page script for Mode 04 (2D Diagonal Calculator). Inlined by tools/pydiag_page.js after quad_engine.js, sqrt_engine.js, pyth_engine.js, pytri_engine.js and pydiag_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythDiag, K = ['L', 'W', 'D'], KEY = 'elecmetric.pyth.mode04.history';
  var F = { L: $('pd-L'), W: $('pd-W'), D: $('pd-D') }, U = { L: $('pd-uL'), W: $('pd-uW'), D: $('pd-uD') }, UO = $('pd-uo'), PL = $('pd-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('pd-dia');
  var H = [], last = null, timer = 0, DEF = { L: '800', W: '600', D: '' }, mem = { L: '800', W: '600', D: '1000' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d\u221a(])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function state() { return { L: F.L.value, W: F.W.value, D: F.D.value, uL: U.L.value, uW: U.W.value, uD: U.D.value, uout: UO.value, places: PL.value }; }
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
    $('ns-q').textContent = miss.length === 1 ? (miss[0] === 'D' ? 'D = \u221a(L\u00b2 + W\u00b2)' : miss[0] + ' = \u221a(D\u00b2 \u2212 ' + (miss[0] === 'L' ? 'W' : 'L') + '\u00b2)') : 'L\u00b2 + W\u00b2 = D\u00b2';
    Array.prototype.forEach.call(document.querySelectorAll('#ns .py-find .chipb'), function (b) { b.setAttribute('aria-pressed', String(miss.length === 1 && b.dataset.find === miss[0])); });
  }

  /* scale diagram: rectangle with both diagonals; length along the base, width upright */
  function diagram(r) {
    if (!r) { dia.innerHTML = ''; return; }
    var W = 620, Hh = 290, padL = 150, padR = 170, padT = 36, padB = 56, gl = r.geom.L, gw = r.geom.W, big = Math.max(gl, gw), lw = Math.max(gl, big * 0.07), lh = Math.max(gw, big * 0.07), clamped = lw !== gl || lh !== gw;
    var s = Math.min((W - padL - padR) / lw, (Hh - padT - padB) / lh), x0 = padL + ((W - padL - padR) - lw * s) / 2, y0 = Hh - padB, x1 = x0 + lw * s, y1 = y0 - lh * s, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    function short(x) { return x.exact.length <= 14 ? x.exact + (x.decimalExact ? '' : ' \u2248 ' + x.decimal) : '\u2248 ' + x.decimal; }
    function cls(k) { return r.given.indexOf(k) >= 0 ? 'pd-given' : 'pd-miss'; }
    function tcl(k) { return r.given.indexOf(k) >= 0 ? '' : 'pd-miss-t'; }
    var dl = mn('D = ' + short(r.dims.D) + ' ' + r.unit), ang = r.angles.betweenAcute, al = r.angles.withLength;
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Rectangle with both diagonals. ' + esc(r.sentence) + '">' +
      '<rect class="pd-fill" x="' + x0 + '" y="' + y1 + '" width="' + (x1 - x0) + '" height="' + (y0 - y1) + '"/>' +
      '<line class="' + cls('L') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '"/><line class="' + cls('L') + '" x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y1 + '"/>' +
      '<line class="' + cls('W') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '"/><line class="' + cls('W') + '" x1="' + x1 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '"/>' +
      '<line class="' + cls('D') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '"/><line class="' + cls('D') + '" x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y0 + '" stroke-dasharray="7 5"/>' +
      '<circle cx="' + mx + '" cy="' + my + '" r="3.5" fill="currentColor"/>' +
      '<text x="' + mx + '" y="' + (y0 + 22) + '" text-anchor="middle" class="' + tcl('L') + '">' + esc(mn('L = ' + short(r.dims.L) + ' ' + r.unit)) + '</text>' +
      '<text x="' + (x0 - 10) + '" y="' + my + '" text-anchor="end" class="' + tcl('W') + '">' + esc(mn('W = ' + short(r.dims.W) + ' ' + r.unit)) + '</text>' +
      '<text x="' + mx + '" y="' + (y1 - 12) + '" text-anchor="middle" class="' + tcl('D') + '">' + esc(dl + '  (both diagonals)') + '</text>' +
      '<text x="' + (x1 + 10) + '" y="' + (my - 8) + '" text-anchor="start">' + esc(mn((ang.exact ? '' : '\u2248 ') + ang.deg + '\u00b0')) + '</text><text x="' + (x1 + 10) + '" y="' + (my + 10) + '" text-anchor="start">between diagonals</text></svg>';
    dia.innerHTML = svg + '<p class="note">Drawn to scale. Both diagonals are equal and cross at their midpoints. Calculated values are orange; the dashed line is the second diagonal.' + (clamped ? ' A very short side is drawn with a minimum width so that it stays visible.' : '') + '</p>';
  }
  function fail(r) {
    mark(r.field || null); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = r.impossible ? '<div class="res"><div class="big"><span class="rbig">No such rectangle</span>' + flag('diagonal must be longest', true) + '</div></div>' : '';
    ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two values to see the working.</p>'; diagram(null); preview();
  }
  function render() {
    var s = state(); K.forEach(function (k) { if (s[k].trim() !== '') mem[k] = s[k].trim(); });
    var r = P.solve(s);
    if (!r.ok) return fail(r);
    mark(null); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var a = r.angles, angRows = [['Diagonal with the length', a.withLength], ['Diagonal with the width', a.withWidth], ['Between the diagonals, acute', a.betweenAcute], ['Between the diagonals, obtuse', a.betweenObtuse]].map(function (x) { return '<tr>' + td(x[0], 'l') + td((x[1].exact ? '' : '\u2248 ') + x[1].deg + '\u00b0', 'r') + td((x[1].exact || /\u03c0/.test(x[1].rad) ? '' : '\u2248 ') + x[1].rad) + td((x[1].exact ? '' : '\u2248 ') + x[1].dms) + '</tr>'; });
    var props = r.rows.filter(function (x) { return !/^(Diagonal with|Angle between)/.test(x[0]); }).map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var ou = r.otherUnits.map(function (o) { return '<tr>' + td(o.unit, 'l') + td(o.exact + ' ' + o.unit + (o.decimalExact ? '' : ' \u2248 ' + o.decimal + ' ' + o.unit), 'r') + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.title)) + '</span>' + flag(r.dims[r.found].decimalExact ? 'exact' : 'irrational', false) + cp(r.dims[r.found].exact + ' ' + r.unit, 'Copy the exact result') + '</div>' +
      '<div class="sub">' + (r.dims[r.found].decimalExact ? 'Decimal (exact): ' : 'Decimal \u2248 ') + esc(r.dims[r.found].decimal) + ' ' + esc(r.unit) + ' \u00b7 area ' + esc(mn(r.area.exact + ' ' + r.unit + '\u00b2')) + '</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + '<h3>Dimensions and properties</h3>' + table(['Quantity', 'Result', 'Formula or note'], props) + '<h3>Angles</h3>' + table(['Angle', 'Degrees', 'Radians', 'Degrees, minutes, seconds'], angRows) +
      '<h3>Diagonal in other units</h3>' + table(['Unit', 'Diagonal D'], ou) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Right Triangle Calculator, Mode 04 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'rectangle-diagonal.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function find(k) { K.forEach(function (x) { if (x === k) F[x].value = ''; else if (F[x].value.trim() === '') F[x].value = mem[x] || DEF[x] || '1'; }); render(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setState({ L: ex.L, W: ex.W, D: ex.D, uL: ex.uL, uW: ex.uW, uD: ex.uD || ex.uout, uout: ex.uout, places: PL.value }); render(); } return; }
    if (b.dataset.find) { find(b.dataset.find); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { K.forEach(function (k) { F[k].value = ''; }); render(); F.L.focus(); return; }
    if (b.dataset.act === 'reset') { mem = { L: '800', W: '600', D: '1000' }; setState({ L: DEF.L, W: DEF.W, D: DEF.D, uL: 'mm', uW: 'mm', uD: 'mm', uout: 'mm', places: '4' }); render(); F.L.focus(); }
  });
  K.forEach(function (k) { F[k].addEventListener('input', render); U[k].addEventListener('change', render); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setState({ L: DEF.L, W: DEF.W, D: DEF.D, uL: 'mm', uW: 'mm', uD: 'mm', uout: 'mm', places: '4' }); render();
})();
