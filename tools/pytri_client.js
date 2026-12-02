/* Elecmetric Right Triangle Calculator: page script for Mode 03 (Right Triangle Analysis). Inlined by tools/pytri_page.js after quad_engine.js, sqrt_engine.js, pyth_engine.js and pytri_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythTri, K = ['a', 'b', 'c'], KEY = 'elecmetric.pyth.mode03.history';
  var F = { a: $('pt-a'), b: $('pt-b'), c: $('pt-c') }, U = { a: $('pt-ua'), b: $('pt-ub'), c: $('pt-uc') }, UO = $('pt-uo'), PL = $('pt-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('pt-dia');
  var H = [], last = null, timer = 0, DEF = { a: '3', b: '4', c: '' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d\u221a(])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function state() { return { a: F.a.value, b: F.b.value, c: F.c.value, ua: U.a.value, ub: U.b.value, uc: U.c.value, uout: UO.value, places: PL.value }; }
  function setState(s) { K.forEach(function (k) { F[k].value = s[k] || ''; U[k].value = s['u' + k] || 'm'; }); UO.value = s.uout || 'm'; PL.value = String(s.places || '4'); }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.i && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten analyses appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(field) { K.forEach(function (k) { var b = k === field; F[k].classList.toggle('bad', b); F[k].setAttribute('aria-invalid', String(b)); }); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function preview() { var s = state(), f = K.filter(function (k) { return s[k].trim() !== ''; }); $('ns-q').textContent = f.length === 3 ? 'a\u00b2 + b\u00b2 = c\u00b2 ?' : f.length === 2 ? 'sides, angles, area, radii' : 'enter two or three sides'; }

  /* scale diagram: C bottom left (right angle), A bottom right, B top left. Side b is the base, a is the upright, c the hypotenuse. */
  function diagram(r) {
    if (!r) { dia.innerHTML = ''; return; }
    var W = 460, Hh = 270, padL = 120, padR = 50, padT = 40, padB = 50, gw = r.geom.b, gh = r.geom.a, big = Math.max(gw, gh), lw = Math.max(gw, big * 0.07), lh = Math.max(gh, big * 0.07), clamped = lw !== gw || lh !== gh;
    var s = Math.min((W - padL - padR) / lw, (Hh - padT - padB) / lh), x0 = padL + ((W - padL - padR) - lw * s) / 2, y0 = Hh - padB, x1 = x0 + lw * s, y1 = y0 - lh * s, ra = Math.min(16, lw * s * 0.3, lh * s * 0.3);
    function lab(k, nm) { var q = r.sides[k], ex = q.exact.length <= 14 ? q.exact + (q.decimalExact ? '' : ' \u2248 ' + q.decimal) : '\u2248 ' + q.decimal; return nm + ' = ' + ex + ' ' + r.unit; }
    function ang(x) { return x.exact ? x.deg + '\u00b0' : '\u2248 ' + x.deg + '\u00b0'; }
    function cls(k) { return r.given.indexOf(k) >= 0 ? 'pd-given' : 'pd-miss'; }
    function tcl(k) { return r.given.indexOf(k) >= 0 ? '' : 'pd-miss-t'; }
    var labC = mn(lab('c', 'c')), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, hx = Math.max(8, Math.min(mx + 12, W - 8 - labC.length * 7.8)), hy = my - 10;
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Right triangle ABC with the right angle at C. ' + esc(r.sentence) + '">' +
      '<polygon class="pd-fill" points="' + x0 + ',' + y0 + ' ' + x1 + ',' + y0 + ' ' + x0 + ',' + y1 + '"/>' +
      '<line class="' + cls('b') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '"/><line class="' + cls('a') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '"/><line class="' + cls('c') + '" x1="' + x1 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '"/>' +
      '<path class="pd-ra" d="M' + (x0 + ra) + ' ' + y0 + ' V' + (y0 - ra) + ' H' + x0 + '"/>' +
      '<text x="' + mx + '" y="' + (y0 + 38) + '" text-anchor="middle" class="' + tcl('b') + '">' + esc(mn(lab('b', 'b'))) + '</text>' +
      '<text x="' + (x0 - 12) + '" y="' + my + '" text-anchor="end" class="' + tcl('a') + '">' + esc(mn(lab('a', 'a'))) + '</text>' +
      '<text x="' + hx + '" y="' + hy + '" class="' + tcl('c') + '">' + esc(labC) + '</text>' +
      '<text x="' + (x0 - 8) + '" y="' + (y0 + 18) + '" text-anchor="end">C 90\u00b0</text>' +
      '<text x="' + (x1 + 8) + '" y="' + (y0 + 18) + '" text-anchor="start">A ' + esc(mn(ang(r.angles.A))) + '</text>' +
      '<text x="' + (x0 - 8) + '" y="' + (y1 - 8) + '" text-anchor="end">B ' + esc(mn(ang(r.angles.B))) + '</text></svg>';
    dia.innerHTML = svg + '<p class="note">Drawn to scale. Angle A is opposite side a and angle B is opposite side b. Calculated sides are orange.' + (clamped ? ' A very short side is drawn with a minimum width so that it stays visible.' : '') + '</p>';
  }
  function fail(r) {
    mark(r.field || null); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = r.impossible || r.notRight ? '<div class="res"><div class="big"><span class="rbig">' + (r.notRight ? 'Not a right triangle' : 'No such triangle') + '</span>' + flag(r.notRight ? 'see Mode 02' : 'hypotenuse must be longest', true) + '</div></div>' : '';
    ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two or three sides to see the working.</p>'; diagram(null); preview();
  }
  function render() {
    var s = state(), r = P.solve(s);
    if (!r.ok) return fail(r);
    mark(null); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var an = ['A', 'B', 'C'].map(function (k) { var x = r.angles[k]; return '<tr>' + td('Angle ' + k + (k === 'C' ? ' (right angle)' : ''), 'l') + td((x.exact ? '' : '\u2248 ') + x.deg + '\u00b0', 'r') + td((x.exact || /\u03c0/.test(x.rad) ? '' : '\u2248 ') + x.rad) + td((x.exact ? '' : '\u2248 ') + x.dms) + '</tr>'; });
    var props = r.rows.filter(function (x) { return !/^(Angle|Right angle)/.test(x[0]); }).map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.title)) + '</span>' + flag(r.angles.A.exact ? 'exact angles' : 'right triangle', false) + cp(r.angles.A.deg + '\u00b0, ' + r.angles.B.deg + '\u00b0', 'Copy the angles') + '</div>' +
      '<div class="sub">Area ' + esc(mn(r.area.exact + ' ' + r.unit + '\u00b2' + (r.area.decimalExact ? '' : ' \u2248 ' + r.area.decimal))) + ' \u00b7 hypotenuse ' + esc(mn(r.sides.c.exact + ' ' + r.unit + (r.sides.c.decimalExact ? '' : ' \u2248 ' + r.sides.c.decimal))) + '</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + '<h3>Angles</h3>' + table(['Angle', 'Degrees', 'Radians', 'Degrees, minutes, seconds'], an) + '<h3>Sides and properties</h3>' + table(['Quantity', 'Result', 'Formula or note'], props) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated in the browser by Elecmetric Right Triangle Calculator, Mode 03 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'right-triangle-analysis.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setState({ a: ex.a, b: ex.b, c: ex.c, ua: ex.ua, ub: ex.ub, uc: ex.uc, uout: ex.uout, places: PL.value }); render(); } return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { K.forEach(function (k) { F[k].value = ''; }); render(); F.a.focus(); return; }
    if (b.dataset.act === 'reset') { setState({ a: DEF.a, b: DEF.b, c: DEF.c, uout: 'm', places: '4' }); render(); F.a.focus(); }
  });
  K.forEach(function (k) { F[k].addEventListener('input', render); U[k].addEventListener('change', render); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setState({ a: DEF.a, b: DEF.b, c: DEF.c, uout: 'm', places: '4' }); render();
})();
