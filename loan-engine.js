/* ELECMETRIC shared Loan & Payoff engines. No DOM. Load before any page script:
   <script src="../../loan-engine.js"></script>
   Exposes window.ElecLoan (EMI, schedule, amortisation, prepayment; v1.3) and window.ElecPayoff (payoff, optimize, analyse, compare, refinance, netSavings, rbiGuidance; v1.5).
   Also usable in Node: run the file in a context with a global object, then read ElecLoan / ElecPayoff. */
/* ELECMETRIC shared Loan Engine v1.3 (Modes 01-04). No DOM. Reducing-balance only.
   Reusable by Modes 02-08: emi(), schedule(), yearly(), compute(), purchaseCost(), amortisation(), fyYearly(), prepay(). */
(function (root) {
  'use strict';
  var r2 = function (x) { return Math.round((x + Number.EPSILON) * 100) / 100; };
  function emi(P, r, n) {
    if (n <= 0 || P <= 0) return 0;
    if (r === 0) return P / n;                       // zero-interest handled separately
    var f = Math.pow(1 + r, n);
    return P * r * f / (f - 1);
  }
  function addMonths(d, m) {
    var x = new Date(d.getFullYear(), d.getMonth() + m, 1);
    var last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    x.setDate(Math.min(d.getDate(), last));
    return x;
  }
  /* perYear: 12 monthly, 4 quarterly, 2 half-yearly, 1 yearly. First instalment is one period after start. */
  function schedule(P, annualPct, months, perYear, start) {
    var n = Math.ceil(Math.round(months * perYear / 12 * 1e6) / 1e6);
    var r = annualPct / 100 / perYear;
    var pay = r2(emi(P, r, n)), bal = P, cumI = 0, cumP = 0, rows = [];
    for (var k = 1; k <= n; k++) {
      var i = r2(bal * r), pr = r2(pay - i), p = pay;
      if (k === n || pr > bal) { pr = bal; p = r2(pr + i); }   // final instalment cleared exactly
      bal = r2(bal - pr); cumI = r2(cumI + i); cumP = r2(cumP + pr);
      rows.push({ k: k, date: addMonths(start, k * 12 / perYear), open: r2(bal + pr), pay: p, principal: pr,
                  interest: i, close: bal, cumInterest: cumI, cumPrincipal: cumP, year: Math.ceil(k / perYear) });
    }
    return { n: n, payment: pay, rows: rows };
  }
  function yearly(rows) {
    var out = [];
    rows.forEach(function (x) {
      var y = out[x.year - 1] || (out[x.year - 1] = { year: x.year, principal: 0, interest: 0, paid: 0, close: 0, open: x.open });
      y.principal = r2(y.principal + x.principal); y.interest = r2(y.interest + x.interest);
      y.paid = r2(y.paid + x.pay); y.close = x.close;
    });
    return out;
  }
  function compute(inp) {
    var err = [], price = +inp.price || 0, loan, down;
    if (!(price > 0)) err.push('Enter the property price.');
    if (inp.loanDirect > 0) { loan = +inp.loanDirect; down = price - loan; }
    else { down = inp.downMode === 'pct' ? price * (+inp.down || 0) / 100 : (+inp.down || 0); loan = price - down; }
    if (inp.downMode === 'pct' && !inp.loanDirect && (inp.down < 0 || inp.down > 100)) err.push('Down payment % must be 0 to 100.');
    if (down < 0 || loan < 0) err.push('Loan amount cannot exceed the property price.');
    if (!(loan > 0)) err.push('Loan amount must be above zero.');
    var rate = +inp.rate; if (!(rate >= 0 && rate <= 50)) err.push('Interest rate must be 0 to 50 % per year.');
    var months = (+inp.years || 0) * 12 + (+inp.months || 0);
    if (!(months >= 1 && months <= 600)) err.push('Tenure must be 1 month to 50 years.');
    if (err.length) return { errors: err };
    var pf = +inp.freq || 12, s = schedule(loan, rate, months, pf, inp.start);
    var totalInterest = s.rows[s.rows.length - 1].cumInterest;
    var totalRepay = r2(loan + totalInterest);
    var processing = r2(inp.feeMode === 'pct' ? loan * (+inp.fee || 0) / 100 : (+inp.fee || 0));
    var extra = r2((inp.charges || []).reduce(function (a, c) { return a + (+c.amount || 0); }, 0));
    return {
      errors: [], price: price, down: r2(down), loan: r2(loan), ltv: loan / price * 100, emi: s.payment, n: s.n, perYear: pf,
      totalInterest: totalInterest, totalRepay: totalRepay, interestShare: totalInterest / totalRepay * 100,
      processing: processing, extra: extra, initialCash: r2(down + processing + extra),
      borrowingCost: r2(totalInterest + processing + extra), completion: s.rows[s.rows.length - 1].date,
      rows: s.rows, yearly: yearly(s.rows)
    };
  }
  /* Mode 02. items: [{label, value, unit:'pct'|'amt', basis:'price'|'loan', financed:bool}].
     Percent items use the property price or the BASE loan (price - down payment, before any financed costs). */
  function purchaseCost(inp) {
    var err = [], price = +inp.price || 0;
    if (!(price > 0)) err.push('Enter the property value.');
    var down = inp.downMode === 'pct' ? price * (+inp.down || 0) / 100 : (+inp.down || 0);
    if (inp.downMode === 'pct' && (inp.down < 0 || inp.down > 100)) err.push('Down payment % must be 0 to 100.');
    if (down < 0 || down > price) err.push('Down payment must be between 0 and the property value.');
    var rate = +inp.rate; if (!(rate >= 0 && rate <= 50)) err.push('Interest rate must be 0 to 50 % per year.');
    var months = (+inp.years || 0) * 12 + (+inp.months || 0);
    if (!(months >= 1 && months <= 600)) err.push('Tenure must be 1 month to 50 years.');
    if (err.length) return { errors: err };
    var baseLoan = r2(price - down), up = 0, fin = 0, lines = [];
    (inp.items || []).forEach(function (it) {
      var v = +it.value || 0; if (v < 0) { err.push(it.label + ' cannot be negative.'); return; }
      var amt = r2(it.unit === 'pct' ? (it.basis === 'loan' ? baseLoan : price) * v / 100 : v);
      if (it.financed) fin = r2(fin + amt); else up = r2(up + amt);
      lines.push({ label: it.label, amount: amt, financed: !!it.financed });
    });
    if (err.length) return { errors: err };
    var loan = r2(baseLoan + fin);
    if (!(loan > 0)) return { errors: ['Loan amount is zero: there is nothing to repay. Lower the down payment.'] };
    var pf = +inp.freq || 12, s = schedule(loan, rate, months, pf, inp.start);
    var ti = s.rows[s.rows.length - 1].cumInterest, repay = r2(loan + ti);
    var emiBase = baseLoan > 0 ? r2(emi(baseLoan, rate / 100 / pf, s.n)) : 0;
    var charges = r2(up + fin), initialCash = r2(down + up);
    return { errors: [], price: price, down: r2(down), baseLoan: baseLoan, financedCosts: fin, upfrontCosts: up, charges: charges,
      chargesPct: charges / price * 100, loan: loan, ltv: loan / price * 100, emi: s.payment, emiIncrease: r2(s.payment - emiBase),
      n: s.n, perYear: pf, totalInterest: ti, totalRepay: repay, initialCash: initialCash,
      commitment: r2(initialCash + repay), allInCost: r2(price + charges + ti), completion: s.rows[s.rows.length - 1].date, lines: lines };
  }
  /* Mode 03. Indian financial year (Apr-Mar) grouping by instalment date. */
  function fyYearly(rows) {
    var out = [], idx = {};
    rows.forEach(function (x) {
      var m = x.date.getMonth(), y = m >= 3 ? x.date.getFullYear() : x.date.getFullYear() - 1, key = y;
      var g = idx[key]; if (!g) { g = idx[key] = { label: 'FY ' + y + '-' + String((y + 1) % 100).padStart(2, '0'), open: x.open, principal: 0, interest: 0, paid: 0, close: 0, count: 0 }; out.push(g); }
      g.principal = r2(g.principal + x.principal); g.interest = r2(g.interest + x.interest); g.paid = r2(g.paid + x.pay); g.close = x.close; g.count++;
    });
    return out;
  }
  function amortisation(inp) {
    var err = [], P = +inp.loan || 0, rate = +inp.rate, months = (+inp.years || 0) * 12 + (+inp.months || 0);
    if (!(P > 0)) err.push('Enter the loan amount.');
    if (!(rate >= 0 && rate <= 50)) err.push('Interest rate must be 0 to 50 % per year.');
    if (!(months >= 1 && months <= 600)) err.push('Tenure must be 1 month to 50 years.');
    if (err.length) return { errors: err };
    var pf = +inp.freq || 12, s = schedule(P, rate, months, pf, inp.start), n = s.n;
    s.rows.forEach(function (x) {
      x.remaining = n - x.k;
      x.ratio = x.principal > 0 ? x.interest / x.principal : 0;
      x.paidPct = x.cumPrincipal / P * 100;
    });
    var ti = s.rows[n - 1].cumInterest;
    return { errors: [], loan: P, rate: rate, n: n, perYear: pf, emi: s.payment, totalInterest: ti, totalRepay: r2(P + ti),
      ratio: ti / P, interestShare: ti / (P + ti) * 100, completion: s.rows[n - 1].date, rows: s.rows,
      yearly: yearly(s.rows), fy: fyYearly(s.rows),
      halfway: (function () { for (var i = 0; i < n; i++) if (s.rows[i].cumPrincipal >= P / 2) return s.rows[i]; })() };
  }
  /* Mode 04. Monthly prepayment simulation. strategy: 'tenure' keeps the EMI, 'emi' keeps the original end date and re-computes the EMI.
     plan: {monthly, monthlyFrom, annual, annualFrom, once:[{k, amount}]}; prepayments are applied after instalment k. */
  function simulate(P, rate, n0, start, strategy, plan, chargePct) {
    var r = rate / 1200, cur = r2(emi(P, r, n0)), bal = P, rows = [], cumI = 0, prepaid = 0, charges = 0, first = cur;
    for (var k = 1; k <= n0 && bal > 0; k++) {
      var open = bal, i = r2(bal * r), pay = cur, pr = r2(pay - i);
      if (pr >= bal || k === n0) { pr = bal; pay = r2(pr + i); }
      bal = r2(bal - pr); cumI = r2(cumI + i);
      var extra = 0;
      if (bal > 0) {
        if (plan.monthly > 0 && k >= (plan.monthlyFrom || 1)) extra += plan.monthly;
        if (plan.annual > 0 && k >= (plan.annualFrom || 12) && (k - (plan.annualFrom || 12)) % 12 === 0) extra += plan.annual;
        (plan.once || []).forEach(function (o) { if (o.k === k) extra += o.amount; });
        extra = r2(Math.min(extra, bal)); bal = r2(bal - extra);
        if (extra > 0 && bal > 0 && strategy === 'emi') cur = r2(emi(bal, r, n0 - k));
      }
      var ch = r2(extra * (chargePct || 0) / 100); prepaid = r2(prepaid + extra); charges = r2(charges + ch);
      rows.push({ k: k, date: addMonths(start, k), open: open, pay: pay, principal: pr, interest: i, prepay: extra, charge: ch, close: bal, cumInterest: cumI });
    }
    var last = rows[rows.length - 1];
    return { rows: rows, n: rows.length, emiFirst: first, emiFinal: cur, interest: cumI, prepaid: prepaid, charges: charges, completion: last.date,
      netCost: r2(cumI + charges), remainingAfterLast: (function () { var b = null; rows.forEach(function (x) { if (x.prepay > 0) b = x.close; }); return b; })() };
  }
  function prepay(inp) {
    var err = [], P = +inp.loan || 0, rate = +inp.rate, n0 = (+inp.years || 0) * 12 + (+inp.months || 0), pl = inp.plan || {};
    if (!(P > 0)) err.push('Enter the loan amount.');
    if (!(rate >= 0 && rate <= 50)) err.push('Interest rate must be 0 to 50 % per year.');
    if (!(n0 >= 2 && n0 <= 600)) err.push('Tenure must be 2 months to 50 years.');
    var cp = +inp.chargePct || 0; if (cp < 0 || cp > 10) err.push('Prepayment charge must be 0 to 10 %.');
    var once = (pl.once || []).filter(function (o) { return o.amount > 0; });
    [pl.monthly, pl.annual].concat(once.map(function (o) { return o.amount; })).forEach(function (v) { if (v < 0) err.push('Prepayment amounts cannot be negative.'); });
    once.forEach(function (o) { if (!(o.k >= 1 && o.k < n0)) err.push('A one-time payment must come after an instalment between 1 and ' + (n0 - 1) + '.'); });
    if (!(pl.monthly > 0 || pl.annual > 0 || once.length)) err.push('Enter at least one prepayment amount.');
    if (err.length) return { errors: err };
    var plan = { monthly: +pl.monthly || 0, monthlyFrom: +pl.monthlyFrom || 1, annual: +pl.annual || 0, annualFrom: +pl.annualFrom || 12, once: once.map(function (o) { return { k: Math.round(o.k), amount: +o.amount }; }) };
    var none = { monthly: 0, annual: 0, once: [] }, st = inp.start, strat = inp.strategy === 'emi' ? 'emi' : 'tenure';
    var base = simulate(P, rate, n0, st, 'tenure', none, 0);
    function sc(name, strategy, p) { var x = simulate(P, rate, n0, st, strategy, p, cp);
      return { name: name, strategy: strategy, emi: x.emiFinal, completion: x.completion, months: x.n, interest: x.interest, charges: x.charges, prepaid: x.prepaid,
        saved: r2(base.interest - x.interest), monthsSaved: n0 - x.n, net: r2(base.interest - x.netCost), sim: x }; }
    var scale = function (f) { return { monthly: plan.monthly * f, monthlyFrom: plan.monthlyFrom, annual: plan.annual * f, annualFrom: plan.annualFrom, once: plan.once.map(function (o) { return { k: o.k, amount: o.amount * f }; }) }; };
    var comps = [];
    if (plan.monthly > 0) comps.push(sc('Monthly extra only', strat, { monthly: plan.monthly, monthlyFrom: plan.monthlyFrom, annual: 0, once: [] }));
    if (plan.annual > 0) comps.push(sc('Annual extra only', strat, { monthly: 0, annual: plan.annual, annualFrom: plan.annualFrom, once: [] }));
    if (plan.once.length) comps.push(sc('One-time payments only', strat, { monthly: 0, annual: 0, once: plan.once }));
    return { errors: [], loan: P, rate: rate, n0: n0, emi: base.emiFirst, base: { emi: base.emiFirst, completion: base.completion, months: base.n, interest: base.interest, sim: base },
      chosen: sc('Your plan', strat, plan), tenure: sc('Reduce tenure (keep EMI)', 'tenure', plan), reduceEmi: sc('Reduce EMI (keep tenure)', 'emi', plan),
      components: comps, half: sc('Prepayments × 0.5', strat, scale(0.5)), dbl: sc('Prepayments × 2', strat, scale(2)), strategy: strat, chargePct: cp };
  }
  var api = { emi: emi, schedule: schedule, yearly: yearly, compute: compute, purchaseCost: purchaseCost, amortisation: amortisation, fyYearly: fyYearly, prepay: prepay, addMonths: addMonths, round2: r2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ElecLoan = api;
})(typeof window !== 'undefined' ? window : this);

/* ELECMETRIC Payoff Engine v1.5 (Payoff Modes 01-06). No DOM. Builds on ElecLoan (emi, addMonths, round2).
   baseline(): the existing loan repaid on schedule (monthly, fixed EMI).
   payoff():   known/unknown remaining term + extra monthly / annual / one-time payments + repayment frequency + full payoff.
   Reusable by Payoff Modes 02-06: resolveLoan(), simulate(), fullPayoff(). */
(function (root) {
  'use strict';
  var L = root.ElecLoan, r2 = L.round2, emi = L.emi, addMonths = L.addMonths, CAP = 1500;

  /* ---- 1. Resolve the existing loan position: balance, EMI, rate, remaining term -------------------- */
  function resolveLoan(inp) {
    var err = [], warn = [], rate = +inp.rate, r = rate / 1200;
    if (!(rate >= 0 && rate <= 50)) err.push('Interest rate must be 0 to 50 % per year (negative rates are not accepted).');
    var out = { method: inp.method === 'unknown' ? 'unknown' : 'known', rate: rate, r: r };
    if (out.method === 'known') {
      var P = +inp.original || 0, N = (+inp.origYears || 0) * 12 + (+inp.origMonths || 0),
          Rm = (+inp.remYears || 0) * 12 + (+inp.remMonths || 0);
      if (!(P > 0)) err.push('Enter the original loan amount.');
      if (!(N >= 1 && N <= 600)) err.push('Original tenure must be 1 month to 50 years.');
      if (!(Rm >= 1)) err.push('Enter the remaining term (at least 1 month).');
      if (N >= 1 && Rm > N) err.push('Remaining term cannot be longer than the original term.');
      if (err.length) return { errors: err };
      var pay = r2(emi(P, r, N)), bal = P;
      for (var k = 1; k <= N - Rm; k++) { var i = r2(bal * r); bal = r2(bal - r2(pay - i)); }
      out.emi = pay; out.balance = r2(bal); out.remaining = Rm; out.original = P; out.origMonths = N;
    } else {
      var B = +inp.balance || 0, M = +inp.emi || 0;
      if (!(B > 0)) err.push('Enter the current outstanding principal.');
      if (!(M > 0)) err.push('Enter the current monthly EMI.');
      if (err.length) return { errors: err };
      if (r > 0 && M <= B * r + 1e-9) {
        return { errors: ['Your EMI of ' + M.toLocaleString('en-IN') + ' does not cover the monthly interest of about ' +
          r2(B * r).toLocaleString('en-IN') + '. The loan is not amortising normally (negative amortisation), so no payoff date can be calculated.'] };
      }
      out.emi = r2(M); out.balance = r2(B);
      out.remaining = r === 0 ? Math.ceil(B / M - 1e-9) : Math.ceil(-Math.log(1 - r * B / M) / Math.log(1 + r) - 1e-9);
      out.theoretical = r === 0 ? B / M : -Math.log(1 - r * B / M) / Math.log(1 + r);
    }
    if (out.remaining > 1200) warn.push('Remaining term is very long (' + out.remaining + ' months). Check the inputs.');
    out.errors = []; out.warnings = warn;
    return out;
  }

  /* ---- 2. Period simulation ------------------------------------------------------------------------
     ppy: 12 monthly, 26 true biweekly (EMI/2 every 14 days), 24 twice-monthly (EMI/2, two payments a month).
     plan: {monthly, monthlyFrom, annual, annualFrom, once:[{m, amount}]}, 'm' = month number from now (>=1).
   forceMonths (known-term loans): the instalment at that month clears whatever rounding remainder is left.
     Extras are applied right after the regular payment of the first period that reaches month m. A monthly
     extra on a 26/24-period calendar is spread evenly: monthly * 12 / ppy per period.                      */
  function simulate(B, ratePct, emiMonthly, start, ppy, plan, chargePct, forceMonths) {
    plan = plan || {};
    var r = ratePct / 100 / ppy, regular = ppy === 12 ? emiMonthly : r2(emiMonthly / 2);
    var bal = B, cumI = 0, cumP = 0, prepaid = 0, charges = 0, rows = [], used = {};
    var onceEv = (plan.once || []).filter(function (o) { return o.amount > 0 && o.m >= 1; })
      .map(function (o) { return { m: o.m, amount: o.amount, done: false }; });
    var annNext = plan.annual > 0 ? (plan.annualFrom || 12) : Infinity;
    function dateOf(k) {
      if (ppy === 12) return addMonths(start, k - 1);
      if (ppy === 26) return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 14 * (k - 1));
      var d = addMonths(start, Math.floor((k - 1) / 2)); return (k % 2 === 0) ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 15) : d;
    }
    for (var k = 1; k <= CAP * ppy / 12 && bal > 0; k++) {
      var t = k * 12 / ppy, open = bal, i = r2(bal * r), pay = regular, pr = r2(pay - i);
      if (pr >= bal || (forceMonths && t >= forceMonths - 1e-9)) { pr = bal; pay = r2(pr + i); }   // known term: last scheduled instalment clears the rounding remainder
      bal = r2(bal - pr); cumI = r2(cumI + i); cumP = r2(cumP + pr);
      var extra = 0;
      if (bal > 0) {
        if (plan.monthly > 0 && t > (plan.monthlyFrom || 1) - 1 + 1e-9) extra += plan.monthly * 12 / ppy;
        while (annNext <= t + 1e-9 && annNext <= CAP) { extra += plan.annual; annNext += 12; }
        onceEv.forEach(function (o) { if (!o.done && o.m <= t + 1e-9) { extra += o.amount; o.done = true; } });
        extra = r2(Math.min(extra, bal));
        if (extra > 0) { bal = r2(bal - extra); cumP = r2(cumP + extra); }
      }
      var ch = r2(extra * (chargePct || 0) / 100); prepaid = r2(prepaid + extra); charges = r2(charges + ch);
      rows.push({ k: k, t: t, date: dateOf(k), open: open, pay: pay, interest: i, principal: pr, extra: extra, charge: ch,
                  close: bal, cumInterest: cumI, cumPrincipal: cumP });
    }
    var last = rows[rows.length - 1], months = Math.ceil(last.t - 1e-9);
    return { rows: rows, payments: rows.length, months: months, interest: cumI, prepaid: prepaid, charges: charges,
             completion: last.date, finalPayment: r2(last.pay + last.extra), regular: regular, ppy: ppy,
             totalPaid: r2(rows.reduce(function (a, x) { return a + x.pay + x.extra; }, 0)), capped: bal > 0 };
  }

  /* ---- 3. Full payoff after instalment k of the existing schedule (k = 0 is today) -------------------- */
  function fullPayoff(base, k, chargePct) {
    k = Math.max(0, Math.min(Math.round(k) || 0, base.rows.length));
    var bal = k === 0 ? base.openingBalance : base.rows[k - 1].close, paidI = k === 0 ? 0 : base.rows[k - 1].cumInterest;
    var charge = r2(bal * (chargePct || 0) / 100), saved = r2(base.interest - paidI);
    return { k: k, balance: bal, charge: charge, settlement: r2(bal + charge), interestSaved: saved, net: r2(saved - charge),
             eliminated: base.rows.length - k, date: k === 0 ? base.rows[0].date : base.rows[k - 1].date };
  }

  function validatePlan(pl, rem, err) {
    [pl.monthly, pl.annual].forEach(function (v) { if (v < 0) err.push('Extra payment amounts cannot be negative.'); });
    (pl.once || []).forEach(function (o) {
      if (o.amount < 0) err.push('Extra payment amounts cannot be negative.');
      if (o.amount > 0 && !(o.m >= 1 && o.m < rem)) err.push('A one-time payment must be made in a month between 1 and ' + (rem - 1) + '.');
    });
    if (pl.monthly > 0 && !(pl.monthlyFrom >= 1 && pl.monthlyFrom < rem)) err.push('The monthly extra payment must start in a month between 1 and ' + (rem - 1) + '.');
    if (pl.annual > 0 && !(pl.annualFrom >= 1 && pl.annualFrom < rem)) err.push('The first annual extra payment must fall in a month between 1 and ' + (rem - 1) + '.');
  }

  /* ---- 4. Universal payoff ------------------------------------------------------------------------ */
  function payoff(inp) {
    var L0 = resolveLoan(inp); if (L0.errors.length) return L0;
    var err = [], start = inp.start || new Date(), pl = inp.plan || {}, cp = +inp.chargePct || 0, ppy = +inp.freq || 12;
    if ([12, 24, 26].indexOf(ppy) < 0) err.push('Choose monthly, biweekly or twice-monthly repayment.');
    if (cp < 0 || cp > 10) err.push('Prepayment charge must be 0 to 10 %.');
    var plan = { monthly: +pl.monthly || 0, monthlyFrom: Math.round(+pl.monthlyFrom || 1), annual: +pl.annual || 0, annualFrom: Math.round(+pl.annualFrom || 12),
                 once: (pl.once || []).map(function (o) { return { m: Math.round(+o.m || 0), amount: +o.amount || 0 }; }).filter(function (o) { return o.amount !== 0 || o.m; }) };
    validatePlan(plan, L0.remaining, err);
    if (err.length) return { errors: err };
    plan.once = plan.once.filter(function (o) { return o.amount > 0; });

    var fm = L0.method === 'known' ? L0.remaining : 0;
    var base = simulate(L0.balance, L0.rate, L0.emi, start, 12, null, 0, fm); base.openingBalance = L0.balance;
    var accel = simulate(L0.balance, L0.rate, L0.emi, start, ppy, plan, cp, fm); accel.openingBalance = L0.balance;
    var hasExtra = plan.monthly > 0 || plan.annual > 0 || plan.once.length > 0 || ppy !== 12;
    var perYearCash = ppy === 26 ? r2(L0.emi * 13) : r2(L0.emi * 12);
    var res = {
      errors: [], warnings: L0.warnings, loan: L0, plan: plan, ppy: ppy, chargePct: cp, hasExtra: hasExtra,
      base: { emi: L0.emi, balance: L0.balance, months: base.months, interest: base.interest, total: r2(L0.balance + base.interest),
              completion: base.completion, final: base.finalPayment, rows: base.rows, sim: base },
      accel: { emi: accel.regular, months: accel.months, payments: accel.payments, interest: accel.interest, total: r2(L0.balance + accel.interest + accel.charges),
               completion: accel.completion, final: accel.finalPayment, prepaid: accel.prepaid, charges: accel.charges, rows: accel.rows, sim: accel },
      saved: r2(base.interest - accel.interest), monthsSaved: base.months - accel.months, eliminated: base.months - accel.months,
      net: r2(base.interest - accel.interest - accel.charges), perYearCash: perYearCash,
      full: fullPayoff(base, +inp.fullAfter || 0, cp)
    };
    /* what each lever adds on its own */
    function lever(name, p, f) { var s = simulate(L0.balance, L0.rate, L0.emi, start, f, p, cp, fm);
      return { name: name, completion: s.completion, months: s.months, interest: s.interest, saved: r2(base.interest - s.interest),
               monthsSaved: base.months - s.months, charges: s.charges, net: r2(base.interest - s.interest - s.charges), prepaid: s.prepaid }; }
    res.levers = [];
    if (plan.monthly > 0) res.levers.push(lever('Extra monthly payment only', { monthly: plan.monthly, monthlyFrom: plan.monthlyFrom }, 12));
    if (plan.annual > 0) res.levers.push(lever('Extra annual payment only', { annual: plan.annual, annualFrom: plan.annualFrom }, 12));
    if (plan.once.length) res.levers.push(lever('One-time payment(s) only', { once: plan.once }, 12));
    if (ppy !== 12) res.levers.push(lever(ppy === 26 ? 'Biweekly repayment only' : 'Twice-monthly repayment only', {}, ppy));
    return res;
  }


  /* ---- 5. Payoff Mode 02: dated payments + strategy ------------------------------------------------
     plan: {monthly, monthlyFrom:Date, annual, annualFrom:Date (repeats every 12 months), lumps:[{date:Date, amount}]}
     A payment dated d is applied right after the first instalment on or after d (monthly instalments).
     strategy 'tenure' keeps the EMI; 'emi' re-computes the EMI on the lower balance over the months that remain. */
  /* charge model: a plain number = % of each amount prepaid (Modes 01-05); or {type:'none'|'percentage'|'fixed', pct, fixed, basis:'prepaid'|'outstanding',
     timing:'each'|'once', tax (% on the charge), other (one-time other cost, paid with the first prepayment)} */
  function chargeCfg(c) {
    if (c && typeof c === 'object') return { type: c.type === 'fixed' ? 'fixed' : (c.type === 'percentage' ? 'percentage' : 'none'), pct: +c.pct || 0, fixed: +c.fixed || 0,
      basis: c.basis === 'outstanding' ? 'outstanding' : 'prepaid', timing: c.timing === 'once' ? 'once' : 'each', tax: +c.tax || 0, other: +c.other || 0 };
    return { type: 'percentage', pct: +c || 0, fixed: 0, basis: 'prepaid', timing: 'each', tax: 0, other: 0 };
  }
  function simulateDated(B, ratePct, emiM, start, strategy, plan, chargePct, nRem, forceN) {
    plan = plan || {}; var cfg = chargeCfg(chargePct), events = [], others = 0, taxes = 0;
    var r = ratePct / 1200, cur = emiM, bal = B, cumI = 0, cumP = 0, prepaid = 0, charges = 0, rows = [], log = [];
    var lumps = (plan.lumps || []).filter(function (x) { return x.amount > 0; }).map(function (x) { return { date: x.date, amount: x.amount, label: x.label || 'One-time', done: false }; });
    var annNext = plan.annual > 0 ? plan.annualFrom : null;
    for (var k = 1; k <= CAP && bal > 0; k++) {
      var d = addMonths(start, k - 1), open = bal, i = r2(bal * r), pay = cur, pr = r2(pay - i);
      if (pr >= bal || (forceN && k >= forceN)) { pr = bal; pay = r2(pr + i); }
      bal = r2(bal - pr); cumI = r2(cumI + i); cumP = r2(cumP + pr);
      var parts = [];
      if (bal > 0) {
        if (plan.monthly > 0 && d >= plan.monthlyFrom) parts.push({ type: 'Monthly extra', amount: plan.monthly });
        if (annNext && d >= annNext) { parts.push({ type: 'Yearly extra', amount: plan.annual }); annNext = addMonths(annNext, 12); }
        lumps.forEach(function (x) { if (!x.done && d >= x.date) { x.done = true; parts.push({ type: x.label, amount: x.amount }); } });
      }
      var extra = 0, before = bal, balPre = bal;
      parts.forEach(function (x) { var a = r2(Math.min(x.amount, bal)); if (a > 0) { bal = r2(bal - a); extra = r2(extra + a); log.push({ k: k, date: d, type: x.type, amount: a, before: before, after: bal }); before = bal; } });
      cumP = r2(cumP + extra);
      if (extra > 0 && bal > 0 && strategy === 'emi' && nRem - k >= 1) cur = r2(emi(bal, r, nRem - k));
      var ch = 0, fee = 0, tx = 0;
      if (extra > 0) {   // one prepayment event per instalment month that carries extra money
        var firstEv = events.length === 0;
        if (cfg.type !== 'none' && (cfg.timing === 'each' || firstEv)) {
          var raw = r2(cfg.type === 'fixed' ? cfg.fixed : (cfg.pct / 100) * (cfg.basis === 'outstanding' ? balPre : extra));
          tx = r2(raw * cfg.tax / 100); ch = r2(raw + tx);
        }
        if (firstEv && cfg.other > 0) fee = cfg.other;
        events.push({ k: k, date: d, prepaid: extra, before: balPre, charge: ch, tax: tx, other: fee });
      }
      prepaid = r2(prepaid + extra); charges = r2(charges + ch); others = r2(others + fee); taxes = r2(taxes + tx);
      rows.push({ k: k, t: k, date: d, open: open, pay: pay, interest: i, principal: pr, extra: extra, charge: ch, fee: fee, close: bal, cumInterest: cumI, cumPrincipal: cumP, emi: pay });
    }
    var last = rows[rows.length - 1];
    return { rows: rows, log: log, events: events, others: others, taxes: taxes, months: rows.length, interest: cumI, prepaid: prepaid, charges: charges, completion: last.date, emiStart: emiM, emiEnd: cur,
             finalPayment: r2(last.pay + last.extra), capped: bal > 0 };
  }

  function optimize(inp) {
    var L0 = resolveLoan(inp); if (L0.errors.length) return L0;
    var err = [], start = inp.start || new Date(), pl = inp.plan || {}, cp = +inp.chargePct || 0;
    if (cp < 0 || cp > 10) err.push('Prepayment charge must be 0 to 10 %.');
    var plan = { monthly: +pl.monthly || 0, monthlyFrom: pl.monthlyFrom || start, annual: +pl.annual || 0, annualFrom: pl.annualFrom || start,
                 lumps: (pl.lumps || []).map(function (x) { return { date: x.date, amount: +x.amount || 0, label: x.label || 'One-time' }; }).filter(function (x) { return x.amount !== 0; }) };
    if (plan.monthly < 0 || plan.annual < 0 || plan.lumps.some(function (x) { return x.amount < 0; })) err.push('Extra payment amounts cannot be negative.');
    if (!(plan.monthly > 0 || plan.annual > 0 || plan.lumps.length)) err.push('Enter at least one extra payment.');
    if (err.length) return { errors: err };
    var fm = L0.method === 'known' ? L0.remaining : 0;
    var base = simulateDated(L0.balance, L0.rate, L0.emi, start, 'tenure', null, 0, fm, fm), nRem = base.months, end = base.rows[nRem - 1].date;
    plan.lumps.forEach(function (x) { if (!x.date || isNaN(+x.date)) err.push('Enter a date for each one-time payment.'); else if (x.date < start) err.push('A one-time payment cannot be dated before your next EMI (' + start.toDateString() + ').'); else if (x.date > end) err.push('A one-time payment is dated after the loan would have ended.'); });
    if (plan.monthly > 0 && plan.monthlyFrom > end) err.push('The monthly extra starts after the loan would have ended.');
    if (plan.annual > 0 && plan.annualFrom > end) err.push('The first yearly extra falls after the loan would have ended.');
    if (err.length) return { errors: err };
    function sc(name, strategy, p) { var s = simulateDated(L0.balance, L0.rate, L0.emi, start, strategy, p, cp, nRem, strategy === 'emi' ? nRem : fm);
      return { name: name, strategy: strategy, sim: s, months: s.months, completion: s.completion, interest: s.interest, prepaid: s.prepaid, charges: s.charges,
               emiEnd: s.emiEnd, saved: r2(base.interest - s.interest), monthsSaved: nRem - s.months, net: r2(base.interest - s.interest - s.charges),
               total: r2(L0.balance + s.interest + s.charges), cashflowSaved: r2((L0.emi - s.emiEnd)) }; }
    var strat = inp.strategy === 'emi' ? 'emi' : 'tenure';
    var res = { errors: [], loan: L0, plan: plan, strategy: strat, chargePct: cp, nRem: nRem,
      base: { emi: L0.emi, balance: L0.balance, months: nRem, interest: base.interest, total: r2(L0.balance + base.interest), completion: base.completion, rows: base.rows, final: base.finalPayment },
      tenure: sc('Strategy A: reduce tenure (keep EMI)', 'tenure', plan), reduceEmi: sc('Strategy B: reduce EMI (keep end date)', 'emi', plan) };
    res.chosen = strat === 'emi' ? res.reduceEmi : res.tenure;
    res.items = [];
    if (plan.monthly > 0) res.items.push(sc('Monthly extra only', strat, { monthly: plan.monthly, monthlyFrom: plan.monthlyFrom }));
    if (plan.annual > 0) res.items.push(sc('Yearly extra only', strat, { annual: plan.annual, annualFrom: plan.annualFrom }));
    plan.lumps.forEach(function (x) { res.items.push(sc(x.label + ' only', strat, { lumps: [x] })); });
    res.better = res.tenure.net >= res.reduceEmi.net ? 'tenure' : 'emi';
    return res;
  }


  /* ---- 6. Payoff Mode 03: savings analysis ---------------------------------------------------------- */
  function yearlyRows(rows) {
    var out = [];
    rows.forEach(function (x) {
      var y = Math.max(1, Math.ceil(x.t / 12 - 1e-9)), g = out[y - 1] || (out[y - 1] = { year: y, interest: 0, principal: 0, extra: 0, paid: 0, close: 0, cumInterest: 0 });
      g.interest = r2(g.interest + x.interest); g.principal = r2(g.principal + x.principal); g.extra = r2(g.extra + x.extra);
      g.paid = r2(g.paid + x.pay + x.extra); g.close = x.close; g.cumInterest = x.cumInterest;
    });
    for (var i = 0; i < out.length; i++) if (!out[i]) out[i] = { year: i + 1, interest: 0, principal: 0, extra: 0, paid: 0, close: 0, cumInterest: 0 };
    return out;
  }
  function firstWhere(rows, f) { for (var i = 0; i < rows.length; i++) if (f(rows[i])) return rows[i]; return null; }

  function analyse(inp) {
    var res = payoff(inp); if (res.errors.length) return res;
    if (!res.hasExtra) return { errors: ['Enter at least one extra payment or choose biweekly or twice-monthly repayment to analyse the savings.'] };
    var by = yearlyRows(res.base.rows), ay = yearlyRows(res.accel.rows), n = by.length, years = [], last = null;
    for (var i = 0; i < n; i++) {
      var b = by[i], a = ay[i] || { year: i + 1, interest: 0, principal: 0, extra: 0, paid: 0, close: 0, cumInterest: last ? last.cumInterest : res.accel.interest };
      years.push({ year: i + 1, oInterest: b.interest, oPrincipal: b.principal, oClose: b.close, oCum: b.cumInterest,
        aInterest: a.interest, aPrincipal: r2(a.principal + a.extra), aExtra: a.extra, aClose: a.close, aCum: a.cumInterest,
        savedYear: r2(b.interest - a.interest), savedCum: r2(b.cumInterest - a.cumInterest), done: !ay[i] });
      last = a;
    }
    var L0 = res.loan, start = inp.start || new Date(), base = res.base, rb = base.rows, ra = res.accel.rows;
    var xo = firstWhere(rb, function (x) { return x.principal > x.interest; }), xa = firstWhere(ra, function (x) { return x.principal + x.extra > x.interest; });
    var half = L0.balance / 2, ho = firstWhere(rb, function (x) { return x.close <= half; }), ha = firstWhere(ra, function (x) { return x.close <= half; });
    var plan = res.plan, mx = plan.monthly > 0 ? plan.monthly : r2(Math.max(500, Math.round(L0.emi * 0.1 / 500) * 500)), fm = L0.method === 'known' ? L0.remaining : 0;
    function run(p) { var s = simulate(L0.balance, L0.rate, L0.emi, start, 12, p, +inp.chargePct || 0, fm);
      return { interest: s.interest, saved: r2(base.interest - s.interest), months: s.months, monthsSaved: base.months - s.months, completion: s.completion, prepaid: s.prepaid, charges: s.charges, net: r2(base.interest - s.interest - s.charges) }; }
    var amounts = [0.05, 0.1, 0.25, 0.5, 1].map(function (f) { return Math.max(100, Math.round(L0.emi * f / 100) * 100); });
    if (amounts.indexOf(mx) < 0) amounts.push(mx); amounts.sort(function (a, b) { return a - b; });
    var sens = amounts.map(function (a) { var s = run({ monthly: a, monthlyFrom: 1 }); s.amount = a; s.perRupee = s.prepaid ? s.saved / s.prepaid : 0; s.you = a === mx; return s; });
    var starts = [1, 13, 37, 61, 121].filter(function (m) { return m < L0.remaining; });
    var timing = starts.map(function (m) { var s = run({ monthly: mx, monthlyFrom: m }); s.from = m; s.perRupee = s.prepaid ? s.saved / s.prepaid : 0; return s; });
    var items = res.levers.slice();
    var tot = r2(res.base.total), ttl = r2(res.accel.total);
    return { errors: [], res: res, years: years, mx: mx, sens: sens, timing: timing, items: items,
      milestones: { crossOrig: xo, crossAcc: xa, halfOrig: ho, halfAcc: ha },
      share: { orig: base.interest / tot * 100, acc: res.accel.interest / (res.loan.balance + res.accel.interest) * 100 },
      perRupee: res.accel.prepaid ? res.saved / res.accel.prepaid : 0, ratio: base.interest ? res.saved / base.interest * 100 : 0 };
  }


  /* ---- 7. Payoff Mode 04: compare strategies ----------------------------------------------------------
     inp.strategies: [{name, mode:'tenure'|'emi', monthly, monthlyFrom (month no.), annual, annualFrom (month no.), lumps:[{m, amount}]}]
     Months are counted from the next EMI (month 1). Every strategy is run on the same original loan.      */
  function compare(inp) {
    var L0 = resolveLoan(inp); if (L0.errors.length) return L0;
    var err = [], start = inp.start || new Date(), cp = +inp.chargePct || 0, list = inp.strategies || [];
    if (cp < 0 || cp > 10) err.push('Prepayment charge must be 0 to 10 %.');
    if (list.length < 1) err.push('Add at least one strategy.');
    if (list.length > 8) err.push('Compare at most 8 strategies.');
    var fm = L0.method === 'known' ? L0.remaining : 0;
    var base = simulateDated(L0.balance, L0.rate, L0.emi, start, 'tenure', null, 0, fm, fm), nRem = base.months;
    var clean = list.map(function (s, ix) {
      var nm = s.name || ('Strategy ' + String.fromCharCode(65 + ix)), o = { name: nm, mode: s.mode === 'emi' ? 'emi' : 'tenure', monthly: +s.monthly || 0, monthlyFrom: Math.round(+s.monthlyFrom || 1),
        annual: +s.annual || 0, annualFrom: Math.round(+s.annualFrom || 12), lumps: (s.lumps || []).map(function (x) { return { m: Math.round(+x.m || 0), amount: +x.amount || 0 }; }).filter(function (x) { return x.amount !== 0; }) };
      if (o.monthly < 0 || o.annual < 0 || o.lumps.some(function (x) { return x.amount < 0; })) err.push(nm + ': extra payment amounts cannot be negative.');
      if (o.monthly > 0 && !(o.monthlyFrom >= 1 && o.monthlyFrom < nRem)) err.push(nm + ': the monthly extra must start in a month between 1 and ' + (nRem - 1) + '.');
      if (o.annual > 0 && !(o.annualFrom >= 1 && o.annualFrom < nRem)) err.push(nm + ': the first yearly extra must fall in a month between 1 and ' + (nRem - 1) + '.');
      o.lumps.forEach(function (x) { if (!(x.m >= 1 && x.m < nRem)) err.push(nm + ': a lump sum must be paid in a month between 1 and ' + (nRem - 1) + '.'); });
      return o; });
    if (err.length) return { errors: err };
    var out = clean.map(function (o) {
      var plan = { monthly: o.monthly, monthlyFrom: addMonths(start, o.monthlyFrom - 1), annual: o.annual, annualFrom: addMonths(start, o.annualFrom - 1),
                   lumps: o.lumps.map(function (x) { return { date: addMonths(start, x.m - 1), amount: x.amount, label: 'Lump sum' }; }) };
      var s = simulateDated(L0.balance, L0.rate, L0.emi, start, o.mode, plan, cp, nRem, o.mode === 'emi' ? nRem : fm), none = !(o.monthly > 0 || o.annual > 0 || o.lumps.length);
      return { name: o.name, mode: o.mode, spec: o, none: none, sim: s, months: s.months, completion: s.completion, interest: s.interest, prepaid: s.prepaid, charges: s.charges,
        emiEnd: s.emiEnd, saved: r2(base.interest - s.interest), monthsSaved: nRem - s.months, net: r2(base.interest - s.interest - s.charges),
        total: r2(L0.balance + s.interest + s.charges), efficiency: s.prepaid ? (base.interest - s.interest) / s.prepaid : 0, cashOut: r2(s.rows.reduce(function (a, x) { return a + x.pay + x.extra; }, 0) + s.charges) };
    });
    function best(f, dir) { var b = null; out.forEach(function (x) { if (x.none) return; if (b === null || (dir > 0 ? f(x) > f(b) : f(x) < f(b))) b = x; }); return b; }
    var rank = out.slice().sort(function (a, b) { return b.net - a.net; }); out.forEach(function (x) { x.rank = rank.indexOf(x) + 1; });
    return { errors: [], loan: L0, nRem: nRem, chargePct: cp, base: { emi: L0.emi, balance: L0.balance, months: nRem, interest: base.interest, total: r2(L0.balance + base.interest), completion: base.completion, rows: base.rows },
      strategies: out, bestNet: best(function (x) { return x.net; }, 1), fastest: best(function (x) { return x.months; }, -1), efficient: best(function (x) { return x.efficiency; }, 1), lowestTotal: best(function (x) { return x.total; }, -1) };
  }


  /* ---- 8. Payoff Mode 05: continue vs prepay vs transfer (refinance) ---------------------------------
     cost of an option = every rupee paid from today (EMIs, extra payments, prepayment charges, one-time transfer costs paid in cash)
     minus the principal outstanding today, so all options are measured on the same basis (fees added to the new loan are inside the EMIs).
     Break-even: first month from which "cash paid so far + balance still owed" is lower on the transfer route than on the continue route, and stays lower. */
  function paidTo(rows, t) { var s = 0; for (var i = 0; i < Math.min(t, rows.length); i++) s += rows[i].pay + rows[i].extra + rows[i].charge; return s; }
  function datedPlan(o, start) {
    return { monthly: o.monthly, monthlyFrom: addMonths(start, o.monthlyFrom - 1), annual: o.annual, annualFrom: addMonths(start, o.annualFrom - 1),
             lumps: o.lumps.map(function (x) { return { date: addMonths(start, x.m - 1), amount: x.amount, label: 'Lump sum' }; }) };
  }
  function refinance(inp) {
    var L0 = resolveLoan(inp); if (L0.errors.length) return L0;
    var err = [], start = inp.start || new Date(), pp = inp.prepay || {}, tr = inp.transfer || {}, cp = +pp.chargePct || 0;
    var fm = L0.method === 'known' ? L0.remaining : 0, B = L0.balance;
    var baseSim = simulateDated(B, L0.rate, L0.emi, start, 'tenure', null, 0, fm, fm), nRem = baseSim.months;
    var o = { monthly: +pp.monthly || 0, monthlyFrom: Math.round(+pp.monthlyFrom || 1), annual: +pp.annual || 0, annualFrom: Math.round(+pp.annualFrom || 12),
              lumps: (pp.lumps || []).map(function (x) { return { m: Math.round(+x.m || 0), amount: +x.amount || 0 }; }).filter(function (x) { return x.amount !== 0; }) };
    if (cp < 0 || cp > 10) err.push('Prepayment charge must be 0 to 10 %.');
    if (o.monthly < 0 || o.annual < 0 || o.lumps.some(function (x) { return x.amount < 0; })) err.push('Extra payment amounts cannot be negative.');
    if (o.monthly > 0 && !(o.monthlyFrom >= 1 && o.monthlyFrom < nRem)) err.push('The monthly extra must start in a month between 1 and ' + (nRem - 1) + '.');
    if (o.annual > 0 && !(o.annualFrom >= 1 && o.annualFrom < nRem)) err.push('The first yearly extra must fall in a month between 1 and ' + (nRem - 1) + '.');
    o.lumps.forEach(function (x) { if (!(x.m >= 1 && x.m < nRem)) err.push('A lump sum must be paid in a month between 1 and ' + (nRem - 1) + '.'); });
    var newRate = +tr.rate, tenureM = tr.same === false ? (+tr.years || 0) * 12 + (+tr.months || 0) : nRem;
    var procPct = +tr.procPct || 0, gstPct = +tr.gstPct || 0, legal = +tr.legal || 0, other = +tr.other || 0, fcPct = +tr.foreclosePct || 0;
    if (!(newRate >= 0 && newRate <= 50)) err.push('The new interest rate must be 0 to 50 % per year.');
    if (!(tenureM >= 1 && tenureM <= 600)) err.push('The new loan tenure must be 1 month to 50 years.');
    if (procPct < 0 || procPct > 10 || fcPct < 0 || fcPct > 10) err.push('Processing and foreclosure charges must be 0 to 10 %.');
    if (gstPct < 0 || gstPct > 40) err.push('GST must be 0 to 40 %.');
    if (legal < 0 || other < 0) err.push('Costs cannot be negative.');
    if (err.length) return { errors: err };
    var hasPlan = o.monthly > 0 || o.annual > 0 || o.lumps.length > 0, plan = datedPlan(o, start), cap = !!tr.capitalise, also = !!tr.alsoPrepay && hasPlan;
    var proc = r2(B * procPct / 100), gst = r2(proc * gstPct / 100), fc = r2(B * fcPct / 100), U = r2(proc + gst + legal + other + fc);
    var N = cap ? r2(B + U) : B, cashUp = cap ? 0 : U;
    function route(rate, withPlan) {
      var e = r2(emi(N, rate / 1200, tenureM)), s = simulateDated(N, rate, e, start, 'tenure', withPlan ? plan : null, withPlan ? cp : 0, tenureM, tenureM);
      return { sim: s, emi: e };
    }
    function costOf(s, up) { return r2(s.rows.reduce(function (a, x) { return a + x.pay + x.extra; }, 0) + s.charges + up - B); }
    function mk(name, key, s, e, up, ot) {
      var c = costOf(s, up);
      return { key: key, name: name, sim: s, emiStart: e, months: s.months, completion: s.completion, interest: s.interest, prepaid: s.prepaid, charges: s.charges, oneTime: ot,
        cost: c, total: r2(c + B), };
    }
    var simC = baseSim, simP = simulateDated(B, L0.rate, L0.emi, start, 'tenure', hasPlan ? plan : null, cp, nRem, fm);
    var rT = route(newRate, false), rH = also ? route(newRate, true) : null;
    var opts = [mk('Continue current loan', 'continue', simC, L0.emi, 0, 0), mk('Prepay existing loan', 'prepay', simP, L0.emi, 0, simP.charges), mk('Transfer to new lender', 'transfer', rT.sim, rT.emi, cashUp, U)];
    if (also) opts.push(mk('Transfer and prepay', 'both', rH.sim, rH.emi, cashUp, U + rH.sim.charges));
    var cost0 = opts[0].cost; opts.forEach(function (x) { x.saved = r2(cost0 - x.cost); x.emiChange = r2(x.emiStart - L0.emi); });
    var order = opts.slice().sort(function (a, b) { return a.cost - b.cost || (a.key === 'continue' ? -1 : 1); }); opts.forEach(function (x) { x.rank = order.indexOf(x) + 1; });
    /* break-even: refinance route vs the same route without moving (prepaying on both sides if 'alsoPrepay') */
    var refKey = also ? 'both' : 'transfer', baseKey = also ? 'prepay' : 'continue';
    function breakeven(sRef, sBase, up) {
      var H = Math.max(sRef.rows.length, sBase.rows.length), d = [], last = -1;
      function pos(s, t, u) { var bal = t === 0 ? (s === sRef ? N : B) : (t <= s.rows.length ? s.rows[t - 1].close : 0); return (t === 0 ? 0 : paidTo(s.rows, t)) + bal + (s === sRef ? u : 0); }
      for (var t = 0; t <= H; t++) d.push(r2(pos(sBase, t, 0) - pos(sRef, t, up)));
      for (var k = H; k >= 0; k--) { if (d[k] >= -0.005) last = k; else break; }
      return { month: last >= 1 ? last : (last === 0 ? 0 : null), gap: d, date: last >= 1 ? addMonths(start, last - 1) : null };
    }
    var refS = opts.filter(function (x) { return x.key === refKey; })[0].sim, baseS = opts.filter(function (x) { return x.key === baseKey; })[0].sim;
    var be = breakeven(refS, baseS, cashUp);
    /* new rate at which the transfer route just matches the route it is compared with */
    var baseCost = opts.filter(function (x) { return x.key === baseKey; })[0].cost;
    function costAt(rate) { var r = route(rate, also); return costOf(r.sim, cashUp); }
    var thr = null, lo = 0, hi = 50;
    if (costAt(0) > baseCost) thr = { never: true };
    else if (costAt(50) <= baseCost) thr = { above: true };
    else { for (var i = 0; i < 40; i++) { var mid = (lo + hi) / 2; if (costAt(mid) <= baseCost) lo = mid; else hi = mid; } thr = { rate: lo, cut: L0.rate - lo }; }
    /* sensitivity to the new rate */
    var offs = [-2, -1.5, -1, -0.75, -0.5, -0.25], rates = offs.map(function (d) { return Math.round((L0.rate + d) * 100) / 100; }).filter(function (x) { return x >= 0; });
    if (rates.indexOf(newRate) < 0) rates.push(newRate); rates.sort(function (a, b) { return a - b; });
    var sens = rates.map(function (rt) { var r = route(rt, also), c = costOf(r.sim, cashUp), b2 = breakeven(r.sim, baseS, cashUp);
      return { rate: rt, emi: r.emi, months: r.sim.months, cost: c, saved: r2(baseCost - c), breakeven: b2.month, you: rt === newRate }; });
    return { errors: [], loan: L0, nRem: nRem, hasPlan: hasPlan, also: also, cap: cap, tenureM: tenureM, newRate: newRate,
      costs: { processing: proc, gst: gst, legal: legal, other: other, foreclosure: fc, total: U, newLoan: N, cashUpfront: cashUp },
      options: opts, best: order[0], lowestEmi: opts.slice().sort(function (a, b) { return a.emiStart - b.emiStart; })[0], fastest: opts.slice().sort(function (a, b) { return a.months - b.months; })[0],
      breakeven: be, refKey: refKey, baseKey: baseKey, threshold: thr, sens: sens, base: { balance: B, emi: L0.emi, months: nRem } };
  }


  /* ---- 9. Payoff Mode 06: prepayment charges and net savings ------------------------------------------ */
  function rbiGuidance(loanType, sanctioned) {
    var after = sanctioned === 'after', before = sanctioned === 'before', dateNote = after ? ' The Directions apply to loans sanctioned or renewed on or after 1 January 2026, which you say yours was.' : before ? ' Your loan was sanctioned or renewed before that date, so these Directions do not themselves apply to it: your loan agreement and the RBI rules in force when it was sanctioned decide. Check the agreement before assuming a charge or no charge.' : ' The Directions apply to loans sanctioned or renewed on or after 1 January 2026. Check your sanction date.';
    var common = ' A prepayment charge must be disclosed in the sanction letter, loan agreement and Key Facts Statement; one that was not disclosed cannot be levied, and a charge once waived cannot be levied later.';
    var g = { reference: 'RBI (Pre-payment Charges on Loans) Directions, 2025, issued 2 July 2025', effective: '1 January 2026' };
    if (loanType === 'floating_individual') { g.level = after ? 'free' : 'check'; g.title = after ? 'No prepayment charge applies' : 'Check your loan agreement';
      g.text = 'The Directions bar prepayment charges on floating-rate loans to individuals for non-business purposes, for full or part prepayment and whatever the source of the money.' + dateNote + common; }
    else if (loanType === 'floating_business') { g.level = 'check'; g.title = 'Depends on your lender and loan size';
      g.text = 'For floating-rate business loans to individuals and micro and small enterprises (MSEs), no charge applies at commercial banks (except small finance, regional rural and local area banks), Tier 4 urban co-operative banks, NBFC-Upper Layer and All India Financial Institutions. At small finance banks, regional rural banks, Tier 3 urban co-operative banks, state and central co-operative banks and NBFC-Middle Layer, no charge applies up to a sanctioned amount of ₹50 lakh.' + dateNote + common; }
    else if (loanType === 'fixed') { g.level = 'may'; g.title = 'A charge may apply';
      g.text = 'Fixed-rate loans are outside the no-charge rule. The lender\'s approved policy decides. For term loans a charge is based on the amount prepaid.' + (before ? ' Older loans follow the agreement.' : '') + common; }
    else if (loanType === 'other_borrower') { g.level = 'may'; g.title = 'A charge may apply';
      g.text = 'Loans to borrowers other than individuals and MSEs, such as companies and firms, are not covered by the no-charge rule, so the lender\'s approved policy decides.' + common; }
    else { g.level = 'check'; g.title = 'Check your loan agreement'; g.text = 'Whether a prepayment charge applies depends on the type of loan, the borrower, whether the rate is floating or fixed, and when the loan was sanctioned or renewed. Your sanction letter and Key Facts Statement must say.' + common; }
    return g;
  }
  function netSavings(inp) {
    var L0 = resolveLoan(inp); if (L0.errors.length) return L0;
    var err = [], start = inp.start || new Date(), pl = inp.plan || {}, ch = chargeCfg(inp.charge), fm = L0.method === 'known' ? L0.remaining : 0;
    var strat = inp.strategy === 'emi' ? 'emi' : 'tenure', B = L0.balance;
    var base = simulateDated(B, L0.rate, L0.emi, start, 'tenure', null, 0, fm, fm), nRem = base.months;
    var o = { monthly: +pl.monthly || 0, monthlyFrom: Math.round(+pl.monthlyFrom || 1), annual: +pl.annual || 0, annualFrom: Math.round(+pl.annualFrom || 12),
              lumps: (pl.lumps || []).map(function (x) { return { m: Math.round(+x.m || 0), amount: +x.amount || 0 }; }).filter(function (x) { return x.amount !== 0; }) };
    if (['none', 'percentage', 'fixed'].indexOf(inp.charge && inp.charge.type) < 0) err.push('Choose a prepayment charge type.');
    if (ch.pct < 0 || ch.pct > 10) err.push('Charge percentage must be 0 to 10 %.');
    if (ch.fixed < 0 || ch.other < 0) err.push('Charge and other costs cannot be negative.');
    if (ch.tax < 0 || ch.tax > 40) err.push('Tax on the charge must be 0 to 40 %.');
    if (o.monthly < 0 || o.annual < 0 || o.lumps.some(function (x) { return x.amount < 0; })) err.push('Extra payment amounts cannot be negative.');
    if (!(o.monthly > 0 || o.annual > 0 || o.lumps.length)) err.push('Enter at least one extra payment.');
    if (o.monthly > 0 && !(o.monthlyFrom >= 1 && o.monthlyFrom < nRem)) err.push('The monthly extra must start in a month between 1 and ' + (nRem - 1) + '.');
    if (o.annual > 0 && !(o.annualFrom >= 1 && o.annualFrom < nRem)) err.push('The first yearly extra must fall in a month between 1 and ' + (nRem - 1) + '.');
    o.lumps.forEach(function (x) { if (!(x.m >= 1 && x.m < nRem)) err.push('A lump sum must be paid in a month between 1 and ' + (nRem - 1) + '.'); });
    if (err.length) return { errors: err };
    function run(oo, c) { return simulateDated(B, L0.rate, L0.emi, start, strat, datedPlan(oo, start), c, nRem, strat === 'emi' ? nRem : fm); }
    function sum(s, c) { var gross = r2(base.interest - s.interest), cost = r2(s.charges + s.others); return { sim: s, months: s.months, completion: s.completion, interest: s.interest, prepaid: s.prepaid, gross: gross, charges: r2(s.charges - s.taxes), tax: s.taxes, other: s.others, costs: cost, net: r2(gross - cost), events: s.events.length }; }
    var s = run(o, ch), main = sum(s);
    var levers = [];
    if (o.monthly > 0) levers.push(Object.assign({ name: 'Monthly extra only' }, sum(run({ monthly: o.monthly, monthlyFrom: o.monthlyFrom, annual: 0, annualFrom: 1, lumps: [] }, ch))));
    if (o.annual > 0) levers.push(Object.assign({ name: 'Yearly extra only' }, sum(run({ monthly: 0, monthlyFrom: 1, annual: o.annual, annualFrom: o.annualFrom, lumps: [] }, ch))));
    o.lumps.forEach(function (x) { levers.push(Object.assign({ name: 'Lump sum of ' + x.amount + ' in month ' + x.m }, sum(run({ monthly: 0, monthlyFrom: 1, annual: 0, annualFrom: 1, lumps: [x] }, ch)))); });
    function netAt(c2) { return sum(run(o, c2)).net; }
    var variant = ch.type === 'fixed' ? 'fixed' : 'percentage', be = null;
    if (main.gross <= 0) be = { never: true };
    else if (variant === 'percentage') {
      var pc = { type: 'percentage', pct: 0, basis: ch.basis, timing: ch.timing, tax: ch.tax, other: ch.other };
      if (netAt(pc) < 0) be = { never: true }; else { var lo = 0, hi = 100; pc.pct = hi; if (netAt(pc) >= 0) be = { above: true }; else { for (var i = 0; i < 50; i++) { pc.pct = (lo + hi) / 2; if (netAt(pc) >= 0) lo = pc.pct; else hi = pc.pct; } be = { type: 'percentage', value: lo, basis: ch.basis, timing: ch.timing }; } }
    } else {
      var ev = main.events || 1, n = ch.timing === 'once' ? 1 : ev, room = main.gross - ch.other;
      be = room < 0 ? { never: true } : { type: 'fixed', value: r2(room / (n * (1 + ch.tax / 100))), timing: ch.timing };
    }
    var sens = [];
    if (variant === 'percentage') { var ps = [0, 0.5, 1, 2, 3, 4, 5]; if (ps.indexOf(ch.pct) < 0) ps.push(ch.pct); ps.sort(function (a, b) { return a - b; });
      ps.forEach(function (p) { var r = sum(run(o, { type: 'percentage', pct: p, basis: ch.basis, timing: ch.timing, tax: ch.tax, other: ch.other })); sens.push({ value: p, costs: r.costs, net: r.net, you: p === ch.pct && ch.type !== 'none' }); }); }
    else { var fs = [0, 1000, 5000, 10000, 25000, 50000]; if (fs.indexOf(ch.fixed) < 0) fs.push(ch.fixed); fs.sort(function (a, b) { return a - b; });
      fs.forEach(function (f) { var r = sum(run(o, { type: 'fixed', fixed: f, basis: ch.basis, timing: ch.timing, tax: ch.tax, other: ch.other })); sens.push({ value: f, costs: r.costs, net: r.net, you: f === ch.fixed }); }); }
    return { errors: [], loan: L0, strategy: strat, cfg: ch, nRem: nRem, base: { balance: B, emi: L0.emi, months: nRem, interest: base.interest, total: r2(B + base.interest), completion: base.completion, rows: base.rows },
      main: main, levers: levers, breakEven: be, sens: sens, variant: variant,
      share: main.gross ? main.costs / main.gross * 100 : 0, chargeOnPrepaid: main.prepaid ? main.costs / main.prepaid * 100 : 0, netPerRupee: main.prepaid ? main.net / main.prepaid : 0,
      worth: main.net > 0 };
  }

  var api = { netSavings: netSavings, rbiGuidance: rbiGuidance, refinance: refinance, resolveLoan: resolveLoan, simulate: simulate, fullPayoff: fullPayoff, payoff: payoff, simulateDated: simulateDated, optimize: optimize, analyse: analyse, yearlyRows: yearlyRows, compare: compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ElecPayoff = api;
})(typeof window !== 'undefined' ? window : this);
