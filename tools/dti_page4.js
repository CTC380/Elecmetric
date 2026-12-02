/* Elecmetric Debt-to-Income Calculator: page script for Mode 04 (Personal Debt Burden & Disposable Income). Inlined after tools/dti_engine.js by the page build. */
(function () {
  'use strict';
  var E = window.DTIEngine, KEY = 'elecmetric.dti.personal.history', H = [], timer = 0, hTimer = 0, last = null;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var GR = [
    { g: 'income', box: 'pd-inc', rows: [{ id: 'salary', n: 'Net monthly salary', hint: 'take-home, after tax', ph: '90,000' }, { id: 'partner', n: 'Partner or co-earner net income' }, { id: 'biz', n: 'Business or self-employment income', hint: 'after tax' }, { id: 'pension', n: 'Pension income', hint: 'after tax' }, { id: 'rental', n: 'Rental income', hint: 'after tax' }, { id: 'oinc', n: 'Other take-home income' }] },
    { g: 'debt', box: 'pd-debt', rows: [{ id: 'mortgage', n: 'Home loan or mortgage EMI' }, { id: 'car', n: 'Car or vehicle loan EMI' }, { id: 'personal', n: 'Personal loan EMI' }, { id: 'edu', n: 'Education loan EMI' }, { id: 'cc', n: 'Credit card payments', hint: 'the monthly payment, not the balance' }, { id: 'oloan', n: 'Other loan payments' }] },
    { g: 'expense', box: 'pd-exp', rows: [{ id: 'rent', n: 'Rent', hint: 'enter rent here, a mortgage goes under debt' }, { id: 'food', n: 'Food and groceries' }, { id: 'util', n: 'Electricity and water' }, { id: 'transport', n: 'Transportation' }, { id: 'health', n: 'Healthcare' }, { id: 'school', n: 'Education and school fees' }, { id: 'insur', n: 'Insurance premiums' }, { id: 'child', n: 'Childcare' }, { id: 'family', n: 'Family expenses' }, { id: 'comm', n: 'Internet and communication' }, { id: 'oess', n: 'Other essential expenditure' }] },
    { g: 'saving', box: 'pd-sav', rows: [{ id: 'sav', n: 'Savings and investment contributions', hint: 'SIP, recurring deposit, provident fund top-up' }, { id: 'sav2', n: 'Other savings', hint: 'emergency fund, goals' }] }
  ];
  var GROSS = { id: 'gross', n: 'Gross monthly income', hint: 'before tax, optional: shows the lender-style ratio beside this one' };
  var NAME = {}; GR.forEach(function (x) { x.rows.forEach(function (r) { NAME[r.id] = r.n; }); }); NAME.gross = GROSS.n;
  var FQ = E.FREQ.map(function (f) { return [f.id, f.label]; });
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(c) {
    var cc = CUR[$('pd-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function P(h) { return E.fmtPct(h) + ' %'; }

  function blank() { var o = { cur: 'INR', rows: {} }; GR.forEach(function (x) { x.rows.forEach(function (r) { o.rows[r.id] = { amount: '', freq: 'monthly', include: true }; }); }); o.rows.gross = { amount: '', freq: 'monthly', include: true }; return o; }
  function rowHTML(c, r, g) {
    var idb = 'pd-a-' + c.id;
    return '<div class="dtr h2" data-id="' + c.id + '" data-g="' + g + '"><label class="dtn" for="' + idb + '">' + esc(c.n) + (c.hint ? '<small>' + esc(c.hint) + '</small>' : '') + '</label>' +
      '<input id="' + idb + '" class="ns-in dt-a" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (c.ph || '0') + '" value="' + esc(r.amount) + '" aria-describedby="pd-err">' +
      '<select class="ns-sel dt-f" aria-label="How often: ' + esc(c.n) + '">' + opts(FQ, r.freq) + '</select>' +
      '<label class="dtc"><input type="checkbox" class="dt-c"' + (r.include ? ' checked' : '') + ' aria-label="Count ' + esc(c.n) + '"> <span>Count</span></label></div>';
  }
  function build(s) {
    $('pd-cur').value = s.cur;
    GR.forEach(function (x) { $(x.box).innerHTML = x.rows.map(function (c) { return rowHTML(c, s.rows[c.id], x.g); }).join(''); });
    $('pd-gross').innerHTML = rowHTML(GROSS, s.rows.gross, 'gross');
  }
  function readState() {
    var s = { cur: $('pd-cur').value, rows: {} };
    document.querySelectorAll('#ns .dtr[data-id]').forEach(function (el) { s.rows[el.getAttribute('data-id')] = { amount: el.querySelector('.dt-a').value, freq: el.querySelector('.dt-f').value, include: el.querySelector('.dt-c').checked }; });
    return s;
  }
  function toInput(s) {
    function list(g) { return GR.filter(function (x) { return x.g === g; })[0].rows.map(function (c) { var r = s.rows[c.id]; return { id: c.id, label: c.n, amount: r.amount, freq: r.freq, include: r.include }; }); }
    var gr = s.rows.gross; return { incomes: list('income'), debts: list('debt'), expenses: list('expense'), savings: list('saving'), gross: { id: 'gross', amount: gr.amount, freq: gr.freq, include: gr.include } };
  }
  function fill(s, id, amount, freq) { s.rows[id].amount = amount; if (freq) s.rows[id].freq = freq; }
  var EX = {
    fam: function () { var s = blank(); [['salary', '90,000'], ['partner', '30,000'], ['mortgage', '25,000'], ['car', '8,000'], ['cc', '2,000'], ['food', '15,000'], ['util', '4,000'], ['transport', '5,000'], ['health', '3,000'], ['school', '6,000'], ['insur', '4,000'], ['comm', '1,500'], ['oess', '3,000'], ['sav', '15,000'], ['gross', '1,50,000']].forEach(function (x) { fill(s, x[0], x[1]); }); return s; },
    tight: function () { var s = blank(); [['salary', '60,000'], ['personal', '8,000'], ['cc', '4,000'], ['rent', '18,000'], ['food', '14,000'], ['util', '3,500'], ['transport', '5,000'], ['health', '2,500'], ['comm', '1,500'], ['sav', '5,000'], ['gross', '75,000']].forEach(function (x) { fill(s, x[0], x[1]); }); return s; },
    short: function () { var s = blank(); [['salary', '45,000'], ['personal', '15,000'], ['food', '20,000'], ['util', '5,000'], ['transport', '10,000']].forEach(function (x) { fill(s, x[0], x[1]); }); return s; },
    noexp: function () { var s = blank(); fill(s, 'salary', '50,000'); fill(s, 'car', '10,000'); return s; },
    weekly: function () { var s = blank(); s.cur = 'USD'; fill(s, 'salary', '1,200', 'weekly'); fill(s, 'car', '400', 'biweekly'); fill(s, 'rent', '1,500'); fill(s, 'food', '600'); fill(s, 'insur', '1,800', 'annual'); fill(s, 'sav', '300', 'quarterly'); fill(s, 'gross', '1,500', 'weekly'); return s; },
    dbl: function () { var s = blank(); fill(s, 'salary', '1,00,000'); fill(s, 'mortgage', '30,000'); fill(s, 'rent', '20,000'); fill(s, 'food', '10,000'); return s; },
    zero: function () { var s = blank(); fill(s, 'car', '8,000'); fill(s, 'food', '10,000'); return s; }
  };
  function loadH() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) H = a.filter(function (x) { return x && typeof x.e === 'string' && x.s && x.s.rows; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var el = $('pd-hist');
    if (!H.length) { el.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function pushH(s, e) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(s)) return; H.unshift({ s: s, e: e }); H = H.slice(0, 10); saveH(); drawH(); }

  function mark(id, bad) { var el = $(id); if (!el) return; el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', String(bad)); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function empty(msg) { $('pd-out').innerHTML = msg ? '<p class="note">' + esc(msg) + '</p>' : ''; $('pd-steps').innerHTML = '<p class="note">The working appears here once the cash flow is calculated.</p>'; $('pd-verify').innerHTML = '<p class="note">The checks appear here once the cash flow is calculated.</p>'; $('pd-q').textContent = 'Personal debt burden'; $('pd-note').textContent = ''; }
  var GN = { income: 'Income', debt: 'Debt payment', expense: 'Living expense', saving: 'Savings' };
  function steps(r) {
    var o = ['<li>Each amount is converted to a monthly amount first: weekly × 52 ÷ 12, every 2 weeks × 26 ÷ 12, twice a month × 2, quarterly ÷ 3, half-yearly ÷ 6, annually ÷ 12. Income, debts, expenses and savings are converted separately, to exact values.</li>'];
    r.lines.filter(function (l) { return l.entered; }).forEach(function (l) {
      var f = E.FREQ.filter(function (x) { return x.id === l.freq; })[0];
      o.push('<li>' + esc(l.label) + ' (' + GN[l.group].toLowerCase() + '): ' + money(l.cents) + ' (' + f.label.toLowerCase() + ')' + (l.freq === 'monthly' ? '' : ' → ' + f.how + ' = ' + money(E.uToMonthC(l.u)) + ' a month') + (l.counted ? '.' : ' — not counted (' + esc(l.why) + ').') + '</li>');
    });
    o.push('<li>Net monthly income = ' + money(r.netMonthC) + '. Total debt payments = ' + money(r.debtMonthC) + '. Essential living expenses = ' + money(r.expMonthC) + '. Savings = ' + money(r.savMonthC) + '.</li>');
    o.push('<li>Disposable income = net income − debt payments − living expenses = ' + money(r.netMonthC) + ' − ' + money(r.debtMonthC) + ' − ' + money(r.expMonthC) + ' = ' + money(r.dispMonthC) + '.</li>');
    o.push('<li>Left after savings = ' + money(r.dispMonthC) + ' − ' + money(r.savMonthC) + ' = ' + money(r.remMonthC) + '.</li>');
    o.push('<li>Share of take-home income going to debt = ' + money(r.debtMonthC) + ' ÷ ' + money(r.netMonthC) + ' × 100 = ' + P(r.debtH) + '.</li>');
    if (r.lenderH !== undefined) o.push('<li>Lender-style DTI uses gross income and counts debt payments plus rent, not other living costs: (' + money(r.debtMonthC) + ' + ' + money(E.uToMonthC(r.rentU)) + ') ÷ ' + money(r.grossMonthC) + ' × 100 = ' + P(r.lenderH) + '.</li>');
    return '<ol class="steps">' + o.join('') + '</ol><p class="note">Line amounts are rounded to the cent for display. Totals and shares are calculated from the exact values, so shares can differ from 100 % in total by 0.01 or 0.02.</p>';
  }
  function bar(r) {
    var spend = r.debtU + r.expU + r.savU, base = spend > r.netU ? spend : r.netU, f = function (u) { return Number(u) / Number(base); }, left = r.netU > spend ? r.netU - spend : 0n;
    var segs = [['c1', r.debtU, r.debtH], ['c0', r.expU, r.expH], ['c3', r.savU, r.savH], ['c2', left, r.remH]];
    return '<div class="rbar" role="img" aria-label="Debt ' + P(r.debtH) + ', living expenses ' + P(r.expH) + ', savings ' + P(r.savH) + ' of take-home income">' + segs.filter(function (x) { return x[1] > 0n; }).map(function (x) { return '<div class="rseg ' + x[0] + '" style="flex:' + f(x[1]) + ' 1 0">' + (x[2] !== null && x[2] >= 600n ? E.fmtPct(x[2]) + '%' : '') + '</div>'; }).join('') + '</div>' +
      '<p class="pbl"><span class="dtk c1"></span>Debt ' + money(r.debtMonthC) + ' · <span class="dtk c0"></span>Living expenses ' + money(r.expMonthC) + ' · <span class="dtk c3"></span>Savings ' + money(r.savMonthC) + ' · <span class="dtk c2"></span>Left ' + money(r.remMonthC > 0n ? r.remMonthC : 0n) + '</p>';
  }
  function render(s, inp, r) {
    $('pd-q').textContent = 'Disposable income ' + money(r.dispMonthC) + ' a month · debt ' + P(r.debtH) + ' of take-home';
    var neg = r.dispU < 0n, h = '<div class="res"><div class="fb2-two"><div class="fb2-c"><div class="pbl">Disposable income a month</div><div class="big" style="' + (neg ? 'color:#B3261E' : '') + '">' + money(r.dispMonthC) + '</div><div class="sub">net income − debt payments − living expenses</div></div>' +
      '<div class="fb2-c"><div class="pbl">Share of take-home income going to debt</div><div class="big">' + P(r.debtH) + '</div><div class="sub">' + money(r.debtMonthC) + ' ÷ ' + money(r.netMonthC) + '</div></div></div><p><button type="button" class="btn2" data-act="copy">Copy summary</button></p>';
    if (r.status === 'shortfall') h += '<p class="ns-warn"><b>Shortfall.</b> Debt payments and living expenses are ' + money(r.shortfallC) + ' a month more than your take-home income, before any savings. Over a year that is ' + money(-r.dispAnnualC) + '.</p>';
    else if (r.status === 'savingsGap') h += '<p class="ns-warn"><b>Savings gap.</b> After debt and living expenses you have ' + money(r.dispMonthC) + ' a month, which is ' + money(r.gapC) + ' short of the savings you plan.</p>';
    else h += '<p>After debt, living expenses and your planned savings, <b>' + money(r.remMonthC) + '</b> a month is left (' + money(r.remAnnualC) + ' a year).</p>';
    h += '<h3 class="rh">Where your take-home income goes</h3>' + bar(r);
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: monthly cash flow"><table class="ns-t"><thead><tr><th>Item</th><th>Monthly</th><th>Annual</th><th>% of take-home</th></tr></thead><tbody>' +
      '<tr><td>Net household income</td><td class="r">' + money(r.netMonthC) + '</td><td class="r">' + money(r.netU) + '</td><td class="r">100.00 %</td></tr>' +
      '<tr><td>Total debt payments</td><td class="r">' + money(r.debtMonthC) + '</td><td class="r">' + money(r.debtU) + '</td><td class="r">' + P(r.debtH) + '</td></tr>' +
      '<tr><td>Essential living expenses</td><td class="r">' + money(r.expMonthC) + '</td><td class="r">' + money(r.expU) + '</td><td class="r">' + P(r.expH) + '</td></tr>' +
      '<tr class="cu"><td>Disposable income</td><td class="r">' + money(r.dispMonthC) + '</td><td class="r">' + money(r.dispAnnualC) + '</td><td class="r">' + P(r.dispH) + '</td></tr>' +
      '<tr><td>Monthly savings</td><td class="r">' + money(r.savMonthC) + '</td><td class="r">' + money(r.savU) + '</td><td class="r">' + P(r.savH) + '</td></tr>' +
      '<tr class="cu"><td>Remaining after savings</td><td class="r">' + money(r.remMonthC) + '</td><td class="r">' + money(r.remAnnualC) + '</td><td class="r">' + P(r.remH) + '</td></tr></tbody></table></div>';
    h += '<h3 class="rh">Two different measurements</h3><div class="fb2-two"><div class="fb2-c"><div class="pbl">Personal debt burden</div><div class="big">' + P(r.debtH) + '</div><div class="sub">debt payments ÷ take-home income</div></div>' +
      '<div class="fb2-c"><div class="pbl">Lender-style DTI</div>' + (r.lenderH !== undefined ? '<div class="big">' + P(r.lenderH) + '</div><div class="sub">(debt payments + rent) ÷ gross income = ' + money(r.lenderMonthC) + ' ÷ ' + money(r.grossMonthC) + '</div>' : '<div class="big">—</div><div class="sub">Enter your gross income to see it</div>') + '</div></div>' +
      '<p class="note">They differ on purpose. The lender-style ratio uses income before tax and leaves out groceries, utilities and other living costs. The personal view uses the money you actually receive and shows what is left after the costs of living.</p>';
    h += '<h3 class="rh">Every line</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: every line"><table><thead><tr><th>Line</th><th>Type</th><th>Monthly</th><th>% of take-home</th><th>Status</th></tr></thead><tbody>' +
      r.lines.filter(function (l) { return l.entered; }).map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td>' + GN[l.group] + '</td><td class="r">' + money(E.uToMonthC(l.u)) + '</td><td class="r">' + (l.counted && l.group !== 'income' ? P(E.ratioH(l.u, r.netU)) : '—') + '</td><td>' + (l.counted ? 'Counted' : esc(l.why)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (r.warnings.length) h += '<h3 class="rh">Please check</h3><ul class="vl tx">' + r.warnings.map(function (w) { return '<li class="ns-warn">' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<p class="note">This is a monthly cash-flow picture from the amounts you entered. Irregular costs, tax payments, emergencies and changes in income are not included, and it is not financial advice or a lender decision.</p></div>';
    $('pd-out').innerHTML = h; $('pd-steps').innerHTML = steps(r);
    $('pd-verify').innerHTML = '<ul class="vl tx">' + E.verifyPersonal(inp, r).map(function (c) { return '<li>' + (c.ok ? '✓ ' : '✗ ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
    $('pd-note').textContent = 'Disposable income ' + money(r.dispMonthC) + ' a month. ' + E.fmtPct(r.debtH) + ' percent of take-home income goes to debt.';
  }
  function summaryText(x) {
    var r = x.res, L = ['Personal debt burden and disposable income (Elecmetric)', 'Net monthly household income: ' + money(r.netMonthC), 'Total debt payments: ' + money(r.debtMonthC) + ' (' + P(r.debtH) + ' of take-home income)', 'Essential living expenses: ' + money(r.expMonthC), 'Disposable income: ' + money(r.dispMonthC), 'Monthly savings: ' + money(r.savMonthC), 'Remaining after savings: ' + money(r.remMonthC)];
    if (r.status === 'shortfall') L.push('Shortfall: ' + money(r.shortfallC) + ' a month'); if (r.status === 'savingsGap') L.push('Savings gap: ' + money(r.gapC) + ' a month'); if (r.lenderH !== undefined) L.push('Lender-style DTI (gross): ' + P(r.lenderH));
    return L.join('\n');
  }
  function calc() {
    var s = readState(), inp = toInput(s), r = E.computePersonal(inp); last = { s: s, inp: inp, res: r }; clearMarks();
    if (!r.ok) { $('pd-err').textContent = r.errors[0].msg; r.errors.forEach(function (e) { mark('pd-a-' + e.id, true); }); empty(''); return; }
    $('pd-err').textContent = '';
    if (r.cannot) { empty(r.lines.some(function (l) { return l.group === 'income' && l.entered; }) ? r.cannot : 'Enter your take-home income, debt payments and living expenses above, or try an example. The result appears as you type.'); return; }
    render(s, inp, r);
    clearTimeout(hTimer); hTimer = setTimeout(function () { pushH(s, 'Disposable ' + money(r.dispMonthC) + ' · debt ' + P(r.debtH) + ' of ' + money(r.netMonthC)); }, 1500);
  }
  function sched(ms) { clearTimeout(timer); timer = setTimeout(calc, ms); }
  function load(s) { build(s); calc(); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-act'), x = b.getAttribute('data-ex'), h = b.getAttribute('data-h');
    if (x && EX[x]) { load(EX[x]()); $('pd-note').textContent = 'Example loaded.'; return; }
    if (h !== null && H[+h]) { load(JSON.parse(JSON.stringify(H[+h].s))); return; }
    if (a === 'clearall') { load(blank()); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'copy' && last && last.res.ok && !last.res.cannot) {
      var n = $('pd-note'), t = summaryText(last);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { n.textContent = 'Summary copied.'; }, function () { n.textContent = 'Copy failed. Select the results and copy them.'; });
      else n.textContent = 'Copy is not available in this browser. Select the results and copy them.';
    }
  });
  $('ns').addEventListener('input', function () { sched(150); });
  $('ns').addEventListener('change', function () { sched(0); });
  loadH(); drawH(); build(blank()); calc();
})();
