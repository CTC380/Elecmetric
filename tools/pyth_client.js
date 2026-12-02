/* Elecmetric Right Triangle Calculator: page script for Mode 01 (Pythagorean Solver). Inlined by tools/pyth_page.js after tools/quad_engine.js, tools/sqrt_engine.js and tools/pyth_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythSolver, K = ['a', 'b', 'c'], KEY = 'elecmetric.pyth.mode01.history';
  var F = { a: $('py-a'), b: $('py-b'), c: $('py-c') }, U = { a: $('py-ua'), b: $('py-ub'), c: $('py-uc') }, UO = $('py-uo'), PL = $('py-pl'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), dia = $('py-dia');
  var H = [], last = null, timer = 0, DEF = { a: '3', b: '4', c: '' }, mem = { a: '3', b: '4', c: '5' };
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
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function mark(field) { K.forEach(function (k) { var b = k === field; F[k].classList.toggle('bad', b); F[k].setAttribute('aria-invalid', String(b)); }); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function preview() {
    var s = state(), t = K.filter(function (k) { return s[k].trim() !== ''; }), miss = K.filter(function (k) { return s[k].trim() === ''; });
    $('ns-q').textContent = miss.length === 1 ? (miss[0] === 'c' ? 'c = \u221a(a\u00b2 + b\u00b2)' : miss[0] + ' = \u221a(c\u00b2 \u2212 ' + (miss[0] === 'a' ? 'b' : 'a') + '\u00b2)') : 'a\u00b2 + b\u00b2 = c\u00b2';
    Array.prototype.forEach.call(document.querySelectorAll('#ns .py-find .chipb'), function (b) { b.setAttribute('aria-pressed', String(miss.length === 1 && b.dataset.find === miss[0])); });
  }

  /* proportional diagram: legs a (base) and b (upright), hypotenuse c, right angle at the lower left. The side being found is drawn in orange. */
  function diagram(r) {
    if (!r) { dia.innerHTML = ''; return; }
    var W = 460, Hh = 250, padL = 120, padR = 40, padV = 46, ga = r.geom.a, gb = r.geom.b, big = Math.max(ga, gb), la = Math.max(ga, big * 0.07), lb = Math.max(gb, big * 0.07), clamped = la !== ga || lb !== gb;
    var s = Math.min((W - padL - padR) / la, (Hh - 2 * padV) / lb), x0 = padL + ((W - padL - padR) - la * s) / 2, y0 = Hh - padV, x1 = x0 + la * s, y1 = y0 - lb * s, m = r.missing;
    function cls(k) { return r.sides[k].given ? 'pd-given' : 'pd-miss'; }
    /* a long exact radical would run off the drawing: label such a side with its decimal instead */
    function lab(k) { var q = r.sides[k], short = q.exact.length <= 14; return k + (short ? ' = ' + q.exact + (q.decimalExact || q.perfect ? '' : ' \u2248 ' + q.decimal) : ' \u2248 ' + q.decimal) + ' ' + r.unit; }
    var ra = Math.min(16, la * s * 0.3, lb * s * 0.3), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = lb * s, ny = la * s, nl = Math.sqrt(nx * nx + ny * ny) || 1;
    var labC = mn(lab('c')), hx = Math.max(8, Math.min(mx + 12, W - 8 - labC.length * 7.8)), hy = my - 10, anchor = 'start';
    var svg = '<svg class="py-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="Right triangle with legs a and b and hypotenuse c. ' + esc(r.sentence) + '">' +
      '<polygon class="pd-fill" points="' + x0 + ',' + y0 + ' ' + x1 + ',' + y0 + ' ' + x0 + ',' + y1 + '"/>' +
      '<line class="' + cls('a') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y0 + '"/><line class="' + cls('b') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '"/><line class="' + cls('c') + '" x1="' + x1 + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + y1 + '"/>' +
      '<path class="pd-ra" d="M' + (x0 + ra) + ' ' + y0 + ' V' + (y0 - ra) + ' H' + x0 + '"/>' +
      '<text x="' + mx + '" y="' + (y0 + 22) + '" text-anchor="middle" class="' + (m === 'a' ? 'pd-miss-t' : '') + '">' + esc(mn(lab('a'))) + '</text>' +
      '<text x="' + (x0 - 10) + '" y="' + my + '" text-anchor="end" class="' + (m === 'b' ? 'pd-miss-t' : '') + '">' + esc(mn(lab('b'))) + '</text>' +
      '<text x="' + hx + '" y="' + hy + '" text-anchor="' + anchor + '" class="' + (m === 'c' ? 'pd-miss-t' : '') + '">' + esc(labC) + '</text></svg>';
    dia.innerHTML = svg + '<p class="note">Drawn to scale from the exact sides. The side being found is orange. The small square marks the 90\u00b0 angle.' + (clamped ? ' A very short leg is drawn with a minimum width so that it stays visible.' : '') + '</p>';
  }

  function fail(r) {
    mark(r.field || null); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = r.impossible ? '<div class="res"><div class="big"><span class="rbig">No such triangle</span>' + flag('hypotenuse must be longest', true) + '</div></div>' : '';
    ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter two sides to see the working.</p>'; diagram(null); preview();
  }
  function render() {
    var s = state(); K.forEach(function (k) { if (s[k].trim() !== '') mem[k] = s[k].trim(); });
    var r = P.solve(s);
    if (!r.ok) return fail(r);
    mark(null); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var rows = r.rows.map(function (x) { return '<tr>' + td(x[0], 'l') + td(x[1], 'r') + td(x[2]) + '</tr>'; });
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.title)) + '</span>' + flag(r.perfect ? 'exact' : 'irrational', false) + (r.integerTriple ? flag('integer triple', false) : '') + cp(r.value + ' ' + r.unit, 'Copy the exact result') + '</div>' +
      '<div class="sub">' + (r.perfect && r.decimalExact ? 'Decimal (exact): ' : 'Decimal \u2248 ') + esc(r.decimal) + ' ' + esc(r.unit) + (r.perfect && r.decimalExact ? '' : ' ' + cp(r.decimal + ' ' + r.unit, 'Copy the decimal', 'Copy decimal')) + '</div></div>';
    out.innerHTML = big + (r.warnings.length ? '<p class="note ns-warn">' + r.warnings.map(esc).join(' ') + '</p>' : '') + table(['Quantity', 'Result', 'Note'], rows) + '<p class="note">' + esc(r.notes[0]) + '</p>' +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    diagram(r);
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(mn(x)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { i: s, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveTxt() { if (!last) return; var b = new Blob([last.text + '\n\nCalculated exactly in the browser by Elecmetric Right Triangle Calculator, Mode 01 (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'pythagorean-theorem.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function find(k) {
    /* leave side k blank; refill any other blank side from the last value used, so exactly two remain */
    K.forEach(function (x) { if (x === k) F[x].value = ''; else if (F[x].value.trim() === '') F[x].value = mem[x] || DEF[x] || '1'; });
    render();
  }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setState(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setState({ a: ex.a, b: ex.b, c: ex.c, ua: ex.ua, ub: ex.ub, uc: ex.uc, uout: ex.uout, places: PL.value }); render(); } return; }
    if (b.dataset.find) { find(b.dataset.find); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { K.forEach(function (k) { F[k].value = ''; }); render(); F.a.focus(); return; }
    if (b.dataset.act === 'reset') { mem = { a: '3', b: '4', c: '5' }; setState({ a: DEF.a, b: DEF.b, c: DEF.c, uout: 'm', places: '4' }); render(); F.a.focus(); }
  });
  K.forEach(function (k) { F[k].addEventListener('input', render); U[k].addEventListener('change', render); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  UO.addEventListener('change', render); PL.addEventListener('change', render);
  loadH(); drawH(); setState({ a: DEF.a, b: DEF.b, c: DEF.c, uout: 'm', places: '4' }); render();
})();
