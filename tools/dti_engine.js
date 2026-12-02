/* Elecmetric Debt-to-Income Calculator: shared Financial Obligation Engine, Mode 01 (Universal DTI).
   Money is held exactly. Every amount is converted to whole cents, and every payment frequency is normalised to a monthly value in
   "twelfths of a cent" (u): monthly u = cents x k, where k = 52, 26, 24, 12, 4, 2 or 1 for weekly, every 2 weeks, twice a month, monthly,
   quarterly, half-yearly and annual. Monthly cents = u / 12 and annual cents = u (exactly), so nothing is rounded until it is displayed.
   Ratios are computed as exact BigInt fractions and returned in hundredths of a percent (h: 3636 = 36.36 %), rounded half up.
   Conventional DTI uses GROSS (before-tax) income. After-tax amounts are listed but kept out of the gross ratio (see compute()).
   Credit cards: the obligation is the monthly PAYMENT, never the outstanding balance (that belongs to the credit utilisation ratio).
   Later modes (front/back detail, FOIR, disposable income, debt reduction, debt capacity) are meant to call compute() and normalise() from this file. */
(function (root) {
  'use strict';
  var MAXAMT = 100000000000n * 100n;
  var FREQ = [
    { id: 'weekly', label: 'Weekly', k: 52n, how: 'amount × 52 ÷ 12' },
    { id: 'biweekly', label: 'Every 2 weeks', k: 26n, how: 'amount × 26 ÷ 12' },
    { id: 'semimonthly', label: 'Twice a month', k: 24n, how: 'amount × 2' },
    { id: 'monthly', label: 'Monthly', k: 12n, how: 'amount' },
    { id: 'quarterly', label: 'Quarterly', k: 4n, how: 'amount ÷ 3' },
    { id: 'halfyearly', label: 'Half-yearly', k: 2n, how: 'amount ÷ 6' },
    { id: 'annual', label: 'Annually', k: 1n, how: 'amount ÷ 12' }
  ];
  var FMAP = {}; FREQ.forEach(function (f) { FMAP[f.id] = f; });

  function blank(s) { return s === undefined || s === null || String(s).trim() === ''; }
  function divRound(n, d) { return (n * 2n + d) / (d * 2n); } // n >= 0, d > 0, half up
  function divRoundS(n, d) { return n < 0n ? -divRound(-n, d) : divRound(n, d); } // signed, half away from zero

  /* "1,00,000.50" -> cents. Blank is allowed (the row is simply not used). A minus sign is a validation error, not a silent zero. */
  function parseAmount(s, what) {
    if (blank(s)) return { ok: true, blank: true, c: 0n };
    var t = String(s).trim().replace(/^[₹$€£]\s*/, '').replace(/[,\s_]/g, '');
    if (/^-/.test(t)) return { ok: false, error: what + ' cannot be negative. Enter the amount as a positive number.' };
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: what + ' must be a number with at most two decimals, for example 100000 or 1,00,000.50.' };
    var p = t.split('.'), c = BigInt(p[0]) * 100n + BigInt(((p[1] || '') + '00').slice(0, 2));
    if (c > MAXAMT) return { ok: false, error: what + ' is above the limit of 100,000,000,000.' };
    return { ok: true, blank: false, c: c };
  }
  /* A benchmark percentage such as 36 or 28.5 -> hundredths of a percent (3600, 2850). 0 to 100, at most two decimals. */
  function parsePct(s, what) {
    if (blank(s)) return { ok: false, empty: true, error: what + ' is empty.' };
    var t = String(s).trim().replace(/%$/, '').replace(/\s/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: what + ' must be a number from 0 to 100 with at most two decimals, for example 36 or 28.5.' };
    var p = t.split('.'), h = BigInt(p[0]) * 100n + BigInt(((p[1] || '') + '00').slice(0, 2));
    if (h > 10000n) return { ok: false, error: what + ' must be from 0 to 100.' };
    return { ok: true, h: h };
  }
  function normalise(cents, freq) { var f = FMAP[freq] || FMAP.monthly; return cents * f.k; } // -> u (twelfths of a cent per month)
  function fmtPct(h) { var neg = h < 0n, a = neg ? -h : h; return (neg ? '-' : '') + (a / 100n).toString() + '.' + (a % 100n).toString().padStart(2, '0'); }
  function ratioH(num, den) { return den > 0n ? divRound(num * 10000n, den) : null; }
  function uToMonthC(u) { return divRoundS(u, 12n); }

  var BENCH = {
    none: { id: 'none', label: 'No benchmark', front: null, back: null },
    conv: { id: 'conv', label: 'US conventional mortgage reference (28 % / 36 %)', front: 2800n, back: 3600n },
    fha: { id: 'fha', label: 'US FHA reference (31 % / 43 %)', front: 3100n, back: 4300n },
    va: { id: 'va', label: 'US VA reference (41 % / 41 %)', front: 4100n, back: 4100n },
    custom: { id: 'custom', label: 'Custom limits', front: null, back: null }
  };

  /* compute(inp)
     inp = { incomes: [{id,label,amount,freq,basis:'gross'|'net',kind:'recurring'|'irregular',include:bool}],
             debts:   [{id,label,group:'housing'|'other',amount,freq,include:bool}],
             irregular: 'include'|'exclude', bench: 'none'|'conv'|'fha'|'va'|'custom', benchFront: '28', benchBack: '36' }
     Returns { ok:true, ... } or { ok:false, errors:[{id,msg}], cannot:'reason' } */
  function compute(inp) {
    var errors = [], warnings = [], lines = [], irregular = inp.irregular === 'exclude' ? 'exclude' : 'include';
    function line(kind, r) {
      var label = (r.label && String(r.label).trim()) || r.id, a = parseAmount(r.amount, label), fr = FMAP[r.freq] ? r.freq : 'monthly', inc = r.include !== false;
      if (!a.ok) { errors.push({ id: r.id, msg: a.error }); return null; }
      var L = { id: r.id, kind: kind, label: label, group: kind === 'debt' ? (r.group === 'housing' ? 'housing' : 'other') : null, freq: fr, cents: a.c, entered: !a.blank && a.c > 0n,
        u: normalise(a.c, fr), basis: kind === 'income' ? (r.basis === 'net' ? 'net' : 'gross') : null, irr: kind === 'income' && r.kind === 'irregular', include: inc, counted: false, why: '' };
      if (!L.entered) { L.why = 'empty'; return L; }
      if (!inc) { L.why = 'not counted (unchecked)'; return L; }
      if (kind === 'income') {
        if (L.basis === 'net') { L.why = 'after-tax amount: not in the gross ratio'; return L; }
        if (L.irr && irregular === 'exclude') { L.why = 'irregular income excluded by your setting'; return L; }
      }
      L.counted = true; return L;
    }
    (inp.incomes || []).forEach(function (r) { var L = line('income', r); if (L) lines.push(L); });
    (inp.debts || []).forEach(function (r) { var L = line('debt', r); if (L) lines.push(L); });

    var bench = BENCH[inp.bench] ? inp.bench : 'none', bF = BENCH[bench].front, bB = BENCH[bench].back;
    if (bench === 'custom') {
      if (!blank(inp.benchFront)) { var pf = parsePct(inp.benchFront, 'The front-end limit'); if (pf.ok) bF = pf.h; else errors.push({ id: 'benchFront', msg: pf.error }); }
      if (!blank(inp.benchBack)) { var pb = parsePct(inp.benchBack, 'The back-end limit'); if (pb.ok) bB = pb.h; else errors.push({ id: 'benchBack', msg: pb.error }); }
    }
    if (errors.length) return { ok: false, errors: errors };

    var incL = lines.filter(function (l) { return l.kind === 'income'; }), debL = lines.filter(function (l) { return l.kind === 'debt'; }), S = 0n;
    function sumU(a, f) { S = 0n; a.forEach(function (l) { if (!f || f(l)) S += l.u; }); return S; }
    var incU = sumU(incL, function (l) { return l.counted; }), irrU = sumU(incL, function (l) { return l.counted && l.irr; }), recU = incU - irrU,
      netU = sumU(incL, function (l) { return l.entered && l.basis === 'net' && l.include; }),
      houseU = sumU(debL, function (l) { return l.counted && l.group === 'housing'; }), otherU = sumU(debL, function (l) { return l.counted && l.group === 'other'; }),
      debtU = houseU + otherU, allDebtU = sumU(debL, function (l) { return l.entered; });

    function get(id) { var r = null; lines.forEach(function (l) { if (l.id === id && l.counted) r = l; }); return r; }
    if (get('rent') && get('mortgage')) warnings.push('Rent and a mortgage payment are both counted. Keep both only if you really pay both (for example a rented home and a separate owned property). Otherwise uncheck one so housing is not counted twice.');
    if (get('rent') && !get('mortgage') && (get('ptax') || get('hins') || get('hoa'))) warnings.push('Rent is counted together with property tax, home insurance or HOA charges. Check these belong to a home you pay for, not to the rented home, so housing is not counted twice.');
    if (netU > 0n) warnings.push('Income entered as after-tax is shown in the table but is not in the gross ratio. Conventional DTI divides by before-tax income, so enter the before-tax amount to include it.');
    if (irrU > 0n && recU > 0n && incU > 0n) warnings.push('Irregular income makes up ' + fmtPct(ratioH(irrU, incU)) + ' % of the gross income used. Lenders often look only at income with a history, so the ratio without it is shown below.');

    var res = { ok: true, lines: lines, warnings: warnings, irregularSetting: irregular, bench: bench, benchFrontH: bF, benchBackH: bB,
      incU: incU, irrU: irrU, recU: recU, netU: netU, houseU: houseU, otherU: otherU, debtU: debtU, allDebtU: allDebtU,
      incMonthC: uToMonthC(incU), incAnnualC: incU, houseMonthC: uToMonthC(houseU), otherMonthC: uToMonthC(otherU), debtMonthC: uToMonthC(debtU), debtAnnualC: debtU,
      leftMonthC: divRoundS(incU - debtU, 12n), leftAnnualC: incU - debtU };
    if (incU === 0n) {
      var anyInc = incL.some(function (l) { return l.entered; });
      res.cannot = !anyInc ? 'Enter at least one before-tax income amount. A ratio cannot be calculated with no income.'
        : 'None of the income you entered can be used for a gross ratio (it is unchecked, after-tax or irregular income that you chose to exclude). Include at least one before-tax income.';
      return res;
    }
    res.backH = ratioH(debtU, incU); res.frontH = ratioH(houseU, incU); res.otherH = ratioH(otherU, incU);
    res.allH = allDebtU !== debtU ? ratioH(allDebtU, incU) : null;
    res.backNoIrrH = irrU > 0n && recU > 0n ? ratioH(debtU, recU) : null;
    /* composition: which part of the qualifying obligations is housing. housing >= 60 % of obligations -> 'housing', <= 40 % -> 'other', else 'balanced' (exact integer test) */
    res.houseShareH = debtU > 0n ? ratioH(houseU, debtU) : null; res.otherShareH = debtU > 0n ? ratioH(otherU, debtU) : null;
    res.driver = debtU === 0n ? null : houseU * 100n >= debtU * 60n ? 'housing' : houseU * 100n <= debtU * 40n ? 'other' : 'balanced';
    res.annualH = res.backH; // both periods are normalised first, so the monthly and annual ratios are identical
    if (debtU > incU) warnings.push('The counted obligations are larger than the gross income, so the ratio is above 100 %. Check the amounts and their frequencies.');
    if (debtU === 0n) warnings.push('No obligations are counted, so the ratio is 0 %.');
    function cmp(limH, partU) {
      if (limH === null || limH === undefined) return null;
      var num = incU * limH - partU * 10000n; // > 0 means room under the limit; exact, in units of u x 10000
      return { limH: limH, within: num >= 0n, headroomMonthC: divRoundS(num, 120000n), headroomAnnualC: divRoundS(num, 10000n), overH: ratioH(partU, incU) - limH };
    }
    res.cmpBack = cmp(bB, debtU); res.cmpFront = cmp(bF, houseU);
    res.lineShare = {}; lines.forEach(function (l) { if (l.counted) res.lineShare[l.id] = ratioH(l.u, incU); });
    return res;
  }

  /* Independent check: recompute with plain floating-point numbers from the entered text. Used for the on-page "Checks" list and the test file. */
  function verify(inp, r) {
    var out = [], f = function (id) { return Number(FMAP[id].k) / 12; }, inc = 0, hs = 0, ot = 0;
    r.lines.forEach(function (l) { if (!l.counted) return; var m = Number(l.cents) / 100 * f(l.freq); if (l.kind === 'income') inc += m; else if (l.group === 'housing') hs += m; else ot += m; });
    out.push({ ok: Math.abs(inc - Number(r.incU) / 1200) < 0.005, text: 'Gross monthly income agrees with an independent floating-point calculation.' });
    out.push({ ok: Math.abs((hs + ot) - Number(r.debtU) / 1200) < 0.005, text: 'Monthly obligations agree with an independent floating-point calculation.' });
    out.push({ ok: r.houseU + r.otherU === r.debtU, text: 'Housing obligations + other obligations = total qualifying obligations, exactly.' });
    out.push({ ok: r.incAnnualC === r.incU && r.debtAnnualC === r.debtU, text: 'Annual amounts are exactly 12 times the monthly amounts, so the monthly and annual ratios are identical.' });
    if (r.backH !== null && r.backH !== undefined) {
      out.push({ ok: Math.abs(Number(r.backH) / 100 - (inc ? (hs + ot) / inc * 100 : 0)) < 0.006, text: 'The back-end ratio agrees with debt ÷ income recalculated independently.' });
      out.push({ ok: r.frontH <= r.backH, text: 'Front-end DTI is not larger than back-end DTI.' });
    }
    return out;
  }


  /* ===== Mode 03: India FOIR (fixed obligations to income ratio) =====
     FOIR = fixed monthly obligations / eligible monthly income x 100. What counts as eligible income and as a fixed obligation is a LENDER decision,
     so the income basis (net or gross salary), a recognition percentage per income row, an optional "ignore loans ending soon" rule and the FOIR limit are all
     inputs. No limit is built in. Income is scaled by its recognition percentage (hundredths of a percent), so counted income W = u x pctH and obligations
     W = u x 10000, both exact BigInt integers. The EMI and loan-eligibility maths uses exact fractions: the loan for a given EMI is rounded DOWN to the cent
     (an estimate must not overstate eligibility) and the EMI for a given loan is rounded half up to the cent. */
  function parseWhole(s, what, max) {
    if (blank(s)) return { ok: true, blank: true };
    var t = String(s).trim().replace(/,/g, '');
    if (!/^\d+$/.test(t)) return { ok: false, error: what + ' must be a whole number.' };
    var n = BigInt(t); if (n > BigInt(max)) return { ok: false, error: what + ' must be ' + max + ' or less.' };
    return { ok: true, blank: false, n: n };
  }
  function emiFromLoan(Pc, Rh, n) { // Rh = annual rate in hundredths of a percent, n = months; returns cents, half up
    var N = BigInt(n); if (Rh === 0n) return divRound(Pc, N);
    var B = 120000n, A = B + Rh, An = A ** N, Bn = B ** N;
    return divRound(Pc * Rh * An, B * (An - Bn));
  }
  function loanFromEmi(Ec, Rh, n) { // returns cents, rounded down
    var N = BigInt(n); if (Rh === 0n) return Ec * N;
    var B = 120000n, A = B + Rh, An = A ** N, Bn = B ** N;
    return (Ec * B * (An - Bn)) / (Rh * An);
  }
  var DEN = 1200000000n; // (W x 10000) -> cents: 12 x 10^4 x 10^4. Plain W -> monthly cents is W / 120000, W -> annual cents is W / 10000.

  /* computeFoir(inp)
     inp = { basis:'net'|'gross', ignoreMonths:'0'|'3'|'6'|'12', limit:'50',
             incomes:[{id,label,role:'net'|'gross'|'other',amount,freq,pct,include}],
             debts:[{id,label,amount,freq,months,include}],
             emiMode:'known'|'calc', emi:'', loan:'', rate:'', tenure:'', unit:'years'|'months' } */
  function computeFoir(inp) {
    var errors = [], warnings = [], lines = [], basis = inp.basis === 'gross' ? 'gross' : 'net', ign = { '3': 3, '6': 6, '12': 12 }[inp.ignoreMonths] || 0;
    (inp.incomes || []).forEach(function (r) {
      var label = r.label || r.id, a = parseAmount(r.amount, label), p = blank(r.pct) ? { ok: true, h: 10000n } : parsePct(r.pct, 'The recognised share for ' + label);
      if (!a.ok) { errors.push({ id: r.id, msg: a.error }); return; }
      if (!p.ok) { errors.push({ id: r.id + '-pct', msg: p.error }); return; }
      var L = { id: r.id, kind: 'income', label: label, role: r.role, freq: FMAP[r.freq] ? r.freq : 'monthly', cents: a.c, entered: !a.blank && a.c > 0n, include: r.include !== false, pctH: p.h, counted: false, why: '' };
      L.u = normalise(a.c, L.freq);
      if (!L.entered) L.why = 'empty'; else if (!L.include) L.why = 'not counted (unchecked)';
      else if (L.role === 'net' && basis === 'gross') L.why = 'net salary is not used on the gross basis';
      else if (L.role === 'gross' && basis === 'net') L.why = 'gross salary is not used on the net basis';
      else if (L.pctH === 0n) L.why = 'recognised at 0 %'; else L.counted = true;
      lines.push(L);
    });
    (inp.debts || []).forEach(function (r) {
      var label = r.label || r.id, a = parseAmount(r.amount, label), m = parseWhole(r.months, 'Months remaining for ' + label, 1200);
      if (!a.ok) { errors.push({ id: r.id, msg: a.error }); return; }
      if (!m.ok) { errors.push({ id: r.id + '-mo', msg: m.error }); return; }
      var L = { id: r.id, kind: 'debt', label: label, freq: FMAP[r.freq] ? r.freq : 'monthly', cents: a.c, entered: !a.blank && a.c > 0n, include: r.include !== false, months: m.blank ? null : m.n, counted: false, why: '' };
      L.u = normalise(a.c, L.freq);
      if (!L.entered) L.why = 'empty'; else if (!L.include) L.why = 'not counted (unchecked)';
      else if (ign > 0 && L.months !== null && L.months <= BigInt(ign)) L.why = 'ignored: ' + L.months + ' month' + (L.months === 1n ? '' : 's') + ' left, your rule ignores ' + ign + ' or fewer';
      else L.counted = true;
      lines.push(L);
    });
    var limH = null; if (!blank(inp.limit)) { var pl = parsePct(inp.limit, 'The lender FOIR limit'); if (pl.ok) limH = pl.h; else errors.push({ id: 'limit', msg: pl.error }); }
    var emiC = null, rateH = null, months = null, loanC = null, emiNote = '';
    if (!blank(inp.rate)) { var pr = parsePct(inp.rate, 'The interest rate'); if (pr.ok) rateH = pr.h; else errors.push({ id: 'rate', msg: pr.error }); }
    if (!blank(inp.tenure)) { var pt = parseWhole(inp.tenure, 'The tenure', 1200); if (!pt.ok) errors.push({ id: 'tenure', msg: pt.error }); else { months = inp.unit === 'months' ? pt.n : pt.n * 12n; if (months < 1n || months > 600n) { errors.push({ id: 'tenure', msg: 'The tenure must be from 1 to 600 months (50 years).' }); months = null; } } }
    if (!blank(inp.loan)) { var pn = parseAmount(inp.loan, 'The loan amount'); if (pn.ok) loanC = pn.c; else errors.push({ id: 'loan', msg: pn.error }); }
    if (inp.emiMode === 'known') { if (!blank(inp.emi)) { var pe = parseAmount(inp.emi, 'The proposed EMI'); if (pe.ok) emiC = pe.c; else errors.push({ id: 'emi', msg: pe.error }); } }
    if (errors.length) return { ok: false, errors: errors };
    if (inp.emiMode !== 'known') {
      if (loanC !== null && loanC > 0n && rateH !== null && months !== null) { emiC = emiFromLoan(loanC, rateH, Number(months)); emiNote = 'EMI calculated from the loan amount, rate and tenure, rounded to the nearest paisa.'; }
      else emiNote = 'Enter the loan amount, interest rate and tenure to calculate the proposed EMI.';
    }
    var incL = lines.filter(function (l) { return l.kind === 'income'; }), debL = lines.filter(function (l) { return l.kind === 'debt'; }), W;
    function sumW(a, f) { W = 0n; a.forEach(function (l) { if (f(l)) W += l.kind === 'income' ? l.u * l.pctH : l.u * 10000n; }); return W; }
    var incW = sumW(incL, function (l) { return l.counted; }), debtW = sumW(debL, function (l) { return l.counted; }), allDebtW = sumW(debL, function (l) { return l.entered; });
    var res = { ok: true, lines: lines, warnings: warnings, basis: basis, ignoreMonths: ign, incW: incW, debtW: debtW, allDebtW: allDebtW, limH: limH, rateH: rateH, months: months, loanC: loanC, emiC: emiC, emiNote: emiNote,
      incMonthC: divRoundS(incW, 120000n), debtMonthC: divRoundS(debtW, 120000n), incAnnualC: divRoundS(incW, 10000n), debtAnnualC: divRoundS(debtW, 10000n) };
    var bothSal = incL.some(function (l) { return l.role === 'net' && l.entered && l.include; }) && incL.some(function (l) { return l.role === 'gross' && l.entered && l.include; });
    if (bothSal) warnings.push('Both net and gross salary are entered. Only the one that matches the selected income basis (' + basis + ') is counted.');
    if (incW === 0n) { res.cannot = incL.some(function (l) { return l.entered; }) ? 'None of the income entered counts on the selected basis. Check the income basis, the Count boxes and the recognised shares.' : 'Enter at least one monthly income amount. A ratio cannot be calculated with no income.'; return res; }
    res.existingH = ratioH(debtW, incW);
    if (debtW === 0n) warnings.push('No existing obligations are counted, so the existing FOIR is 0 %.');
    var altRole = basis === 'net' ? 'gross' : 'net', altSal = incL.filter(function (l) { return l.role === altRole && l.entered && l.include && l.pctH > 0n; }), nowSal = incL.filter(function (l) { return l.role === basis && l.counted; });
    if (altSal.length && nowSal.length) { var altW = incW; nowSal.forEach(function (l) { altW -= l.u * l.pctH; }); altSal.forEach(function (l) { altW += l.u * l.pctH; }); if (altW > 0n) { res.altBasis = altRole; res.altH = ratioH(debtW, altW); } }
    if (emiC !== null) { res.emiW = emiC * 12n * 10000n; res.newH = ratioH(debtW + res.emiW, incW); }
    if (res.existingH > 10000n) warnings.push('The existing obligations are larger than the counted income, so the ratio is above 100 %. Check the amounts and their frequencies.');
    if (limH !== null) {
      var N = incW * limH - debtW * 10000n;
      res.capacityC = divRoundS(incW * limH, DEN); res.remainingC = divRoundS(N, DEN); res.remainingFloorC = N > 0n ? N / DEN : 0n;
      res.existingWithin = N >= 0n; res.existingOverH = res.existingH - limH;
      if (emiC !== null) { var N2 = N - res.emiW * 10000n; res.newWithin = N2 >= 0n; res.newOverH = res.newH - limH; res.emiGapC = divRoundS(N2, DEN); }
      if (rateH !== null && months !== null) { res.eligC = res.remainingFloorC > 0n ? loanFromEmi(res.remainingFloorC, rateH, Number(months)) : 0n; }
    }
    return res;
  }
  function verifyFoir(inp, r) {
    var out = [], f = function (id) { return Number(FMAP[id].k) / 12; }, inc = 0, debt = 0;
    r.lines.forEach(function (l) { if (!l.counted) return; var m = Number(l.cents) / 100 * f(l.freq); if (l.kind === 'income') inc += m * Number(l.pctH) / 10000; else debt += m; });
    out.push({ ok: Math.abs(inc - Number(r.incMonthC) / 100) < 0.01, text: 'Eligible monthly income agrees with an independent floating-point calculation.' });
    out.push({ ok: Math.abs(debt - Number(r.debtMonthC) / 100) < 0.01, text: 'Monthly obligations agree with an independent floating-point calculation.' });
    if (r.existingH !== undefined) out.push({ ok: Math.abs(Number(r.existingH) / 100 - (inc ? debt / inc * 100 : 0)) < 0.006, text: 'Existing FOIR agrees with obligations ÷ eligible income recalculated independently.' });
    if (r.newH !== undefined && r.newH !== null) out.push({ ok: r.newH >= r.existingH, text: 'FOIR after the proposed EMI is not lower than the existing FOIR.' });
    if (r.capacityC !== undefined) out.push({ ok: r.capacityC - r.remainingC === r.debtMonthC || Math.abs(Number(r.capacityC - r.remainingC - r.debtMonthC)) <= 1, text: 'Repayment capacity − remaining capacity = existing obligations (to the cent).' });
    if (r.eligC !== undefined && r.eligC !== null && r.rateH !== null && r.months !== null && r.eligC > 0n) out.push({ ok: emiFromLoan(r.eligC, r.rateH, Number(r.months)) <= r.remainingFloorC + 1n, text: 'The EMI on the estimated eligible loan does not exceed the remaining EMI capacity.' });
    return out;
  }


  /* ===== Mode 04: Personal Debt Burden & Disposable Income =====
     Personal cash-flow view on NET (take-home) income: Disposable income = net income - debt payments - essential living expenses, then savings come out of it.
     This is deliberately separate from the lender-style DTI (gross income, debt only). Living costs are never added to the lender ratio. An optional gross income
     lets the page show the lender-style ratio (debt payments + rent) / gross income beside the personal burden, so the two are never confused. */
  function ratioS(n, d) { return d > 0n ? divRoundS(n * 10000n, d) : null; } // signed, hundredths of a percent
  function computePersonal(inp) {
    var errors = [], warnings = [], lines = [];
    function mk(group, r) {
      var label = r.label || r.id, a = parseAmount(r.amount, label);
      if (!a.ok) { errors.push({ id: r.id, msg: a.error }); return; }
      var L = { id: r.id, group: group, label: label, freq: FMAP[r.freq] ? r.freq : 'monthly', cents: a.c, entered: !a.blank && a.c > 0n, include: r.include !== false, counted: false, why: '' };
      L.u = normalise(a.c, L.freq);
      if (!L.entered) L.why = 'empty'; else if (!L.include) L.why = 'not counted (unchecked)'; else L.counted = true;
      lines.push(L);
    }
    (inp.incomes || []).forEach(function (r) { mk('income', r); }); (inp.debts || []).forEach(function (r) { mk('debt', r); });
    (inp.expenses || []).forEach(function (r) { mk('expense', r); }); (inp.savings || []).forEach(function (r) { mk('saving', r); });
    var grossU = null, g = inp.gross;
    if (g) { var ga = parseAmount(g.amount, 'Gross monthly income'); if (!ga.ok) errors.push({ id: g.id || 'gross', msg: ga.error }); else if (!ga.blank && ga.c > 0n && g.include !== false) grossU = normalise(ga.c, FMAP[g.freq] ? g.freq : 'monthly'); }
    if (errors.length) return { ok: false, errors: errors };
    function sum(gr) { var t = 0n; lines.forEach(function (l) { if (l.counted && l.group === gr) t += l.u; }); return t; }
    var netU = sum('income'), debtU = sum('debt'), expU = sum('expense'), savU = sum('saving');
    var rentU = 0n; lines.forEach(function (l) { if (l.counted && l.id === 'rent') rentU += l.u; });
    var mortgage = lines.some(function (l) { return l.counted && l.id === 'mortgage'; });
    var res = { ok: true, lines: lines, warnings: warnings, netU: netU, debtU: debtU, expU: expU, savU: savU, rentU: rentU, grossU: grossU,
      netMonthC: uToMonthC(netU), debtMonthC: uToMonthC(debtU), expMonthC: uToMonthC(expU), savMonthC: uToMonthC(savU) };
    if (netU === 0n) { res.cannot = lines.some(function (l) { return l.group === 'income' && l.entered; }) ? 'None of the income entered is counted. Tick Count on at least one take-home income.' : 'Enter at least one take-home (after-tax) income amount. The shares of income cannot be calculated with no income.'; return res; }
    res.dispU = netU - debtU - expU; res.remU = res.dispU - savU;
    res.dispMonthC = uToMonthC(res.dispU); res.remMonthC = uToMonthC(res.remU); res.dispAnnualC = res.dispU; res.remAnnualC = res.remU;
    res.debtH = ratioH(debtU, netU); res.expH = ratioH(expU, netU); res.savH = ratioH(savU, netU); res.dispH = ratioS(res.dispU, netU); res.remH = ratioS(res.remU, netU);
    res.status = res.dispU < 0n ? 'shortfall' : res.remU < 0n ? 'savingsGap' : 'surplus';
    res.shortfallC = res.dispU < 0n ? uToMonthC(-res.dispU) : 0n; res.gapC = res.status === 'savingsGap' ? uToMonthC(-res.remU) : 0n;
    if (grossU !== null) { res.lenderU = debtU + rentU; res.lenderH = ratioH(res.lenderU, grossU); res.lenderMonthC = uToMonthC(res.lenderU); res.grossMonthC = uToMonthC(grossU); if (grossU < netU) warnings.push('The gross income entered is lower than the take-home income. Gross income is before tax, so it should not be lower. Check both amounts.'); }
    if (expU === 0n) warnings.push('No essential living expenses are counted, so the disposable income shown is likely to be higher than what you really have left.');
    if (rentU > 0n && mortgage) warnings.push('Rent and a mortgage payment are both counted. Keep both only if you really pay both; otherwise uncheck one so housing is not counted twice.');
    if (debtU === 0n) warnings.push('No debt payments are counted, so the share of income going to debt is 0 %.');
    return res;
  }
  function verifyPersonal(inp, r) {
    var out = [], f = function (id) { return Number(FMAP[id].k) / 12; }, t = { income: 0, debt: 0, expense: 0, saving: 0 };
    r.lines.forEach(function (l) { if (l.counted) t[l.group] += Number(l.cents) / 100 * f(l.freq); });
    out.push({ ok: Math.abs(t.income - Number(r.netU) / 1200) < 0.005, text: 'Net monthly income agrees with an independent floating-point calculation.' });
    out.push({ ok: Math.abs((t.debt + t.expense) - Number(r.debtU + r.expU) / 1200) < 0.005, text: 'Debt payments and living expenses agree with an independent floating-point calculation.' });
    out.push({ ok: r.netU === r.debtU + r.expU + r.savU + r.remU, text: 'Debt + living expenses + savings + what is left = net income, exactly.' });
    out.push({ ok: r.dispU - r.savU === r.remU, text: 'Disposable income − savings = what is left after savings, exactly.' });
    out.push({ ok: Math.abs(Number(r.debtH) / 100 - (t.income ? t.debt / t.income * 100 : 0)) < 0.006, text: 'The share of take-home income going to debt agrees with debt ÷ net income recalculated independently.' });
    out.push({ ok: r.dispAnnualC === r.dispU, text: 'Annual amounts are exactly 12 times the monthly amounts.' });
    return out;
  }


  /* ===== Mode 05: Debt Reduction & DTI Improvement Analyzer =====
     Each strategy is compared with the same baseline (eligible income, listed debt payments). Loan payments are monthly. Remaining interest is found by
     simulating the loan month by month from its balance, annual rate and payment, with interest rounded half up to the cent each month, as most lenders do.
     A payment that does not cover the monthly interest, or a loan that would take more than 100 years, is reported rather than guessed. Reducing a payment or
     consolidating into a longer loan can lower DTI while costing more interest, so the cost change is always shown beside the ratio change. */
  function simulate(balC, rateH, payC) {
    if (balC <= 0n) return { ok: true, months: 0, paid: 0n, interest: 0n };
    var bal = balC, paid = 0n, m = 0;
    while (bal > 0n) {
      var i = divRound(bal * rateH, 120000n), due = bal + i;
      if (payC >= due) { paid += due; bal = 0n; m++; break; }
      if (payC <= i) return { ok: false, why: 'The payment does not cover the monthly interest, so the balance would never be repaid.' };
      paid += payC; bal = due - payC; m++;
      if (m > 1200) return { ok: false, why: 'The loan would take more than 100 years to repay at this payment.' };
    }
    return { ok: true, months: m, paid: paid, interest: paid - balC };
  }
  function cdiv(n, d) { return n <= 0n ? 0n : (n + d - 1n) / d; } // ceiling, n >= 0

  /* computeReduction(inp)
     inp = { income:{amount,freq}, target:'', debts:[{id,label,pay,bal,rate}],
             strategies:{ income:{on,amount,freq,tax}, manual:{on,pay}, payoff1:{on,debt}, payoff2:{on,debt}, reduce:{on,debt,pay},
                          consolidate:{on,ids:[...],rate,tenure,unit,feePct,closePct} } } */
  function computeReduction(inp) {
    var errors = [], warnings = [], dl = [];
    var ia = parseAmount(inp.income && inp.income.amount, 'Eligible monthly income');
    if (!ia.ok) errors.push({ id: 'income', msg: ia.error });
    (inp.debts || []).forEach(function (r) {
      var label = r.label || r.id, pa = parseAmount(r.pay, label + ' payment'), ba = blank(r.bal) ? { ok: true, blank: true } : parseAmount(r.bal, label + ' balance'), ra = blank(r.rate) ? { ok: true, blank: true } : parsePct(r.rate, label + ' interest rate');
      if (!pa.ok) { errors.push({ id: r.id + '-pay', msg: pa.error }); return; } if (!ba.ok) { errors.push({ id: r.id + '-bal', msg: ba.error }); return; } if (!ra.ok) { errors.push({ id: r.id + '-rate', msg: ra.error }); return; }
      dl.push({ id: r.id, label: label, payC: pa.c, payU: pa.c * 12n, balC: ba.blank ? null : ba.c, rateH: ra.blank ? null : ra.h });
    });
    var tH = null; if (!blank(inp.target)) { var pt = parsePct(inp.target, 'The target DTI'); if (pt.ok) tH = pt.h; else errors.push({ id: 'target', msg: pt.error }); }
    var S = inp.strategies || {}, P = {};
    if (S.income && S.income.on) { var ea = parseAmount(S.income.amount, 'The additional income'), tx = blank(S.income.tax) ? { ok: true, h: 0n } : parsePct(S.income.tax, 'The tax rate on the additional income'); if (!ea.ok) errors.push({ id: 'inc-amt', msg: ea.error }); else if (!tx.ok) errors.push({ id: 'inc-tax', msg: tx.error }); else P.income = { c: ea.c, freq: FMAP[S.income.freq] ? S.income.freq : 'monthly', taxH: tx.h }; }
    if (S.manual && S.manual.on) { var ma = parseAmount(S.manual.pay, 'The revised total debt payment'); if (!ma.ok) errors.push({ id: 'man-pay', msg: ma.error }); else P.manual = { c: ma.c, blank: ma.blank }; }
    if (S.reduce && S.reduce.on) { var rp = parseAmount(S.reduce.pay, 'The reduced payment'); if (!rp.ok) errors.push({ id: 'red-pay', msg: rp.error }); else P.reduce = { c: rp.c, blank: rp.blank }; }
    if (S.consolidate && S.consolidate.on) {
      var cs = S.consolidate, cr = parsePct(cs.rate, 'The consolidation loan rate'), ct = parseWhole(cs.tenure, 'The consolidation tenure', 1200), cf = blank(cs.feePct) ? { ok: true, h: 0n } : parsePct(cs.feePct, 'The new-loan fee'), cc = blank(cs.closePct) ? { ok: true, h: 0n } : parsePct(cs.closePct, 'The closing charge');
      if (!cr.ok) errors.push({ id: 'con-rate', msg: cr.empty ? 'Enter the interest rate of the consolidation loan.' : cr.error }); else if (!ct.ok) errors.push({ id: 'con-ten', msg: ct.error }); else if (ct.blank) errors.push({ id: 'con-ten', msg: 'Enter the tenure of the consolidation loan.' });
      else if (!cf.ok) errors.push({ id: 'con-fee', msg: cf.error }); else if (!cc.ok) errors.push({ id: 'con-close', msg: cc.error });
      else { var nm = cs.unit === 'months' ? ct.n : ct.n * 12n; if (nm < 1n || nm > 600n) errors.push({ id: 'con-ten', msg: 'The tenure must be from 1 to 600 months (50 years).' }); else P.consolidate = { rateH: cr.h, n: Number(nm), feeH: cf.h, closeH: cc.h, ids: cs.ids || [] }; }
    }
    if (errors.length) return { ok: false, errors: errors };
    var incU = ia.blank ? 0n : normalise(ia.c, FMAP[inp.income.freq] ? inp.income.freq : 'monthly');
    var res = { ok: true, warnings: warnings, debts: dl, incU: incU, incMonthC: uToMonthC(incU), targetH: tH, strategies: [] };
    if (incU === 0n) { res.cannot = 'Enter your eligible monthly income. A ratio cannot be calculated with no income.'; return res; }
    var debtU = 0n, totBal = 0n, allBal = true, any = false, sims = {};
    dl.forEach(function (d) { if (d.payC > 0n) { any = true; debtU += d.payU; if (d.balC === null) allBal = false; } if (d.balC !== null) totBal += d.balC; if (d.payC > 0n && d.balC !== null && d.rateH !== null) sims[d.id] = simulate(d.balC, d.rateH, d.payC); });
    res.debtU = debtU; res.debtMonthC = uToMonthC(debtU); res.totBalC = totBal; res.allBal = allBal && any; res.origH = ratioH(debtU, incU); res.sims = sims;
    if (!any) warnings.push('No debt payments are entered, so the original DTI is 0 % and there is nothing to reduce.');
    Object.keys(sims).forEach(function (k) { if (!sims[k].ok) warnings.push(dl.filter(function (d) { return d.id === k; })[0].label + ': ' + sims[k].why); });
    if (tH !== null) { res.targetMaxDebtC = (incU * tH) / 120000n; res.targetCutC = cdiv(debtU * 10000n - incU * tH, 120000n); res.targetOk = debtU * 10000n <= tH * incU; if (tH > 0n) res.targetIncomeC = cdiv(debtU * 10000n, tH * 12n); } // limit rounded down, reduction and income needed rounded up to the cent
    function dget(id) { return dl.filter(function (d) { return d.id === id; })[0]; }
    function base(key, label, nd, ni) {
      var r = { key: key, label: label, newDebtU: nd, newIncU: ni, notes: [], newH: ratioH(nd, ni), payRedC: uToMonthC(debtU - nd), cashC: null, remBalC: null, intSavC: null, netC: null, extraNetC: 0n, danger: false };
      r.impH = res.origH - r.newH; r.newDebtMonthC = uToMonthC(nd); r.newIncMonthC = uToMonthC(ni); r.dispC = r.payRedC; if (tH !== null) r.reaches = nd * 10000n <= tH * ni; return r;
    }
    if (P.income) { var eu = normalise(P.income.c, P.income.freq), r1 = base('income', 'Increase income', debtU, incU + eu); r1.extraNetC = divRoundS(eu * (10000n - P.income.taxH), 120000n); r1.dispC = r1.extraNetC; r1.remBalC = res.allBal ? totBal : null; r1.notes.push('Only the after-tax part of the extra income counts toward disposable income.'); res.strategies.push(r1); }
    if (P.manual) { if (P.manual.blank) warnings.push('Enter the revised total monthly debt payment to compare it.'); else { var r2 = base('manual', 'Revised total debt payment', P.manual.c * 12n, incU); r2.remBalC = res.allBal ? totBal : null; if (P.manual.c * 12n > debtU) r2.notes.push('The revised payment is higher than the original.'); res.strategies.push(r2); } }
    [['payoff1', 'Pay off a loan (1)'], ['payoff2', 'Pay off a loan (2)']].forEach(function (pp) {
      if (!(S[pp[0]] && S[pp[0]].on)) return; var d = dget(S[pp[0]].debt); if (!d || d.payC === 0n) { warnings.push(pp[1] + ': the selected debt has no payment entered.'); return; }
      var r = base(pp[0], pp[1].replace(/ \(\d\)/, '') + ': ' + d.label, debtU - d.payU, incU); r.cashC = d.balC; if (d.balC === null) r.notes.push('Enter the balance of ' + d.label + ' to see the cash needed and the remaining debt.'); else { r.remBalC = res.allBal ? totBal - d.balC : null; }
      var sm = sims[d.id]; if (sm && sm.ok) { r.intSavC = sm.interest; r.notes.push('Interest still to be paid on this debt: ' + sm.months + ' months of payments.'); } else if (d.balC !== null && d.rateH === null) r.notes.push('Enter the interest rate of ' + d.label + ' to estimate the interest saved.');
      res.strategies.push(r);
    });
    if (P.reduce) {
      var d3 = dget(S.reduce.debt);
      if (!d3 || d3.payC === 0n) warnings.push('Reduce a payment: the selected debt has no payment entered.');
      else if (P.reduce.blank || P.reduce.c >= d3.payC) warnings.push('Reduce a payment: enter a new payment that is lower than the current ' + d3.label + ' payment.');
      else {
        var r3 = base('reduce', 'Reduce payment: ' + d3.label, debtU - (d3.payC - P.reduce.c) * 12n, incU); r3.remBalC = res.allBal ? totBal : null;
        if (d3.balC !== null && d3.rateH !== null) { var ns = simulate(d3.balC, d3.rateH, P.reduce.c), os = sims[d3.id]; if (!ns.ok) { r3.danger = true; r3.notes.push(ns.why); } else if (os && os.ok) { r3.intSavC = os.interest - ns.interest; r3.monthsMore = ns.months - os.months; r3.notes.push('The debt takes ' + ns.months + ' months instead of ' + os.months + ', so a lower payment costs more interest.'); } }
        else r3.notes.push('Enter the balance and interest rate of ' + d3.label + ' to see how much more interest a lower payment costs.');
        res.strategies.push(r3);
      }
    }
    if (P.consolidate) {
      var C = P.consolidate, sel = dl.filter(function (d) { return C.ids.indexOf(d.id) >= 0 && d.payC > 0n; });
      if (sel.length < 1) warnings.push('Consolidate: tick at least one debt with a payment to consolidate.');
      else if (sel.some(function (d) { return d.balC === null; })) warnings.push('Consolidate: enter the outstanding balance of every debt you want to consolidate.');
      else {
        var sumBal = 0n, oldPay = 0n; sel.forEach(function (d) { sumBal += d.balC; oldPay += d.payU; });
        var close = divRound(sumBal * C.closeH, 10000n), b0 = sumBal + close, fee = divRound(b0 * C.feeH, 10000n), princ = b0 + fee, emi = emiFromLoan(princ, C.rateH, C.n);
        var r4 = base('consolidate', 'Consolidate ' + sel.length + ' debt' + (sel.length > 1 ? 's' : ''), debtU - oldPay + emi * 12n, incU);
        r4.newLoanC = princ; r4.feesC = close + fee; r4.newEmiC = emi; r4.newMonths = C.n; r4.remBalC = res.allBal ? totBal - sumBal + princ : null;
        var ns2 = simulate(princ, C.rateH, emi), allOld = sel.every(function (d) { return sims[d.id] && sims[d.id].ok; });
        if (!ns2.ok) { r4.danger = true; r4.notes.push(ns2.why); }
        else if (allOld) { var oldPaid = 0n, oldInt = 0n, oldMax = 0; sel.forEach(function (d) { oldPaid += sims[d.id].paid; oldInt += sims[d.id].interest; if (sims[d.id].months > oldMax) oldMax = sims[d.id].months; }); r4.intSavC = oldInt - ns2.interest; r4.netC = oldPaid - ns2.paid; r4.oldMonths = oldMax; r4.notes.push(r4.netC >= 0n ? 'Over the whole repayment the new loan costs less than the old debts, after fees and charges.' : 'Over the whole repayment the new loan costs more than the old debts, after fees and charges, even though the monthly payment may be lower.'); }
        else r4.notes.push('Enter the balance, interest rate and payment of every consolidated debt to compare the total cost.');
        res.strategies.push(r4);
      }
    }
    return res;
  }
  function verifyReduction(inp, r) {
    var out = [];
    out.push({ ok: r.origH === ratioH(r.debtU, r.incU), text: 'The original DTI equals total monthly debt payments ÷ eligible income, exactly.' });
    r.strategies.forEach(function (s) {
      out.push({ ok: s.newH === ratioH(s.newDebtU, s.newIncU) && s.impH === r.origH - s.newH, text: s.label + ': revised DTI and the improvement are consistent with the revised payments and income.' });
      if (s.payRedC !== undefined && s.key !== 'income') out.push({ ok: s.payRedC === uToMonthC(r.debtU - s.newDebtU), text: s.label + ': the monthly payment reduction equals original − revised payments.' });
    });
    Object.keys(r.sims).forEach(function (k) { var sm = r.sims[k], d = r.debts.filter(function (x) { return x.id === k; })[0]; if (sm.ok) out.push({ ok: sm.paid === d.balC + sm.interest, text: d.label + ': total paid = balance + interest in the month-by-month schedule.' }); });
    return out;
  }


  /* ===== Mode 06: Debt Capacity & Additional Borrowing =====
     Maximum debt capacity = gross monthly income x selected maximum DTI. Additional monthly headroom = capacity - current qualifying obligations.
     When a front-end (housing) limit is also entered and the new loan is for housing, the smaller of the two headrooms applies. Positive headroom is treated as an EMI
     and turned into a hypothetical loan amount at the chosen rate and tenure (rounded DOWN to the cent). Headroom is arithmetic on the assumptions entered. It is NOT
     a credit decision: credit history, income stability and lender policy decide eligibility. */
  function computeCapacity(inp) {
    var errors = [], ma = blank(inp.maxBack) ? null : parsePct(inp.maxBack, 'The maximum DTI'), mf = blank(inp.maxFront) ? null : parsePct(inp.maxFront, 'The maximum housing ratio'),
      ra = blank(inp.rate) ? null : parsePct(inp.rate, 'The interest rate'), tn = blank(inp.tenure) ? null : parseWhole(inp.tenure, 'The tenure', 1200), ln = blank(inp.loan) ? null : parseAmount(inp.loan, 'The loan amount');
    if (ma && !ma.ok) errors.push({ id: 'max', msg: ma.error }); if (mf && !mf.ok) errors.push({ id: 'maxF', msg: mf.error }); if (ra && !ra.ok) errors.push({ id: 'rate', msg: ra.error });
    var months = null; if (tn) { if (!tn.ok) errors.push({ id: 'tenure', msg: tn.error }); else { var mm = inp.unit === 'months' ? tn.n : tn.n * 12n; if (mm < 1n || mm > 600n) errors.push({ id: 'tenure', msg: 'The tenure must be from 1 to 600 months (50 years).' }); else months = Number(mm); } }
    if (ln && !ln.ok) errors.push({ id: 'loan', msg: ln.error });
    var res = compute({ incomes: inp.incomes, debts: inp.debts, irregular: 'include', bench: 'none' });
    if (!res.ok) return { ok: false, errors: errors.concat(res.errors) }; if (errors.length) return { ok: false, errors: errors };
    if (res.cannot) return res;
    var kind = inp.kind === 'other' ? 'other' : 'housing', mB = ma ? ma.h : null, mF = mf ? mf.h : null, rH = ra ? ra.h : null, inc = res.incU, debt = res.debtU, house = res.houseU, D = 120000n;
    res.kind = kind; res.maxBH = mB; res.maxFH = mF; res.rateH = rH; res.months = months;
    if (res.warnings.filter(function (w) { return /No obligations are counted/.test(w); }).length) res.warnings = res.warnings.filter(function (w) { return !/No obligations are counted/.test(w); }); // headroom view: no obligations is a valid, good case
    function room(L, part) { return inc * L - part * 10000n; }
    function lo(N) { return N > 0n ? N / D : 0n; }
    var Ns = [];
    if (mB !== null) { var NB = room(mB, debt); res.capacityC = (inc * mB) / D; res.headBackC = divRoundS(NB, D); res.backWithin = NB >= 0n; Ns.push(NB); if (NB < 0n) { res.overC = cdiv(-NB, D); if (mB > 0n) res.needIncomeC = cdiv(debt * 10000n, mB * 12n); } }
    if (mF !== null) { var NF = room(mF, house); res.frontCapC = (inc * mF) / D; res.headFrontC = divRoundS(NF, D); res.frontWithin = NF >= 0n; if (kind === 'housing') Ns.push(NF); }
    if (Ns.length) {
      var N = Ns.reduce(function (a, b) { return b < a ? b : a; }); res.headC = divRoundS(N, D); res.headFloorC = lo(N); res.positive = N > 0n;
      res.binding = mF !== null && kind === 'housing' && mB !== null ? (room(mF, house) < room(mB, debt) ? 'front' : 'back') : (mF !== null && kind === 'housing' && mB === null ? 'front' : 'back');
      if (rH !== null && months !== null) res.loanC = res.headFloorC > 0n ? loanFromEmi(res.headFloorC, rH, months) : 0n;
      if (rH !== null) { res.byTenure = [5, 10, 15, 20, 25, 30].map(function (y) { return { years: y, loanC: res.headFloorC > 0n ? loanFromEmi(res.headFloorC, rH, y * 12) : 0n }; }); }
      if (mB !== null) { res.byLimit = [-500n, -200n, 0n, 200n, 500n].map(function (dl) { var L = mB + dl; if (L < 0n || L > 10000n) return null; var n2 = room(L, debt), hf = lo(n2); return { limH: L, headC: divRoundS(n2, D), loanC: rH !== null && months !== null ? (hf > 0n ? loanFromEmi(hf, rH, months) : 0n) : null }; }).filter(Boolean); }
    }
    if (ln && !ln.blank && ln.c > 0n) {
      if (rH === null || months === null) res.consWarn = 'Enter the interest rate and tenure to test this loan amount.';
      else { var emi = emiFromLoan(ln.c, rH, months), nd = debt + emi * 12n, nh = kind === 'housing' ? house + emi * 12n : house; res.cons = { loanC: ln.c, emiC: emi, backH: ratioH(nd, inc), frontH: ratioH(nh, inc), backOk: mB === null ? null : nd * 10000n <= mB * inc, frontOk: mF === null || kind !== 'housing' ? null : nh * 10000n <= mF * inc }; }
    }
    return res;
  }
  function verifyCapacity(inp, r) {
    var out = [];
    if (r.capacityC !== undefined) out.push({ ok: Math.abs(Number(r.capacityC - r.debtMonthC - r.headBackC)) <= 1, text: 'Maximum capacity − current obligations = additional headroom (to the cent).' });
    if (r.loanC !== undefined && r.loanC !== null && r.loanC > 0n) out.push({ ok: emiFromLoan(r.loanC, r.rateH, r.months) <= r.headFloorC + 1n, text: 'The EMI on the estimated loan does not exceed the monthly headroom.' });
    if (r.cons) out.push({ ok: r.cons.backH >= r.backH, text: 'Back-end DTI after the new loan is not lower than today.' }); 
    var f = 0, d = 0; r.lines.forEach(function (l) { if (l.counted && l.kind === 'income') f += Number(l.cents) / 100 * Number(FMAP[l.freq].k) / 12; });
    out.push({ ok: Math.abs(f - Number(r.incMonthC) / 100) < 0.01, text: 'Gross monthly income agrees with an independent floating-point calculation.' });
    return out;
  }

  var api = { FREQ: FREQ, BENCH: BENCH, parseAmount: parseAmount, parsePct: parsePct, normalise: normalise, compute: compute, verify: verify, fmtPct: fmtPct, ratioH: ratioH, computeFoir: computeFoir, computePersonal: computePersonal, computeReduction: computeReduction, computeCapacity: computeCapacity, verifyCapacity: verifyCapacity, verifyReduction: verifyReduction, simulate: simulate, verifyPersonal: verifyPersonal, ratioS: ratioS, verifyFoir: verifyFoir, emiFromLoan: emiFromLoan, loanFromEmi: loanFromEmi, parseWhole: parseWhole, divRoundS: divRoundS, uToMonthC: uToMonthC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DTIEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
