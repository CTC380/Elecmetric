/* Elecmetric Debt-to-Income Calculator: page script for Mode 06 (Debt Capacity & Additional Borrowing). Inlined after tools/dti_engine.js by the page build. */
(function () {
  'use strict';
  var E = window.DTIEngine, KEY = 'elecmetric.dti.capacity.history', H = [], timer = 0, hTimer = 0, last = null;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var GR = [
    { g: 'i', box: 'pc-inc', rows: [{ id: 'salary', n: 'Gross income', hint: 'before tax', ph: '100,000' }, { id: 'oinc', n: 'Other gross income', hint: 'rental, investment, co-applicant' }] },
    { g: 'h', box: 'pc-hous', rows: [{ id: 'rent', n: 'Rent' }, { id: 'mortgage', n: 'Mortgage payment (EMI)' }, { id: 'ptax', n: 'Property tax' }, { id: 'hins', n: 'Home insurance' }, { id: 'hoa', n: 'HOA, co-op or maintenance charges' }] },
    { g: 'o', box: 'pc-oth', rows: [{ id: 'ccard', n: 'Credit card payments', hint: 'the monthly payment, not the balance' }, { id: 'car', n: 'Car loan EMI' }, { id: 'student', n: 'Student loan EMI' }, { id: 'personal', n: 'Personal loan EMI' }, { id: 'oloan', n: 'Other loans and fixed liabilities' }] }
  ];
  var NAME = {}; GR.forEach(function (x) { x.rows.forEach(function (r) { NAME[r.id] = r.n; }); });
  var REF = { conv: ['28', '36'], fha: ['31', '43'], va: ['41', '41'] };
  var FQ = E.FREQ.map(function (f) { return [f.id, f.label]; });
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(c) {
    var cc = CUR[$('pc-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function P(h) { return E.fmtPct(h) + ' %'; }

  function blank() { var s = { cur: 'INR', ref: 'none', max: '', maxf: '', kind: 'housing', rate: '', ten: '', unit: 'years', loan: '', rows: {} }; GR.forEach(function (x) { x.rows.forEach(function (r) { s.rows[r.id] = { amount: '', freq: 'monthly', include: true }; }); }); return s; }
  function rowHTML(c, r, g) {
    var idb = 'pc-a-' + c.id;
    return '<div class="dtr h2" data-id="' + c.id + '" data-g="' + g + '"><label class="dtn" for="' + idb + '">' + esc(c.n) + (c.hint ? '<small>' + esc(c.hint) + '</small>' : '') + '</label>' +
      '<input id="' + idb + '" class="ns-in dt-a" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (c.ph || '0') + '" value="' + esc(r.amount) + '" aria-describedby="pc-err">' +
      '<select class="ns-sel dt-f" aria-label="How often: ' + esc(c.n) + '">' + opts(FQ, r.freq) + '</select>' +
      '<label class="dtc"><input type="checkbox" class="dt-c"' + (r.include ? ' checked' : '') + ' aria-label="Count ' + esc(c.n) + '"> <span>Count</span></label></div>';
  }
  function build(s) {
    $('pc-cur').value = s.cur; $('pc-ref').value = s.ref; $('pc-max').value = s.max; $('pc-maxf').value = s.maxf; $('pc-kind').value = s.kind; $('pc-rate').value = s.rate; $('pc-ten').value = s.ten; $('pc-unit').value = s.unit; $('pc-loan').value = s.loan;
    GR.forEach(function (x) { $(x.box).innerHTML = x.rows.map(function (c) { return rowHTML(c, s.rows[c.id], x.g); }).join(''); });
  }
  function readState() {
    var s = { cur: $('pc-cur').value, ref: $('pc-ref').value, max: $('pc-max').value, maxf: $('pc-maxf').value, kind: $('pc-kind').value, rate: $('pc-rate').value, ten: $('pc-ten').value, unit: $('pc-unit').value, loan: $('pc-loan').value, rows: {} };
    document.querySelectorAll('#ns .dtr[data-id]').forEach(function (el) { s.rows[el.getAttribute('data-id')] = { amount: el.querySelector('.dt-a').value, freq: el.querySelector('.dt-f').value, include: el.querySelector('.dt-c').checked }; });
    return s;
  }
  function toInput(s) {
    var inc = [], debts = [];
    GR.forEach(function (x) { x.rows.forEach(function (c) { var r = s.rows[c.id];
      if (x.g === 'i') inc.push({ id: c.id, label: c.n, amount: r.amount, freq: r.freq, basis: 'gross', kind: 'recurring', include: r.include });
      else debts.push({ id: c.id, label: c.n, group: x.g === 'h' ? 'housing' : 'other', amount: r.amount, freq: r.freq, include: r.include }); }); });
    return { incomes: inc, debts: debts, maxBack: s.max, maxFront: s.maxf, kind: s.kind, rate: s.rate, tenure: s.ten, unit: s.unit, loan: s.loan };
  }
  function fill(s, id, amount, freq) { s.rows[id].amount = amount; if (freq) s.rows[id].freq = freq; }
  var EX = {
    base: function () { var s = blank(); fill(s, 'salary', '1,00,000'); fill(s, 'mortgage', '25,000'); fill(s, 'car', '8,000'); s.max = '36'; s.rate = '9'; s.ten = '20'; return s; },
    front: function () { var s = EX.base(); s.maxf = '26'; return s; },
    test: function () { var s = EX.base(); s.loan = '3,00,000'; return s; },
    over: function () { var s = EX.base(); s.max = '30'; return s; },
    fha: function () { var s = blank(); s.cur = 'USD'; s.ref = 'fha'; s.max = '43'; s.maxf = '31'; s.rate = '6.5'; s.ten = '30'; fill(s, 'salary', '6,500'); fill(s, 'mortgage', '1,400'); fill(s, 'ptax', '3,600', 'annual'); fill(s, 'car', '350'); fill(s, 'ccard', '120'); return s; },
    free: function () { var s = blank(); fill(s, 'salary', '1,00,000'); s.max = '36'; s.rate = '9'; s.ten = '20'; return s; },
    zero: function () { var s = blank(); fill(s, 'car', '8,000'); s.max = '36'; return s; }
  };
  function loadH() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) H = a.filter(function (x) { return x && typeof x.e === 'string' && x.s && x.s.rows; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var el = $('pc-hist');
    if (!H.length) { el.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function pushH(s, e) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(s)) return; H.unshift({ s: s, e: e }); H = H.slice(0, 10); saveH(); drawH(); }

  var FIELD = { max: 'pc-max', maxF: 'pc-maxf', rate: 'pc-rate', tenure: 'pc-ten', loan: 'pc-loan' };
  function mark(id, bad) { var el = $(id); if (!el) return; el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', String(bad)); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function empty(msg) { $('pc-out').innerHTML = msg ? '<p class="note">' + esc(msg) + '</p>' : ''; $('pc-steps').innerHTML = '<p class="note">The working appears here once the headroom is calculated.</p>'; $('pc-verify').innerHTML = '<p class="note">The checks appear here once the headroom is calculated.</p>'; $('pc-q').textContent = 'Debt capacity'; $('pc-note').textContent = ''; }
  function steps(r) {
    var o = ['<li>Each amount is converted to a monthly amount first: weekly × 52 ÷ 12, every 2 weeks × 26 ÷ 12, twice a month × 2, quarterly ÷ 3, half-yearly ÷ 6, annually ÷ 12.</li>',
      '<li>Gross monthly income = ' + money(r.incMonthC) + '. Current qualifying obligations = ' + money(r.debtMonthC) + ' (housing ' + money(r.houseMonthC) + ', other ' + money(r.otherMonthC) + '). Current back-end DTI = ' + P(r.backH) + ', front-end DTI = ' + P(r.frontH) + '.</li>'];
    if (r.capacityC !== undefined) {
      o.push('<li>Maximum debt capacity = gross income × selected maximum DTI = ' + money(r.incMonthC) + ' × ' + P(r.maxBH) + ' = ' + money(r.capacityC) + '.</li>');
      o.push('<li>Additional monthly headroom = capacity − current qualifying obligations = ' + money(r.capacityC) + ' − ' + money(r.debtMonthC) + ' = ' + money(r.headBackC) + '.</li>');
    }
    if (r.headFrontC !== undefined) o.push('<li>Housing headroom = gross income × ' + P(r.maxFH) + ' − current housing obligations = ' + money(r.frontCapC) + ' − ' + money(r.houseMonthC) + ' = ' + money(r.headFrontC) + (r.kind === 'housing' ? '. The new loan is for housing, so the smaller headroom applies.' : '. The new loan is not for housing, so this limit is shown but does not reduce the headroom.') + '</li>');
    if (r.loanC !== undefined) o.push('<li>Estimated loan = EMI × (1 − (1 + i)<sup>−n</sup>) ÷ i with EMI = ' + money(r.headFloorC) + ', i = ' + E.fmtPct(r.rateH) + ' % ÷ 12 per month and n = ' + r.months + ' months, rounded down to the paisa = ' + money(r.loanC) + '.</li>');
    if (r.cons) o.push('<li>Loan tested: EMI on ' + money(r.cons.loanC) + ' = ' + money(r.cons.emiC) + '. Back-end DTI after = (' + money(r.debtMonthC) + ' + ' + money(r.cons.emiC) + ') ÷ ' + money(r.incMonthC) + ' × 100 = ' + P(r.cons.backH) + '.</li>');
    return '<ol class="steps">' + o.join('') + '</ol><p class="note">Amounts are rounded to the paisa for display only. Ratios and loan amounts are calculated from exact values.</p>';
  }
  function render(s, inp, r) {
    var has = r.headC !== undefined;
    $('pc-q').textContent = has ? 'Headroom ' + money(r.headC) + ' a month' + (r.loanC !== undefined ? ' · about ' + money(r.loanC) + ' of borrowing' : '') : 'Current DTI ' + P(r.backH);
    var h = '<div class="res"><div class="fb2-two"><div class="fb2-c"><div class="pbl">Additional monthly headroom</div>' + (has ? '<div class="big" style="' + (r.headC < 0n ? 'color:#B3261E' : '') + '">' + money(r.headC) + '</div><div class="sub">' + (r.positive ? 'extra EMI under your limit' : r.headC === 0n ? 'exactly at the limit' : 'above the selected limit') + '</div>' : '<div class="big">—</div><div class="sub">Enter a maximum DTI</div>') + '</div>' +
      '<div class="fb2-c"><div class="pbl">Estimated additional borrowing</div>' + (r.loanC !== undefined ? '<div class="big">' + money(r.loanC) + '</div><div class="sub">at ' + E.fmtPct(r.rateH) + ' % for ' + r.months + ' months</div>' : '<div class="big">—</div><div class="sub">' + (has ? (r.positive ? 'Enter the interest rate and tenure' : 'No headroom') : 'Enter a maximum DTI') + '</div>') + '</div></div><p><button type="button" class="btn2" data-act="copy">Copy summary</button></p>';
    if (has && r.headC < 0n) h += '<p class="ns-warn"><b>Current obligations exceed the selected threshold.</b> You are ' + money(-r.headC) + ' a month over the ' + P(r.maxBH) + ' limit.' + (r.needIncomeC !== undefined ? ' Payments would need to fall by ' + money(r.overC) + ' a month, or gross income would need to be ' + money(r.needIncomeC) + ' or more, to reach it.' : '') + '</p>';
    if (has && r.binding === 'front' && r.positive) h += '<p class="note">Your housing limit is the tighter one, so it sets the headroom.</p>';
    h += '<h3 class="rh">Capacity</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: debt capacity"><table class="ns-t"><thead><tr><th>Item</th><th>Monthly</th><th>Annual</th></tr></thead><tbody>' +
      '<tr><td>Gross income</td><td class="r">' + money(r.incMonthC) + '</td><td class="r">' + money(r.incAnnualC) + '</td></tr>' +
      (has && r.capacityC !== undefined ? '<tr><td>Maximum debt capacity (' + P(r.maxBH) + ')</td><td class="r">' + money(r.capacityC) + '</td><td class="r">' + money(r.capacityC * 12n) + '</td></tr>' : '') +
      '<tr><td>Current qualifying obligations</td><td class="r">' + money(r.debtMonthC) + '</td><td class="r">' + money(r.debtU) + '</td></tr>' +
      (r.capacityC !== undefined ? '<tr class="cu"><td>Additional headroom under the DTI limit</td><td class="r">' + money(r.headBackC) + '</td><td class="r">' + money(r.headBackC * 12n) + '</td></tr>' : '') +
      (r.headFrontC !== undefined ? '<tr><td>Housing headroom (' + P(r.maxFH) + ')</td><td class="r">' + money(r.headFrontC) + '</td><td class="r">' + money(r.headFrontC * 12n) + '</td></tr>' : '') +
      '<tr><td>Current back-end DTI</td><td class="r" colspan="2">' + P(r.backH) + '</td></tr><tr><td>Current front-end DTI</td><td class="r" colspan="2">' + P(r.frontH) + '</td></tr></tbody></table></div>';
    if (r.cons) {
      var c = r.cons, ok = [];
      if (c.backOk !== null) ok.push('Back-end DTI ' + P(c.backH) + (c.backOk ? ' stays within the ' + P(r.maxBH) + ' limit' : ' goes above the ' + P(r.maxBH) + ' limit'));
      if (c.frontOk !== null) ok.push('housing ratio ' + P(c.frontH) + (c.frontOk ? ' stays within ' + P(r.maxFH) : ' goes above ' + P(r.maxFH)));
      h += '<h3 class="rh">Testing a loan of ' + money(c.loanC) + '</h3><p>The EMI would be <b>' + money(c.emiC) + '</b> a month. ' + (ok.length ? esc(ok.join(', ') + '.') : 'Back-end DTI would be ' + P(c.backH) + '.') + '</p>';
    } else if (r.consWarn) h += '<p class="note">' + esc(r.consWarn) + '</p>';
    if (r.byTenure) h += '<h3 class="rh">Borrowing by tenure</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: borrowing by tenure"><table><thead><tr><th>Tenure</th><th>Loan the headroom supports</th></tr></thead><tbody>' + r.byTenure.map(function (x) { return '<tr><td>' + x.years + ' years</td><td class="r">' + money(x.loanC) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (r.byLimit) h += '<h3 class="rh">If the limit were different</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: headroom at different limits"><table><thead><tr><th>Maximum DTI</th><th>Monthly headroom</th><th>Loan supported</th></tr></thead><tbody>' + r.byLimit.map(function (x) { return '<tr' + (x.limH === r.maxBH ? ' class="cu"' : '') + '><td>' + P(x.limH) + '</td><td class="r">' + money(x.headC) + '</td><td class="r">' + (x.loanC === null ? '—' : money(x.loanC)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (r.warnings.length) h += '<h3 class="rh">Please check</h3><ul class="vl tx">' + r.warnings.map(function (w) { return '<li class="ns-warn">' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<p class="note"><b>Additional EMI headroom is not a guarantee of credit eligibility.</b> It is arithmetic on the limit you chose. Credit history, income stability, the lender&rsquo;s policies and other underwriting checks decide whether a loan is approved, and they may allow less.</p></div>';
    $('pc-out').innerHTML = h; $('pc-steps').innerHTML = steps(r);
    $('pc-verify').innerHTML = '<ul class="vl tx">' + E.verifyCapacity(inp, r).map(function (c) { return '<li>' + (c.ok ? '✓ ' : '✗ ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
    $('pc-note').textContent = has ? 'Additional monthly headroom ' + money(r.headC) + '.' : 'Current back-end DTI ' + E.fmtPct(r.backH) + ' percent.';
  }
  function summaryText(x) {
    var r = x.res, L = ['Debt capacity (Elecmetric) - planning estimate, not a credit decision', 'Gross monthly income: ' + money(r.incMonthC), 'Current qualifying obligations: ' + money(r.debtMonthC), 'Current back-end DTI: ' + P(r.backH)];
    if (r.capacityC !== undefined) L.push('Selected maximum DTI: ' + P(r.maxBH), 'Maximum debt capacity: ' + money(r.capacityC)); if (r.headC !== undefined) L.push('Additional monthly headroom: ' + money(r.headC)); if (r.loanC !== undefined) L.push('Estimated additional borrowing: ' + money(r.loanC) + ' at ' + E.fmtPct(r.rateH) + ' % for ' + r.months + ' months');
    return L.join('\n');
  }
  function calc() {
    var s = readState(), inp = toInput(s), r = E.computeCapacity(inp); last = { s: s, inp: inp, res: r }; clearMarks();
    if (!r.ok) { $('pc-err').textContent = r.errors[0].msg; r.errors.forEach(function (e) { mark(FIELD[e.id] || 'pc-a-' + e.id, true); }); empty(''); return; }
    $('pc-err').textContent = '';
    if (r.cannot) { empty(r.lines.some(function (l) { return l.kind === 'income' && l.entered; }) ? r.cannot : 'Enter your gross income, your current obligations and a maximum DTI above, or try an example. The headroom appears as you type.'); return; }
    render(s, inp, r);
    clearTimeout(hTimer); hTimer = setTimeout(function () { pushH(s, (r.headC !== undefined ? 'Headroom ' + money(r.headC) : 'DTI ' + P(r.backH)) + (r.loanC !== undefined ? ' · loan ' + money(r.loanC) : '') + ' · ' + money(r.incMonthC) + ' income'); }, 1500);
  }
  function sched(ms) { clearTimeout(timer); timer = setTimeout(calc, ms); }
  function load(s) { build(s); calc(); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-act'), x = b.getAttribute('data-ex'), h = b.getAttribute('data-h');
    if (x && EX[x]) { load(EX[x]()); $('pc-note').textContent = 'Example loaded.'; return; }
    if (h !== null && H[+h]) { load(JSON.parse(JSON.stringify(H[+h].s))); return; }
    if (a === 'clearall') { load(blank()); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'copy' && last && last.res.ok && !last.res.cannot) {
      var n = $('pc-note'), t = summaryText(last);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { n.textContent = 'Summary copied.'; }, function () { n.textContent = 'Copy failed. Select the results and copy them.'; });
      else n.textContent = 'Copy is not available in this browser. Select the results and copy them.';
    }
  });
  $('ns').addEventListener('input', function (ev) { if (ev.target.id === 'pc-ref') return; sched(150); });
  $('ns').addEventListener('change', function (ev) { if (ev.target.id === 'pc-ref') { var v = REF[ev.target.value]; if (v) { $('pc-maxf').value = v[0]; $('pc-max').value = v[1]; } } sched(0); });
  loadH(); drawH(); build(blank()); calc();
})();
