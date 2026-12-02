/* Elecmetric Right Triangle Calculator: page script for Mode 07 (Pythagorean Triples Generator). Inlined by tools/pytriples_page.js after pytriples_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, P = window.PythTriples, KEY = 'elecmetric.pyth.mode07.history', MODES = ['list', 'search', 'euclid', 'check'];
  var F = { maxC: $('tp-maxC'), minC: $('tp-minC'), kind: $('tp-kind'), limit: $('tp-limit'), side: $('tp-side'), m: $('tp-m'), n: $('tp-n'), emax: $('tp-emax'), a: $('tp-a'), b: $('tp-b'), c: $('tp-c'), cmax: $('tp-cmax') };
  var err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist');
  var mode = 'list', offset = 0, H = [], last = null, timer = 0, csv = '';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && x.i && typeof x.e === 'string'; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten searches appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var s = JSON.stringify(x.i); if (H.length && JSON.stringify(H[0].i) === s) return; H.unshift({ i: x.i, e: x.e }); H = H.slice(0, 10); saveH(); drawH(); }
  function input() {
    var v = function (k) { return F[k].value; };
    if (mode === 'list') return { mode: 'list', maxC: v('maxC'), minC: v('minC'), kind: v('kind'), limit: v('limit'), offset: String(offset) };
    if (mode === 'search') return { mode: 'search', side: v('side') };
    if (mode === 'euclid') return { mode: 'euclid', m: v('m'), n: v('n'), maxC: v('emax') };
    return { mode: 'check', a: v('a'), b: v('b'), c: v('c'), maxC: v('cmax') };
  }
  function setInput(s) {
    mode = s.mode || 'list'; offset = Number(s.offset) || 0;
    F.maxC.value = s.mode === 'list' || !s.mode ? (s.maxC || '') : F.maxC.value; F.minC.value = s.minC || ''; F.kind.value = s.kind || 'all'; F.limit.value = s.limit || '50'; F.side.value = s.side || '';
    F.m.value = s.m || ''; F.n.value = s.n || ''; F.emax.value = s.mode === 'euclid' ? (s.maxC || '100') : '100'; F.a.value = s.a || ''; F.b.value = s.b || ''; F.c.value = s.c || ''; F.cmax.value = s.mode === 'check' ? (s.maxC || '100') : '100';
    showMode();
  }
  function showMode() {
    MODES.forEach(function (m) { $('tp-p-' + m).hidden = m !== mode; var b = document.querySelector('#ns .tp-modes [data-mode="' + m + '"]'); if (b) b.setAttribute('aria-pressed', String(m === mode)); });
    $('ns-q').textContent = { list: 'a\u00b2 + b\u00b2 = c\u00b2 with whole numbers', search: 'every triple that contains a side', euclid: 'a = m\u00b2 \u2212 n\u00b2, b = 2mn, c = m\u00b2 + n\u00b2', check: 'is it a Pythagorean triple?' }[mode];
  }
  function rowHtml(r, role) {
    return '<tr><td class="r">' + esc(r.a) + '</td><td class="r">' + esc(r.b) + '</td><td class="r">' + esc(r.c) + '</td><td>' + (r.primitive ? 'primitive' : r.k + ' \u00d7 ' + esc(r.base.join('-'))) + '</td><td>' + (role ? esc(role === 'leg' ? 'leg' : 'hypotenuse') : '') + 'm = ' + esc(r.m) + ', n = ' + esc(r.n) + (r.primitive ? '' : ' (of ' + esc(r.base.join('-')) + ')') + '</td></tr>';
  }
  function tripTable(rows, withRole) {
    if (!rows.length) return '<p class="note">None.</p>';
    return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of Pythagorean triples"><table class="ns-t"><thead><tr><th>A</th><th>B</th><th>C</th><th>Type</th><th>' + 'Euclid m, n' + '</th></tr></thead><tbody>' + rows.map(function (r) { return rowHtml(r, ''); }).join('') + '</tbody></table></div>';
  }
  function csvOf(rows) { return 'a,b,c,type,scale_k,primitive_a,primitive_b,primitive_c,euclid_m,euclid_n\n' + rows.map(function (r) { return [r.a, r.b, r.c, r.primitive ? 'primitive' : 'non-primitive', r.k, r.base[0], r.base[1], r.base[2], r.m, r.n].join(','); }).join('\n'); }
  function actions(rows, text) { csv = csvOf(rows); return '<div class="ns-act">' + cp(text, 'Copy a plain-text summary', 'Copy result') + cp(csv, 'Copy the triples as CSV', 'Copy CSV') + '<button type="button" class="btn2" data-act="save">Save as .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>'; }
  function fail(r) {
    err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty);
    ['maxC', 'minC', 'limit', 'side', 'm', 'n', 'a', 'b', 'c'].forEach(function (k) { F[k].classList.toggle('bad', r.field === k); });
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter a value to see the working.</p>';
  }
  function render() {
    var s = input(), r = P.solve(s);
    if (!r.ok) return fail(r);
    err.textContent = ''; err.classList.remove('ns-hint'); Object.keys(F).forEach(function (k) { F[k].classList.remove('bad'); });
    var html = '', rows = [], text = r.title;
    if (r.mode === 'list') {
      rows = r.rows; var from = r.offset + 1, to = r.offset + r.shown;
      html = '<div class="res"><div class="big"><span class="rbig">' + esc(r.title) + '</span>' + flag(r.counts.primitive + ' primitive \u00b7 ' + r.counts.nonprimitive + ' non-primitive', false) + '</div><div class="sub">Showing ' + (r.shown ? from + ' to ' + to : 'none') + ' of ' + r.counts.total + ', in order of hypotenuse</div></div>' + tripTable(r.rows) +
        '<div class="ns-act"><button type="button" class="btn2" data-act="prev"' + (r.offset === 0 ? ' disabled' : '') + '>Previous page</button><button type="button" class="btn2" data-act="next"' + (r.hasMore ? '' : ' disabled') + '>Next page</button></div>';
      text = r.title + '\n' + r.rows.map(function (x) { return x.a + ', ' + x.b + ', ' + x.c; }).join('\n');
    } else if (r.mode === 'search') {
      rows = r.legRows.concat(r.hypRows);
      html = '<div class="res"><div class="big"><span class="rbig">' + esc(r.title) + '</span>' + flag(r.counts.asLeg + ' as a leg \u00b7 ' + r.counts.asHypotenuse + ' as the hypotenuse', false) + '</div><div class="sub">' + esc(r.side) + ' = ' + esc(r.factors) + '</div></div>' +
        '<h3>' + esc(r.side) + ' as a leg (' + r.counts.asLeg + ')</h3>' + tripTable(r.legRows) + '<h3>' + esc(r.side) + ' as the hypotenuse (' + r.counts.asHypotenuse + ')</h3>' + tripTable(r.hypRows) + (r.capped ? '<p class="note">The first ' + r.cap + ' of each list are shown; the counts are for all of them.</p>' : '');
      text = r.title + '\nAs a leg:\n' + r.legRows.map(function (x) { return x.a + ', ' + x.b + ', ' + x.c; }).join('\n') + '\nAs the hypotenuse:\n' + r.hypRows.map(function (x) { return x.a + ', ' + x.b + ', ' + x.c; }).join('\n');
    } else if (r.mode === 'euclid' || (r.mode === 'check' && r.isTriple)) {
      rows = r.multiples; var t = r.triple;
      html = '<div class="res"><div class="big"><span class="rbig">' + esc(r.title) + '</span>' + flag(r.primitive ? 'primitive' : 'non-primitive', false) + '</div><div class="sub">Primitive root ' + esc(t.base.join(', ')) + ' \u00b7 scale ' + esc(t.k) + ' \u00b7 Euclid m = ' + esc(t.m) + ', n = ' + esc(t.n) + '</div></div>' +
        '<h3>Multiples up to hypotenuse ' + r.maxC + ' (' + r.multiplesCount + ')</h3>' + tripTable(r.multiples) + (r.multiplesMore ? '<p class="note">The first 300 multiples are shown.</p>' : '');
      text = r.title + '\n' + r.multiples.map(function (x) { return x.a + ', ' + x.b + ', ' + x.c; }).join('\n');
    } else {
      html = '<div class="res"><div class="big"><span class="rbig">' + esc(r.title) + '</span>' + flag('not a triple', true) + '</div><div class="sub">a\u00b2 + b\u00b2 = ' + esc(r.lhs) + ' but c\u00b2 = ' + esc(r.rhs) + '</div></div>'; rows = []; csv = '';
    }
    out.innerHTML = html + '<p class="note">' + esc(r.notes[0]) + '</p>' + (rows.length ? actions(rows, text) : '<div class="ns-act">' + cp(text, 'Copy the result', 'Copy result') + '</div>');
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report this input.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(v[0]) + '</li>'; }).join('') + '</ul>';
    last = { i: Object.assign({}, s, { offset: undefined }), e: r.sentence, text: text };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function saveCsv() { if (!csv) return; var b = new Blob([csv + '\n'], { type: 'text/csv;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'pythagorean-triples.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.mode) { mode = b.dataset.mode; offset = 0; showMode(); render(); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) { setInput(x.i); render(); } return; }
    if (b.dataset.exi) { var ex = P.EXAMPLES[+b.dataset.exi]; if (ex) { setInput(ex); render(); } return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveCsv(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'prev') { offset = Math.max(0, offset - Number(F.limit.value)); render(); return; }
    if (b.dataset.act === 'next') { offset += Number(F.limit.value); render(); return; }
    if (b.dataset.act === 'reset') { setInput({ mode: 'list', maxC: '100', kind: 'all', limit: '50' }); render(); }
  });
  Object.keys(F).forEach(function (k) { F[k].addEventListener(F[k].tagName === 'SELECT' ? 'change' : 'input', function () { offset = 0; render(); }); F[k].addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { clearTimeout(timer); render(); if (last) push(last); } }); });
  loadH(); drawH(); setInput({ mode: 'list', maxC: '100', kind: 'all', limit: '50' }); render();
})();
