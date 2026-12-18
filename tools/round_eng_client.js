/* Elecmetric Rounding Calculator: page script for Mode 05 (Engineering Precision Analysis). Inlined by tools/round_eng_page.js after tools/round_engine.js, round_sig_engine.js, round_multiple_engine.js and round_eng_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, R = window.REN, IN = $('ns-in'), UN = $('ns-unit'), AP = $('ns-app'), MT = $('ns-method'), AM = $('ns-amt'), RU = $('ns-rule'), TL = $('ns-tol'), TM = $('ns-tolmode'), US = $('ns-uncsf'), UR = $('ns-uncround'), KZ = $('ns-zeros'), GP = $('ns-group'),
    err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), hist = $('ns-hist'), KEY = 'elecmetric.round.engineering.history',
    CA = $('ns-ca'), CB = $('ns-cb'), CO = $('ns-op'), CS = $('ns-csf'), cerr = $('ns-cerr'), cout = $('ns-chain');
  var H = [], last = null, lastC = null, timer = 0, DEF = { n: '230.4567', u: 'V', a: 'voltage', m: 'sigfig', q: '5', r: 'away', t: '', tm: 'abs' }, CDEF = { a: '230.4567', b: '12.3456', op: '*', s: '4' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function loadH() { try { var s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) H = s.filter(function (x) { return x && ['n', 'u', 'a', 'm', 'q', 'r', 't', 'tm', 'e'].every(function (k) { return typeof x[k] === 'string'; }); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    if (!H.length) { hist.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    hist.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(mn(x.e)) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function push(x) { var f = H[0]; if (f && ['n', 'u', 'a', 'm', 'q', 'r', 't', 'tm'].every(function (k) { return f[k] === x[k]; })) return; H.unshift(x); H = H.slice(0, 10); saveH(); drawH(); }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function short(s) { s = String(s); return s.length > 30 ? s.slice(0, 14) + '\u2026' + s.slice(-12) : s; }
  function bad(el, on) { el.classList.toggle('bad', !!on); el.setAttribute('aria-invalid', on ? 'true' : 'false'); }
  function amtLabel() { return MT.value === 'places' ? 'Decimal places' : MT.value === 'step' ? 'Instrument step or resolution' : 'Significant figures'; }
  function sync() { $('ns-amt-l').textContent = amtLabel(); AM.placeholder = MT.value === 'places' ? '2' : MT.value === 'step' ? '0.5' : '5'; }
  function preview() { var t = IN.value.trim(), u = UN.value.trim(); $('ns-q').textContent = t ? mn(short(t)) + (u ? ' ' + u : '') + ' \u2192 reported value' : 'Report a measured value'; }
  function opts() { return { text: IN.value, unit: UN.value, app: AP.value, method: MT.value, amount: AM.value, rule: RU.value, tol: TL.value, tolMode: TM.value, uncSf: US.value, uncRound: UR.value, keepZeros: KZ.checked, group: GP.checked }; }
  function render() {
    sync(); var r = R.solve(opts()); preview(); [IN, UN, AM, TL].forEach(function (e) { bad(e, false); });
    if (!r.ok) {
      var m = r.error || '', el = /^Unit/.test(m) ? UN : /^Uncertainty/.test(m) ? TL : /decimal places|Decimal places|significant figures|Significant figures|increment|Increment|precision|denominator|fraction/i.test(m) && !/^The number/.test(m) ? AM : IN;
      bad(el, !r.empty); err.textContent = r.empty ? (r.hint || '') : m; err.classList.toggle('ns-hint', !!r.empty); out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter a value and a precision to see the working.</p>'; return;
    }
    err.textContent = ''; err.classList.remove('ns-hint');
    var u = r.uncertainty, e = r.eng;
    var big = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(r.reportedDisplay)) + '</span>' + flag(r.main.direction === 'up' ? 'rounded up' : r.main.direction === 'down' ? 'rounded down' : 'no change', false) + cp(r.result, 'Copy the reported number') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div>' +
      (u ? '<div class="sub"><b>With uncertainty:</b> ' + esc(mn(u.statement)) + (u.compact ? ' &nbsp;\u00b7&nbsp; compact ' + esc(mn(u.compact)) : '') + ' ' + cp(u.statement, 'Copy the value with its uncertainty', 'Copy with \u00b1') + '</div>' : '') + '</div>';
    var warn = r.warnings.length ? '<div class="ns-warnbox" role="note">' + r.warnings.map(function (w) { return '<p>' + esc(mn(w)) + '</p>'; }).join('') + '</div>' : '';
    var forms = e ? table(['Form', 'Reported value', ''], [['Scientific notation', e.sci, e.sciE], ['Engineering notation', e.eng, e.engE]].concat(e.prefixed ? [['SI prefix', e.prefixed, '']] : []).map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) + (e.prefixedNote ? '<p class="note">' + esc(e.prefixedNote) + '</p>' : '') : '';
    var reps = table(['Precision', 'Result', 'Absolute difference', 'Relative error (%)'], r.representations.map(function (x) { return '<tr' + (x.current ? ' class="cur"' : '') + '>' + td(x.label) + td(x.display, 'r') + td(x.diff) + td(x.rel) + '</tr>'; }));
    var uc = u ? '<h3 class="rh">Value consistent with its uncertainty</h3>' + table(['Quantity', 'Result', 'Note'], [['Absolute uncertainty', u.absolute + (r.unit ? ' ' + r.unit : ''), u.mode === 'pct' ? 'from ' + u.input + ' % of the value' : 'as entered'], ['Uncertainty stated to ' + u.sf + ' sig. fig.', u.uncDisplay, u.rule], ['Value rounded to the same place', u.valueDisplay, 'the ' + u.placeName + ' place'], ['Value \u00b1 uncertainty', u.statement, u.compact ? 'compact: ' + u.compact : ''], ['Rounding difference of the value', u.valueDiff + (r.unit ? ' ' + r.unit : ''), u.contribution === '0' ? 'no change' : u.contribution + ' % of the uncertainty (' + u.judge + ')']].map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) : '';
    var app = r.app ? '<p class="note"><b>' + esc(r.app.name) + ':</b> ' + esc(r.app.use) + '.</p>' : '';
    out.innerHTML = big + warn + app + '<h3 class="rh">Forms of the reported value</h3>' + forms + uc + '<h3 class="rh">The same value at other precisions</h3>' + reps +
      '<h3 class="rh">The reported rounding in detail</h3>' + table(['Quantity', 'Result', 'Note'], r.main.rows.map(function (x) { return '<tr>' + td(x[0]) + td(x[1], 'r') + td(x[2]) + '</tr>'; })) +
      '<div class="ns-act">' + cp(r.summary, 'Copy the whole result', 'Copy result') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the result.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = { n: IN.value.trim(), u: UN.value.trim(), a: AP.value, m: MT.value, q: AM.value.trim(), r: RU.value, t: TL.value.trim(), tm: TM.value, e: r.sentence, text: r.summary };
    clearTimeout(timer); timer = setTimeout(function () { if (last) push(last); }, 1500);
  }
  function renderC() {
    var c = R.chain({ a: CA.value, b: CB.value, op: CO.value, sf: CS.value, rule: RU.value });
    if (!c.ok) { bad(CA, /^First/.test(c.error)); bad(CB, /^Second/.test(c.error)); bad(CS, !/^First|^Second/.test(c.error) && !c.empty); cerr.textContent = c.empty ? (c.hint || '') : c.error; cerr.classList.toggle('ns-hint', !!c.empty); cout.innerHTML = ''; lastC = null; return; }
    bad(CA, false); bad(CB, false); bad(CS, false); cerr.textContent = ''; cerr.classList.remove('ns-hint');
    var rows = c.rows.map(function (x, i) { return '<tr' + (i === 0 ? ' class="cur"' : '') + '>' + td(x.label) + td(x.inputs) + td(x.intermediate, 'r') + td(x.result, 'r') + td(x.differs ? 'differs by ' + x.diff : (i === 0 ? 'reference' : 'same')) + '</tr>'; });
    cout.innerHTML = '<p class="eh">Exact ' + esc(mn(CA.value.trim())) + ' ' + (c.op === '*' ? '\u00d7' : c.op === '-' ? '\u2212' : '+') + ' ' + esc(mn(CB.value.trim())) + ' = ' + esc(mn(c.exact)) + '</p>' + table(['Method', 'Values used', 'Calculated', 'Reported (' + c.sf + ' sig. fig.)', 'Compared with correct'], rows) +
      '<p class="note">' + (c.anyDiffers ? 'Rounding the inputs first changes the reported result. Keep full precision until the final step.' : 'For these values the rounding order does not change the reported result, but it can for others.') + '</p>' + '<div class="ns-act">' + cp(c.summary, 'Copy the comparison', 'Copy comparison') + '</div>'; lastC = c.summary;
  }
  function saveTxt() { var t = (last ? last.text : '') + (lastC ? '\n\n' + lastC : ''); if (!t) return; var b = new Blob([t + '\n\nCalculated exactly in the browser by Elecmetric Rounding Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'engineering-rounding-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function set(d) { IN.value = d.n; UN.value = d.u; AP.value = d.a; MT.value = d.m; AM.value = d.q; RU.value = d.r; TL.value = d.t; TM.value = d.tm; render(); renderC(); }
  function all() { render(); renderC(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.h) { var x = H[+b.dataset.h]; if (x) set(x); return; }
    if (b.dataset.ex) { var q = b.dataset.ex.split('|'); set({ n: q[0], u: q[1], a: q[2], m: q[3], q: q[4], r: 'away', t: q[5] || '', tm: q[6] || 'abs' }); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearh') { H = []; saveH(); drawH(); return; }
    if (b.dataset.act === 'clearall') { KZ.checked = true; GP.checked = false; set({ n: '', u: '', a: '', m: 'sigfig', q: '', r: 'away', t: '', tm: 'abs' }); IN.focus(); return; }
    if (b.dataset.act === 'reset') { KZ.checked = true; GP.checked = false; set(DEF); CA.value = CDEF.a; CB.value = CDEF.b; CO.value = CDEF.op; CS.value = CDEF.s; renderC(); IN.focus(); }
  });
  AP.addEventListener('change', function () { var a = R.APPS.filter(function (x) { return x.id === AP.value; })[0]; if (a) UN.value = a.unit; render(); });
  [IN, UN, AM, TL].forEach(function (el) { el.addEventListener('input', render); el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(timer); render(); if (last) push(last); } }); });
  [MT, TM, US, UR, KZ, GP].forEach(function (el) { el.addEventListener('change', render); }); RU.addEventListener('change', all);
  [CA, CB, CS].forEach(function (el) { el.addEventListener('input', renderC); }); CO.addEventListener('change', renderC);
  loadH(); drawH(); CA.value = CDEF.a; CB.value = CDEF.b; CO.value = CDEF.op; CS.value = CDEF.s; set(DEF);
})();
