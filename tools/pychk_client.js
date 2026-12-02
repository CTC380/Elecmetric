/* Elecmetric Right Triangle Calculator: page script for Mode 02 (Right Triangle Checker). Inlined by tools/pychk_page.js after quad_engine.js, sqrt_engine.js, pyth_engine.js and pychk_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythCheck, K = ['a', 'b', 'c'], KEY = 'elecmetric.pyth.mode02.history';
  var F = { a: $('pc-a'), b: $('pc-b'), c: $('pc-c'), tol: $('pc-tol') }, U = { a: $('pc-ua'), b: $('pc-ub'), c: $('pc-uc') }, UO = $('pc-uo'), PL = $('pc-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('pc-dia');
  var H = [], last = null, timer = 0, DEF = { a: '8', b: '15', c: '17', tol: '' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d\u221a(])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function state() { return { a: F.a.value, b: F.b.value, c: F.c.value, tol: F.tol.value, ua: U.a.value, ub: U.b.value, uc: U.c.value, uout: UO.value, places: PL.value }; }
  function setState(s) { K.forEach(function (k) { F[k].value = s[k] || ''; U[k].value = s['u' + k] || 'm'; }); F.tol.value = s.tol || ''; UO.value = s.uout || 'm'; PL.value = String(s.places || '4'); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.i && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten checks appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(field) { ['a', 'b', 'c', 'tol'].forEach(function (k) { var b = k === field; F[k].classList.toggle('bad', b); F[k].setAttribute('aria-invalid', String(b)); }); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function preview() { var s = state(); $('ns-q').textContent = [s.a, s.b, s.c].map(function (v) { return v.trim() === '' ? '?' : mn(v.trim()); }).join(' , ') + '  \u2192  right?'; }

  /* scale diagram: the longest side is the base, the two shorter sides meet at the apex, where the largest angle sits */
  function diagram(r) {
    if (!r || !r.geom) { dia.innerHTML = r ? '<p class="note">No diagram: ' + (r.inequality === 'degenerate' ? 'the three points lie on one straight line.' : 'no triangle has these sides.') + '</p>' : ''; return; }
    var W = 460, Hh = 250, padX = 50, padT = 34, padB = 46, g = r.geom, s = Math.min((W - 2 * padX), (Hh - padT - padB) / Math.max(g.ay, 0.05)), s2 = Math.min(s, W - 2 * padX);
    var x0 = padX + ((W - 2 * padX) - s2) / 2, y0 = Hh - padB, x1 = x0 + s2, ax = x0 + g.ax * s2, ay = y0 - g.ay * s2, right = r.verdict === 'right';
    function lab(v) { var m = /^(\d+)\/(\d+)$/.exec(v); return (m ? '\u2248 ' + (+m[1] / +m[2]).toFixed(Math.min(r.places, 6)).replace(/\.?0+$/, '') : v) + ' ' + r.unit; }
    var ang = r.angleMax, arc = '';
    if (right) { var q = Math.min(16, 0.25 * Math.min(g.r1, g.r2) * s2), ux1 = (x0 - ax), uy1 = (y0 - ay), l1 = Math.hypot(ux1, uy1), ux2 = (x1 - ax), uy2 = (y0 - ay), l2 = Math.hypot(ux2, uy2), p1x = ax + ux1 / l1 * q, p1y = ay + uy1 / l1 * q, p2x = ax + ux2 / l2 * q, p2y = ay + uy2 / l2 * q; arc = '<path class="pd-ra" d="M' + p1x + ' ' + p1y + ' L' + (p1x + p2x - ax) + ' ' + (p1y + p2y - ay) + ' L' + p2x + ' ' + p2y + '"/>'; }
    var lx = (x0 + ax) / 2 - 10, ly = (y0 + ay) / 2, rx = (x1 + ax) / 2 + 10, ry = (y0 + ay) / 2;
    var angTxt = (right ? '90\u00b0' : '\u2248 ' + ang.toFixed(2) + '\u00b0');
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Triangle drawn to scale. ' + esc(r.title) + '. Largest angle ' + esc(angTxt) + '.">' +
      '<polygon class="pd-fill" points="' + x0 + ',' + y0 + ' ' + x1 + ',' + y0 + ' ' + ax + ',' + ay + '"/>' +
      '<line class="pd-given" x1="' + x0 + '" y1="' + y0 + '" x2="' + ax + '" y2="' + ay + '"/><line class="pd-given" x1="' + x1 + '" y1="' + y0 + '" x2="' + ax + '" y2="' + ay + '"/><line class="pd-miss" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '"/>' + arc +
      '<text x="' + (x0 + x1) / 2 + '" y="' + (y0 + 22) + '" text-anchor="middle" class="pd-miss-t">' + esc(mn(r.names.L + ' = ' + lab(r.labels.L) + ' (longest)')) + '</text>' +
      '<text x="' + lx + '" y="' + ly + '" text-anchor="end">' + esc(mn(r.names.s1 + ' = ' + lab(r.labels.s1))) + '</text><text x="' + rx + '" y="' + ry + '" text-anchor="start">' + esc(mn(r.names.s2 + ' = ' + lab(r.labels.s2))) + '</text>' +
      '<text x="' + ax + '" y="' + Math.max(16, ay - 10) + '" text-anchor="middle" class="pd-miss-t">' + esc(angTxt) + '</text></svg>';
    dia.innerHTML = svg + '<p class="note">Drawn to scale from the exact sides. The longest side, the only one that can be a hypotenuse, is the orange base. The angle shown is the largest angle, opposite it.</p>';
  }
  function fail(r) {
    mark(r.field || null); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the three sides to see the working.</p>'; diagram(null); preview();
  }
  function render() {
    var s = state(), r = P.solve(s);
    if (!r.ok) return fail(r);
    mark(null); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var rows = r.rows.map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var good = r.verdict === 'right';
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.verdict === 'right' ? '\u2713 ' + r.title : r.title)) + '</span>' + flag(r.verdict === 'right' ? 'Verified exactly' : r.verdict === 'degenerate' || r.verdict === 'invalid' ? 'not a triangle' : r.withinTol === true ? 'not exactly right' : 'not right', !good && (r.verdict === 'degenerate' || r.verdict === 'invalid')) + (r.withinTol === true ? flag('right within tolerance', false) : r.withinTol === false ? flag('outside tolerance', true) : '') + cp(r.title, 'Copy the verdict') + '</div>' +
      '<div class="sub">' + (r.sums.lhs !== null ? esc(mn('s1\u00b2 + s2\u00b2 = ' + r.sums.lhs + '   L\u00b2 = ' + r.sums.rhs + '   (' + r.unit + '\u00b2)')) : esc('s1 + s2 = ' + r.sums.sum + ' ' + r.unit + '   L = ' + r.sums.longest + ' ' + r.unit)) + '</div></div>';
    out.innerHTML = big + table(['Quantity', 'Result', 'Note'], rows) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nChecked exactly in the browser by Elecmetric Right Triangle Calculator, Mode 02 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'right-triangle-check.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setState({ a: ex.a, b: ex.b, c: ex.c, tol: ex.tol, ua: ex.ua, ub: ex.ub, uc: ex.uc, uout: ex.uout, places: PL.value }); render(); } return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { K.forEach(function (k) { F[k].value = ''; }); F.tol.value = ''; render(); F.a.focus(); return; }
    if (b.dataset.act === 'reset') { setState({ a: DEF.a, b: DEF.b, c: DEF.c, uout: 'm', places: '4' }); render(); F.a.focus(); }
  });
  ['a', 'b', 'c', 'tol'].forEach(function (k) { F[k].addEventListener('input', render); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  K.forEach(function (k) { U[k].addEventListener('change', render); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setState({ a: DEF.a, b: DEF.b, c: DEF.c, uout: 'm', places: '4' }); render();
})();
