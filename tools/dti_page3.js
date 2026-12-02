/* Elecmetric Debt-to-Income Calculator: page script for Mode 03 (India FOIR). Inlined after tools/dti_engine.js by the page build. */
(function () {
  'use strict';
  var E = window.DTIEngine, KEY = 'elecmetric.dti.foir.history', H = [], timer = 0, hTimer = 0, last = null;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'] };
  var INC = [
    { id: 'net', n: 'Net monthly salary', hint: 'take-home pay', role: 'net', ph: '100,000' }, { id: 'gross', n: 'Gross monthly salary', hint: 'before deductions', role: 'gross' },
    { id: 'extra', n: 'Additional eligible income', hint: 'bonus, rent, allowances your lender accepts', role: 'other' }, { id: 'coapp', n: 'Co-applicant income', role: 'other' },
    { id: 'self', n: 'Self-employment income', role: 'other' }, { id: 'oth', n: 'Other accepted income', role: 'other' }
  ];
  var DEB = [
    { id: 'home', n: 'Existing home loan EMI' }, { id: 'pl', n: 'Personal loan EMI' }, { id: 'car', n: 'Car loan EMI' }, { id: 'edu', n: 'Education loan EMI' },
    { id: 'cc', n: 'Credit card obligations', hint: 'the amount your lender counts each month' }, { id: 'fixed', n: 'Other fixed loan obligations' }, { id: 'lend', n: 'Other lender-counted commitments' }
  ];
  var NAME = {}; INC.concat(DEB).forEach(function (r) { NAME[r.id] = r.n; });
  var FQ = E.FREQ.map(function (f) { return [f.id, f.label]; });
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(c) {
    var cc = CUR[$('fo-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function P(h) { return E.fmtPct(h) + ' %'; }

  /* ---------- state and rows ---------- */
  function blank() {
    return { cur: 'INR', basis: 'net', ign: '0', limit: '', src: 'known', emi: '', loan: '', rate: '', ten: '', unit: 'years',
      inc: INC.map(function (c) { return { id: c.id, amount: '', freq: 'monthly', pct: '', include: true }; }), deb: DEB.map(function (c) { return { id: c.id, amount: '', freq: 'monthly', months: '', include: true }; }) };
  }
  function row(c, r, t) {
    var idb = 'fo-a-' + c.id;
    return '<div class="dtr f3" data-id="' + c.id + '" data-t="' + t + '"><label class="dtn" for="' + idb + '">' + esc(c.n) + (c.hint ? '<small>' + esc(c.hint) + '</small>' : '') + '</label>' +
      '<input id="' + idb + '" class="ns-in dt-a" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (c.ph || '0') + '" value="' + esc(r.amount) + '" aria-describedby="fo-err">' +
      '<select class="ns-sel dt-f" aria-label="How often: ' + esc(c.n) + '">' + opts(FQ, r.freq) + '</select>' +
      (t === 'i' ? '<input id="fo-p-' + c.id + '" class="ns-in dt-p" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="100" value="' + esc(r.pct) + '" aria-label="Share of ' + esc(c.n) + ' your lender recognises, in percent">'
        : '<input id="fo-m-' + c.id + '" class="ns-in dt-m" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="months" value="' + esc(r.months) + '" aria-label="Months remaining on ' + esc(c.n) + ' (optional)">') +
      '<label class="dtc"><input type="checkbox" class="dt-c"' + (r.include ? ' checked' : '') + ' aria-label="Count ' + esc(c.n) + ' in the ratio"> <span>Count</span></label></div>';
  }
  function build(s) {
    $('fo-cur').value = s.cur; $('fo-basis').value = s.basis; $('fo-ign').value = s.ign; $('fo-limit').value = s.limit; $('fo-src').value = s.src; $('fo-emi').value = s.emi; $('fo-loan').value = s.loan; $('fo-rate').value = s.rate; $('fo-ten').value = s.ten; $('fo-unit').value = s.unit;
    var ih = '<div class="dtr hd f3" aria-hidden="true"><span>Income</span><span>Amount</span><span>How often</span><span>Lender counts (%)</span><span>Count</span></div>';
    var dh = '<div class="dtr hd f3" aria-hidden="true"><span>Obligation</span><span>Amount</span><span>How often</span><span>Months left</span><span>Count</span></div>';
    $('fo-inc').innerHTML = ih + INC.map(function (c, i) { return row(c, s.inc[i], 'i'); }).join('');
    $('fo-deb').innerHTML = dh + DEB.map(function (c, i) { return row(c, s.deb[i], 'o'); }).join('');
    showSrc();
  }
  function showSrc() { var k = $('fo-src').value === 'known'; $('fo-emif').hidden = !k; $('fo-loanf').hidden = k; }
  function readState() {
    function rd(box, t) { var out = []; $(box).querySelectorAll('.dtr[data-id]').forEach(function (el) { var o = { id: el.getAttribute('data-id'), amount: el.querySelector('.dt-a').value, freq: el.querySelector('.dt-f').value, include: el.querySelector('.dt-c').checked }; if (t === 'i') o.pct = el.querySelector('.dt-p').value; else o.months = el.querySelector('.dt-m').value; out.push(o); }); return out; }
    return { cur: $('fo-cur').value, basis: $('fo-basis').value, ign: $('fo-ign').value, limit: $('fo-limit').value, src: $('fo-src').value, emi: $('fo-emi').value, loan: $('fo-loan').value, rate: $('fo-rate').value, ten: $('fo-ten').value, unit: $('fo-unit').value, inc: rd('fo-inc', 'i'), deb: rd('fo-deb', 'o') };
  }
  function toInput(s) {
    return { basis: s.basis, ignoreMonths: s.ign, limit: s.limit, emiMode: s.src, emi: s.emi, loan: s.loan, rate: s.rate, tenure: s.ten, unit: s.unit,
      incomes: s.inc.map(function (r, i) { return { id: r.id, label: NAME[r.id], role: INC[i].role, amount: r.amount, freq: r.freq, pct: r.pct, include: r.include }; }),
      debts: s.deb.map(function (r) { return { id: r.id, label: NAME[r.id], amount: r.amount, freq: r.freq, months: r.months, include: r.include }; }) };
  }
  function set(s, id, o) { s.inc.concat(s.deb).forEach(function (r) { if (r.id === id) Object.keys(o).forEach(function (k) { r[k] = o[k]; }); }); }
  var EX = {
    base: function () { var s = blank(); set(s, 'net', { amount: '1,00,000' }); set(s, 'gross', { amount: '1,20,000' }); set(s, 'home', { amount: '20,000' }); set(s, 'car', { amount: '8,000' }); set(s, 'pl', { amount: '5,000' }); s.limit = '50'; s.emi = '10,000'; s.rate = '9'; s.ten = '20'; return s; },
    gross: function () { var s = EX.base(); s.basis = 'gross'; return s; },
    calc: function () { var s = blank(); set(s, 'net', { amount: '1,50,000' }); set(s, 'home', { amount: '15,000' }); set(s, 'cc', { amount: '3,000' }); s.limit = '55'; s.src = 'calc'; s.loan = '40,00,000'; s.rate = '8.75'; s.ten = '25'; return s; },
    rent: function () { var s = blank(); set(s, 'net', { amount: '1,00,000' }); set(s, 'extra', { amount: '20,000', pct: '50' }); set(s, 'home', { amount: '22,000' }); s.limit = '50'; s.emi = '12,000'; s.rate = '9'; s.ten = '20'; return s; },
    soon: function () { var s = blank(); set(s, 'net', { amount: '1,00,000' }); set(s, 'car', { amount: '10,000', months: '4' }); set(s, 'home', { amount: '20,000', months: '200' }); s.ign = '6'; s.limit = '50'; s.emi = '15,000'; s.rate = '9'; s.ten = '15'; return s; },
    over: function () { var s = EX.base(); set(s, 'edu', { amount: '9,000' }); s.limit = '40'; s.emi = '10,000'; return s; },
    nolim: function () { var s = EX.base(); s.limit = ''; return s; },
    zero: function () { var s = blank(); set(s, 'car', { amount: '8,000' }); s.limit = '50'; return s; }
  };

  /* ---------- history ---------- */
  function loadH() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) H = a.filter(function (x) { return x && typeof x.e === 'string' && x.s && Array.isArray(x.s.inc) && Array.isArray(x.s.deb); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var el = $('fo-hist');
    if (!H.length) { el.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function pushH(s, e) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(s)) return; H.unshift({ s: s, e: e }); H = H.slice(0, 10); saveH(); drawH(); }

  /* ---------- results ---------- */
  var FIELD = { limit: 'fo-limit', rate: 'fo-rate', tenure: 'fo-ten', loan: 'fo-loan', emi: 'fo-emi' };
  function fid(id) { if (FIELD[id]) return FIELD[id]; var m = /^(.*)-(pct|mo)$/.exec(id); if (m) return (m[2] === 'pct' ? 'fo-p-' : 'fo-m-') + m[1]; return 'fo-a-' + id; }
  function mark(id, bad) { var el = $(id); if (!el) return; el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', String(bad)); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function empty(msg) { $('fo-out').innerHTML = msg ? '<p class="note">' + esc(msg) + '</p>' : ''; $('fo-steps').innerHTML = '<p class="note">The working appears here once the FOIR is calculated.</p>'; $('fo-verify').innerHTML = '<p class="note">The checks appear here once the FOIR is calculated.</p>'; $('fo-q').textContent = 'India FOIR'; $('fo-note').textContent = ''; }
  function fm(l) { return E.FREQ.filter(function (x) { return x.id === l.freq; })[0]; }
  function steps(r) {
    var o = ['<li>Each amount is converted to a monthly amount first: weekly × 52 ÷ 12, every 2 weeks × 26 ÷ 12, twice a month × 2, quarterly ÷ 3, half-yearly ÷ 6, annually ÷ 12. Income is then multiplied by the share your lender counts.</li>',
      '<li>Income basis: ' + (r.basis === 'net' ? 'net (take-home) salary, so the gross salary row is not used.' : 'gross salary, so the net salary row is not used.') + '</li>'];
    r.lines.filter(function (l) { return l.entered; }).forEach(function (l) {
      var f = fm(l), mo = money(E.uToMonthC(l.u));
      o.push('<li>' + esc(l.label) + ': ' + money(l.cents) + ' (' + f.label.toLowerCase() + ')' + (l.freq === 'monthly' ? '' : ' → ' + f.how + ' = ' + mo + ' a month') + (l.kind === 'income' && l.pctH !== 10000n ? ', counted at ' + P(l.pctH) : '') + (l.counted ? '.' : ' — not counted (' + esc(l.why) + ').') + '</li>');
    });
    o.push('<li>Eligible monthly income = ' + money(r.incMonthC) + '. Existing fixed obligations = ' + money(r.debtMonthC) + '.</li>');
    o.push('<li>Existing FOIR = existing fixed obligations ÷ eligible monthly income × 100 = ' + money(r.debtMonthC) + ' ÷ ' + money(r.incMonthC) + ' × 100 = ' + P(r.existingH) + '.</li>');
    if (r.emiC !== null) o.push('<li>FOIR after the proposed EMI = (' + money(r.debtMonthC) + ' + ' + money(r.emiC) + ') ÷ ' + money(r.incMonthC) + ' × 100 = ' + P(r.newH) + '.</li>');
    if (r.limH !== null) {
      o.push('<li>Monthly eligible repayment capacity = eligible income × ' + P(r.limH) + ' = ' + money(r.capacityC) + '.</li>');
      o.push('<li>Remaining EMI capacity = capacity − existing obligations = ' + money(r.capacityC) + ' − ' + money(r.debtMonthC) + ' = ' + money(r.remainingC) + '.</li>');
      if (r.eligC !== undefined) o.push('<li>Estimated loan = remaining EMI × (1 − (1 + i)<sup>−n</sup>) ÷ i, where i = ' + E.fmtPct(r.rateH) + ' % ÷ 12 per month and n = ' + r.months + ' months, rounded down to the paisa = ' + money(r.eligC) + '.</li>');
    }
    return '<ol class="steps">' + o.join('') + '</ol><p class="note">Line amounts are rounded to the paisa for display. Totals, ratios and loan amounts are calculated from exact values.</p>';
  }
  function render(s, inp, r) {
    $('fo-q').textContent = 'Existing FOIR ' + P(r.existingH) + (r.newH !== undefined ? ' · after proposed EMI ' + P(r.newH) : '');
    var h = '<div class="res"><div class="fb2-two"><div class="fb2-c"><div class="pbl">Existing FOIR</div><div class="big">' + P(r.existingH) + '</div><div class="sub">' + money(r.debtMonthC) + ' ÷ ' + money(r.incMonthC) + '</div></div>' +
      '<div class="fb2-c"><div class="pbl">FOIR after proposed EMI</div>' + (r.newH !== undefined ? '<div class="big">' + P(r.newH) + '</div><div class="sub">(' + money(r.debtMonthC) + ' + ' + money(r.emiC) + ') ÷ ' + money(r.incMonthC) + '</div>' : '<div class="big">—</div><div class="sub">' + esc(r.emiNote || 'Enter a proposed EMI.') + '</div>') + '</div></div>' +
      '<p><button type="button" class="btn2" data-act="copy">Copy summary</button></p>';
    var lim = r.limH !== null, na = function (t) { return '<td class="r">' + t + '</td>'; }, none = lim ? '' : 'Enter the lender FOIR limit';
    h += '<h3 class="rh">Your FOIR position</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: FOIR outputs"><table class="ns-t"><thead><tr><th>Output</th><th>Result</th></tr></thead><tbody>' +
      '<tr><td>Eligible monthly income <small>' + (r.basis === 'net' ? 'net basis' : 'gross basis') + '</small></td>' + na(money(r.incMonthC)) + '</tr>' +
      '<tr><td>Existing fixed obligations</td>' + na(money(r.debtMonthC)) + '</tr>' +
      '<tr><td>Existing FOIR</td>' + na(P(r.existingH)) + '</tr>' +
      '<tr><td>Proposed EMI</td>' + na(r.emiC !== null ? money(r.emiC) : '—') + '</tr>' +
      '<tr><td>FOIR after proposed EMI</td>' + na(r.newH !== undefined ? P(r.newH) : '—') + '</tr>' +
      '<tr><td>Monthly eligible repayment capacity <small>' + (lim ? 'income × ' + P(r.limH) : '') + '</small></td>' + na(lim ? money(r.capacityC) : none) + '</tr>' +
      '<tr><td>Remaining EMI capacity</td>' + na(lim ? (r.remainingC >= 0n ? money(r.remainingC) : 'None. Existing obligations are ' + money(-r.remainingC) + ' above the limit.') : none) + '</tr>' +
      '<tr><td>Estimated loan eligibility <small>planning estimate</small></td>' + na(r.eligC !== undefined ? money(r.eligC) : (lim ? 'Enter the interest rate and tenure' : none)) + '</tr></tbody></table></div>';
    if (lim) {
      var v = [];
      v.push('Existing FOIR ' + P(r.existingH) + (r.existingWithin ? ' is within the ' + P(r.limH) + ' limit you entered.' : ' is above the ' + P(r.limH) + ' limit you entered by ' + E.fmtPct(r.existingOverH) + ' percentage points.'));
      if (r.newH !== undefined) v.push(r.newWithin ? 'With the proposed EMI the FOIR is ' + P(r.newH) + ', within the limit, leaving ' + money(r.emiGapC) + ' a month of EMI capacity.' : 'With the proposed EMI the FOIR is ' + P(r.newH) + ', above the limit by ' + E.fmtPct(r.newOverH) + ' percentage points. The EMI would need to be ' + money(-r.emiGapC) + ' lower, or income higher, to meet it.');
      h += '<h3 class="rh">Against the limit you entered</h3><ul class="vl tx">' + v.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    }
    if (r.altBasis) h += '<div class="ns-facts"><span>On the ' + (r.altBasis === 'gross' ? 'gross' : 'net') + ' salary basis instead, existing FOIR would be <b>' + P(r.altH) + '</b></span>' + (r.allDebtW !== r.debtW ? '<span>All listed obligations (including ones not counted) <b>' + P(E.ratioH(r.allDebtW, r.incW)) + '</b></span>' : '') + '</div>';
    else if (r.allDebtW !== r.debtW) h += '<div class="ns-facts"><span>All listed obligations (including ones not counted) <b>' + P(E.ratioH(r.allDebtW, r.incW)) + '</b></span></div>';
    h += '<h3 class="rh">Every line</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: every income and obligation line"><table><thead><tr><th>Line</th><th>Type</th><th>Monthly</th><th>Counted</th><th>Status</th></tr></thead><tbody>' +
      r.lines.filter(function (l) { return l.entered; }).map(function (l) {
        var cnt = !l.counted ? '—' : l.kind === 'income' ? money(E.divRoundS(l.u * l.pctH, 120000n)) : money(E.uToMonthC(l.u));
        return '<tr><td>' + esc(l.label) + '</td><td>' + (l.kind === 'income' ? 'Income' : 'Obligation') + '</td><td class="r">' + money(E.uToMonthC(l.u)) + '</td><td class="r">' + cnt + '</td><td>' + (l.counted ? 'Counted' : esc(l.why)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (r.warnings.length) h += '<h3 class="rh">Please check</h3><ul class="vl tx">' + r.warnings.map(function (w) { return '<li class="ns-warn">' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<p class="note"><b>This is a planning estimate, not a bank eligibility decision.</b> Lenders choose their own income basis, which obligations count, the FOIR limit and other checks such as credit history and income stability. The limit here is the figure you entered. Nothing in this calculator is an RBI-prescribed limit.</p></div>';
    $('fo-out').innerHTML = h; $('fo-steps').innerHTML = steps(r);
    $('fo-verify').innerHTML = '<ul class="vl tx">' + E.verifyFoir(inp, r).map(function (c) { return '<li>' + (c.ok ? '✓ ' : '✗ ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
    $('fo-note').textContent = 'Existing FOIR ' + E.fmtPct(r.existingH) + ' percent.' + (r.newH !== undefined ? ' After the proposed EMI ' + E.fmtPct(r.newH) + ' percent.' : '');
  }
  function summaryText(x) {
    var r = x.res, L = ['India FOIR (Elecmetric) - planning estimate', 'Income basis: ' + r.basis, 'Eligible monthly income: ' + money(r.incMonthC), 'Existing fixed obligations: ' + money(r.debtMonthC), 'Existing FOIR: ' + P(r.existingH)];
    if (r.emiC !== null) L.push('Proposed EMI: ' + money(r.emiC), 'FOIR after proposed EMI: ' + P(r.newH));
    if (r.limH !== null) L.push('Limit entered: ' + P(r.limH), 'Repayment capacity: ' + money(r.capacityC), 'Remaining EMI capacity: ' + money(r.remainingC)); if (r.eligC !== undefined) L.push('Estimated loan eligibility: ' + money(r.eligC));
    return L.join('\n');
  }
  function calc() {
    var s = readState(), inp = toInput(s), r = E.computeFoir(inp); last = { s: s, inp: inp, res: r }; clearMarks();
    if (!r.ok) { $('fo-err').textContent = r.errors[0].msg; r.errors.forEach(function (e) { mark(fid(e.id), true); }); empty(''); return; }
    $('fo-err').textContent = '';
    if (r.cannot) { empty(r.lines.some(function (l) { return l.entered; }) ? r.cannot : 'Enter your monthly income and existing obligations above, or try an example. The FOIR appears as you type.'); return; }
    render(s, inp, r);
    clearTimeout(hTimer); hTimer = setTimeout(function () { pushH(s, 'FOIR ' + P(r.existingH) + (r.newH !== undefined ? ' → ' + P(r.newH) : '') + ' · ' + money(r.incMonthC) + ' income'); }, 1500);
  }
  function sched(ms) { clearTimeout(timer); timer = setTimeout(calc, ms); }
  function load(s) { build(s); calc(); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-act'), x = b.getAttribute('data-ex'), h = b.getAttribute('data-h');
    if (x && EX[x]) { load(EX[x]()); $('fo-note').textContent = 'Example loaded.'; return; }
    if (h !== null && H[+h]) { load(JSON.parse(JSON.stringify(H[+h].s))); return; }
    if (a === 'clearall') { load(blank()); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'copy' && last && last.res.ok && !last.res.cannot) {
      var n = $('fo-note'), t = summaryText(last);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { n.textContent = 'Summary copied.'; }, function () { n.textContent = 'Copy failed. Select the results and copy them.'; });
      else n.textContent = 'Copy is not available in this browser. Select the results and copy them.';
    }
  });
  $('ns').addEventListener('input', function (ev) { if (ev.target.id === 'fo-src') return; sched(150); });
  $('ns').addEventListener('change', function (ev) { if (ev.target.id === 'fo-src') showSrc(); sched(0); });
  loadH(); drawH(); build(blank()); calc();
})();
