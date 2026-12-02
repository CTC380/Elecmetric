/* Elecmetric Debt-to-Income Calculator: page script for Mode 01 (Universal DTI). Inlined after tools/dti_engine.js by the page build. */
(function () {
  'use strict';
  var E = window.DTIEngine, KEY = 'elecmetric.dti.universal.history', H = [], timer = 0, hTimer = 0, last = null, nid = 0;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var INC = [
    { id: 'salary', n: 'Salary and wages', ph: '100,000' }, { id: 'business', n: 'Business income', hint: 'self-employed earnings' }, { id: 'pension', n: 'Pension income' }, { id: 'rental', n: 'Rental income', hint: 'property income' },
    { id: 'interest', n: 'Investment interest', hint: 'recurring' }, { id: 'dividends', n: 'Dividends' }, { id: 'capgains', n: 'Capital gains', hint: 'irregular', f: 'annual', k: 'irregular' },
    { id: 'socsec', n: 'Social security benefits', hint: 'international' }, { id: 'alin', n: 'Alimony received' }, { id: 'csin', n: 'Child support received' }, { id: 'oinc', n: 'Other income' }, { id: 'coapp', n: 'Co-applicant income', hint: 'optional' }
  ];
  var HOU = [{ id: 'rent', n: 'Rent' }, { id: 'mortgage', n: 'Mortgage payment (EMI)' }, { id: 'ptax', n: 'Property tax' }, { id: 'hins', n: 'Home insurance' }, { id: 'hoa', n: 'HOA / maintenance fees' }];
  var OTH = [
    { id: 'ccard', n: 'Credit card payments', hint: 'the monthly payment, not the balance' }, { id: 'personal', n: 'Personal loan EMI' }, { id: 'student', n: 'Student loan EMI' }, { id: 'car', n: 'Car loan EMI', ph: '8,000' },
    { id: 'bizloan', n: 'Business loan payments' }, { id: 'csout', n: 'Child support paid' }, { id: 'alout', n: 'Alimony paid' }, { id: 'oloan', n: 'Other loans' }, { id: 'ofixed', n: 'Other fixed liabilities' }
  ];
  var NAME = {}; INC.concat(HOU, OTH).forEach(function (r) { NAME[r.id] = r.n; });
  var FQ = E.FREQ.map(function (f) { return [f.id, f.label]; }), BAS = [['gross', 'Before tax'], ['net', 'After tax']], KND = [['recurring', 'Recurring'], ['irregular', 'Irregular']];
  var NVIS = 4; // income rows shown before "More income types"

  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(c) {
    var cc = CUR[$('dt-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }

  /* ---------- state ---------- */
  function rowOf(c, t) { return { id: c.id, t: t, custom: false, label: '', amount: '', freq: c.f || 'monthly', include: true, basis: 'gross', kind: c.k || 'recurring' }; }
  function defaultState() {
    return { cur: 'INR', irr: 'include', bench: 'none', bf: '', bb: '', inc: INC.map(function (c) { return rowOf(c, 'i'); }), hous: HOU.map(function (c) { return rowOf(c, 'h'); }), oth: OTH.map(function (c) { return rowOf(c, 'o'); }) };
  }
  function rowHTML(r) {
    var t = r.t, nm = r.custom ? (r.label || (t === 'i' ? 'custom income source' : 'custom obligation')) : NAME[r.id], idb = 'dt-a-' + r.id, name;
    if (r.custom) name = '<input class="ns-in dt-l" type="text" maxlength="60" value="' + esc(r.label) + '" placeholder="' + (t === 'i' ? 'Name this income' : 'Name this obligation') + '" aria-label="Name of this ' + (t === 'i' ? 'income source' : 'obligation') + '">';
    else { var c = (t === 'i' ? INC : t === 'h' ? HOU : OTH).filter(function (x) { return x.id === r.id; })[0]; name = '<label class="dtn" for="' + idb + '">' + esc(c.n) + (c.hint ? '<small>' + esc(c.hint) + '</small>' : '') + '</label>'; }
    var ph = r.custom ? '0' : ((t === 'i' ? INC : t === 'h' ? HOU : OTH).filter(function (x) { return x.id === r.id; })[0].ph || '0');
    return '<div class="dtr ' + t + '" data-id="' + r.id + '" data-t="' + t + '" data-custom="' + (r.custom ? 1 : 0) + '">' + name +
      '<input id="' + idb + '" class="ns-in dt-a" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + ph + '" value="' + esc(r.amount) + '" aria-describedby="dt-err"' + (r.custom ? ' aria-label="Amount for ' + esc(nm) + '"' : '') + '>' +
      '<select class="ns-sel dt-f" aria-label="How often: ' + esc(nm) + '">' + opts(FQ, r.freq) + '</select>' +
      (t === 'i' ? '<select class="ns-sel dt-b" aria-label="Tax basis: ' + esc(nm) + '">' + opts(BAS, r.basis) + '</select><select class="ns-sel dt-k" aria-label="Recurring or irregular: ' + esc(nm) + '">' + opts(KND, r.kind) + '</select>' : '') +
      '<label class="dtc"><input type="checkbox" class="dt-c"' + (r.include ? ' checked' : '') + ' aria-label="Count ' + esc(nm) + ' in the ratio"> <span>Count</span></label>' +
      (r.custom ? '<button type="button" class="btn2 dtx" data-rm="' + r.id + '" aria-label="Remove ' + esc(nm) + '">×</button>' : '<span></span>') + '</div>';
  }
  function head(t) { return '<div class="dtr hd ' + t + '" aria-hidden="true"><span>' + (t === 'i' ? 'Income source' : 'Obligation') + '</span><span>Amount</span><span>How often</span>' + (t === 'i' ? '<span>Tax basis</span><span>Type</span>' : '') + '<span>Count</span><span></span></div>'; }
  function build(s) {
    $('dt-cur').value = s.cur; $('dt-irr').value = s.irr; $('dt-bench').value = s.bench; $('dt-bf').value = s.bf; $('dt-bb').value = s.bb; $('dt-custom').hidden = s.bench !== 'custom';
    var vis = [], more = [], k = 0;
    s.inc.forEach(function (r) { if (r.custom || k < NVIS) vis.push(r); else more.push(r); if (!r.custom) k++; });
    $('dt-inc').innerHTML = head('i') + vis.map(rowHTML).join(''); $('dt-inc2').innerHTML = more.map(rowHTML).join('');
    $('dt-moreinc').open = more.some(function (r) { return r.amount.trim() !== ''; });
    $('dt-hous').innerHTML = head('h') + s.hous.map(rowHTML).join(''); $('dt-oth').innerHTML = head('o') + s.oth.map(rowHTML).join('');
  }
  function readRows(ids, t) {
    var out = [];
    ids.forEach(function (bid) { $(bid).querySelectorAll('.dtr[data-id]').forEach(function (el) {
      var o = { id: el.getAttribute('data-id'), t: t, custom: el.getAttribute('data-custom') === '1', label: '', amount: el.querySelector('.dt-a').value, freq: el.querySelector('.dt-f').value, include: el.querySelector('.dt-c').checked, basis: 'gross', kind: 'recurring' };
      if (o.custom) o.label = el.querySelector('.dt-l').value;
      if (t === 'i') { o.basis = el.querySelector('.dt-b').value; o.kind = el.querySelector('.dt-k').value; }
      out.push(o); }); });
    return out;
  }
  function readState() {
    return { cur: $('dt-cur').value, irr: $('dt-irr').value, bench: $('dt-bench').value, bf: $('dt-bf').value, bb: $('dt-bb').value,
      inc: readRows(['dt-inc', 'dt-inc2'], 'i'), hous: readRows(['dt-hous'], 'h'), oth: readRows(['dt-oth'], 'o') };
  }
  function toInput(s) {
    var ci = 0, ch = 0, co = 0;
    function lab(r) { if (!r.custom) return NAME[r.id]; var n = r.label.trim(); if (n) return n; return r.t === 'i' ? 'Custom income ' + (++ci) : r.t === 'h' ? 'Custom housing obligation ' + (++ch) : 'Custom obligation ' + (++co); }
    return { irregular: s.irr, bench: s.bench, benchFront: s.bf, benchBack: s.bb,
      incomes: s.inc.map(function (r) { return { id: r.id, label: lab(r), amount: r.amount, freq: r.freq, basis: r.basis, kind: r.kind, include: r.include }; }),
      debts: s.hous.map(function (r) { return { id: r.id, label: lab(r), group: 'housing', amount: r.amount, freq: r.freq, include: r.include }; })
        .concat(s.oth.map(function (r) { return { id: r.id, label: lab(r), group: 'other', amount: r.amount, freq: r.freq, include: r.include }; })) };
  }
  function find(s, id) { var r = null; ['inc', 'hous', 'oth'].forEach(function (k) { s[k].forEach(function (x) { if (x.id === id) r = x; }); }); return r; }
  function addCustom(s, t, label, amount, freq, extra) {
    var id; do { id = 'c' + (++nid); } while (find(s, id)); var r = { id: id, t: t, custom: true, label: label, amount: amount, freq: freq || 'monthly', include: true, basis: 'gross', kind: 'recurring' };
    Object.keys(extra || {}).forEach(function (k) { r[k] = extra[k]; }); s[t === 'i' ? 'inc' : t === 'h' ? 'hous' : 'oth'].push(r);
  }
  function put(s, id, amount, freq, extra) { var r = find(s, id); r.amount = amount; if (freq) r.freq = freq; Object.keys(extra || {}).forEach(function (k) { r[k] = extra[k]; }); }

  var EX = {
    cnet: function () { var s = defaultState(); s.cur = 'USD'; put(s, 'salary', '1000'); put(s, 'oloan', '480'); return s; },
    lakh: function () { var s = defaultState(); put(s, 'salary', '1,00,000'); put(s, 'mortgage', '25,000'); put(s, 'car', '8,000'); put(s, 'personal', '5,000'); put(s, 'ccard', '2,000'); return s; },
    ceo: function () { var s = defaultState(); put(s, 'salary', '1,00,000'); put(s, 'oinc', '10,000'); put(s, 'mortgage', '25,000'); put(s, 'car', '8,000'); put(s, 'personal', '5,000'); put(s, 'ccard', '2,000'); return s; },
    weekly: function () { var s = defaultState(); s.cur = 'USD'; s.bench = 'conv'; put(s, 'salary', '1,200', 'weekly'); put(s, 'rent', '1,500'); put(s, 'car', '400', 'biweekly'); put(s, 'ccard', '150'); put(s, 'student', '250'); return s; },
    annual: function () { var s = defaultState(); s.bench = 'custom'; s.bf = '30'; s.bb = '45'; put(s, 'salary', '15,00,000', 'annual'); put(s, 'capgains', '2,40,000', 'annual', { kind: 'irregular' }); put(s, 'mortgage', '40,000'); put(s, 'ptax', '24,000', 'annual'); put(s, 'hins', '12,000', 'annual'); put(s, 'personal', '10,000'); return s; },
    dbl: function () { var s = defaultState(); put(s, 'salary', '100000'); put(s, 'rent', '20,000'); put(s, 'mortgage', '30,000'); put(s, 'car', '8,000'); return s; },
    net: function () { var s = defaultState(); put(s, 'salary', '90,000'); put(s, 'pension', '30,000', 'monthly', { basis: 'net' }); put(s, 'mortgage', '30,000'); put(s, 'car', '8,000'); addCustom(s, 'o', 'Gold loan EMI', '6,500'); return s; },
    zero: function () { var s = defaultState(); put(s, 'car', '8,000'); put(s, 'ccard', '2,000'); return s; }
  };

  /* ---------- history ---------- */
  function loadH() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) H = a.filter(function (x) { return x && typeof x.e === 'string' && x.s && Array.isArray(x.s.inc) && Array.isArray(x.s.hous) && Array.isArray(x.s.oth); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var el = $('dt-hist');
    if (!H.length) { el.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function pushH(s, e) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(s)) return; H.unshift({ s: s, e: e }); H = H.slice(0, 10); saveH(); drawH(); }

  /* ---------- results ---------- */
  function P(h) { return E.fmtPct(h) + ' %'; }
  function mark(id, bad) { var el = $(id); if (!el) return; el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', String(bad)); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function empty(msg) { $('dt-out').innerHTML = msg ? '<p class="note">' + esc(msg) + '</p>' : ''; $('dt-steps').innerHTML = '<p class="note">The working appears here once a ratio is calculated.</p>'; $('dt-verify').innerHTML = '<p class="note">The checks appear here once a ratio is calculated.</p>'; $('dt-q').textContent = 'Debt-to-income ratio'; $('dt-note').textContent = ''; }
  function ordered(res) { return res.lines.filter(function (l) { return l.entered; }); }
  function typeName(l) { return l.kind === 'income' ? (l.irr ? 'Income (irregular)' : 'Income') : l.group === 'housing' ? 'Housing' : 'Other debt'; }
  function verdict(c, name) {
    if (!c) return '';
    var lim = P(c.limH);
    if (c.within) return '<li><b>' + name + '</b> is within the ' + lim + ' reference limit: obligations can rise by ' + money(c.headroomMonthC) + ' a month (' + money(c.headroomAnnualC) + ' a year) before reaching it.</li>';
    return '<li><b>' + name + '</b> is above the ' + lim + ' reference limit by ' + E.fmtPct(c.overH) + ' percentage points: obligations would need to fall by ' + money(-c.headroomMonthC) + ' a month to reach it.</li>';
  }
  function steps(res) {
    var o = ['<li>Each amount is converted to a monthly amount first: weekly × 52 ÷ 12, every 2 weeks × 26 ÷ 12, twice a month × 2, quarterly ÷ 3, half-yearly ÷ 6, annually ÷ 12. Income and obligations are converted separately, to exact values.</li>'];
    ordered(res).forEach(function (l) {
      var f = E.FREQ.filter(function (x) { return x.id === l.freq; })[0];
      o.push('<li>' + esc(l.label) + ': ' + money(l.cents) + ' (' + f.label.toLowerCase() + ') → ' + (l.freq === 'monthly' ? '' : f.how + ' = ') + money(E.uToMonthC(l.u)) + ' a month' + (l.counted ? '.' : ' — not counted (' + esc(l.why) + ').') + '</li>');
    });
    o.push('<li>Gross monthly income = ' + money(res.incMonthC) + '. Housing obligations = ' + money(res.houseMonthC) + '. Other debt payments = ' + money(res.otherMonthC) + '. Total qualifying obligations = ' + money(res.debtMonthC) + '.</li>');
    o.push('<li>Back-end DTI = total qualifying obligations ÷ gross income × 100 = ' + money(res.debtMonthC) + ' ÷ ' + money(res.incMonthC) + ' × 100 = ' + P(res.backH) + '.</li>');
    o.push('<li>Front-end DTI = housing obligations ÷ gross income × 100 = ' + money(res.houseMonthC) + ' ÷ ' + money(res.incMonthC) + ' × 100 = ' + P(res.frontH) + '.</li>');
    o.push('<li>Annual view: income ' + money(res.incAnnualC) + ', obligations ' + money(res.debtAnnualC) + '. Both periods are normalised first, so the annual ratio is the same ' + P(res.annualH) + '.</li>');
    o.push('<li>Income left after qualifying obligations = ' + money(res.incMonthC) + ' − ' + money(res.debtMonthC) + ' = ' + money(res.leftMonthC) + ' a month (before tax and everyday living costs).</li>');
    if (res.cmpBack) o.push('<li>Headroom under the ' + P(res.cmpBack.limH) + ' limit = income × limit − obligations = ' + money(res.cmpBack.headroomMonthC) + ' a month.</li>');
    return '<ol class="steps">' + o.join('') + '</ol><p class="note">Line amounts are rounded to the cent for display. Totals and ratios are calculated from the exact values, so a displayed total can differ from the sum of displayed lines by a cent.</p>';
  }
  function render(s, inp, res) {
    var q = 'Income ' + money(res.incMonthC) + ' a month · obligations ' + money(res.debtMonthC) + ' a month';
    $('dt-q').textContent = q;
    var h = '<div class="res"><div class="big">' + P(res.backH) + '<button type="button" class="btn2" data-act="copy" aria-label="Copy the summary">Copy summary</button></div>' +
      '<div class="sub">Back-end debt-to-income ratio: ' + money(res.debtMonthC) + ' ÷ ' + money(res.incMonthC) + ' gross monthly income</div>';
    h += '<div class="ns-facts"><span>Front-end DTI <b>' + P(res.frontH) + '</b></span><span>Back-end DTI <b>' + P(res.backH) + '</b></span><span>Other debts alone <b>' + P(res.otherH) + '</b></span>' +
      (res.backNoIrrH !== null ? '<span>Back-end DTI without irregular income <b>' + P(res.backNoIrrH) + '</b></span>' : '') +
      (res.allH !== null ? '<span>All listed obligations (including unchecked) <b>' + P(res.allH) + '</b></span>' : '') + '</div>';
    if (res.cmpBack || res.cmpFront) h += '<h3 class="rh">Against the selected benchmark</h3><ul class="vl tx">' + verdict(res.cmpFront, 'Front-end DTI ' + P(res.frontH)) + verdict(res.cmpBack, 'Back-end DTI ' + P(res.backH)) + '</ul><p class="note">Benchmarks are reference points, not a lender decision. Each lender sets its own limits, and other factors apply.</p>';
    // breakdown bar
    var base = res.debtU > res.incU ? res.debtU : res.incU, left = res.incU > res.debtU ? res.incU - res.debtU : 0n, f = function (u) { return Number(u) / Number(base); };
    h += '<h3 class="rh">Where the income goes</h3><div class="rbar" role="img" aria-label="Housing ' + P(res.frontH) + ', other debts ' + P(res.otherH) + ' of gross income">' +
      (res.houseU > 0n ? '<div class="rseg c0" style="flex:' + f(res.houseU) + ' 1 0">' + (res.frontH >= 600n ? E.fmtPct(res.frontH) + '%' : '') + '</div>' : '') +
      (res.otherU > 0n ? '<div class="rseg c1" style="flex:' + f(res.otherU) + ' 1 0">' + (res.otherH >= 600n ? E.fmtPct(res.otherH) + '%' : '') + '</div>' : '') +
      (left > 0n ? '<div class="rseg c2" style="flex:' + f(left) + ' 1 0"></div>' : '') + '</div>' +
      '<p class="pbl"><span class="dtk c0"></span>Housing ' + money(res.houseMonthC) + ' · <span class="dtk c1"></span>Other debts ' + money(res.otherMonthC) + ' · <span class="dtk c2"></span>Income left ' + money(res.leftMonthC > 0n ? res.leftMonthC : 0n) + '</p>';
    h += '<h3 class="rh">Financial summary</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: financial summary"><table class="ns-t"><thead><tr><th>Item</th><th>Monthly</th><th>Annual</th></tr></thead><tbody>' +
      '<tr><td>Gross income counted</td><td class="r">' + money(res.incMonthC) + '</td><td class="r">' + money(res.incAnnualC) + '</td></tr>' +
      '<tr><td>Housing obligations</td><td class="r">' + money(res.houseMonthC) + '</td><td class="r">' + money(res.houseU) + '</td></tr>' +
      '<tr><td>Other debt payments</td><td class="r">' + money(res.otherMonthC) + '</td><td class="r">' + money(res.otherU) + '</td></tr>' +
      '<tr class="cu"><td>Total qualifying obligations</td><td class="r">' + money(res.debtMonthC) + '</td><td class="r">' + money(res.debtAnnualC) + '</td></tr>' +
      '<tr><td>Income left after these obligations <small>before tax and living costs</small></td><td class="r">' + money(res.leftMonthC) + '</td><td class="r">' + money(res.leftAnnualC) + '</td></tr>' +
      '<tr><td>Debt-to-income ratio</td><td class="r">' + P(res.backH) + '</td><td class="r">' + P(res.annualH) + '</td></tr></tbody></table></div>';
    h += '<h3 class="rh">Every line</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: every income and obligation line"><table><thead><tr><th>Line</th><th>Type</th><th>Monthly</th><th>% of gross income</th><th>Status</th></tr></thead><tbody>' +
      ordered(res).map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td>' + typeName(l) + '</td><td class="r">' + money(E.uToMonthC(l.u)) + '</td><td class="r">' + (l.counted ? (l.kind === 'income' ? '—' : P(res.lineShare[l.id])) : '—') + '</td><td>' + (l.counted ? 'Counted' : esc(l.why)) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (res.warnings.length) h += '<h3 class="rh">Please check</h3><ul class="vl tx">' + res.warnings.map(function (w) { return '<li class="ns-warn">' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<p class="note">Debt-to-income is calculated on gross (before-tax) income. It does not include groceries, utilities or other living costs, and it is not a lender eligibility decision.</p></div>';
    $('dt-out').innerHTML = h;
    $('dt-steps').innerHTML = steps(res);
    var v = E.verify(inp, res); $('dt-verify').innerHTML = '<ul class="vl tx">' + v.map(function (c) { return '<li>' + (c.ok ? '✓ ' : '✗ ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
    $('dt-note').textContent = 'Back-end debt-to-income ratio ' + E.fmtPct(res.backH) + ' percent. Front-end ' + E.fmtPct(res.frontH) + ' percent.';
  }
  function summaryText(r) {
    var res = r.res, L = ['Debt-to-income ratio (Elecmetric)', 'Gross monthly income: ' + money(res.incMonthC), 'Housing obligations: ' + money(res.houseMonthC), 'Other debt payments: ' + money(res.otherMonthC), 'Total qualifying obligations: ' + money(res.debtMonthC),
      'Back-end DTI: ' + P(res.backH), 'Front-end DTI: ' + P(res.frontH), 'Income left (before tax and living costs): ' + money(res.leftMonthC)];
    if (res.cmpBack) L.push('Back-end limit ' + P(res.cmpBack.limH) + ': headroom ' + money(res.cmpBack.headroomMonthC) + ' a month');
    return L.join('\n');
  }
  function calc() {
    var s = readState(), inp = toInput(s), res = E.compute(inp); last = { s: s, inp: inp, res: res }; clearMarks();
    if (!res.ok) {
      $('dt-err').textContent = res.errors[0].msg; res.errors.forEach(function (e) { mark(e.id === 'benchFront' ? 'dt-bf' : e.id === 'benchBack' ? 'dt-bb' : 'dt-a-' + e.id, true); });
      res.errors.forEach(function (e) { var el = $('dt-a-' + e.id); if (el && el.closest('#dt-inc2')) $('dt-moreinc').open = true; });
      empty(''); return;
    }
    $('dt-err').textContent = '';
    if (res.cannot) { var any = res.lines.some(function (l) { return l.entered; }); empty(any ? res.cannot : 'Enter your before-tax income and your monthly debt payments above, or try an example. The ratio appears as you type.'); return; }
    render(s, inp, res);
    clearTimeout(hTimer); hTimer = setTimeout(function () { pushH(s, 'Back-end ' + P(res.backH) + ' · ' + money(res.incMonthC) + ' income'); }, 1500);
  }
  function sched(ms) { clearTimeout(timer); timer = setTimeout(calc, ms); }
  function load(s) { build(s); calc(); }

  /* ---------- events ---------- */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-act'), x = b.getAttribute('data-ex'), h = b.getAttribute('data-h'), rm = b.getAttribute('data-rm');
    if (rm) { var el = b.closest('.dtr'); if (el) el.remove(); calc(); return; }
    if (x && EX[x]) { load(EX[x]()); $('dt-note').textContent = 'Example loaded.'; return; }
    if (h !== null && H[+h]) { load(JSON.parse(JSON.stringify(H[+h].s))); return; }
    if (a === 'addinc' || a === 'addhou' || a === 'addoth') {
      var s = readState(), t = a === 'addinc' ? 'i' : a === 'addhou' ? 'h' : 'o'; addCustom(s, t, '', '', 'monthly'); build(s);
      var rows = document.querySelectorAll('#ns .dtr[data-custom="1"][data-t="' + t + '"] .dt-l'); if (rows.length) rows[rows.length - 1].focus(); calc(); return;
    }
    if (a === 'clearall') { load(defaultState()); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'copy' && last && last.res.ok && !last.res.cannot) {
      var t2 = summaryText(last), n = $('dt-note');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t2).then(function () { n.textContent = 'Summary copied.'; }, function () { n.textContent = 'Copy failed. Select the results and copy them.'; });
      else n.textContent = 'Copy is not available in this browser. Select the results and copy them.';
    }
  });
  $('ns').addEventListener('input', function (ev) { if (ev.target.id === 'dt-bench') return; sched(150); });
  $('ns').addEventListener('change', function (ev) { if (ev.target.id === 'dt-bench') $('dt-custom').hidden = ev.target.value !== 'custom'; sched(0); });
  loadH(); drawH(); build(defaultState()); calc();
})();
