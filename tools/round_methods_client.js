/* Elecmetric Rounding Calculator: page script for Mode 03 (Rounding Methods). Inlined by tools/round_methods_page.js after tools/round_engine.js, tools/round_sig_engine.js and tools/round_methods_engine.js. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, R = window.RMT, RN = window.RND, IN = $('ns-in'), TG = $('ns-target'), AM = $('ns-amt'), RU = $('ns-rule'), KZ = $('ns-zeros'), GP = $('ns-group'), LS = $('ns-list'), err = $('ns-err'), out = $('ns-out'), stp = $('ns-steps'), ver = $('ns-verify'), bo = $('ns-batch'), berr = $('ns-berr'), bver = $('ns-bverify');
  var last = null, lastB = null, DEF = { n: '2.5', t: 'places', a: '0', r: 'away', l: '0.5 1.5 2.5 3.5 4.5 5.5 6.5 7.5' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function mn(s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function cp(t, l, txt) { return '<button type="button" class="btn2" data-copy="' + esc(t) + '" aria-label="' + esc(l) + '">' + (txt || 'Copy') + '</button>'; }
  function table(head, rows) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function flag(t, hot) { return '<span class="ns-flag' + (hot ? ' r' : '') + '">' + esc(t) + '</span>'; }
  function td(s, c) { return '<td' + (c ? ' class="' + c + '"' : '') + '>' + esc(mn(s)) + '</td>'; }
  function short(s) { s = String(s); return s.length > 30 ? s.slice(0, 14) + '\u2026' + s.slice(-12) : s; }
  function label() { return TG.value === 'sigfig' ? 'Significant figures' : 'Decimal places'; }
  function sync() { $('ns-amt-l').textContent = label(); AM.placeholder = TG.value === 'sigfig' ? '3' : '0'; }
  function preview() { var t = IN.value.trim(); $('ns-q').textContent = t ? mn(short(t)) + ' \u2192 all nine rounding rules' : 'Compare every rounding rule on one number'; }
  function bad(el, on) { el.classList.toggle('bad', !!on); el.setAttribute('aria-invalid', on ? 'true' : 'false'); }
  function render() {
    sync(); var r = R.solve({ text: IN.value, target: TG.value, amount: AM.value, rule: RU.value, keepZeros: KZ.checked, group: GP.checked }); preview();
    if (!r.ok) { var isA = /decimal places|Decimal places|significant figures|Significant figures|precision/i.test(r.error || '') && !/not a number/.test(r.error || ''); bad(IN, !r.empty && !isA); bad(AM, !r.empty && isA); err.textContent = r.empty ? (r.hint || '') : r.error; err.classList.toggle('ns-hint', !!r.empty); out.innerHTML = ''; ver.innerHTML = ''; last = null; stp.innerHTML = '<p class="note">Enter a number and a precision to see the working.</p>'; return; }
    bad(IN, false); bad(AM, false); err.textContent = ''; err.classList.remove('ns-hint');
    var sel = r.selected, rows = r.rows.map(function (x) { return '<tr' + (x.current ? ' class="cur"' : '') + '>' + td(x.name) + td(x.resultShown, 'r') + td(x.signedDiff) + td(x.direction === 'none' ? 'unchanged' : x.direction) + td(x.tie ? 'tie' : '') + '</tr>'; });
    var grp = r.groups.map(function (g) { return '<li><b>' + esc(mn(g.result)) + '</b> \u2190 ' + esc(g.names.join('; ')) + '</li>'; }).join('');
    var names = table(['Rule', 'Also known as', 'How a tie is settled'], r.rows.map(function (x) { return '<tr>' + td(x.name) + td(x.known) + td(x.tieRule) + '</tr>'; }));
    out.innerHTML = '<div class="res"><div class="big"><span class="rbig">' + esc(mn(sel.resultShown)) + '</span>' + flag(r.distinct + ' different result' + (r.distinct === 1 ? '' : 's'), false) + cp(sel.result, 'Copy the result of the selected rule') + '</div><div class="sub">' + esc(mn(r.sentence)) + '</div></div>' +
      (r.notes.length ? '<p class="note">' + r.notes.map(function (n) { return esc(mn(n)); }).join(' ') + '</p>' : '') +
      table(['Rounding rule', 'Result', 'Result \u2212 original', 'Direction', ''], rows) +
      '<h3 class="rh">Which rules agree</h3><ul class="vl">' + grp + '</ul>' +
      '<h3 class="rh">What each rule is also called</h3>' + names +
      '<div class="ns-act">' + cp(r.summary, 'Copy the comparison', 'Copy comparison') + '<button type="button" class="btn2" data-act="save">Save as .txt</button><button type="button" class="btn2" data-act="print">Print</button></div>';
    stp.innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(mn(s)) + '</li>'; }).join('') + '</ol>';
    ver.innerHTML = '<p>' + (r.verifyOk ? flag('Verified', false) + ' Every check below agrees with the results.' : flag('Check failed', true) + ' A check did not agree. Please report these inputs.') + '</p><ul class="vl">' + r.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(mn(v[0])) + '</li>'; }).join('') + '</ul>';
    last = r.summary;
  }
  function renderB() {
    var b = R.batch({ list: LS.value, target: TG.value, amount: AM.value, rule: RU.value });
    if (!b.ok) { bad(LS, !b.empty); berr.textContent = b.empty ? (b.hint || '') : b.error; berr.classList.toggle('ns-hint', !!b.empty); bo.innerHTML = ''; bver.innerHTML = ''; lastB = null; return; }
    bad(LS, false); berr.textContent = ''; berr.classList.remove('ns-hint');
    var rows = b.rows.map(function (x) { return '<tr' + (x.current ? ' class="cur"' : '') + '>' + td(x.name) + td(x.total, 'r') + td(x.mean, 'r') + td(x.totalAbs, 'r') + td(x.up + ' / ' + x.down + ' / ' + x.unchanged) + td(x.biased ? 'drifts' : 'cancels') + '</tr>'; });
    bo.innerHTML = '<p class="eh">' + b.count + ' number' + (b.count === 1 ? '' : 's') + ' \u00b7 exact sum ' + esc(mn(b.exactSum)) + ' \u00b7 ' + b.ties + ' exact tie' + (b.ties === 1 ? '' : 's') + '</p>' +
      table(['Rounding rule', 'Total error', 'Mean error', 'Total absolute error', 'Up / down / same', 'Over this list'], rows) +
      '<p class="note">Total error is the sum of the rounded values minus the exact sum. A rule that always breaks ties the same way drifts in one direction when ties are common; half to even and half to odd send ties both ways, so their errors cancel when ties are balanced. Lowest total error here: ' + esc(b.lowest.join('; ')) + '.</p>' +
      '<div class="ns-act">' + cp(b.summary, 'Copy the bias table', 'Copy bias table') + '</div>';
    bver.innerHTML = '<ul class="vl">' + b.verify.map(function (v) { return '<li>' + (v[1] ? '\u2713 ' : '\u2717 ') + esc(v[0]) + '</li>'; }).join('') + '</ul>'; lastB = b.summary;
  }
  function all() { render(); renderB(); }
  function saveTxt() { var t = (last || '') + (lastB ? '\n\n' + lastB : ''); if (!t) return; var b = new Blob([t + '\n\nCalculated exactly in the browser by Elecmetric Rounding Calculator (' + location.href.split('#')[0] + ').\n'], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'rounding-methods-result.txt'; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function set(n, t, a, r, l) { IN.value = n; TG.value = t; AM.value = a; RU.value = r; if (l !== undefined) LS.value = l; all(); }
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.copy) { copy(b.dataset.copy); return; }
    if (b.dataset.ex) { var q = b.dataset.ex.split('|'); set(q[0], q[1], q[2], RU.value); return; }
    if (b.dataset.lex !== undefined) { LS.value = b.dataset.lex; renderB(); return; }
    if (b.dataset.act === 'print') { window.print(); return; }
    if (b.dataset.act === 'save') { saveTxt(); return; }
    if (b.dataset.act === 'clearall') { KZ.checked = true; GP.checked = false; set('', 'places', '', 'away', ''); IN.focus(); return; }
    if (b.dataset.act === 'reset') { KZ.checked = true; GP.checked = false; set(DEF.n, DEF.t, DEF.a, DEF.r, DEF.l); IN.focus(); }
  });
  [IN, AM].forEach(function (el) { el.addEventListener('input', all); });
  LS.addEventListener('input', renderB);
  [TG, RU, KZ, GP].forEach(function (el) { el.addEventListener('change', all); });
  set(DEF.n, DEF.t, DEF.a, DEF.r, DEF.l);
})();
