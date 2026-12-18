/* Elecmetric Big Number Calculator: page script for Mode 04 (Number Theory). Inlined by tools/bignt_page.js after tools/bigdec_engine.js and tools/bignt_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, G = window.BIGD, T = window.BIGT, A = $('ns-a'), B = $('ns-b'), C = $('ns-c'), CV = $('ns-conv'), GR = $('ns-group'), opsBox = $('ns-ops'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.bignt.history';
  var H = [], last = null, timer = 0, op = 'gcd', DEF = { a: '48', b: '18', c: '', op: 'gcd' };
  var LB = { gcd: 'Number B', lcm: 'Number B', mod: 'Divisor B', egcd: 'Number B', modpow: 'Exponent B', modinv: 'Modulus M' }, LA = { modpow: 'Base A', prime: 'Whole number n', factor: 'Whole number n', divisors: 'Whole number n' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && typeof x.a === 'string' && typeof x.b === 'string' && typeof x.c === 'string' && typeof x.op === 'string' && typeof x.e === 'string' && T.OPS[x.op]; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function key(x) { return [x.op, x.a, x.b, x.c, x.v].join('|'); }
  function push(x) { if (H.length && key(H[0]) === key(x)) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function sep() { return GR.value === 'comma' ? ',' : GR.value === 'space' ? '\u202f' : ''; }
  function shown(s) { var p = sep(); return mn(p ? G.group(s, p) : s); }
  function short(s) { s = String(s); return s.length > 30 ? s.slice(0, 14) + '\u2026' + s.slice(-12) : s; }
  function bigBox(label, val, flags, copyLabel, copyVal) {
    var long = val.replace(/[-.]/g, '').length > 28;
    return '<div class="res"><p class="eh">' + esc(label) + ' ' + flags + '</p><div class="bigbox' + (long ? ' lg' : '') + '" tabindex="0" role="region" aria-label="' + esc(label) + ', scrollable">' + esc(shown(val)) + '</div>' + cp(copyVal || val, copyLabel || 'Copy the digits', 'Copy digits') + '</div>';
  }
  function setOp(o, silent) {
    op = o; Array.prototype.forEach.call(opsBox.querySelectorAll('button'), function (b) { var on = b.dataset.op === op; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('on', on); });
    $('ns-bwrap').hidden = !LB[op]; $('ns-cwrap').hidden = op !== 'modpow'; $('ns-convwrap').hidden = op !== 'mod';
    $('ns-bl').textContent = LB[op] || 'Number B'; $('ns-al').textContent = LA[op] || 'Number A';
    if (!silent) render();
  }
  function preview() {
    var a = A.value.trim() || 'A', b = B.value.trim() || 'B', c = C.value.trim() || 'M';
    $('ns-q').textContent = mn(op === 'gcd' ? 'gcd(' + short(a) + ', ' + short(b) + ')' : op === 'lcm' ? 'lcm(' + short(a) + ', ' + short(b) + ')' : op === 'mod' ? short(a) + ' mod ' + short(b) : op === 'egcd' ? 'Bezout: ' + short(a) + ' x + ' + short(b) + ' y = gcd' : op === 'modpow' ? short(a) + '^' + short(b) + ' mod ' + short(c) : op === 'modinv' ? short(a) + '^(\u22121) mod ' + short(b) : op === 'prime' ? 'Is ' + short(a) + ' prime?' : op === 'factor' ? 'Factorise ' + short(a) : 'Divisors of ' + short(a));
  }
  function mark(el, on) { el.classList.toggle('bad', on); el.setAttribute('aria-invalid', String(on)); }
  function fail(r) {
    var bad = !r.empty, e = r.error || '';
    mark(A, bad && (/Number A|^n[: ]|Base A|Number theory|whole numbers? of 2|digits\. This|divisor analysis|Factorisation|Prime fact|inverse/i.test(e) && !/Number B|Modulus|Exponent/.test(e))); mark(B, bad && /Number B|Divisor|Exponent|Modulus M|Modulo by zero|no inverse|At least/i.test(e) && op !== 'modpow' || bad && op === 'modpow' && /Exponent/.test(e)); mark(C, bad && op === 'modpow' && /Modulus M/.test(e));
    err.textContent = e; err.classList.toggle('ns-hint', !!r.empty);
    out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter the numbers to see the working.</p>'; preview();
  }
  function workHtml(r) {
    return r.steps.map(function (s) {
      var h = '<h3 class="rh">' + esc(s.title) + '</h3>' + s.lines.map(function (l) { return '<p class="note" style="margin:4px 0">' + esc(mn(l)) + '</p>'; }).join('');
      if (s.table) h += table(s.table.head, s.table.rows.map(function (rw) { return '<tr>' + rw.map(function (c, i) { return td(c, i === 0 ? '' : 'r'); }).join('') + '</tr>'; }));
      return h;
    }).join('');
  }
  function render() {
    var r = T.solve({ a: A.value, b: B.value, c: C.value, op: op, conv: CV.value });
    if (!r.ok) return fail(r);
    mark(A, false); mark(B, false); mark(C, false); err.textContent = ''; err.classList.remove('ns-hint'); preview();
    var html = '', fl = (r.flags || []).map(function (f) { return flag(f.t, f.hot); }).join(' ');
    html += bigBox(r.mainLabel, r.result, fl, 'Copy the result', r.result);
    var f = r.extra || {};
    if (op === 'factor' && f.complete === false) html += '<p class="note"><b>Partial result.</b> The factors above were found; the bracketed part is composite for certain, but its prime factors were not found within the limit of ' + esc(Number(f.budget).toLocaleString('en-US')) + ' iterations. Factorising large numbers is a hard problem: it is never promised to finish.</p>';
    if (op === 'divisors' && f.complete === false) html += '<p class="note"><b>Not determined.</b> The number of divisors needs every prime factor. The factorisation was only partial, so no count is given rather than a wrong one.</p>';
    if ((op === 'prime') && f.verdict === 'probable') html += '<p class="note">This number is above 3.3 \u00d7 10^24, where the test cannot give a proof. It passed the strong probable-prime test to every base used, so it is very probably prime, but this is not a certificate.</p>';
    html += '<p class="sub" style="font:500 14px var(--mono);color:var(--muted);overflow-wrap:anywhere">' + esc(mn(r.sentence)) + '</p>';
    if (r.notes.length) html += '<p class="note">' + r.notes.map(esc).join(' ') + '</p>';
    html += table(['Quantity', 'Value', 'Note'], r.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; }));
    var num = /^-?\d+$/.test(r.plainResult);
    html += '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + (num ? '<button type="button" class="btn2" data-act="useA">Use result as A</button>' : '') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="csv">Save as .csv</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    out.innerHTML = html; stp.innerHTML = workHtml(r);
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { a: A.value.trim(), b: B.value.trim(), c: C.value.trim(), op: op, v: CV.value, e: r.sentence, text: r.summary, csv: r.csv, res: num ? r.plainResult : '' };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push({ a: last.a, b: last.b, c: last.c, op: last.op, v: last.v, e: last.e }); }, 1500);
  }
  function dl(name, type, text) { var b = new Blob([text], { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function setAll(a, b, c, o, v) { A.value = a; B.value = b || ''; C.value = c || ''; if (v && T.CONVS[v]) CV.value = v; setOp(o, true); render(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.op) { setOp(b.dataset.op); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) setAll(x.a, x.b, x.c, x.op, x.v); return; }
    if (b.dataset.ex) { var p = b.dataset.ex.split('|'); setAll(p[0], p[2], p[3], p[1], p[4]); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save' && last) { dl('big-number-theory-result.txt', 'text/plain;charset=utf-8', last.text + '\n\nCalculated exactly in the browser by Elecmetric Number Theory Calculator (' + location.href.split('#')[0] + ').\n'); return; }
    if (b.dataset.act === 'csv' && last) { dl('big-number-theory-result.csv', 'text/csv;charset=utf-8', last.csv + '\r\n'); return; }
    if (b.dataset.act === 'useA' && last && last.res) { A.value = last.res; render(); A.focus(); return; }
    if (b.dataset.act === 'swap') { var t = A.value; A.value = B.value; B.value = t; render(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { A.value = ''; B.value = ''; C.value = ''; render(); A.focus(); return; }
    if (b.dataset.act === 'reset') { CV.value = 'euclid'; GR.value = 'comma'; setAll(DEF.a, DEF.b, DEF.c, DEF.op); A.focus(); }
  });
  [A, B, C].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(timer); render(); if (last) push({ a: last.a, b: last.b, c: last.c, op: last.op, v: last.v, e: last.e }); } }); });
  [CV, GR].forEach(function (el) { el.addEventListener('change', render); });
  loadH(); drawH(); A.value = DEF.a; B.value = DEF.b; setOp(DEF.op, true); render();
})();
