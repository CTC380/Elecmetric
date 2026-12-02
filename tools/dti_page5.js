/* Elecmetric Debt-to-Income Calculator: page script for Mode 05 (Debt Reduction & DTI Improvement Analyzer). Inlined after tools/dti_engine.js by the page build. */
(function () {
  'use strict';
  var E = window.DTIEngine, KEY = 'elecmetric.dti.reduction.history', H = [], timer = 0, hTimer = 0, last = null;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var DEBTS = [{ id: 'rent', n: 'Rent or housing payment', loan: false }, { id: 'home', n: 'Home loan EMI' }, { id: 'vehicle', n: 'Vehicle loan EMI' }, { id: 'personal', n: 'Personal loan EMI' }, { id: 'edu', n: 'Education loan EMI' },
    { id: 'cc1', n: 'Credit card 1 payment' }, { id: 'cc2', n: 'Credit card 2 payment' }, { id: 'other', n: 'Other debt payments' }];
  var NAME = {}; DEBTS.forEach(function (d) { NAME[d.id] = d.n; });
  var FQ = E.FREQ.map(function (f) { return [f.id, f.label]; });
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(c) {
    var cc = CUR[$('rd-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function P(h) { return E.fmtPct(h) + ' %'; }
  function pts(h) { return (h > 0n ? '+' : '') + E.fmtPct(h) + ' pts'; }
  function sgn(c) { return (c > 0n ? '+' : '') + money(c); }

  var SEL = { 'rd-s-p1': 'personal', 'rd-s-p2': 'vehicle', 'rd-s-red': 'cc1' };
  function blank() {
    var s = { cur: 'INR', inc: '', freq: 'monthly', target: '', debts: {}, on: { income: false, manual: false, payoff1: false, payoff2: false, reduce: false, consolidate: false },
      f: { 'rd-s-inc-amt': '', 'rd-s-inc-freq': 'monthly', 'rd-s-inc-tax': '', 'rd-s-man-pay': '', 'rd-s-red-pay': '', 'rd-s-con-rate': '', 'rd-s-con-ten': '', 'rd-s-con-unit': 'years', 'rd-s-con-fee': '', 'rd-s-con-close': '', 'rd-s-p1': 'personal', 'rd-s-p2': 'vehicle', 'rd-s-red': 'cc1' } };
    DEBTS.forEach(function (d) { s.debts[d.id] = { pay: '', bal: '', rate: '', con: false }; }); return s;
  }
  function build(s) {
    $('rd-cur').value = s.cur; $('rd-inc').value = s.inc; $('rd-freq').value = s.freq; $('rd-target').value = s.target;
    $('rd-debts').innerHTML = '<div class="dtr hd rd" aria-hidden="true"><span>Debt</span><span>Monthly payment</span><span>Balance owed</span><span>Interest % a year</span><span>Consolidate</span></div>' + DEBTS.map(function (d) {
      var r = s.debts[d.id], loan = d.loan !== false;
      return '<div class="dtr rd" data-id="' + d.id + '"><label class="dtn" for="rd-p-' + d.id + '">' + esc(d.n) + '</label>' +
        '<input id="rd-p-' + d.id + '" class="ns-in rd-pay" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="0" value="' + esc(r.pay) + '" aria-describedby="rd-err">' +
        (loan ? '<input id="rd-b-' + d.id + '" class="ns-in rd-bal" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="optional" value="' + esc(r.bal) + '" aria-label="Balance owed on ' + esc(d.n) + ' (optional)">' +
          '<input id="rd-r-' + d.id + '" class="ns-in rd-rate" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="optional" value="' + esc(r.rate) + '" aria-label="Interest rate on ' + esc(d.n) + ' (optional)">' +
          '<label class="dtc"><input type="checkbox" class="rd-con"' + (r.con ? ' checked' : '') + ' aria-label="Include ' + esc(d.n) + ' in consolidation"> <span>Include</span></label>' : '<span></span><span></span><span></span>') + '</div>';
    }).join('');
    var dopt = DEBTS.filter(function (d) { return d.loan !== false; }).map(function (d) { return [d.id, d.n]; });
    Object.keys(SEL).forEach(function (k) { $(k).innerHTML = opts(dopt, s.f[k]); });
    Object.keys(s.on).forEach(function (k) { $('rd-on-' + k).checked = s.on[k]; });
    Object.keys(s.f).forEach(function (k) { if (!SEL[k]) $(k).value = s.f[k]; });
    toggles();
  }
  function toggles() { document.querySelectorAll('#ns .rd-card').forEach(function (c) { var on = c.querySelector('.rd-on').checked; c.classList.toggle('off', !on); c.querySelectorAll('.rd-body input,.rd-body select').forEach(function (e) { e.disabled = !on; }); }); }
  function readState() {
    var s = blank(); s.cur = $('rd-cur').value; s.inc = $('rd-inc').value; s.freq = $('rd-freq').value; s.target = $('rd-target').value;
    DEBTS.forEach(function (d) { var el = document.querySelector('#rd-debts .dtr[data-id="' + d.id + '"]'); s.debts[d.id] = { pay: el.querySelector('.rd-pay').value, bal: d.loan === false ? '' : el.querySelector('.rd-bal').value, rate: d.loan === false ? '' : el.querySelector('.rd-rate').value, con: d.loan === false ? false : el.querySelector('.rd-con').checked }; });
    Object.keys(s.on).forEach(function (k) { s.on[k] = $('rd-on-' + k).checked; }); Object.keys(s.f).forEach(function (k) { s.f[k] = $(k).value; });
    return s;
  }
  function toInput(s) {
    var f = s.f;
    return { income: { amount: s.inc, freq: s.freq }, target: s.target, debts: DEBTS.map(function (d) { var r = s.debts[d.id]; return { id: d.id, label: d.n, pay: r.pay, bal: r.bal, rate: r.rate }; }),
      strategies: { income: { on: s.on.income, amount: f['rd-s-inc-amt'], freq: f['rd-s-inc-freq'], tax: f['rd-s-inc-tax'] }, manual: { on: s.on.manual, pay: f['rd-s-man-pay'] }, payoff1: { on: s.on.payoff1, debt: f['rd-s-p1'] }, payoff2: { on: s.on.payoff2, debt: f['rd-s-p2'] },
        reduce: { on: s.on.reduce, debt: f['rd-s-red'], pay: f['rd-s-red-pay'] }, consolidate: { on: s.on.consolidate, ids: DEBTS.filter(function (d) { return s.debts[d.id].con; }).map(function (d) { return d.id; }), rate: f['rd-s-con-rate'], tenure: f['rd-s-con-ten'], unit: f['rd-s-con-unit'], feePct: f['rd-s-con-fee'], closePct: f['rd-s-con-close'] } } };
  }
  function setd(s, id, pay, bal, rate) { s.debts[id].pay = pay; s.debts[id].bal = bal || ''; s.debts[id].rate = rate || ''; }
  function five(s) { setd(s, 'home', '20,000', '25,00,000', '8.5'); setd(s, 'vehicle', '8,000', '2,40,000', '9.5'); setd(s, 'personal', '7,000', '2,00,000', '14'); setd(s, 'cc1', '3,000', '60,000', '36'); setd(s, 'cc2', '2,000', '40,000', '36'); }
  var EX = {
    a: function () { var s = blank(); s.inc = '1,00,000'; setd(s, 'other', '40,000'); s.on.income = true; s.f['rd-s-inc-amt'] = '10,000'; return s; },
    b: function () { var s = blank(); s.inc = '1,00,000'; setd(s, 'other', '40,000'); s.on.manual = true; s.f['rd-s-man-pay'] = '30,000'; return s; },
    all: function () { var s = blank(); s.inc = '1,00,000'; s.target = '36'; five(s); ['income', 'payoff1', 'payoff2', 'reduce', 'consolidate'].forEach(function (k) { s.on[k] = true; }); s.f['rd-s-inc-amt'] = '10,000'; s.f['rd-s-red-pay'] = '2,500'; ['personal', 'cc1', 'cc2'].forEach(function (k) { s.debts[k].con = true; }); s.f['rd-s-con-rate'] = '12'; s.f['rd-s-con-ten'] = '4'; s.f['rd-s-con-fee'] = '2'; return s; },
    bad: function () { var s = blank(); s.inc = '1,00,000'; five(s); s.on.consolidate = true; s.debts.vehicle.con = true; s.f['rd-s-con-rate'] = '16'; s.f['rd-s-con-ten'] = '10'; s.f['rd-s-con-fee'] = '3'; s.f['rd-s-con-close'] = '2'; return s; },
    card: function () { var s = blank(); s.inc = '1,00,000'; five(s); s.on.reduce = true; s.f['rd-s-red-pay'] = '1,500'; return s; },
    zero: function () { var s = blank(); setd(s, 'other', '40,000'); s.on.manual = true; s.f['rd-s-man-pay'] = '30,000'; return s; }
  };
  function loadH() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) H = a.filter(function (x) { return x && typeof x.e === 'string' && x.s && x.s.debts && x.s.on && x.s.f; }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var el = $('rd-hist');
    if (!H.length) { el.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function pushH(s, e) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(s)) return; H.unshift({ s: s, e: e }); H = H.slice(0, 10); saveH(); drawH(); }

  var FIELD = { income: 'rd-inc', target: 'rd-target', 'inc-amt': 'rd-s-inc-amt', 'inc-tax': 'rd-s-inc-tax', 'man-pay': 'rd-s-man-pay', 'red-pay': 'rd-s-red-pay', 'con-rate': 'rd-s-con-rate', 'con-ten': 'rd-s-con-ten', 'con-fee': 'rd-s-con-fee', 'con-close': 'rd-s-con-close' };
  function fid(id) { if (FIELD[id]) return FIELD[id]; var m = /^(.*)-(pay|bal|rate)$/.exec(id); return m ? 'rd-' + { pay: 'p', bal: 'b', rate: 'r' }[m[2]] + '-' + m[1] : id; }
  function mark(id, bad) { var el = $(id); if (!el) return; el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', String(bad)); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function empty(msg) { $('rd-out').innerHTML = msg ? '<p class="note">' + esc(msg) + '</p>' : ''; $('rd-steps').innerHTML = '<p class="note">The working appears here once a comparison is calculated.</p>'; $('rd-verify').innerHTML = '<p class="note">The checks appear here once a comparison is calculated.</p>'; $('rd-q').textContent = 'Debt reduction analysis'; $('rd-note').textContent = ''; }
  function steps(r) {
    var o = ['<li>Eligible monthly income = ' + money(r.incMonthC) + '. Total monthly debt payments = ' + money(r.debtMonthC) + '. Original DTI = ' + money(r.debtMonthC) + ' ÷ ' + money(r.incMonthC) + ' × 100 = ' + P(r.origH) + '.</li>'];
    r.strategies.forEach(function (s) {
      o.push('<li><b>' + esc(s.label) + ':</b> revised DTI = ' + money(s.newDebtMonthC) + ' ÷ ' + money(s.newIncMonthC) + ' × 100 = ' + P(s.newH) + ', a change of ' + pts(-s.impH) + '. Monthly payment reduction = ' + money(s.payRedC) + '.' +
        (s.key === 'consolidate' ? ' New loan = balances ' + (s.feesC > 0n ? '+ charges and fees ' : '') + '= ' + money(s.newLoanC) + ' over ' + s.newMonths + ' months, EMI ' + money(s.newEmiC) + '.' : '') + '</li>');
    });
    o.push('<li>Interest is found by simulating each loan month by month from its balance, annual rate ÷ 12 and payment, rounding interest to the cent each month. Cost changes compare the total of all remaining payments.</li>');
    return '<ol class="steps">' + o.join('') + '</ol><p class="note">Estimates assume a fixed rate, payments made on time and no other charges. Real loans may differ.</p>';
  }
  function render(s, inp, r) {
    $('rd-q').textContent = 'Original DTI ' + P(r.origH) + ' · ' + r.strategies.length + ' option' + (r.strategies.length === 1 ? '' : 's') + ' compared';
    var h = '<div class="res"><div class="fb2-two"><div class="fb2-c"><div class="pbl">Original DTI</div><div class="big">' + P(r.origH) + '</div><div class="sub">' + money(r.debtMonthC) + ' ÷ ' + money(r.incMonthC) + '</div></div>';
    var best = null; r.strategies.forEach(function (x) { if (best === null || x.newH < best.newH) best = x; });
    h += '<div class="fb2-c"><div class="pbl">' + (best ? 'Lowest revised DTI' : 'Revised DTI') + '</div>' + (best ? '<div class="big">' + P(best.newH) + '</div><div class="sub">' + esc(best.label) + '</div>' : '<div class="big">—</div><div class="sub">Turn on a strategy below</div>') + '</div></div><p><button type="button" class="btn2" data-act="copy">Copy summary</button></p>';
    if (r.targetH !== null) h += '<p>' + (r.targetOk ? 'Your original DTI is already at or below the ' + P(r.targetH) + ' target.' : 'To reach ' + P(r.targetH) + ' you would need monthly debt payments of ' + money(r.targetMaxDebtC) + ' or less (a cut of ' + money(r.targetCutC) + '), or an eligible income of ' + money(r.targetIncomeC) + ' or more.') + '</p>';
    if (r.strategies.length) {
      var cols = r.strategies, hd = '<th>Measure</th><th>Today</th>' + cols.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('');
      function row(lbl, base, fn, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + lbl + '</td><td class="r">' + base + '</td>' + cols.map(function (c) { return '<td class="r">' + fn(c) + '</td>'; }).join('') + '</tr>'; }
      h += '<h3 class="rh">Comparison</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: comparison of debt reduction strategies"><table class="ns-t"><thead><tr>' + hd + '</tr></thead><tbody>' +
        row('Revised DTI', P(r.origH), function (c) { return P(c.newH); }, 'cu') +
        row('Ratio improvement', '—', function (c) { return c.impH >= 0n ? '−' + E.fmtPct(c.impH) + ' pts' : '+' + E.fmtPct(-c.impH) + ' pts (worse)'; }) +
        row('Monthly debt payments', money(r.debtMonthC), function (c) { return money(c.newDebtMonthC); }) +
        row('Monthly payment reduction', '—', function (c) { return c.key === 'income' ? money(0n) : sgn(c.payRedC); }) +
        row('Eligible monthly income', money(r.incMonthC), function (c) { return money(c.newIncMonthC); }) +
        row('Remaining debt after the change', r.allBal ? money(r.totBalC) : '—', function (c) { return c.remBalC !== null ? money(c.remBalC) : '—'; }) +
        row('Cash needed up front', '—', function (c) { return c.cashC !== null && c.cashC !== undefined ? money(c.cashC) : '—'; }) +
        row('Interest saved (extra interest if negative)', '—', function (c) { return c.intSavC !== null ? sgn(c.intSavC) : '—'; }) +
        row('Net saving over the whole repayment', '—', function (c) { return c.netC !== null ? sgn(c.netC) : '—'; }) +
        row('Disposable income change a month', '—', function (c) { return sgn(c.dispC); }) +
        (r.targetH !== null ? row('Reaches the ' + P(r.targetH) + ' target', r.targetOk ? 'Yes' : 'No', function (c) { return c.reaches ? 'Yes' : 'No'; }) : '') + '</tbody></table></div>';
      var notes = []; cols.forEach(function (c) { c.notes.forEach(function (n) { notes.push('<li><b>' + esc(c.label) + ':</b> ' + esc(n) + '</li>'); }); if (c.key === 'consolidate') notes.push('<li><b>' + esc(c.label) + ':</b> new loan ' + money(c.newLoanC) + (c.feesC > 0n ? ' including ' + money(c.feesC) + ' of charges and fees' : '') + ', EMI ' + money(c.newEmiC) + ' for ' + c.newMonths + ' months' + (c.oldMonths ? ' compared with up to ' + c.oldMonths + ' months on the old debts' : '') + '.</li>'); });
      if (notes.length) h += '<h3 class="rh">What to know about each option</h3><ul class="vl tx">' + notes.join('') + '</ul>';
      var cost = cols.filter(function (c) { return (c.intSavC !== null && c.intSavC < 0n) || (c.netC !== null && c.netC < 0n); });
      h += '<p class="note"><b>A lower DTI is not always a better outcome.</b> Lowering a payment or consolidating into a longer loan can reduce the ratio and still cost more interest in total' + (cost.length ? '; that is the case for ' + cost.map(function (c) { return esc(c.label); }).join(', ') + ' here' : '') + '. Look at the cost lines as well as the ratio.</p>';
    }
    if (r.warnings.length) h += '<h3 class="rh">Please check</h3><ul class="vl tx">' + r.warnings.map(function (w) { return '<li class="ns-warn">' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<p class="note">These are planning estimates from the amounts you entered, with fixed rates and on-time payments. They are not financial advice or a lender decision.</p></div>';
    $('rd-out').innerHTML = h; $('rd-steps').innerHTML = steps(r);
    $('rd-verify').innerHTML = '<ul class="vl tx">' + E.verifyReduction(inp, r).map(function (c) { return '<li>' + (c.ok ? '✓ ' : '✗ ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
    $('rd-note').textContent = 'Original DTI ' + E.fmtPct(r.origH) + ' percent.' + (best ? ' Lowest revised DTI ' + E.fmtPct(best.newH) + ' percent.' : '');
  }
  function summaryText(x) {
    var r = x.res, L = ['Debt reduction analysis (Elecmetric)', 'Original DTI: ' + P(r.origH) + ' (' + money(r.debtMonthC) + ' on ' + money(r.incMonthC) + ')'];
    r.strategies.forEach(function (s) { L.push(s.label + ': DTI ' + P(s.newH) + ', payment change ' + sgn(s.payRedC) + (s.intSavC !== null ? ', interest ' + sgn(s.intSavC) : '') + (s.netC !== null ? ', net saving ' + sgn(s.netC) : '')); });
    return L.join('\n');
  }
  function calc() {
    var s = readState(), inp = toInput(s), r = E.computeReduction(inp); last = { s: s, inp: inp, res: r }; clearMarks();
    if (!r.ok) { $('rd-err').textContent = r.errors[0].msg; r.errors.forEach(function (e) { mark(fid(e.id), true); }); empty(''); return; }
    $('rd-err').textContent = '';
    if (r.cannot) { empty(s.inc.trim() === '' && !Object.keys(s.debts).some(function (k) { return s.debts[k].pay.trim() !== ''; }) ? 'Enter your eligible monthly income and your debt payments, then turn on the strategies you want to compare. You can also try an example.' : r.cannot); return; }
    render(s, inp, r);
    clearTimeout(hTimer); hTimer = setTimeout(function () { pushH(s, 'DTI ' + P(r.origH) + ' · ' + r.strategies.length + ' option' + (r.strategies.length === 1 ? '' : 's') + ' · ' + money(r.incMonthC) + ' income'); }, 1500);
  }
  function sched(ms) { clearTimeout(timer); timer = setTimeout(calc, ms); }
  function load(s) { build(s); calc(); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-act'), x = b.getAttribute('data-ex'), h = b.getAttribute('data-h');
    if (x && EX[x]) { load(EX[x]()); $('rd-note').textContent = 'Example loaded.'; return; }
    if (h !== null && H[+h]) { load(JSON.parse(JSON.stringify(H[+h].s))); return; }
    if (a === 'clearall') { load(blank()); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'copy' && last && last.res.ok && !last.res.cannot) {
      var n = $('rd-note'), t = summaryText(last);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { n.textContent = 'Summary copied.'; }, function () { n.textContent = 'Copy failed. Select the results and copy them.'; });
      else n.textContent = 'Copy is not available in this browser. Select the results and copy them.';
    }
  });
  $('ns').addEventListener('input', function () { sched(150); });
  $('ns').addEventListener('change', function (ev) { if (ev.target.classList.contains('rd-on')) toggles(); sched(0); });
  loadH(); drawH(); build(blank()); calc();
})();
