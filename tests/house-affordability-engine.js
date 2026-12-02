/* Elecmetric House Affordability engine, Mode 01 (income-based). No DOM access. Exposed as ElecmetricHomeAfford. */
(function (root) {
  'use strict';
  var VERSION = '1.2.0';
  var MAX_PRICE = 1e13;          /* search ceiling; above this the price is reported as not limited by income */
  var LIMITS = { money: 1e11, rateMax: 40, yearsMin: 1, yearsMax: 40, pctMax: 100 };

  /* Lender-style ratio presets. They are assumptions, not rules. Banks and programmes differ and change. */
  var PRESETS = {
    india:  { id: 'india',  name: 'Bank-style FOIR (India)', front: null, back: 50, count: 'emi',
              note: 'Fixed-obligation-to-income style limit. Banks set their own percentage and income basis. 50% is an editable starting value.' },
    conv:   { id: 'conv',   name: 'Conventional 28/36 (US)', front: 28, back: 36, count: 'all',
              note: 'US conventional-loan rule of thumb: housing up to 28% and all debt up to 36% of gross monthly income.' },
    fha:    { id: 'fha',    name: 'FHA 31/43 (US)', front: 31, back: 43, count: 'all',
              note: 'US FHA-style ratios: housing up to 31% and all debt up to 43% of gross monthly income.' },
    va:     { id: 'va',     name: 'VA 41 back-end (US)', front: null, back: 41, count: 'all',
              note: 'US VA-style back-end ratio of 41%. No front-end limit is applied.' },
    custom: { id: 'custom', name: 'Custom ratios', front: null, back: 40, count: 'all',
              note: 'Set your own front-end and back-end limits. Leave the front-end limit empty to apply only the back-end limit.' }
  };

  /* ---------- parsing ---------- */
  function num(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (v === null || v === undefined) return NaN;
    var s = String(v).replace(/[,\s\u20B9$£€]/g, '');
    if (s === '' || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function blank(v) { return v === null || v === undefined || String(v).trim() === ''; }

  /* ---------- finance ---------- */
  /* Monthly payment per unit of principal. r = monthly rate (fraction), n = instalments. */
  function factor(annualPct, years) {
    var n = Math.round(years * 12), r = annualPct / 1200;
    if (n <= 0) return NaN;
    if (r === 0) return 1 / n;
    var g = Math.pow(1 + r, n);
    return r * g / (g - 1);
  }

  /* ---------- the model, evaluated at a property price P ---------- */
  function evalAt(P, m) {
    var DP;
    if (m.dpMode === 'percent') DP = m.dpFrac * P;
    else if (m.dpMode === 'amount') DP = Math.min(m.dpValue, P);
    else DP = Math.min(P, m.dpValue - (m.upPct / 100 * P + m.upFix)); /* total cash covers down payment and upfront costs */
    var dpRaw = DP;
    DP = Math.max(0, Math.min(P, DP));
    var L = P - DP;
    var emi = L * m.a;
    var tax = m.tax.fixedM + m.tax.pct / 1200 * P;
    var ins = m.ins.fixedM + m.ins.pct / 1200 * P;
    var mnt = m.mnt.fixedM + m.mnt.pct / 1200 * P;
    var pmi = (m.pmi > 0 && L > 0 && DP < 0.2 * P - 1e-9) ? m.pmi / 1200 * L : 0;
    var extras = tax + ins + mnt + pmi;
    var upfront = m.upPct / 100 * P + m.upFix;
    return { P: P, DP: DP, dpRaw: dpRaw, L: L, emi: emi, tax: tax, ins: ins, mnt: mnt, pmi: pmi, extras: extras,
             housing: emi + extras, counted: emi + (m.count === 'all' ? extras : 0), upfront: upfront };
  }
  function parts(P, m, H) {
    var e = evalAt(P, m);
    return {
      income: e.counted <= H + 1e-7,
      ltv: e.L <= m.ltv / 100 * P + 1e-6,
      cash: m.dpMode !== 'totalcash' || e.dpRaw >= -1e-6
    };
  }
  function feasible(P, m, H) { var p = parts(P, m, H); return p.income && p.ltv && p.cash; }

  /* Largest price whose counted monthly cost is within H, the LTV cap and the cash limit all hold.
     Every constraint is non-decreasing in P, so the feasible prices form a prefix and bisection is safe. */
  function solve(m, H) {
    if (!(H > 0) || !feasible(0, m, H)) return { P: 0, none: true, unbounded: false };
    if (feasible(MAX_PRICE, m, H)) return { P: MAX_PRICE, none: false, unbounded: true };
    var lo = 0, hi = 1, i;
    while (feasible(hi, m, H) && hi < MAX_PRICE) { lo = hi; hi *= 2; }
    for (i = 0; i < 200 && hi - lo > 1e-7; i++) {
      var mid = (lo + hi) / 2;
      if (feasible(mid, m, H)) lo = mid; else hi = mid;
    }
    return { P: Math.floor(lo), none: false, unbounded: false };
  }

  function bindingConstraint(P, m, H) {
    var d = Math.max(1, P * 1e-6), p = parts(P + d, m, H), out = [];
    if (!p.income) out.push('income');
    if (!p.ltv) out.push('ltv');
    if (!p.cash) out.push('cash');
    return out;
  }

  function costSpec(valueRaw, unit, label, errors) {
    var spec = { fixedM: 0, pct: 0 };
    if (blank(valueRaw)) return spec;
    var v = num(valueRaw);
    if (isNaN(v) || v < 0) { errors.push(label + ' must be zero or a positive number.'); return spec; }
    if (unit === 'pctyear') { if (v > LIMITS.pctMax) errors.push(label + ' cannot be more than 100% of the price per year.'); spec.pct = v; }
    else if (unit === 'month') { spec.fixedM = v; }
    else { spec.fixedM = v / 12; }
    if (v > LIMITS.money) errors.push(label + ' is too large.');
    return spec;
  }

  function optMoney(raw, label, errors) {
    if (blank(raw)) return 0;
    var v = num(raw);
    if (isNaN(v) || v < 0) { errors.push(label + ' must be zero or a positive number.'); return 0; }
    if (v > LIMITS.money) { errors.push(label + ' is too large.'); return 0; }
    return v;
  }

  /* ---------- public calculation ---------- */
  function calculate(inp) {
    var errors = [], warnings = [];
    inp = inp || {};
    var period = inp.incomePeriod === 'annual' ? 12 : 1;

    /* income */
    var aRaw = num(inp.income), noIncomeOk = inp.method === 'budget' && blank(inp.income);
    if (noIncomeOk) aRaw = 0;
    else if (blank(inp.income) || isNaN(aRaw)) errors.push('Enter the applicant income.');
    else if (aRaw < 0) errors.push('Income cannot be negative.');
    else if (aRaw === 0 && !noIncomeOk) errors.push('Income must be greater than zero.');
    else if (aRaw > LIMITS.money) errors.push('Applicant income is too large.');
    var coRaw = optMoney(inp.coIncome, 'Co-applicant income', errors);
    var addRaw = optMoney(inp.addIncome, 'Additional income', errors);
    var addPct = blank(inp.addCounted) ? 100 : num(inp.addCounted);
    if (isNaN(addPct) || addPct < 0 || addPct > 100) { errors.push('Share of additional income counted must be between 0 and 100.'); addPct = 100; }
    var applicantM = (isNaN(aRaw) ? 0 : aRaw) / period, coM = coRaw / period, addM = addRaw / period * addPct / 100;
    var income = applicantM + coM + addM;

    /* existing obligations (monthly) */
    var obl = {
      car: optMoney(inp.car, 'Car loan EMI', errors), personal: optMoney(inp.personal, 'Personal loan EMI', errors),
      education: optMoney(inp.education, 'Education loan EMI', errors), card: optMoney(inp.card, 'Credit card obligations', errors),
      other: optMoney(inp.otherLoan, 'Other loan EMIs', errors), fixed: optMoney(inp.fixedCommit, 'Other fixed commitments', errors)
    };
    var D = obl.car + obl.personal + obl.education + obl.card + obl.other + obl.fixed;
    var expenses = optMoney(inp.expenses, 'Household expenses', errors);

    /* loan terms */
    var rate = num(inp.rate), years = num(inp.years);
    if (blank(inp.rate) || isNaN(rate)) errors.push('Enter the annual interest rate.');
    else if (rate < 0 || rate > LIMITS.rateMax) errors.push('Interest rate must be between 0% and ' + LIMITS.rateMax + '%.');
    if (blank(inp.years) || isNaN(years)) errors.push('Enter the loan tenure in years.');
    else if (years < LIMITS.yearsMin || years > LIMITS.yearsMax) errors.push('Loan tenure must be between ' + LIMITS.yearsMin + ' and ' + LIMITS.yearsMax + ' years.');
    var ltv = blank(inp.ltv) ? 100 : num(inp.ltv);
    if (isNaN(ltv) || ltv <= 0 || ltv > 100) { errors.push('Maximum loan-to-value must be greater than 0 and at most 100%.'); ltv = 100; }
    var pmi = blank(inp.pmi) ? 0 : num(inp.pmi);
    if (isNaN(pmi) || pmi < 0 || pmi > 10) { errors.push('Mortgage insurance must be between 0% and 10% of the loan per year.'); pmi = 0; }

    /* down payment */
    var dpMode = inp.dpMode === 'percent' || inp.dpMode === 'totalcash' ? inp.dpMode : 'amount';
    var dpV = num(inp.dp), dpValue = 0, dpFrac = 0;
    if (blank(inp.dp) || isNaN(dpV)) { if (dpMode === 'percent' || dpMode === 'amount' || dpMode === 'totalcash') errors.push('Enter your down payment (0 is allowed).'); }
    else if (dpV < 0) errors.push('Down payment cannot be negative.');
    else if (dpMode === 'percent') { if (dpV > 100) errors.push('Down payment percentage cannot be more than 100%.'); else dpFrac = dpV / 100; }
    else if (dpV > LIMITS.money) errors.push('Down payment is too large.');
    else dpValue = dpV;
    if (dpMode === 'percent' && dpFrac < 1 - ltv / 100 - 1e-12) {
      warnings.push('Your lender allows a maximum loan-to-value of ' + ltv + '%, so a down payment of at least ' + (100 - ltv) + '% is needed. That minimum has been used.');
      dpFrac = 1 - ltv / 100;
    }

    /* property costs */
    var tax = costSpec(inp.tax, inp.taxUnit, 'Property tax', errors);
    var ins = costSpec(inp.ins, inp.insUnit, 'Insurance', errors);
    var mnt = costSpec(inp.mnt, inp.mntUnit, 'Maintenance', errors);
    var upPct = blank(inp.upPct) ? 0 : num(inp.upPct);
    if (isNaN(upPct) || upPct < 0 || upPct > 50) { errors.push('Stamp duty and registration must be between 0% and 50% of the price.'); upPct = 0; }
    var upFix = optMoney(inp.upFix, 'Other upfront costs', errors);

    /* affordability approach */
    var method = inp.method === 'budget' ? 'budget' : 'ratio';
    var count = inp.count === 'emi' ? 'emi' : 'all';
    var front = null, back = null, budget = 0;
    if (method === 'ratio') {
      back = num(inp.back);
      if (blank(inp.back) || isNaN(back)) errors.push('Enter the back-end (total debt) limit as a percentage of income.');
      else if (back <= 0 || back > 100) { errors.push('Back-end limit must be greater than 0% and at most 100%.'); back = null; }
      if (!blank(inp.front)) {
        front = num(inp.front);
        if (isNaN(front) || front <= 0 || front > 100) { errors.push('Front-end limit must be empty, or greater than 0% and at most 100%.'); front = null; }
      }
    } else {
      budget = num(inp.budget);
      if (blank(inp.budget) || isNaN(budget)) errors.push('Enter your monthly housing budget.');
      else if (budget <= 0) errors.push('Monthly housing budget must be greater than zero.');
      else if (budget > LIMITS.money) errors.push('Monthly housing budget is too large.');
    }

    if (errors.length) return { ok: false, errors: errors };

    var a = factor(rate, years);
    var m = { a: a, dpMode: dpMode, dpValue: dpValue, dpFrac: dpFrac, ltv: ltv, tax: tax, ins: ins, mnt: mnt, pmi: pmi, count: count,
              upPct: upPct, upFix: upFix };

    /* monthly limit H on the counted housing cost */
    var H, limitNote;
    if (method === 'ratio') {
      var byBack = back / 100 * income - D;
      H = front !== null ? Math.min(front / 100 * income, byBack) : byBack;
      limitNote = front !== null
        ? 'H = min(front-end % × income, back-end % × income − existing obligations)'
        : 'H = back-end % × income − existing obligations';
    } else {
      H = budget;
      limitNote = 'H = your monthly housing budget';
    }

    var res = {
      ok: true, version: VERSION, errors: [], warnings: warnings, method: method, count: count,
      income: { applicant: applicantM, co: coM, additional: addM, total: income, basis: inp.incomeBasis === 'takehome' ? 'takehome' : 'gross', employment: inp.employment === 'self' ? 'self' : 'salaried' },
      obligations: obl, existing: D, expenses: expenses, front: front, back: back, budget: budget,
      limit: H, limitNote: limitNote, rate: rate, years: years, n: Math.round(years * 12), factor: a, ltvCap: ltv, dpMode: dpMode, model: m
    };

    var sol = solve(m, H);
    res.none = sol.none; res.unbounded = sol.unbounded;
    if (sol.none) {
      var reason;
      if (!(H > 0)) reason = method === 'ratio'
        ? 'Your existing monthly obligations already use up the debt limit, so no home loan payment is available.'
        : 'The monthly housing budget must be greater than zero.';
      else reason = 'The fixed monthly property costs you entered (tax, insurance and maintenance) already use up the whole monthly limit, so no purchase is supported.';
      res.reason = reason; res.reasonKind = !(H > 0) ? 'debt' : 'costs';
      res.model = m;
      return res;
    }

    var P = sol.P, e = evalAt(P, m);
    res.price = P; res.eval = e;
    res.loan = e.L; res.dp = e.DP; res.dpPct = P > 0 ? e.DP / P * 100 : 0; res.ltv = P > 0 ? e.L / P * 100 : 0;
    res.upfront = e.upfront; res.cashRequired = e.DP + e.upfront;
    res.emi = e.emi; res.tax = e.tax; res.ins = e.ins; res.mnt = e.mnt; res.pmi = e.pmi; res.extras = e.extras;
    res.housing = e.housing; res.counted = e.counted;
    res.totalObligations = e.housing + D;
    res.surplus = income - res.totalObligations - expenses;
    res.surplusBeforeExpenses = income - res.totalObligations;
    res.housingRatio = income > 0 ? e.housing / income * 100 : 0;
    res.countedRatio = income > 0 ? e.counted / income * 100 : 0;
    res.totalRatio = income > 0 ? res.totalObligations / income * 100 : 0;
    res.countedTotalRatio = income > 0 ? (e.counted + D) / income * 100 : 0;
    res.totalInterest = e.L > 0 ? e.emi * res.n - e.L : 0;
    res.totalRepayment = e.L > 0 ? e.emi * res.n : 0;
    res.binding = sol.unbounded ? [] : bindingConstraint(P, m, H);
    if (sol.unbounded) res.warnings.push('With the inputs given there is no loan and no price-linked cost, so income does not limit the price. Your cash is the real limit.');
    if (income > 0 && res.surplus < 0) res.warnings.push('Your estimated monthly outgoings are more than your income. Even if a lender approves this, it may not be comfortable.');
    if (res.pmi > 0) res.warnings.push('Mortgage insurance applies because the down payment is under 20% of the price.');
    if (e.dpRaw < -1e-6) res.warnings.push('Your cash does not cover the upfront costs at this price.');

    /* self-check: the housing payment must never exceed the ceiling */
    res.check = { withinLimit: e.counted <= H + 1e-6, ltvOk: e.L <= ltv / 100 * P + 1e-6 };

    /* tenure comparison */
    res.tenures = [];
    var ys = [10, 15, 20, 25, 30]; if (ys.indexOf(years) < 0) { ys.push(years); ys.sort(function (x, y) { return x - y; }); }
    ys.forEach(function (y) {
      var mm = {}; for (var k in m) mm[k] = m[k]; mm.a = factor(rate, y);
      var s = solve(mm, H), ee = evalAt(s.P, mm);
      res.tenures.push({ years: y, current: y === years, price: s.P, loan: ee.L, emi: ee.emi, unbounded: s.unbounded, none: s.none });
    });
    return res;
  }


  /* ---------- Mode 04: complete purchase cost ---------- */
  var COST_UNITS = { pctprice: 1, pctloan: 1, fixed: 1 };
  function pcEval(P, m) {
    var DP = m.dpMode === 'percent' ? m.dpFrac * P : Math.min(m.dpValue, P);
    var base = P - DP, lines = [], fin = 0, cashC = 0, total = 0;
    m.lines.forEach(function (c) {
      var amt = c.unit === 'pctprice' ? c.value / 100 * P : c.unit === 'pctloan' ? c.value / 100 * base : c.value;
      lines.push({ key: c.key, label: c.label, amt: amt, financed: c.financed, unit: c.unit, value: c.value });
      total += amt; if (c.financed) fin += amt; else cashC += amt;
    });
    var L = base + fin;
    return { P: P, DP: DP, base: base, fin: fin, upfrontCash: cashC, totalCosts: total, L: L, emi: L * m.a, cash: DP + cashC, lines: lines };
  }
  function pcOk(P, m) {
    var e = pcEval(P, m);
    return { cash: m.cashAvail === null || e.cash <= m.cashAvail + 1e-6, emi: m.emiCap === null || e.emi <= m.emiCap + 1e-7, ltv: e.base <= m.ltv / 100 * P + 1e-6 };
  }
  function pcFeasible(P, m) { var o = pcOk(P, m); return o.cash && o.emi && o.ltv; }

  function purchaseCost(inp) {
    var errors = [], warnings = [];
    inp = inp || {};
    var mode = inp.priceMode === 'find' ? 'find' : 'enter';
    var rate = num(inp.rate), years = num(inp.years);
    if (blank(inp.rate) || isNaN(rate)) errors.push('Enter the annual interest rate.');
    else if (rate < 0 || rate > LIMITS.rateMax) errors.push('Interest rate must be between 0% and ' + LIMITS.rateMax + '%.');
    if (blank(inp.years) || isNaN(years)) errors.push('Enter the loan tenure in years.');
    else if (years < LIMITS.yearsMin || years > LIMITS.yearsMax) errors.push('Loan tenure must be between ' + LIMITS.yearsMin + ' and ' + LIMITS.yearsMax + ' years.');
    var ltv = blank(inp.ltv) ? 100 : num(inp.ltv);
    if (isNaN(ltv) || ltv <= 0 || ltv > 100) { errors.push('Maximum loan-to-value must be greater than 0 and at most 100%.'); ltv = 100; }
    var price = NaN;
    if (mode === 'enter') {
      price = num(inp.price);
      if (blank(inp.price) || isNaN(price)) errors.push('Enter the property price.');
      else if (price <= 0) errors.push('Property price must be greater than zero.');
      else if (price > LIMITS.money) errors.push('Property price is too large.');
    }
    var cashAvail = null;
    if (!blank(inp.cash)) {
      cashAvail = num(inp.cash);
      if (isNaN(cashAvail) || cashAvail < 0) { errors.push('Cash available must be zero or a positive number.'); cashAvail = null; }
      else if (cashAvail > LIMITS.money) { errors.push('Cash available is too large.'); cashAvail = null; }
    } else if (mode === 'find') errors.push('Enter the total cash you have available.');
    var emiCap = null;
    if (!blank(inp.emiCap)) {
      emiCap = num(inp.emiCap);
      if (isNaN(emiCap) || emiCap <= 0) { errors.push('Maximum EMI must be greater than zero, or left empty.'); emiCap = null; }
    }
    var dpMode = inp.dpMode === 'amount' ? 'amount' : 'percent', dpV = num(inp.dp), dpFrac = 0, dpValue = 0;
    if (blank(inp.dp) || isNaN(dpV)) errors.push('Enter your down payment (0 is allowed).');
    else if (dpV < 0) errors.push('Down payment cannot be negative.');
    else if (dpMode === 'percent') { if (dpV > 100) errors.push('Down payment percentage cannot be more than 100%.'); else dpFrac = dpV / 100; }
    else if (dpV > LIMITS.money) errors.push('Down payment is too large.');
    else dpValue = dpV;
    if (dpMode === 'percent' && dpFrac < 1 - ltv / 100 - 1e-12) {
      warnings.push('Your lender allows a maximum loan-to-value of ' + ltv + '%, so a down payment of at least ' + (100 - ltv) + '% is needed. That minimum has been used.');
      dpFrac = 1 - ltv / 100;
    }
    var lines = [];
    (inp.lines || []).forEach(function (c) {
      if (blank(c.value)) return;
      var v = num(c.value), unit = COST_UNITS[c.unit] ? c.unit : 'fixed';
      if (isNaN(v) || v < 0) { errors.push(c.label + ' must be zero or a positive number.'); return; }
      if (unit !== 'fixed' && v > 100) { errors.push(c.label + ' cannot be more than 100%.'); return; }
      if (v > LIMITS.money) { errors.push(c.label + ' is too large.'); return; }
      lines.push({ key: c.key, label: c.label, value: v, unit: unit, financed: !!c.financed });
    });
    if (errors.length) return { ok: false, errors: errors };

    var a = factor(rate, years);
    var m = { a: a, dpMode: dpMode, dpValue: dpValue, dpFrac: dpFrac, ltv: ltv, lines: lines, cashAvail: cashAvail, emiCap: emiCap };
    var res = { ok: true, version: VERSION, errors: [], warnings: warnings, mode: mode, rate: rate, years: years, n: Math.round(years * 12), factor: a, ltvCap: ltv, cashAvail: cashAvail, emiCap: emiCap, model: m };
    var P = price, unbounded = false, binding = [];
    if (mode === 'find') {
      var mm = m;
      if (!pcFeasible(0, mm)) { res.none = true; res.reason = 'Your cash does not cover even the fixed costs you entered, so no purchase price is supported.'; return res; }
      if (pcFeasible(MAX_PRICE, mm)) { unbounded = true; P = MAX_PRICE; }
      else {
        var lo = 0, hi = 1, i;
        while (pcFeasible(hi, mm) && hi < MAX_PRICE) { lo = hi; hi *= 2; }
        for (i = 0; i < 200 && hi - lo > 1e-7; i++) { var mid = (lo + hi) / 2; if (pcFeasible(mid, mm)) lo = mid; else hi = mid; }
        P = Math.floor(lo);
        var d = Math.max(1, P * 1e-6), o = pcOk(P + d, mm);
        if (!o.cash) binding.push('cash'); if (!o.emi) binding.push('emi'); if (!o.ltv) binding.push('ltv');
      }
      res.none = false; res.unbounded = unbounded;
    }
    res.binding = binding;
    var e = pcEval(P, m);
    res.price = P; res.dp = e.DP; res.dpPct = P > 0 ? e.DP / P * 100 : 0; res.baseLoan = e.base; res.financed = e.fin; res.loan = e.L; res.emi = e.emi;
    res.lines = e.lines; res.upfrontCash = e.upfrontCash; res.totalCosts = e.totalCosts; res.cashRequired = e.cash; res.commitment = P + e.totalCosts;
    res.ltvActual = P > 0 ? e.base / P * 100 : 0; res.costPct = P > 0 ? e.totalCosts / P * 100 : 0;
    res.totalInterest = e.L > 0 ? e.emi * res.n - e.L : 0; res.totalRepayment = e.L > 0 ? e.emi * res.n : 0;
    res.cashGap = cashAvail === null ? null : cashAvail - e.cash;
    res.emiOver = emiCap === null ? null : emiCap - e.emi;
    if (res.cashGap !== null && res.cashGap < -1e-6) warnings.push('Your available cash is short by the amount shown. Reduce the price, the one-time costs, or raise your cash.');
    if (res.emiOver !== null && res.emiOver < -1e-6) warnings.push('The EMI is more than the maximum you said you can pay.');
    if (unbounded) warnings.push('With the inputs given, neither cash nor EMI limits the price. Add a cash figure that reflects your real limit.');
    res.check = { cashOk: cashAvail === null || e.cash <= cashAvail + 1e-6 || mode === 'enter', consistent: Math.abs(e.cash + e.fin + e.base - (P + e.totalCosts)) < 1e-4 };
    return res;
  }

  root.ElecmetricHomeAfford = { VERSION: VERSION, PRESETS: PRESETS, LIMITS: LIMITS, calculate: calculate, purchaseCost: purchaseCost, factor: factor, evalAt: evalAt, parseNumber: num };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ElecmetricHomeAfford;
})(typeof window !== 'undefined' ? window : globalThis);
