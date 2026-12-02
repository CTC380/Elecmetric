/* Elecmetric Debt-to-Income Calculator: page script for Mode 02 (Front-End and Back-End DTI). Inlined after tools/dti_engine.js by the page build. */
(function () {
  'use strict';
  var E = window.DTIEngine, KEY = 'elecmetric.dti.frontback.history', H = [], timer = 0, hTimer = 0, last = null;
  var CUR = { INR: ['₹', 'en-IN'], USD: ['$', 'en-US'], EUR: ['€', 'en-IE'], GBP: ['£', 'en-GB'], AED: ['AED ', 'en-US'], AUD: ['A$', 'en-AU'], CAD: ['C$', 'en-CA'] };
  var INC = [{ id: 'salary', n: 'Gross income', hint: 'salary, business or pension, before tax', ph: '100,000' }, { id: 'coapp', n: 'Co-applicant gross income', hint: 'optional' }, { id: 'oinc', n: 'Other gross income', hint: 'rental, investment or other' }];
  var HOU = [{ id: 'rent', n: 'Rent' }, { id: 'mortgage', n: 'Mortgage payment (EMI)' }, { id: 'ptax', n: 'Property tax' }, { id: 'hins', n: 'Home insurance' }, { id: 'hoa', n: 'HOA, co-op or maintenance charges' }];
  var OTH = [{ id: 'ccard', n: 'Credit card payments', hint: 'the monthly payment, not the balance' }, { id: 'car', n: 'Car loan EMI' }, { id: 'student', n: 'Student loan EMI' }, { id: 'personal', n: 'Personal loan EMI' }, { id: 'oloan', n: 'Other loans and liabilities' }];
  var ARR = { rent: ['rent'], mort: ['mortgage', 'ptax', 'hins', 'hoa'], own: ['ptax', 'hins', 'hoa'], both: ['rent', 'mortgage', 'ptax', 'hins', 'hoa'] };
  var NAME = {}; INC.concat(HOU, OTH).forEach(function (r) { NAME[r.id] = r.n; });
  var FQ = E.FREQ.map(function (f) { return [f.id, f.label]; });
  function $(i) { return document.getElementById(i); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function money(c) {
    var cc = CUR[$('fb2-cur').value] || CUR.INR, b = BigInt(c), neg = b < 0n, a = neg ? -b : b, w = a / 100n, f = (a % 100n).toString().padStart(2, '0'), ws;
    try { ws = new Intl.NumberFormat(cc[1]).format(w); } catch (e) { ws = w.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    return (neg ? '-' : '') + cc[0] + ws + '.' + f;
  }
  function opts(list, sel) { return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join(''); }
  function P(h) { return E.fmtPct(h) + ' %'; }
  function pts(h) { return E.fmtPct(h) + ' pts'; }

  /* ---------- rows ---------- */
  function defaults(list, t) { return list.map(function (c) { return { id: c.id, t: t, amount: '', freq: 'monthly', include: true }; }); }
  function rowHTML(c, r) {
    var idb = 'fb2-a-' + c.id;
    return '<div class="dtr h2" data-id="' + c.id + '" data-t="' + r.t + '"><label class="dtn" for="' + idb + '">' + esc(c.n) + (c.hint ? '<small>' + esc(c.hint) + '</small>' : '') + '</label>' +
      '<input id="' + idb + '" class="ns-in dt-a" type="text" inputmode="decimal" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="' + (c.ph || '0') + '" value="' + esc(r.amount) + '" aria-describedby="fb2-err">' +
      '<select class="ns-sel dt-f" aria-label="How often: ' + esc(c.n) + '">' + opts(FQ, r.freq) + '</select>' +
      '<label class="dtc"><input type="checkbox" class="dt-c"' + (r.include ? ' checked' : '') + ' aria-label="Count ' + esc(c.n) + ' in the ratio"> <span>Count</span></label></div>';
  }
  function blank() { return { cur: 'INR', arr: 'mort', irr: 'include', bench: 'none', bf: '', bb: '', rows: defaults(INC, 'i').concat(defaults(HOU, 'h'), defaults(OTH, 'o')) }; }
  function fill(s, id, amount, freq) { s.rows.forEach(function (r) { if (r.id === id) { r.amount = amount; if (freq) r.freq = freq; } }); }
  function build(s) {
    $('fb2-cur').value = s.cur; $('fb2-arr').value = s.arr; $('fb2-bench').value = s.bench; $('fb2-bf').value = s.bf; $('fb2-bb').value = s.bb; $('fb2-custom').hidden = s.bench !== 'custom';
    function by(id) { return s.rows.filter(function (r) { return r.id === id; })[0]; }
    $('fb2-inc').innerHTML = INC.map(function (c) { return rowHTML(c, by(c.id)); }).join('');
    $('fb2-hous').innerHTML = HOU.map(function (c) { return rowHTML(c, by(c.id)); }).join('');
    $('fb2-oth').innerHTML = OTH.map(function (c) { return rowHTML(c, by(c.id)); }).join('');
    showArr();
  }
  function showArr() {
    var on = ARR[$('fb2-arr').value] || ARR.mort;
    $('fb2-hous').querySelectorAll('.dtr').forEach(function (el) { el.hidden = on.indexOf(el.getAttribute('data-id')) < 0; });
  }
  function readState() {
    var rows = [];
    document.querySelectorAll('#ns .dtr[data-id]').forEach(function (el) { rows.push({ id: el.getAttribute('data-id'), t: el.getAttribute('data-t'), amount: el.querySelector('.dt-a').value, freq: el.querySelector('.dt-f').value, include: el.querySelector('.dt-c').checked }); });
    return { cur: $('fb2-cur').value, arr: $('fb2-arr').value, irr: 'include', bench: $('fb2-bench').value, bf: $('fb2-bf').value, bb: $('fb2-bb').value, rows: rows };
  }
  function toInput(s) {
    var on = ARR[s.arr] || ARR.mort, inc = [], debts = [];
    s.rows.forEach(function (r) {
      if (r.t === 'i') inc.push({ id: r.id, label: NAME[r.id], amount: r.amount, freq: r.freq, basis: 'gross', kind: 'recurring', include: r.include });
      else if (r.t === 'h') { if (on.indexOf(r.id) >= 0) debts.push({ id: r.id, label: NAME[r.id], group: 'housing', amount: r.amount, freq: r.freq, include: r.include }); }
      else debts.push({ id: r.id, label: NAME[r.id], group: 'other', amount: r.amount, freq: r.freq, include: r.include });
    });
    return { incomes: inc, debts: debts, irregular: 'include', bench: s.bench, benchFront: s.bf, benchBack: s.bb };
  }
  var EX = {
    lakh: function () { var s = blank(); fill(s, 'salary', '1,00,000'); fill(s, 'mortgage', '25,000'); fill(s, 'car', '8,000'); fill(s, 'personal', '5,000'); fill(s, 'ccard', '2,000'); return s; },
    ceo: function () { var s = blank(); fill(s, 'salary', '1,00,000'); fill(s, 'oinc', '10,000'); fill(s, 'mortgage', '25,000'); fill(s, 'car', '8,000'); fill(s, 'personal', '5,000'); fill(s, 'ccard', '2,000'); return s; },
    rent: function () { var s = blank(); s.cur = 'USD'; s.arr = 'rent'; s.bench = 'conv'; fill(s, 'salary', '5,000'); fill(s, 'rent', '1,500'); fill(s, 'student', '300'); fill(s, 'car', '400'); return s; },
    own: function () { var s = blank(); s.bench = 'fha'; fill(s, 'salary', '18,00,000', 'annual'); fill(s, 'mortgage', '45,000'); fill(s, 'ptax', '18,000', 'annual'); fill(s, 'hins', '9,000', 'annual'); fill(s, 'hoa', '3,000'); fill(s, 'car', '12,000'); return s; },
    paid: function () { var s = blank(); s.arr = 'own'; s.cur = 'USD'; s.bench = 'conv'; fill(s, 'salary', '6,000'); fill(s, 'ptax', '4,800', 'annual'); fill(s, 'hins', '1,800', 'annual'); fill(s, 'ccard', '250'); fill(s, 'car', '550'); return s; },
    both: function () { var s = blank(); s.arr = 'both'; fill(s, 'salary', '100000'); fill(s, 'rent', '20,000'); fill(s, 'mortgage', '30,000'); fill(s, 'car', '8,000'); return s; },
    zero: function () { var s = blank(); fill(s, 'mortgage', '25,000'); return s; }
  };

  /* ---------- history ---------- */
  function loadH() { try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) H = a.filter(function (x) { return x && typeof x.e === 'string' && x.s && Array.isArray(x.s.rows); }).slice(0, 10); } catch (e) { H = []; } }
  function saveH() { try { localStorage.setItem(KEY, JSON.stringify(H)); } catch (e) {} }
  function drawH() {
    var el = $('fb2-hist');
    if (!H.length) { el.innerHTML = '<p class="note">Your last ten calculations appear here. They are kept only in this browser.</p>'; return; }
    el.innerHTML = '<ul class="fh">' + H.map(function (x, i) { return '<li><button type="button" class="chipb" data-h="' + i + '" aria-label="Use again: ' + esc(x.e) + '">' + esc(x.e) + '</button></li>'; }).join('') + '</ul><button type="button" class="btn2" data-act="clearh">Clear history</button>';
  }
  function pushH(s, e) { if (H.length && JSON.stringify(H[0].s) === JSON.stringify(s)) return; H.unshift({ s: s, e: e }); H = H.slice(0, 10); saveH(); drawH(); }

  /* ---------- results ---------- */
  function mark(id, bad) { var el = $(id); if (!el) return; el.classList.toggle('bad', bad); el.setAttribute('aria-invalid', String(bad)); }
  function clearMarks() { document.querySelectorAll('#ns .ns-in.bad').forEach(function (el) { el.classList.remove('bad'); el.setAttribute('aria-invalid', 'false'); }); }
  function empty(msg) { $('fb2-out').innerHTML = msg ? '<p class="note">' + esc(msg) + '</p>' : ''; $('fb2-steps').innerHTML = '<p class="note">The working appears here once the ratios are calculated.</p>'; $('fb2-verify').innerHTML = '<p class="note">The checks appear here once the ratios are calculated.</p>'; $('fb2-q').textContent = 'Front-end and back-end DTI'; $('fb2-note').textContent = ''; }
  function verdict(c, name) {
    if (!c) return '';
    var lim = P(c.limH);
    if (c.within) return '<li><b>' + name + '</b> is within the ' + lim + ' reference limit. Payments in this group can rise by ' + money(c.headroomMonthC) + ' a month (' + money(c.headroomAnnualC) + ' a year) before it is reached.</li>';
    return '<li><b>' + name + '</b> is above the ' + lim + ' reference limit by ' + E.fmtPct(c.overH) + ' percentage points. Payments would need to fall by ' + money(-c.headroomMonthC) + ' a month to reach it.</li>';
  }
  function driverText(res) {
    if (!res.driver) return 'No obligations are counted, so there is no debt burden to split.';
    var h = P(res.houseShareH), o = P(res.otherShareH);
    return res.driver === 'housing' ? 'Mostly housing: housing is ' + h + ' of your counted obligations and other borrowing is ' + o + '.'
      : res.driver === 'other' ? 'Mostly other borrowing: other debt payments are ' + o + ' of your counted obligations and housing is ' + h + '.'
      : 'Balanced: housing is ' + h + ' of your counted obligations and other borrowing is ' + o + '.';
  }
  function counted(res, g) { return res.lines.filter(function (l) { return l.counted && l.kind === 'debt' && l.group === g; }); }
  function steps(res) {
    var o = ['<li>Each amount is converted to a monthly amount first: weekly × 52 ÷ 12, every 2 weeks × 26 ÷ 12, twice a month × 2, quarterly ÷ 3, half-yearly ÷ 6, annually ÷ 12.</li>'];
    res.lines.filter(function (l) { return l.entered; }).forEach(function (l) {
      var f = E.FREQ.filter(function (x) { return x.id === l.freq; })[0];
      o.push('<li>' + esc(l.label) + ': ' + money(l.cents) + ' (' + f.label.toLowerCase() + ') → ' + (l.freq === 'monthly' ? '' : f.how + ' = ') + money(E.uToMonthC(l.u)) + ' a month' + (l.counted ? '.' : ' — not counted (' + esc(l.why) + ').') + '</li>');
    });
    o.push('<li>Gross monthly income = ' + money(res.incMonthC) + '. Housing costs = ' + money(res.houseMonthC) + '. Other debt payments = ' + money(res.otherMonthC) + '. Housing + other = ' + money(res.debtMonthC) + '.</li>');
    o.push('<li>Front-end DTI = housing costs ÷ gross income × 100 = ' + money(res.houseMonthC) + ' ÷ ' + money(res.incMonthC) + ' × 100 = ' + P(res.frontH) + '.</li>');
    o.push('<li>Back-end DTI = (housing costs + other debt payments) ÷ gross income × 100 = ' + money(res.debtMonthC) + ' ÷ ' + money(res.incMonthC) + ' × 100 = ' + P(res.backH) + '.</li>');
    o.push('<li>Other debts add ' + P(res.otherH) + ' of income on top of the front-end ratio. Housing is ' + (res.houseShareH === null ? 'not applicable' : P(res.houseShareH) + ' of all counted obligations') + '.</li>');
    if (res.cmpFront) o.push('<li>Front-end headroom under ' + P(res.cmpFront.limH) + ' = income × limit − housing costs = ' + money(res.cmpFront.headroomMonthC) + ' a month.</li>');
    if (res.cmpBack) o.push('<li>Back-end headroom under ' + P(res.cmpBack.limH) + ' = income × limit − all obligations = ' + money(res.cmpBack.headroomMonthC) + ' a month.</li>');
    return '<ol class="steps">' + o.join('') + '</ol><p class="note">Line amounts are rounded to the cent for display. Totals and ratios are calculated from the exact values, so a displayed total can differ from the sum of displayed lines by a cent, and contributions in percentage points can differ from the ratio by 0.01.</p>';
  }
  function bar(parts, base, label) {
    return '<div class="rbar" role="img" aria-label="' + esc(label) + '">' + parts.filter(function (p) { return p.u > 0n; }).map(function (p) { return '<div class="rseg ' + p.c + '" style="flex:' + (Number(p.u) / Number(base)) + ' 1 0">' + (p.txt && p.h >= 600n ? E.fmtPct(p.h) + '%' : '') + '</div>'; }).join('') + '</div>';
  }
  function render(s, inp, res) {
    $('fb2-q').textContent = 'Front-end ' + P(res.frontH) + ' · back-end ' + P(res.backH);
    var base = res.debtU > res.incU ? res.debtU : res.incU, left = res.incU > res.debtU ? res.incU - res.debtU : 0n;
    var h = '<div class="res"><div class="fb2-two"><div class="fb2-c"><div class="pbl">Front-end DTI · housing only</div><div class="big">' + P(res.frontH) + '</div><div class="sub">' + money(res.houseMonthC) + ' ÷ ' + money(res.incMonthC) + '</div></div>' +
      '<div class="fb2-c"><div class="pbl">Back-end DTI · all counted debts</div><div class="big">' + P(res.backH) + '</div><div class="sub">' + money(res.debtMonthC) + ' ÷ ' + money(res.incMonthC) + '</div></div></div>' +
      '<p><button type="button" class="btn2" data-act="copy">Copy summary</button></p>';
    h += '<h3 class="rh">What drives it</h3><p>' + esc(driverText(res)) + ' Other borrowing adds ' + pts(res.otherH) + ' to the front-end ratio to give the back-end ratio.</p>';
    h += '<p class="pbl">Front-end: housing as a share of gross income</p>' + bar([{ u: res.houseU, c: 'c0', h: res.frontH, txt: 1 }, { u: res.incU > res.houseU ? res.incU - res.houseU : 0n, c: 'c2' }], res.houseU > res.incU ? res.houseU : res.incU, 'Housing is ' + P(res.frontH) + ' of gross income');
    h += '<p class="pbl">Back-end: housing and other debts as a share of gross income</p>' + bar([{ u: res.houseU, c: 'c0', h: res.frontH, txt: 1 }, { u: res.otherU, c: 'c1', h: res.otherH, txt: 1 }, { u: left, c: 'c2' }], base, 'Housing ' + P(res.frontH) + ' and other debts ' + P(res.otherH) + ' of gross income');
    h += '<p class="pbl"><span class="dtk c0"></span>Housing ' + money(res.houseMonthC) + ' · <span class="dtk c1"></span>Other debts ' + money(res.otherMonthC) + ' · <span class="dtk c2"></span>Income left ' + money(res.leftMonthC > 0n ? res.leftMonthC : 0n) + '</p>';
    if (res.cmpBack || res.cmpFront) h += '<h3 class="rh">Against the selected benchmark</h3><ul class="vl tx">' + verdict(res.cmpFront, 'Front-end DTI ' + P(res.frontH)) + verdict(res.cmpBack, 'Back-end DTI ' + P(res.backH)) + '</ul><p class="note">Benchmarks are reference points, not a lender decision. Each lender sets its own limits.</p>';
    function rows(g, front) { return counted(res, g).map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td class="r">' + money(E.uToMonthC(l.u)) + '</td><td class="r">' + (front ? pts(res.lineShare[l.id]) : '—') + '</td><td class="r">' + pts(res.lineShare[l.id]) + '</td></tr>'; }).join(''); }
    h += '<h3 class="rh">Which obligations contribute</h3><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: contribution of each obligation to the front-end and back-end ratios"><table><thead><tr><th>Obligation</th><th>Monthly</th><th>Adds to front-end</th><th>Adds to back-end</th></tr></thead><tbody>' +
      rows('housing', true) + '<tr class="cu"><td>Housing subtotal</td><td class="r">' + money(res.houseMonthC) + '</td><td class="r">' + pts(res.frontH) + '</td><td class="r">' + pts(res.frontH) + '</td></tr>' +
      rows('other', false) + '<tr class="cu"><td>Other debts subtotal</td><td class="r">' + money(res.otherMonthC) + '</td><td class="r">—</td><td class="r">' + pts(res.otherH) + '</td></tr>' +
      '<tr class="cu"><td>Ratio</td><td class="r">' + money(res.debtMonthC) + '</td><td class="r">' + P(res.frontH) + '</td><td class="r">' + P(res.backH) + '</td></tr></tbody></table></div>';
    h += '<div class="ns-facts"><span>Income left after all counted obligations <b>' + money(res.leftMonthC) + '</b> a month (before tax and living costs)</span>' + (res.allH !== null ? '<span>All listed obligations (including unchecked) <b>' + P(res.allH) + '</b></span>' : '') + '</div>';
    if (res.warnings.length) h += '<h3 class="rh">Please check</h3><ul class="vl tx">' + res.warnings.map(function (w) { return '<li class="ns-warn">' + esc(w) + '</li>'; }).join('') + '</ul>';
    h += '<p class="note">Both ratios divide by gross (before-tax) income and count payments, not balances. They do not include groceries, utilities or other living costs, and they are not a lender eligibility decision.</p></div>';
    $('fb2-out').innerHTML = h; $('fb2-steps').innerHTML = steps(res);
    $('fb2-verify').innerHTML = '<ul class="vl tx">' + E.verify(inp, res).map(function (c) { return '<li>' + (c.ok ? '✓ ' : '✗ ') + esc(c.text) + '</li>'; }).join('') + '</ul>';
    $('fb2-note').textContent = 'Front-end debt-to-income ratio ' + E.fmtPct(res.frontH) + ' percent. Back-end ' + E.fmtPct(res.backH) + ' percent.';
  }
  function summaryText(r) {
    var res = r.res, L = ['Front-end and back-end DTI (Elecmetric)', 'Gross monthly income: ' + money(res.incMonthC), 'Housing costs: ' + money(res.houseMonthC), 'Other debt payments: ' + money(res.otherMonthC),
      'Front-end DTI: ' + P(res.frontH), 'Back-end DTI: ' + P(res.backH), driverText(res)];
    if (res.cmpFront) L.push('Front-end limit ' + P(res.cmpFront.limH) + ': headroom ' + money(res.cmpFront.headroomMonthC) + ' a month');
    if (res.cmpBack) L.push('Back-end limit ' + P(res.cmpBack.limH) + ': headroom ' + money(res.cmpBack.headroomMonthC) + ' a month');
    return L.join('\n');
  }
  function calc() {
    var s = readState(), inp = toInput(s), res = E.compute(inp); last = { s: s, inp: inp, res: res }; clearMarks();
    if (!res.ok) { $('fb2-err').textContent = res.errors[0].msg; res.errors.forEach(function (e) { mark(e.id === 'benchFront' ? 'fb2-bf' : e.id === 'benchBack' ? 'fb2-bb' : 'fb2-a-' + e.id, true); }); empty(''); return; }
    $('fb2-err').textContent = '';
    if (res.cannot) { empty(res.lines.some(function (l) { return l.entered; }) ? res.cannot : 'Enter your gross income and your housing and debt payments above, or try an example. The ratios appear as you type.'); return; }
    render(s, inp, res);
    var hid = []; document.querySelectorAll('#fb2-hous .dtr[hidden]').forEach(function (el) { if (el.querySelector('.dt-a').value.trim()) hid.push(NAME[el.getAttribute('data-id')]); });
    if (hid.length) $('fb2-out').insertAdjacentHTML('beforeend', '<p class="note ns-warn">Not counted because of your housing arrangement: ' + esc(hid.join(', ')) + '.</p>');
    clearTimeout(hTimer); hTimer = setTimeout(function () { pushH(s, 'Front ' + P(res.frontH) + ' · back ' + P(res.backH) + ' · ' + money(res.incMonthC) + ' income'); }, 1500);
  }
  function sched(ms) { clearTimeout(timer); timer = setTimeout(calc, ms); }
  function load(s) { build(s); calc(); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('button'); if (!b) return;
    var a = b.getAttribute('data-act'), x = b.getAttribute('data-ex'), h = b.getAttribute('data-h');
    if (x && EX[x]) { load(EX[x]()); $('fb2-note').textContent = 'Example loaded.'; return; }
    if (h !== null && H[+h]) { load(JSON.parse(JSON.stringify(H[+h].s))); return; }
    if (a === 'clearall') { load(blank()); return; }
    if (a === 'clearh') { H = []; saveH(); drawH(); return; }
    if (a === 'copy' && last && last.res.ok && !last.res.cannot) {
      var n = $('fb2-note'), t = summaryText(last);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { n.textContent = 'Summary copied.'; }, function () { n.textContent = 'Copy failed. Select the results and copy them.'; });
      else n.textContent = 'Copy is not available in this browser. Select the results and copy them.';
    }
  });
  $('ns').addEventListener('input', function (ev) { if (ev.target.id === 'fb2-bench' || ev.target.id === 'fb2-arr') return; sched(150); });
  $('ns').addEventListener('change', function (ev) { if (ev.target.id === 'fb2-bench') $('fb2-custom').hidden = ev.target.value !== 'custom'; if (ev.target.id === 'fb2-arr') showArr(); sched(0); });
  loadH(); drawH(); build(blank()); calc();
})();
