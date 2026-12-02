/* ELECMETRIC Rental Affordability Engine v1.5 (Rent Modes 01-06). No DOM, no currency symbols.
   Exports: monthlyEq(), compute(), ladder(), check(), expenses(), moveIn(), escalate(), split(), allocate().
   Amounts are plain numbers in one currency; every figure is a monthly figure unless named otherwise. */
(function (root) {
  'use strict';
  var r2 = function (x) { return Math.round((x + Number.EPSILON) * 100) / 100; };
  var num = function (v) { var n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };

  var FREQ = { monthly: 1, quarterly: 3, halfyearly: 6, annual: 12 };
  /* Monthly equivalent of an amount paid every `freq` period: quarterly / 3, annual / 12. */
  function monthlyEq(amount, freq) { return num(amount) / (FREQ[freq] || 1); }

  var DEBT_FIELDS = [['emiHome', 'Home or personal loan EMI'], ['emiCar', 'Car loan EMI'], ['emiEdu', 'Education loan EMI'],
    ['card', 'Credit card commitments'], ['otherFixed', 'Other fixed obligations']];
  var BUDGET_FIELDS = [['food', 'Food and groceries'], ['transport', 'Transportation'], ['utilities', 'Utilities'],
    ['family', 'Family expenses'], ['healthcare', 'Healthcare']];

  function sumFields(inp, list) { return list.reduce(function (a, f) { return a + num(inp[f[0]]); }, 0); }

  /* Pull every user-entered amount through one place so negatives are caught once. */
  function negatives(inp) {
    var keys = ['gross', 'takeHome', 'additional', 'coApplicant', 'contributions', 'emiHome', 'emiCar', 'emiEdu', 'card', 'insurance',
      'school', 'otherFixed', 'food', 'transport', 'utilities', 'family', 'healthcare', 'savings', 'emergency', 'otherCommit',
      'maintenance', 'parking', 'extraUtilities', 'otherHousing', 'customBudget'];
    return keys.filter(function (k) { return num(inp[k]) < 0; });
  }

  function compute(inp) {
    inp = inp || {};
    var err = [], warn = [];
    var method = inp.method || 'cashflow', applyTo = inp.applyTo === 'total' ? 'total' : 'rent';
    var perIncome = inp.period === 'annual' ? 12 : 1;                       // income fields can be typed as annual
    var inc = function (k) { return num(inp[k]) / perIncome; };

    if (negatives(inp).length) err.push('Amounts cannot be negative.');

    var takeHome = inc('takeHome'), gross = inc('gross');
    var addPct = inp.additionalPct == null || inp.additionalPct === '' ? 100 : num(inp.additionalPct);
    if (addPct < 0 || addPct > 100) err.push('Share of additional income counted must be 0 to 100 %.');
    var additional = inc('additional') * Math.min(Math.max(addPct, 0), 100) / 100;
    var coApplicant = inc('coApplicant'), contributions = inc('contributions');
    var I = takeHome + additional + coApplicant + contributions;
    if (!(I > 0)) err.push('Enter your monthly take-home income (it cannot be zero).');
    if (gross > 0 && takeHome > gross) warn.push({ msg: 'Take-home income is higher than gross income. Take-home is the amount after tax and deductions, so please check both entries.' });

    /* Commitments D: insurance and school fees are converted to their monthly equivalent. */
    var insuranceM = monthlyEq(inp.insurance, inp.insuranceFreq), schoolM = monthlyEq(inp.school, inp.schoolFreq);
    var D = sumFields(inp, DEBT_FIELDS) + insuranceM + schoolM;
    var E = sumFields(inp, BUDGET_FIELDS);
    var S = num(inp.savings) + num(inp.emergency);
    var O = num(inp.otherCommit);

    /* Other recurring housing costs H. Utilities for the new home are skipped when the household
       "Utilities" entry already covers them, so they are never counted twice. */
    var utilitiesIncluded = inp.utilitiesIncluded !== false;
    var extraUtil = utilitiesIncluded ? 0 : num(inp.extraUtilities);
    var H = num(inp.maintenance) + num(inp.parking) + num(inp.otherHousing) + extraUtil;

    var pct = num(inp.pct), custom = num(inp.customBudget);
    if (method === 'percent' && !(pct > 0 && pct <= 100)) err.push('Enter the share of income you want to give to housing (above 0 and up to 100 %).');
    if (method === 'custom' && !(inp.customBudget !== '' && inp.customBudget != null && custom >= 0)) err.push('Enter your monthly housing budget.');
    if (['cashflow', 'percent', 'custom'].indexOf(method) < 0) err.push('Choose an affordability method.');
    if (err.length) return { errors: err };

    var B = I - D - E - S - O;                       // remaining monthly housing budget  B = I - D - E - S - O
    var limit, Rmax;
    if (method === 'cashflow') { limit = B; Rmax = B - H; }                          // R_max = B - H
    else if (method === 'percent') { limit = I * pct / 100; Rmax = applyTo === 'rent' ? limit : limit - H; }
    else { limit = custom; Rmax = applyTo === 'rent' ? limit : limit - H; }

    var status = Rmax > 0.005 ? 'ok' : (Rmax < -0.005 ? 'shortfall' : 'zero');
    var rent = Math.max(Rmax, 0);
    var housing = rent + H;                          // rent + other recurring housing costs
    var leftover = B - housing;                      // can be negative: shown as a shortfall, never clipped
    var shortfallBeforeHousing = B < 0 ? -B : 0;
    var shortfall = Rmax < 0 ? -Rmax : 0;            // how far the chosen limit falls short of the other housing costs

    if (method === 'cashflow' && B < 0) warn.push({ msg: 'Your commitments, essentials and savings already exceed your income by {amt} per month before any rent.', amt: r2(-B) });
    else if (method === 'cashflow' && Rmax < 0) warn.push({ msg: 'Your other housing costs are more than the budget left after commitments, so no rent fits this budget.' });
    if (method !== 'cashflow' && leftover < -0.005) warn.push({ msg: 'At this rent your monthly cash flow is short by {amt}. The limit you chose is higher than your income and commitments support.', amt: r2(-leftover) });
    if (method !== 'cashflow' && status === 'shortfall') warn.push({ msg: 'The limit you chose does not cover your other housing costs, so there is nothing left for base rent.' });
    if (inp.employment === 'self') warn.push({ msg: 'For self-employed income, enter your average monthly take-home after tax (for example the last 12 months), not your best month.' });

    var pc = function (a, b) { return b > 0 ? a / b * 100 : null; };
    var alloc = [
      { key: 'debts', label: 'Existing commitments', amount: r2(D) },
      { key: 'essentials', label: 'Essential living expenses', amount: r2(E) },
      { key: 'other', label: 'Other commitments', amount: r2(O) },
      { key: 'savings', label: 'Savings and emergency fund', amount: r2(S) },
      { key: 'rent', label: 'Suggested base rent', amount: r2(rent) },
      { key: 'housingExtra', label: 'Other housing costs', amount: r2(H) },
      { key: 'left', label: leftover < 0 ? 'Shortfall' : 'Remaining', amount: r2(leftover) }
    ];

    return {
      errors: [], warnings: warn, method: method, applyTo: applyTo, status: status,
      income: { takeHome: r2(takeHome), additional: r2(additional), coApplicant: r2(coApplicant), contributions: r2(contributions), total: r2(I), gross: r2(gross) },
      commitments: r2(D), insuranceMonthly: r2(insuranceM), schoolMonthly: r2(schoolM),
      essentials: r2(E), savings: r2(S), otherCommit: r2(O), otherHousing: r2(H), utilitiesIncluded: utilitiesIncluded,
      beforeSavings: r2(I - D - E - O),                // available balance before savings and housing
      housingBudget: r2(B),                            // B, the cash-flow budget for rent plus other housing costs
      limit: r2(limit), maxRent: r2(Rmax), rent: r2(rent), housingTotal: r2(housing),
      rentRatio: status === 'ok' ? pc(rent, I) : null, rentRatioGross: gross > 0 && status === 'ok' ? pc(rent, gross) : null,
      housingRatio: pc(housing, I), obligationRatio: pc(D + housing, I), debtRatio: pc(D, I),
      leftover: r2(leftover), shortfall: r2(shortfall), shortfallBeforeHousing: r2(shortfallBeforeHousing),
      annualRent: r2(rent * 12), annualHousing: r2(housing * 12), allocation: alloc
    };
  }

  /* Descriptive "what if" ladder: rent at a share of income, with cash left after everything else.
     These are illustration rows, not approval thresholds. */
  function ladder(inp, shares) {
    var base = compute(Object.assign({}, inp, { method: 'cashflow' }));
    if (base.errors.length) return [];
    var I = base.income.total, B = base.housingBudget, H = base.otherHousing;
    return (shares || [15, 20, 25, 30, 35, 40]).map(function (p) {
      var rent = I * p / 100;
      return { pct: p, rent: r2(rent), housing: r2(rent + H), left: r2(B - rent - H) };
    });
  }


  /* Mode 02: test one proposed rent. Shows base-rent and total-housing views side by side, never a pass/fail label. */
  function check(inp) {
    inp = inp || {};
    var err = [], per = inp.period === 'annual' ? 12 : 1;
    ['takeHome', 'otherIncome', 'rent', 'maintenance', 'utilities', 'internet', 'parking', 'emis', 'essentials', 'savings'].forEach(function (k) { if (num(inp[k]) < 0) err.push('Amounts cannot be negative.'); });
    var I = (num(inp.takeHome) + num(inp.otherIncome)) / per, rent = num(inp.rent);
    var days = num(inp.days);
    if (!(I > 0)) err.push('Enter your monthly take-home income (it cannot be zero).');
    if (!(rent > 0)) err.push('Enter the proposed monthly rent.');
    if (!(days >= 1 && days <= 366)) err.push('Days in the period must be 1 to 366.');
    err = err.filter(function (e, i) { return err.indexOf(e) === i; });
    if (err.length) return { errors: err };
    var extra = num(inp.maintenance) + num(inp.utilities) + num(inp.internet) + num(inp.parking), total = rent + extra;
    var emis = inp.useEmis === false ? 0 : num(inp.emis), ess = inp.useEssentials === false ? 0 : num(inp.essentials), sav = inp.useSavings === false ? 0 : num(inp.savings);
    var sel = emis + ess + sav;
    var remTotal = I - total - sel, remBase = I - rent - sel;
    var maxRent = I - sel - extra;                    // cash-flow ceiling for base rent with the same selections
    var warn = [];
    if (inp.useEmis === false && num(inp.emis) > 0 || inp.useEssentials === false && num(inp.essentials) > 0 || inp.useSavings === false && num(inp.savings) > 0) warn.push({ msg: 'Some commitments are left out of the remaining-income figure because you switched them off.' });
    if (remTotal < -0.005) warn.push({ msg: 'Total housing costs plus your selected commitments exceed income by {amt} per month.', amt: r2(-remTotal) });
    var pc = function (a) { return a / I * 100; };
    return {
      errors: [], warnings: warn, income: r2(I), rent: r2(rent), extra: r2(extra), total: r2(total),
      extraShareOfRent: r2(extra / rent * 100), rentShare: pc(rent), housingShare: pc(total),
      debts: r2(num(inp.emis)), selected: r2(sel), remainingTotal: r2(remTotal), remainingBase: r2(remBase),
      perDayTotal: r2(remTotal / days), perDayBase: r2(remBase / days), days: days,
      maxRent: r2(maxRent), headroom: r2(maxRent - rent), annualRent: r2(rent * 12), annualTotal: r2(total * 12),
      lines: [['Base rent', rent], ['Maintenance', num(inp.maintenance)], ['Electricity and water', num(inp.utilities)], ['Internet and other utilities', num(inp.internet)], ['Parking', num(inp.parking)]].map(function (x) { return { label: x[0], amount: r2(x[1]) }; })
    };
  }

  /* Mode 03: every recurring housing cost converted to a monthly equivalent (quarterly / 3, half-yearly / 6, annual / 12). */
  var EXP_ITEMS = [['rent', 'Base rent'], ['maintenance', 'Maintenance'], ['electricity', 'Electricity'], ['water', 'Water'], ['gas', 'Gas'],
    ['internet', 'Internet'], ['parking', 'Parking'], ['insurance', 'Renter insurance'], ['housekeeping', 'Housekeeping'], ['other', 'Other services']];
  function expenses(inp) {
    inp = inp || {};
    var err = [], months = num(inp.leaseMonths), freqs = inp.freq || {}, amts = inp.amounts || {};
    EXP_ITEMS.forEach(function (it) { if (num(amts[it[0]]) < 0) err.push('Amounts cannot be negative.'); });
    if (num(inp.income) < 0) err.push('Amounts cannot be negative.');
    if (!(num(amts.rent) > 0)) err.push('Enter the base rent.');
    if (!(months >= 1 && months <= 600)) err.push('Lease length must be 1 to 600 months.');
    err = err.filter(function (e, i) { return err.indexOf(e) === i; });
    if (err.length) return { errors: err };
    var items = EXP_ITEMS.map(function (it) {
      var a = num(amts[it[0]]), f = freqs[it[0]] || 'monthly', mo = monthlyEq(a, f);
      return { key: it[0], label: it[1], amount: a, freq: f, monthly: r2(mo), annual: r2(mo * 12), lease: r2(mo * months) };
    });
    var total = items.reduce(function (a, x) { return a + x.monthly; }, 0), rent = items[0].monthly;
    items.forEach(function (x) { x.share = total > 0 ? x.monthly / total * 100 : 0; });
    var utilities = ['electricity', 'water', 'gas', 'internet'].reduce(function (a, k) { return a + items.filter(function (x) { return x.key === k; })[0].monthly; }, 0);
    var inc = num(inp.income) / (inp.period === 'annual' ? 12 : 1);
    return { errors: [], items: items, months: months, monthlyTotal: r2(total), annualRent: r2(rent * 12), annualTotal: r2(total * 12),
      leaseTotal: r2(total * months), leaseRent: r2(rent * months), dailyAvg: r2(total * 12 / 365), extra: r2(total - rent),
      extraShareOfRent: r2((total - rent) / rent * 100), utilities: r2(utilities), incomeShare: inc > 0 ? total / inc * 100 : null, income: r2(inc) };
  }

  /* Mode 04: move-in cash. Refundable deposits, prepaid advance rent and non-refundable expenses are kept apart.
     A { mode, value } amount can be a fixed amount, a number of months of rent, or (brokerage) a % of annual rent. */
  function resolve(spec, rent) {
    spec = spec || {}; var v = num(spec.value);
    if (spec.mode === 'months') return v * rent;
    if (spec.mode === 'pct') return v / 100 * rent * 12;
    return v;
  }
  function moveIn(inp) {
    inp = inp || {};
    var err = [], warn = [], rent = num(inp.rent), months = num(inp.leaseMonths), ded = num(inp.deductionPct);
    var raw = ['rent', 'monthlyCharges', 'agreement', 'application', 'moving', 'furniture', 'utilityDeposit', 'other'];
    if (raw.some(function (k) { return num(inp[k]) < 0; }) || ['deposit', 'advance', 'brokerage'].some(function (k) { return inp[k] && num(inp[k].value) < 0; })) err.push('Amounts cannot be negative.');
    if (!(rent > 0)) err.push('Enter the monthly rent.');
    if (!(months >= 1 && months <= 600)) err.push('Lease length must be 1 to 600 months.');
    if (!(ded >= 0 && ded <= 100)) err.push('Expected deposit deduction must be 0 to 100 %.');
    if (err.length) return { errors: err };
    var deposit = resolve(inp.deposit, rent), advance = resolve(inp.advance, rent), brokerage = resolve(inp.brokerage, rent);
    var utilRefundable = inp.utilityRefundable !== false;
    var lines = [
      { key: 'deposit', label: 'Security deposit', amount: deposit, type: 'refundable' },
      { key: 'utilityDeposit', label: 'Utility connection deposits', amount: num(inp.utilityDeposit), type: utilRefundable ? 'refundable' : 'nonrefundable' },
      { key: 'advance', label: 'Advance rent (adjusted against later rent)', amount: advance, type: 'prepaid' },
      { key: 'brokerage', label: 'Brokerage', amount: brokerage, type: 'nonrefundable' },
      { key: 'agreement', label: 'Agreement and registration', amount: num(inp.agreement), type: 'nonrefundable' },
      { key: 'application', label: 'Application fees', amount: num(inp.application), type: 'nonrefundable' },
      { key: 'moving', label: 'Moving expenses', amount: num(inp.moving), type: 'nonrefundable' },
      { key: 'furniture', label: 'Furniture and setup', amount: num(inp.furniture), type: 'nonrefundable' },
      { key: 'other', label: 'Other expenses', amount: num(inp.other), type: 'nonrefundable' }
    ].map(function (l) { l.amount = r2(l.amount); return l; });
    var sum = function (t) { return lines.filter(function (l) { return l.type === t; }).reduce(function (a, l) { return a + l.amount; }, 0); };
    var cash = lines.reduce(function (a, l) { return a + l.amount; }, 0), ref = sum('refundable'), non = sum('nonrefundable'), pre = sum('prepaid');
    var recurring = rent + num(inp.monthlyCharges);
    if (advance > rent * months + 0.005) warn.push({ msg: 'Advance rent is more than the rent for the whole lease. Check the number of months.' });
    var leaseCash = ref + non + recurring * months;             // advance rent is part of the rent, so it is not added twice
    var deduction = deposit * ded / 100, returned = ref - deduction;
    return { errors: [], warnings: warn, lines: lines, cashAtMoveIn: r2(cash), refundable: r2(ref), nonRefundable: r2(non), prepaid: r2(pre),
      firstMonth: r2(recurring), recurring: r2(recurring), months: months, leaseCash: r2(leaseCash), deduction: r2(deduction), returned: r2(returned),
      netCost: r2(leaseCash - returned), monthsOfRent: r2(cash / rent), tiedUp: r2(ref) };
  }

  /* Mode 05: rent escalation. Escalation n takes effect from month (first + (n-1)*freq + 1), i.e. the rent stays at R0 for `first` months.
     compound: R0(1+g)^n   simple: R0(1+g*n) on the original rent   fixed: R0 + A*n   (n = completed escalations)  */
  function addMonths(d, m) {
    var x = new Date(d.getFullYear(), d.getMonth() + m, 1), last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
    x.setDate(Math.min(d.getDate(), last)); return x;
  }
  function escalate(inp) {
    inp = inp || {};
    var err = [], warn = [], R0 = num(inp.rent), L = num(inp.leaseMonths), freq = num(inp.freq), type = inp.type || 'compound', v = num(inp.value);
    var first = inp.first === '' || inp.first == null ? freq : num(inp.first), step = num(inp.roundTo);
    if (!(R0 > 0)) err.push('Enter the current monthly rent.');
    if (!(L >= 1 && L <= 600)) err.push('Lease length must be 1 to 600 months.');
    if (!(freq >= 1 && freq <= 120)) err.push('Increase frequency must be 1 to 120 months.');
    if (!(first >= 1 && first <= 600)) err.push('First increase must come after 1 to 600 months.');
    if (['compound', 'simple', 'fixed'].indexOf(type) < 0) err.push('Choose how the rent increases.');
    if (v < 0) err.push('The increase cannot be negative.');
    if (type !== 'fixed' && v > 100) err.push('Increase percentage must be 0 to 100 %.');
    if (step < 0) err.push('Rounding step cannot be negative.');
    if (err.length) return { errors: err };
    var rentAt = function (n) {
      var r = type === 'compound' ? R0 * Math.pow(1 + v / 100, n) : type === 'simple' ? R0 * (1 + v / 100 * n) : R0 + v * n;
      return step > 0 ? Math.round(r / step) * step : r2(r);
    };
    var nAt = function (k) { return k > first ? Math.floor((k - first - 1) / freq) + 1 : 0; };
    var monthly = [], k;
    for (k = 1; k <= L; k++) monthly.push(rentAt(nAt(k)));
    var start = inp.start instanceof Date ? inp.start : null;
    var steps = [], cur = null;
    monthly.forEach(function (r, i) {
      var n = nAt(i + 1);
      if (!cur || cur.n !== n) { cur = { n: n, fromMonth: i + 1, months: 0, rent: r, total: 0 }; steps.push(cur); }
      cur.months++; cur.total = r2(cur.total + r);
    });
    steps.forEach(function (s, i) {
      s.toMonth = s.fromMonth + s.months - 1; s.date = start ? addMonths(start, s.fromMonth - 1) : null;
      s.increase = i ? r2(s.rent - steps[i - 1].rent) : 0; s.increasePct = i ? (s.rent / steps[i - 1].rent - 1) * 100 : 0;
    });
    var years = [], cum = 0;
    for (var y = 0; y * 12 < L; y++) {
      var seg = monthly.slice(y * 12, Math.min(L, y * 12 + 12)), paid = seg.reduce(function (a, x) { return a + x; }, 0); cum += paid;
      years.push({ year: y + 1, months: seg.length, startRent: seg[0], endRent: seg[seg.length - 1], paid: r2(paid), cumulative: r2(cum) });
    }
    var total = monthly.reduce(function (a, x) { return a + x; }, 0), final = monthly[L - 1], count = steps.length - 1;
    if (count === 0) warn.push({ msg: 'No increase takes effect within this lease: the first increase comes after month ' + first + ' and the lease is ' + L + ' months.' });
    return { errors: [], warnings: warn, steps: steps, years: years, months: L, startRent: r2(R0), finalRent: r2(final), increases: count,
      totalEscalation: r2(final - R0), totalEscalationPct: (final / R0 - 1) * 100, totalPaid: r2(total), noIncreaseTotal: r2(R0 * L),
      extraPaid: r2(total - R0 * L), avgMonthly: r2(total / L), firstDate: start && count ? steps[1].date : null,
      nextRents: [1, 2, 3].map(function (n) { return r2(rentAt(n)); }) };
  }

  /* Mode 06: roommate split. allocate() shares an amount by weights in whole units of `step` using the largest-remainder method,
     so the shares always add up to the (step-rounded) total exactly. */
  function allocate(total, weights, step) {
    step = step > 0 ? step : 0.01;
    var units = Math.round(total / step + 1e-9), W = weights.reduce(function (a, x) { return a + x; }, 0);
    var raw = weights.map(function (w) { return W > 0 ? units * w / W : 0; });
    var base = raw.map(function (x) { return Math.floor(x + 1e-9); });
    var left = units - base.reduce(function (a, x) { return a + x; }, 0);
    var order = raw.map(function (x, i) { return { i: i, f: x - base[i] }; }).sort(function (a, b) { return b.f - a.f || a.i - b.i; });
    for (var k = 0; k < left; k++) base[order[k % order.length].i]++;
    return base.map(function (u) { return r2(u * step); });
  }
  function split(inp) {
    inp = inp || {};
    var err = [], warn = [], people = inp.people || [], n = people.length, method = inp.method || 'equal', rent = num(inp.rent), step = num(inp.step) || 0.01;
    var costs = { utilities: num(inp.utilities), internet: num(inp.internet), maintenance: num(inp.maintenance), other: num(inp.other) }, parking = num(inp.parking);
    if (rent < 0 || parking < 0 || Object.keys(costs).some(function (k) { return costs[k] < 0; })) err.push('Amounts cannot be negative.');
    if (!(rent > 0)) err.push('Enter the total monthly rent.');
    if (n < 2 || n > 12) err.push('Enter 2 to 12 occupants.');
    if (['equal', 'percent', 'room'].indexOf(method) < 0) err.push('Choose a split method.');
    if (err.length) return { errors: err };
    var eq = people.map(function () { return 1; }), wRent = eq, basis = method === 'equal' ? 'equal' : (inp.sharedBasis === 'rent' ? 'rent' : 'equal');
    if (method === 'percent') {
      var ps = people.map(function (p) { return num(p.pct); }), tot = ps.reduce(function (a, x) { return a + x; }, 0);
      if (ps.some(function (x) { return x < 0; })) err.push('Percentages cannot be negative.');
      if (Math.abs(tot - 100) > 0.005) err.push('The percentages add up to ' + r2(tot) + '%. They must add up to 100%.');
      wRent = ps;
    } else if (method === 'room') {
      if (inp.roomBasis === 'agreed') {
        var av = people.map(function (p) { return num(p.agreed); }), asum = av.reduce(function (a, x) { return a + x; }, 0);
        if (av.some(function (x) { return x < 0; }) || !(asum > 0)) err.push('Enter an agreed room value for each occupant.');
        else if (Math.abs(asum - rent) > 0.005) warn.push({ msg: 'The agreed room values add up to {amt}, not the total rent. They were scaled in proportion so the rent is shared exactly.', amt: r2(asum) });
        wRent = av;
      } else {
        var bp = num(inp.bathPct), cp = num(inp.balconyPct);
        if (bp < 0 || cp < 0) err.push('Room feature premiums cannot be negative.');
        wRent = people.map(function (p) { return num(p.size) * (1 + (p.bath ? bp : 0) / 100 + (p.balcony ? cp : 0) / 100); });
        if (wRent.some(function (x) { return !(x > 0); })) err.push('Enter a room size for each occupant.');
      }
    }
    if (inp.parkingTo !== 'all' && inp.parkingTo != null && !(num(inp.parkingTo) >= 0 && num(inp.parkingTo) < n)) err.push('Choose who pays for parking.');
    if (err.length) return { errors: err };
    var wShared = basis === 'rent' ? wRent : eq;
    var sharedTotal = costs.utilities + costs.internet + costs.maintenance + costs.other;
    var rentS = allocate(rent, wRent, step), sharedS = allocate(sharedTotal, wShared, step);
    var parkTo = inp.parkingTo === 'all' || inp.parkingTo == null ? null : num(inp.parkingTo);
    var parkS = parkTo === null ? allocate(parking, wShared, step) : people.map(function (p, i) { return i === parkTo ? r2(Math.round(parking / step + 1e-9) * step) : 0; });
    var rows = people.map(function (p, i) {
      var t = r2(rentS[i] + sharedS[i] + parkS[i]);
      return { name: p.name || 'Person ' + String.fromCharCode(65 + i), rent: rentS[i], shared: sharedS[i], parking: parkS[i], total: t, annual: r2(t * 12) };
    });
    var groupTotal = r2(rows.reduce(function (a, x) { return a + x.total; }, 0)), actual = rent + sharedTotal + parking;
    rows.forEach(function (x) { x.share = groupTotal > 0 ? x.total / groupTotal * 100 : 0; });
    var diff = r2(actual - groupTotal);
    if (Math.abs(diff) >= 0.005) warn.push({ msg: 'Rounding to the nearest ' + step + ' changes what the group pays by {amt} in total. The group total shown is the rounded figure.', amt: Math.abs(diff) });
    var bedrooms = num(inp.bedrooms);
    return { errors: [], warnings: warn, rows: rows, groupTotal: groupTotal, actualTotal: r2(actual), roundingDiff: diff, rent: r2(rent), sharedTotal: r2(sharedTotal), parking: r2(parking),
      perBedroom: bedrooms > 0 ? r2(rent / bedrooms) : null, bedrooms: bedrooms, method: method, sharedBasis: basis, step: step,
      sharesSum: r2(rows.reduce(function (a, x) { return a + x.share; }, 0)), rentWeightsPct: wRent.map(function (w) { var W = wRent.reduce(function (a, x) { return a + x; }, 0); return W > 0 ? w / W * 100 : 0; }) };
  }

  /* Mode 07: rent vs buy over a chosen horizon. Both paths start with the same cash (down payment + closing costs) and spend the same
     total each month: whoever has the lower monthly outflow invests the difference at the same return, so the two final net worths are
     like for like.  Buyer: sale value after selling costs - loan still owed + own investments.  Renter: investments + deposit returned.
     Monthly steps; appreciation, rent and owner-cost growth apply per year (value_m = price (1+g)^(m/12)). */
  function emiOf(loan, annualPct, years) {
    var n = Math.round(years * 12), r = annualPct / 1200;
    if (!(loan > 0) || !(n > 0)) return 0;
    return r === 0 ? loan / n : loan * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1);
  }
  function rvbRun(c, appr) {
    var N = Math.round(c.horizon * 12), nLoan = Math.round(c.tenure * 12), r = c.loanRate / 1200, i = Math.pow(1 + c.invest / 100, 1 / 12) - 1;
    var bal = c.loan, Pb = 0, Pr = c.cash0 - c.deposit, interest = 0, rentPaid = 0, buyPaid = 0, rows = [], cross = null, m, y, pr0 = Pr;
    for (m = 1; m <= N; m++) {
      y = Math.floor((m - 1) / 12);
      var rent = c.rent * Math.pow(1 + c.rentGrowth / 100, y);
      var own = (c.maintYear / 12) * Math.pow(1 + c.costGrowth / 100, y);
      var emi = 0;
      if (m <= nLoan && bal > 0) {
        var intr = bal * r; emi = Math.min(c.emi, bal + intr); bal = bal + intr - emi; interest += intr;
        if (bal < 0.005) bal = 0;
      }
      var buyOut = emi + own, D = buyOut - rent;
      Pr *= 1 + i; Pb *= 1 + i;
      if (D > 0) Pr += D; else Pb += -D;
      rentPaid += rent; buyPaid += buyOut;
      var value = c.price * Math.pow(1 + appr / 100, m / 12);
      var nwB = value * (1 - c.sellPct / 100) - bal + Pb, nwR = Pr + c.deposit;
      if (cross === null && nwB >= nwR) cross = m;
      if (m % 12 === 0 || m === N) rows.push({ year: Math.ceil(m / 12), month: m, rent: r2(rent), buyMonthly: r2(buyOut), rentPaid: r2(rentPaid), buyPaid: r2(buyPaid), value: r2(value), loanBalance: r2(bal), buyerNet: r2(nwB), renterNet: r2(nwR) });
    }
    var last = rows[rows.length - 1];
    return { rows: rows, buyerNet: last.buyerNet, renterNet: last.renterNet, interest: interest, rentPaid: rentPaid, buyPaid: buyPaid, balance: bal, cross: cross,
      value: last.value, buyerInvest: Pb, renterInvest: Pr, renterStart: pr0 };
  }
  function rentVsBuy(inp) {
    inp = inp || {};
    var err = [], warn = [];
    var c = { price: num(inp.price), downPct: num(inp.downPct), loanRate: num(inp.loanRate), tenure: num(inp.tenure), closingPct: num(inp.closingPct),
      maintPct: num(inp.maintPct), propTax: num(inp.propTax), costGrowth: num(inp.costGrowth), appr: num(inp.appreciation), sellPct: num(inp.sellPct),
      rent: num(inp.rent), rentGrowth: num(inp.rentGrowth), depositMonths: num(inp.depositMonths), invest: num(inp.invest), horizon: num(inp.horizon) };
    ['price', 'downPct', 'loanRate', 'closingPct', 'maintPct', 'propTax', 'sellPct', 'rent', 'depositMonths'].forEach(function (k) { if (c[k] < 0) err.push('Amounts and percentages cannot be negative (growth and return rates can be).'); });
    err = err.filter(function (e, k) { return err.indexOf(e) === k; });
    if (!(c.price > 0)) err.push('Enter the property price.');
    if (!(c.rent > 0)) err.push('Enter the monthly rent for a similar home.');
    if (c.downPct > 100) err.push('Down payment must be 0 to 100 % of the price.');
    if (c.loanRate > 40) err.push('Loan interest rate must be 0 to 40 %.');
    if (!(c.tenure >= 1 && c.tenure <= 40)) err.push('Loan tenure must be 1 to 40 years.');
    if (!(c.horizon >= 1 && c.horizon <= 40)) err.push('Comparison period must be 1 to 40 years.');
    ['appr', 'rentGrowth', 'costGrowth', 'invest'].forEach(function (k) { if (c[k] < -50 || c[k] > 50) err.push('Growth and return rates must be between -50 % and 50 %.'); });
    err = err.filter(function (e, k) { return err.indexOf(e) === k; });
    if (err.length) return { errors: err };
    c.down = c.price * c.downPct / 100; c.loan = c.price - c.down; c.closing = c.price * c.closingPct / 100;
    c.cash0 = c.down + c.closing; c.deposit = c.rent * c.depositMonths; c.maintYear = c.price * c.maintPct / 100 + c.propTax;
    c.emi = emiOf(c.loan, c.loanRate, c.tenure);
    if (c.cash0 < c.deposit) warn.push({ msg: 'The renter\'s deposit is larger than the cash the purchase needs. The renter\'s starting investment is shown as negative, as if the gap were borrowed at the same return.' });
    if (c.horizon < c.tenure && c.loan > 0) warn.push({ msg: 'The loan is not fully repaid at the end of the period. The balance still owed is subtracted from the sale proceeds.' });
    var base = rvbRun(c, c.appr), diff = base.buyerNet - base.renterNet;
    /* appreciation at which both paths end level: bisection on the yearly appreciation rate. */
    var lo = -20, hi = 40, f = function (a) { var x = rvbRun(c, a); return x.buyerNet - x.renterNet; }, be = null;
    if (f(lo) < 0 && f(hi) > 0) { for (var k = 0; k < 60; k++) { var mid = (lo + hi) / 2; if (f(mid) < 0) lo = mid; else hi = mid; } be = (lo + hi) / 2; }
    var first12 = c.emi + c.maintYear / 12;
    return { errors: [], warnings: warn, inputs: c, loan: r2(c.loan), down: r2(c.down), closing: r2(c.closing), cashUpfront: r2(c.cash0), deposit: r2(c.deposit), emi: r2(c.emi),
      ownerMonthly: r2(c.maintYear / 12), buyMonthlyFirst: r2(first12), rentMonthlyFirst: r2(c.rent), years: base.rows,
      buyerNet: r2(base.buyerNet), renterNet: r2(base.renterNet), difference: r2(diff), better: Math.abs(diff) < 0.5 ? 'level' : (diff > 0 ? 'buy' : 'rent'),
      breakEvenMonth: base.cross, breakEvenAppreciation: be, interestPaid: r2(base.interest), rentPaid: r2(base.rentPaid), buyPaid: r2(base.buyPaid),
      saleValue: r2(base.value), saleProceeds: r2(base.value * (1 - c.sellPct / 100)), loanBalance: r2(base.balance), buyerInvest: r2(base.buyerInvest), renterInvest: r2(base.renterInvest),
      priceToAnnualRent: c.price / (c.rent * 12), grossYield: c.rent * 12 / c.price * 100 };
  }

  /* Rent-to-income page: descriptive ratios of rent (and total housing cost) to income, plus the income a rent needs at chosen shares.
     Ratios are shown against take-home and gross income; nothing is labelled affordable or unaffordable. */
  function rentToIncome(inp) {
    inp = inp || {};
    var err = [], per = inp.period === 'annual' ? 12 : 1;
    var rent = num(inp.rent), other = num(inp.otherHousing), debts = num(inp.debts), target = inp.target == null || inp.target === '' ? 30 : num(inp.target);
    var takeHome = (num(inp.takeHome) + num(inp.otherIncome)) / per, gross = num(inp.gross) / per;
    ['rent', 'otherHousing', 'debts', 'takeHome', 'otherIncome', 'gross'].forEach(function (k) { if (num(inp[k]) < 0) err.push('Amounts cannot be negative.'); });
    err = err.filter(function (e, i) { return err.indexOf(e) === i; });
    if (!(rent > 0)) err.push('Enter the monthly rent.');
    if (!(takeHome > 0) && !(gross > 0)) err.push('Enter your monthly income (take-home or gross).');
    if (!(target > 0 && target <= 100)) err.push('Target share of income must be above 0 and up to 100 %.');
    if (err.length) return { errors: err };
    var warn = [];
    if (gross > 0 && takeHome > 0 && takeHome > gross + 0.005) warn.push({ msg: 'Take-home income is higher than gross income. Take-home is the amount after tax and deductions, so please check both entries.' });
    var housing = rent + other, pc = function (a, b) { return b > 0 ? a / b * 100 : null; };
    var shares = [20, 25, 30, 35, 40, 50];
    var need = shares.map(function (p) { return { pct: p, income: r2(rent / (p / 100)), housingIncome: r2(housing / (p / 100)) }; });
    var inc = takeHome > 0 ? takeHome : gross, base = takeHome > 0 ? 'take-home' : 'gross';
    var maxAtTarget = inc * target / 100;
    return { errors: [], warnings: warn, rent: r2(rent), otherHousing: r2(other), housing: r2(housing), takeHome: r2(takeHome), gross: r2(gross), incomeBase: base, debts: r2(debts),
      rentToTakeHome: pc(rent, takeHome), rentToGross: pc(rent, gross), housingToTakeHome: pc(housing, takeHome), housingToGross: pc(housing, gross),
      obligationRatio: takeHome > 0 ? (debts + housing) / takeHome * 100 : null, debtRatio: pc(debts, takeHome), remainingAfterHousing: takeHome > 0 ? r2(takeHome - housing - debts) : null,
      annualRent: r2(rent * 12), annualIncomeTake: r2(takeHome * 12), annualIncomeGross: r2(gross * 12),
      target: target, maxRentAtTarget: r2(maxAtTarget), targetBase: base, gapToTarget: r2(rent - maxAtTarget), incomeNeededAtTarget: r2(rent / (target / 100)),
      need: need, incomeNeededMonthlyForRent30: r2(rent / 0.3) };
  }

  var api = { rentToIncome: rentToIncome, rentVsBuy: rentVsBuy, emi: emiOf, split: split, allocate: allocate, escalate: escalate, moveIn: moveIn, expenses: expenses, EXP_ITEMS: EXP_ITEMS, compute: compute, ladder: ladder, check: check, monthlyEq: monthlyEq, version: '1.5', DEBT_FIELDS: DEBT_FIELDS, BUDGET_FIELDS: BUDGET_FIELDS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.ElecRent = api;
})(typeof self !== 'undefined' ? self : this);
