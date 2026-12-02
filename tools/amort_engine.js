/* Elecmetric Loan Amortization Calculator: shared loan engine, Mode 01 (Universal Loan Amortization).
   Fixed-rate loan, equal monthly instalments, interest = opening balance x annual rate / 12, paid in arrears (first payment one month after the start date).
   All money is held as whole cents in BigInt, so nothing drifts: every month's interest is rounded half up to the cent, the regular instalment is the closed-form
   annuity payment rounded to the cent, and the last instalment is adjusted to clear the balance exactly (no residual, no overpayment).
   Extra principal (monthly, yearly, one-time) is credited after the regular instalment of the same month and is capped at the balance still owed.
   The annual summary is grouped from the monthly rows, never calculated separately, so the two always reconcile.
   Later modes (monthly schedule, annual summary, extra-payment optimizer, scenarios, reports) are meant to call schedule() and solve() from this file. */
(function (root) {
  'use strict';
  var MAXN = 1200, MAXAMT = 100000000000n * 100n, MAXRATE = 100, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function blank(s) { return s === undefined || s === null || String(s).trim() === ''; }
  function plain(c) { // cents (BigInt) -> "1,234.56"
    var neg = c < 0n, a = neg ? -c : c, w = (a / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','), f = (a % 100n).toString().padStart(2, '0');
    return (neg ? '-' : '') + w + '.' + f;
  }
  function divRound(num, den) { return (num * 2n + den) / (den * 2n); } // round half up, num >= 0, den > 0
  function parseMoney(s, what, allowBlank) {
    if (blank(s)) return allowBlank ? { ok: true, c: 0n, blank: true } : { ok: false, empty: true, error: what + ' is empty.', hint: 'Enter ' + what.toLowerCase() + '.' };
    var t = String(s).trim().replace(/^[₹$€£]\s*/, '').replace(/[,\s_]/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: what + ' must be a positive number with at most two decimals, for example 5000000 or 5,000,000.50.' };
    var p = t.split('.'), c = BigInt(p[0]) * 100n + BigInt(((p[1] || '') + '00').slice(0, 2));
    if (c > MAXAMT) return { ok: false, error: what + ' is above the limit of 100,000,000,000.' };
    return { ok: true, c: c, blank: false };
  }
  function parseRate(s) {
    if (blank(s)) return { ok: false, empty: true, error: 'The interest rate is empty.', hint: 'Enter the annual interest rate in percent.' };
    var t = String(s).trim().replace(/%$/, '').replace(/\s/g, '');
    if (!/^\d+(\.\d{1,4})?$/.test(t)) return { ok: false, error: 'The annual interest rate must be a number from 0 to 100 with at most four decimals, for example 8.5. A negative rate is not supported.' };
    var p = t.split('.'), d = (p[1] || '').length, N = BigInt(p[0] + (p[1] || ''));
    if (N > BigInt(MAXRATE) * 10n ** BigInt(d)) return { ok: false, error: 'The annual interest rate is above the limit of 100 %.' };
    return { ok: true, N: N, d: d, pct: t, zero: N === 0n, f: Number(N) / Math.pow(10, d) };
  }
  function parseWhole(s, what, lo, hi, dflt) {
    if (blank(s)) return dflt === undefined ? { ok: false, empty: true, error: what + ' is empty.', hint: 'Enter ' + what.toLowerCase() + '.' } : { ok: true, v: dflt };
    var t = String(s).trim();
    if (!/^\d+$/.test(t)) return { ok: false, error: what + ' must be a whole number from ' + lo + ' to ' + hi + '.' };
    var v = +t; if (v < lo || v > hi) return { ok: false, error: what + ' must be a whole number from ' + lo + ' to ' + hi + '.' };
    return { ok: true, v: v };
  }
  function dim(y, m) { return [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
  function parseDate(s) {
    if (blank(s)) return { ok: false, empty: true, error: 'The loan start date is empty.', hint: 'Choose the loan start date.' };
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).trim());
    if (!m) return { ok: false, error: 'The loan start date must be written year-month-day, for example 2027-01-15.' };
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > dim(y, mo)) return { ok: false, error: 'The loan start date is not a real date between 1900 and 2200.' };
    return { ok: true, y: y, m: mo, d: d };
  }
  function addMonths(dt, k) { var t = dt.y * 12 + (dt.m - 1) + k, y = Math.floor(t / 12), m = t % 12 + 1; return { y: y, m: m, d: Math.min(dt.d, dim(y, m)) }; }
  function fmtDate(dt) { return dt.d + ' ' + MON[dt.m - 1] + ' ' + dt.y; }
  function isoDate(dt) { return dt.y + '-' + String(dt.m).padStart(2, '0') + '-' + String(dt.d).padStart(2, '0'); }
  function emiCents(P, rate, n) { // closed-form annuity payment, rounded half up to the cent
    if (rate.zero) return divRound(P, BigInt(n));
    var r = rate.f / 1200, f = -Math.expm1(-n * Math.log1p(r)), x = Number(P) * r / f; // 1 - (1+r)^-n, accurate for tiny r
    if (Math.abs(x - Math.floor(x) - 0.5) < 1e-4) { // too close to a rounding tie for floating point: use exact integer arithmetic (rare)
      var D = 10n ** BigInt(rate.d) * 1200n, g = D + rate.N, gp = g ** BigInt(n), dp = D ** BigInt(n);
      return divRound(P * rate.N * gp, D * (gp - dp));
    }
    return BigInt(Math.round(x));
  }
  /* schedule(cfg) -> rows. cfg: P (BigInt cents), rate (parseRate result), n, emi (BigInt), start (date), extra {monthly, yearly, yearlyMonth, lumps:[{n, c}]} or null */
  function schedule(cfg) {
    var rows = [], open = cfg.P, ci = 0n, cp = 0n, X = cfg.extra, i, dt, int, pay, pr, after, ex, close, den = 10n ** BigInt(cfg.rate.d) * 1200n, lumpAt = {}, emi = cfg.emi, B = cfg.strategy === 'B', mAt = [], sched;
    if (X) X.lumps.forEach(function (l) { lumpAt[l.n] = (lumpAt[l.n] || 0n) + l.c; });
    /* the extra monthly payment in loan year k: the base amount, stepped up each year by a fixed amount or a percentage (rounded half up to the cent each year) */
    function monthlyAt(k) {
      if (!X.step || k <= 1) return X.monthly; if (mAt[k] !== undefined) return mAt[k];
      var prev = monthlyAt(k - 1), sd = 100n * 10n ** BigInt(X.step.d || 0);
      return (mAt[k] = X.step.kind === 'amt' ? prev + X.step.c : divRound(prev * (sd + X.step.N), sd));
    }
    for (i = 1; i <= cfg.n; i++) {
      dt = addMonths(cfg.start, i);
      int = divRound(open * cfg.rate.N, den);
      sched = emi;
      pay = (i === cfg.n || open + int <= emi) ? open + int : emi;
      pr = pay - int; after = open - pr;
      ex = 0n;
      if (X && after > 0n) { ex = monthlyAt(Math.ceil(i / 12)) + (dt.m === X.yearlyMonth ? X.yearly : 0n) + (lumpAt[i] || 0n); if (ex > after) ex = after; }
      close = after - ex; ci += int; cp += pr + ex;
      rows.push({ n: i, date: dt, open: open, interest: int, regular: pay, principal: pr, extra: ex, close: close, cumInterest: ci, cumPrincipal: cp, sched: sched });
      open = close; if (open === 0n) break;
      /* Strategy B: after an extra payment, recalculate the instalment over the months that remain, so the loan still ends on schedule */
      if (B && ex > 0n && i < cfg.n) emi = emiCents(open, cfg.rate, cfg.n - i);
    }
    return rows;
  }
  function sum(rows, k) { var s = 0n; rows.forEach(function (r) { s += r[k]; }); return s; }
  function annual(rows) {
    var out = [], y, g, a;
    rows.forEach(function (r) { y = Math.ceil(r.n / 12); if (!out.length || out[out.length - 1].year !== y) out.push({ year: y, open: r.open, principal: 0n, extra: 0n, interest: 0n, paid: 0n, close: 0n, months: 0 });
      a = out[out.length - 1]; a.principal += r.principal; a.extra += r.extra; a.interest += r.interest; a.paid += r.regular + r.extra; a.close = r.close; a.months++; a.cumInterest = r.cumInterest; a.cumPrincipal = r.cumPrincipal; });
    return out;
  }
  function span(m) { var y = Math.floor(m / 12), r = m % 12, t = []; if (y) t.push(y + (y === 1 ? ' year' : ' years')); if (r || !y) t.push(r + (r === 1 ? ' month' : ' months')); return t.join(' '); }
  function num(c) { return Number(c); }
  function solve(o) {
    o = o || {}; var fmt = typeof o.fmt === 'function' ? o.fmt : plain, M = function (c) { return fmt(c); }, e, P, rate, yrs, mos, n, start, Xm, Xy, Xl = [], lumps = [], ym, warnings = [];
    P = parseMoney(o.amount, 'The loan amount', false); if (!P.ok) return P; if (P.c <= 0n) return { ok: false, error: 'The loan amount must be greater than zero.' };
    rate = parseRate(o.rate); if (!rate.ok) return rate;
    yrs = parseWhole(o.years, 'The loan term in years', 0, 100, 0); if (!yrs.ok) return yrs;
    mos = parseWhole(o.months, 'The loan term in months', 0, 1200, 0); if (!mos.ok) return mos;
    n = yrs.v * 12 + mos.v; if (n < 1) return { ok: false, empty: blank(o.years) && blank(o.months), error: 'The loan term must be at least one month.', hint: 'Enter the loan term in years and months.' };
    if (n > MAXN) return { ok: false, error: 'The loan term is above the limit of 100 years (1200 monthly payments).' };
    start = parseDate(o.start); if (!start.ok) return start;
    Xm = parseMoney(o.monthlyExtra, 'The extra monthly payment', true); if (!Xm.ok) return Xm;
    Xy = parseMoney(o.yearlyExtra, 'The extra yearly payment', true); if (!Xy.ok) return Xy;
    ym = parseWhole(o.yearlyMonth, 'The month of the extra yearly payment', 1, 12, start.m); if (!ym.ok) return ym;
    (o.lumps || []).forEach(function (l, k) {
      if (e) return; var nn, cc; if (blank(l.n) && blank(l.amount)) return;
      nn = parseWhole(l.n, 'The payment number of one-time payment ' + (k + 1), 1, MAXN); if (!nn.ok) { e = nn; return; }
      cc = parseMoney(l.amount, 'The amount of one-time payment ' + (k + 1), false); if (!cc.ok) { e = cc; return; }
      lumps.push({ n: nn.v, c: cc.c });
    });
    if (e) return e;
    var emi = emiCents(P.c, rate, n);
    if (emi < 1n) return { ok: false, error: 'The loan is too small for this term: the monthly instalment rounds to zero.' };
    if (!rate.zero && n > 1 && emi <= divRound(P.c * rate.N, 10n ** BigInt(rate.d) * 1200n)) return { ok: false, error: 'The instalment does not cover the first month’s interest, so the loan would never be repaid. Raise the loan term or lower the rate.' };
    var base = { P: P.c, rate: rate, n: n, emi: emi, start: start }, orig = schedule(Object.assign({ extra: null }, base)), hasX = Xm.c > 0n || Xy.c > 0n || lumps.length > 0, X = hasX ? { monthly: Xm.c, yearly: Xy.c, yearlyMonth: ym.v, lumps: lumps } : null;
    var rows = hasX ? schedule(Object.assign({ extra: X }, base)) : orig, last = rows[rows.length - 1], olast = orig[orig.length - 1];
    lumps.forEach(function (l) { if (l.n > n) warnings.push('One-time payment at payment ' + l.n + ' is after the scheduled end of the loan (payment ' + n + ') and was ignored.'); else if (l.n > rows.length) warnings.push('One-time payment at payment ' + l.n + ' was not needed: the loan is already repaid by payment ' + rows.length + '.'); });
    var totInt = last.cumInterest, otInt = olast.cumInterest, totPaid = P.c + totInt, otPaid = P.c + otInt, extraTot = sum(rows, 'extra'), saved = otInt - totInt, mSaved = orig.length - rows.length;
    var balAt = parseWhole(o.balanceAt, 'The payment number for the balance', 0, MAXN, 12); if (!balAt.ok) return balAt;
    var bk = balAt.v, bRow = bk === 0 ? null : rows[Math.min(bk, rows.length) - 1], bal = bk === 0 ? P.c : (bk >= rows.length ? 0n : bRow.close), bInt = bk === 0 ? 0n : (bk >= rows.length ? last.cumInterest : bRow.cumInterest), bPrin = bk === 0 ? 0n : (bk >= rows.length ? last.cumPrincipal : bRow.cumPrincipal);
    var bDate = bk === 0 ? start : (bk >= rows.length ? last.date : bRow.date), ann = annual(rows), oann = annual(orig);
    var r = {
      ok: true, hasExtras: hasX, warnings: warnings, n: n, rate: rate.pct, rateMonthly: rate.f / 1200,
      principal: num(P.c), emi: num(emi), scheduled: n, actual: rows.length, totalPaid: num(totPaid), totalInterest: num(totInt), totalPrincipal: num(P.c), extraTotal: num(extraTot),
      interestSaved: num(saved), monthsSaved: mSaved, timeSaved: span(mSaved), finalInstalment: num(last.regular), finalIndex: last.n, remaining: num(last.close),
      startDate: fmtDate(start), firstDate: fmtDate(addMonths(start, 1)), payoffDate: fmtDate(last.date), scheduledEnd: fmtDate(olast.date), payoffISO: isoDate(last.date),
      termText: span(n), actualText: span(rows.length),
      orig: { emi: num(emi), instalments: orig.length, interest: num(otInt), total: num(otPaid), end: fmtDate(olast.date), finalInstalment: num(olast.regular) },
      sel: { n: bk, balance: num(bal), cumInterest: num(bInt), cumPrincipal: num(bPrin), date: fmtDate(bDate), beyond: bk > rows.length },
      rows: rows.map(function (x) { return { n: x.n, date: fmtDate(x.date), iso: isoDate(x.date), y: x.date.y, m: x.date.m, yr: Math.ceil(x.n / 12), open: num(x.open), regular: num(x.regular), extra: num(x.extra), interest: num(x.interest), principal: num(x.principal), close: num(x.close), cumInterest: num(x.cumInterest), cumPrincipal: num(x.cumPrincipal) }; }),
      origRows: orig.map(function (x) { return { n: x.n, close: num(x.close) }; }),
      annual: ann.map(function (a) { return { year: a.year, open: num(a.open), principal: num(a.principal), extra: num(a.extra), interest: num(a.interest), paid: num(a.paid), close: num(a.close), cumInterest: num(a.cumInterest), cumPrincipal: num(a.cumPrincipal) }; }),
      origAnnual: oann.map(function (a) { return { year: a.year, close: num(a.close) }; })
    };
    // working
    var r12 = rate.zero ? '0' : (rate.f / 1200).toPrecision(8), f1 = rows[0], st = [];
    st.push('Monthly rate r = ' + rate.pct + ' % ÷ 12 ÷ 100 = ' + (rate.zero ? '0 (a zero-interest loan)' : r12) + '. Number of instalments n = ' + yrs.v + ' × 12 + ' + mos.v + ' = ' + n + '.');
    st.push(rate.zero ? 'With no interest the instalment is the principal divided by the number of instalments: ' + M(P.c) + ' ÷ ' + n + ' = ' + M(emi) + ' (rounded to the cent).' :
      'Regular instalment EMI = P × r ÷ (1 − (1 + r)^−n) = ' + M(P.c) + ' × ' + r12 + ' ÷ (1 − (1 + ' + r12 + ')^−' + n + ') = ' + M(emi) + ' (rounded to the cent).');
    st.push('Payment 1, due ' + fmtDate(f1.date) + ': interest = opening balance × r = ' + M(f1.open) + ' × ' + (rate.zero ? '0' : r12) + ' = ' + M(f1.interest) + '; principal = instalment − interest = ' + M(f1.regular) + ' − ' + M(f1.interest) + ' = ' + M(f1.principal) + '; closing balance = ' + M(f1.open) + ' − ' + M(f1.principal) + (f1.extra ? ' − extra ' + M(f1.extra) : '') + ' = ' + M(f1.close) + '.');
    st.push('Every later payment repeats this: interest is charged on the balance still owed, so the interest part falls and the principal part rises while the instalment stays ' + M(emi) + '.');
    if (hasX) {
      var xs = []; if (Xm.c > 0n) xs.push(M(Xm.c) + ' every month'); if (Xy.c > 0n) xs.push(M(Xy.c) + ' every ' + MON[ym.v - 1]); lumps.forEach(function (l) { xs.push(M(l.c) + ' at payment ' + l.n); });
      st.push('Extra principal (' + xs.join(', ') + ') is credited after that month’s regular instalment and reduces the balance at once. The instalment stays ' + M(emi) + ' and the loan ends sooner, after ' + rows.length + ' payments instead of ' + orig.length + '.');
    }
    st.push('The final instalment (payment ' + last.n + ', ' + fmtDate(last.date) + ') is ' + M(last.regular) + ', adjusted so the balance ends at exactly zero. Total interest = total paid − principal = ' + M(totPaid) + ' − ' + M(P.c) + ' = ' + M(totInt) + '.');
    r.steps = st;
    // checks
    var chk = [], ok = function (t, b) { chk.push([t, !!b]); }, sP = sum(rows, 'principal'), sI = sum(rows, 'interest'), sR = sum(rows, 'regular');
    ok('Principal repaid (instalments ' + M(sP) + ' + extra ' + M(extraTot) + ') equals the loan amount ' + M(P.c), sP + extraTot === P.c);
    ok('The balance after the last payment is exactly zero', last.close === 0n);
    ok('Total paid ' + M(totPaid) + ' = principal ' + M(P.c) + ' + interest ' + M(totInt), sR + extraTot === totPaid && sI === totInt);
    ok('Every month: opening balance − principal − extra = closing balance, and no month repays more than is owed', rows.every(function (x) { return x.open - x.principal - x.extra === x.close && x.close >= 0n && x.principal > 0n - 1n; }));
    var yp = 0n, yi = 0n, ye = 0n; ann.forEach(function (a) { yp += a.principal; yi += a.interest; ye += a.extra; });
    ok('The ' + ann.length + '-year annual summary adds up to the monthly schedule exactly', yp === sP && yi === sI && ye === extraTot);
    var af = rate.zero ? n : (-Math.expm1(-n * Math.log1p(rate.f / 1200))) / (rate.f / 1200), pv = rate.zero ? Number(emi) * n : Number(emi) * af;
    ok('Discounting ' + n + ' instalments of ' + M(emi) + ' at the monthly rate gives back the loan within the rounding of the instalment', Math.abs(pv - Number(P.c)) <= 0.5 * af + 1);
    ok('Interest in payment 1 equals the opening balance × monthly rate to the nearest cent', f1.interest === divRound(f1.open * rate.N, 10n ** BigInt(rate.d) * 1200n));
    r.verify = chk; r.verifyOk = chk.every(function (x) { return x[1]; });
    r.notes = ['Fixed rate, equal monthly instalments, interest on the opening balance at one twelfth of the annual rate, first payment one month after the start date. The instalment is rounded to the cent, as lenders do, and the last payment is adjusted to clear the balance, so totals can differ by a few cents from a calculator that keeps the unrounded instalment (for example $200,000 at 6 % over 15 years: total interest $103,788.82 here, $103,788.46 unrounded). A lender’s own schedule can differ in day-count, rounding, fees, insurance and rate resets.'];
    r.summary = 'Loan amortization: loan ' + M(P.c) + ', ' + rate.pct + ' % a year, ' + span(n) + ' from ' + fmtDate(start) + '.\n' + 'Monthly instalment: ' + M(emi) + '\nInstalments: ' + rows.length + (hasX ? ' (scheduled ' + n + ')' : '') + '\nTotal interest: ' + M(totInt) + '\nTotal paid: ' + M(totPaid) + '\nFinal instalment: ' + M(last.regular) + ' on ' + fmtDate(last.date) + (hasX ? '\nInterest saved by extra payments: ' + M(saved) + '\nTime saved: ' + span(mSaved) : '');
    r.sentence = M(P.c) + ' at ' + rate.pct + ' % for ' + span(n) + (hasX ? ' with extra payments' : '');
    return r;
  }

  /* ---- Mode 02 helpers (monthly schedule): search, one-month breakdown, CSV. They only read the rows that solve() returns. ---- */
  var LONGMON = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  /* searchRows(rows, q) -> { ok, rows, label } or { ok:false, error }.
     "" = all rows. "12" = payment 12. "10-20" or "10 to 20" = payments 10 to 20. "2029" = every payment dated in 2029. "mar 2029", "march", "2029-03", "2029-03-15", "15 mar 2029" = date match.
     "year 3" = loan year 3 (payments 25 to 36). "extra" = payments that carry an extra payment. */
  function searchRows(rows, q) {
    var t = String(q === undefined || q === null ? '' : q).trim().toLowerCase().replace(/\s+/g, ' '), m, a, b, out, k;
    if (!t) return { ok: true, rows: rows, label: 'all ' + rows.length + ' payments' };
    if (t === 'extra' || t === 'extras') { out = rows.filter(function (x) { return x.extra > 0; }); return { ok: true, rows: out, label: 'payments with an extra payment' }; }
    if ((m = /^year (\d{1,3})$/.exec(t))) { k = +m[1]; out = rows.filter(function (x) { return x.yr === k; }); return { ok: true, rows: out, label: 'loan year ' + k }; }
    if ((m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(t))) {
      out = rows.filter(function (x) { return x.y === +m[1] && x.m === +m[2] && (!m[3] || +m[3] === +x.iso.slice(8)); }); return { ok: true, rows: out, label: 'payments dated ' + t };
    }
    if ((m = /^(\d{1,4}) ?(?:-|–|to) ?(\d{1,4})$/.exec(t))) {
      a = +m[1]; b = +m[2]; if (a > b) { k = a; a = b; b = k; }
      if (a >= 1900 && a <= 2200) { out = rows.filter(function (x) { return x.y >= a && x.y <= b; }); return { ok: true, rows: out, label: 'payments dated ' + a + ' to ' + b }; }
      out = rows.filter(function (x) { return x.n >= a && x.n <= b; }); return { ok: true, rows: out, label: 'payments ' + a + ' to ' + b };
    }
    if (/^\d{1,4}$/.test(t)) {
      k = +t; if (k >= 1900 && k <= 2200) { out = rows.filter(function (x) { return x.y === k; }); return { ok: true, rows: out, label: 'payments dated in ' + k }; }
      out = rows.filter(function (x) { return x.n === k; }); return { ok: true, rows: out, label: 'payment ' + k };
    }
    var words = t.split(' '), yr = null, mo = null, dy = null, bad = false;
    words.forEach(function (w) {
      var i;
      if (/^\d{4}$/.test(w)) yr = +w; else if (/^\d{1,2}$/.test(w)) dy = +w; else { for (i = 0; i < 12; i++) if (w.length >= 3 && LONGMON[i].indexOf(w) === 0) { mo = i + 1; break; } if (mo === null || i === 12) { if (i === 12) bad = true; } }
    });
    if (bad || (yr === null && mo === null && dy === null)) return { ok: false, error: 'Nothing matches “' + String(q).trim() + '”. Try a payment number (12), a range (10-20), a year (2030), a month and year (Mar 2030) or a full date (15 Mar 2030).' };
    out = rows.filter(function (x) { return (yr === null || x.y === yr) && (mo === null || x.m === mo) && (dy === null || +x.iso.slice(8) === dy); });
    return { ok: true, rows: out, label: 'payments dated ' + String(q).trim() };
  }
  /* monthDetail(res, n) -> the interest/principal/extra split of one payment, as shares of everything paid that month. res is a solve() result. */
  function monthDetail(res, n) {
    var x = res.rows[n - 1]; if (!x) return null; var tot = x.regular + x.extra, pc = function (v) { return tot ? Math.round(v / tot * 1000) / 10 : 0; };
    return { row: x, total: tot, interestPct: pc(x.interest), principalPct: pc(x.principal), extraPct: pc(x.extra), principalAll: x.principal + x.extra, balancePct: res.principal ? Math.round(x.close / res.principal * 1000) / 10 : 0 };
  }
  function csvCell(v) { var s = String(v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  var cents = function (c) { return plain(BigInt(c)).replace(/,/g, ''); };
  /* toCsv(rows, withTotals) -> CSV text, amounts as plain numbers with two decimals (no currency symbol, no thousands separators) so it opens correctly in any spreadsheet. */
  function toCsv(rows, withTotals) {
    var head = ['Payment', 'Date', 'Opening balance', 'Instalment', 'Extra payment', 'Interest', 'Principal (instalment)', 'Closing balance', 'Cumulative interest', 'Cumulative principal (incl. extra)'], lines = [head.map(csvCell).join(',')], ti = 0, tp = 0, te = 0, tr = 0;
    rows.forEach(function (x) { ti += x.interest; tp += x.principal; te += x.extra; tr += x.regular;
      lines.push([x.n, x.iso, cents(x.open), cents(x.regular), cents(x.extra), cents(x.interest), cents(x.principal), cents(x.close), cents(x.cumInterest), cents(x.cumPrincipal)].map(csvCell).join(',')); });
    if (withTotals) lines.push(['Total', '', '', cents(tr), cents(te), cents(ti), cents(tp), '', '', ''].map(csvCell).join(','));
    return lines.join('\r\n') + '\r\n';
  }

  /* ---- Mode 03 helpers (annual summary): group the monthly rows of a solve() result by loan year, calendar year or Indian financial year (April to March).
     Every figure is a sum of the monthly rows, never a separate calculation, so the annual table reconciles to the monthly schedule exactly. ---- */
  function annualBy(rows, basis) {
    var out = [], map = {}, g, key, label, fy;
    rows.forEach(function (x) {
      if (basis === 'cal') { key = x.y; label = String(x.y); } else if (basis === 'fy') { fy = x.m >= 4 ? x.y : x.y - 1; key = fy; label = 'FY ' + fy + '–' + String((fy + 1) % 100).padStart(2, '0'); } else { key = x.yr; label = 'Year ' + x.yr; }
      g = map[key];
      if (!g) { g = map[key] = { key: key, label: label, first: x.n, last: x.n, months: 0, firstDate: x.date, lastDate: x.date, open: x.open, regular: 0, principal: 0, extra: 0, interest: 0, paid: 0, close: 0, cumInterest: 0, cumPrincipal: 0 }; out.push(g); }
      g.last = x.n; g.months++; g.lastDate = x.date; g.regular += x.regular; g.principal += x.principal; g.extra += x.extra; g.interest += x.interest; g.paid += x.regular + x.extra; g.close = x.close; g.cumInterest = x.cumInterest; g.cumPrincipal = x.cumPrincipal;
    });
    out.forEach(function (a) { a.reduced = a.principal + a.extra; });
    return out;
  }
  function toAnnualCsv(groups, withTotals) {
    var head = ['Period', 'First payment', 'Last payment', 'Payments', 'Opening balance', 'Principal (instalments)', 'Extra principal', 'Interest', 'Total paid', 'Closing balance', 'Cumulative interest', 'Cumulative principal (incl. extra)'], lines = [head.map(csvCell).join(',')], t = { m: 0, p: 0, e: 0, i: 0, a: 0 };
    groups.forEach(function (a) { t.m += a.months; t.p += a.principal; t.e += a.extra; t.i += a.interest; t.a += a.paid;
      lines.push([a.label, a.first, a.last, a.months, cents(a.open), cents(a.principal), cents(a.extra), cents(a.interest), cents(a.paid), cents(a.close), cents(a.cumInterest), cents(a.cumPrincipal)].map(csvCell).join(',')); });
    if (withTotals) lines.push(['Total', '', '', t.m, '', cents(t.p), cents(t.e), cents(t.i), cents(t.a), '', '', ''].map(csvCell).join(','));
    return lines.join('\r\n') + '\r\n';
  }

  /* ---- Mode 04 (Extra Payment & Early Payoff Optimizer): the same loan three ways ----
     original = no extra payments; A = keep the instalment, extras shorten the loan; B = extras lower the instalment, the loan still ends on schedule.
     optimize(o) takes the solve() inputs plus: stepUp, stepKind ('amt' or 'pct'), lumps as {y, m, amount} (loan year and month in that year), balanceAt, targetYears, targetMonths. */
  var HOWCREDITED = 'Every extra payment is credited to principal on the same due date as the regular instalment, immediately after it. The instalment is paid first (the month’s interest is charged on the opening balance), then the extra payment reduces the balance at once, so the next month’s interest is charged on the lower balance. An extra payment is capped at the balance still owed.';
  function outRows(rows) {
    return rows.map(function (x) { return { n: x.n, date: fmtDate(x.date), iso: isoDate(x.date), y: x.date.y, m: x.date.m, yr: Math.ceil(x.n / 12), open: num(x.open), regular: num(x.regular), extra: num(x.extra), interest: num(x.interest), principal: num(x.principal), close: num(x.close), cumInterest: num(x.cumInterest), cumPrincipal: num(x.cumPrincipal), sched: num(x.sched) }; });
  }
  function describe(rows, P, origInt, origCount, bk) {
    var last = rows[rows.length - 1], ex = sum(rows, 'extra'), ints = last.cumInterest, k = bk === 0 ? null : rows[Math.min(bk, rows.length) - 1];
    return { instalments: rows.length, tenureText: span(rows.length), interest: num(ints), total: num(P + ints), payoffDate: fmtDate(last.date), payoffISO: isoDate(last.date), firstInstalment: num(rows[0].sched), lastInstalment: num(last.regular), lastScheduled: num(last.sched),
      extraTotal: num(ex), interestSaved: num(origInt - ints), monthsSaved: origCount - rows.length, timeSaved: span(origCount - rows.length),
      balance: num(bk === 0 ? P : bk >= rows.length ? 0n : k.close), interestToDate: num(bk === 0 ? 0n : bk >= rows.length ? ints : k.cumInterest), extraToDate: num(bk === 0 ? 0n : rows.slice(0, Math.min(bk, rows.length)).reduce(function (a, x) { return a + x.extra; }, 0n)),
      rows: outRows(rows) };
  }
  function optimize(o) {
    o = o || {}; var fmt = typeof o.fmt === 'function' ? o.fmt : plain, M = function (c) { return fmt(c); }, base = solve({ amount: o.amount, rate: o.rate, years: o.years, months: o.months, start: o.start, fmt: fmt }), e, warnings = [];
    if (!base.ok) return base;
    var P = parseMoney(o.amount, 'The loan amount', false).c, rate = parseRate(o.rate), n = base.n, emi = BigInt(base.emi), start = parseDate(o.start), Xm, Xy, ym, step = null, stepRaw = String(o.stepUp === undefined || o.stepUp === null ? '' : o.stepUp).trim(), lumps = [], i;
    Xm = parseMoney(o.monthlyExtra, 'The extra monthly payment', true); if (!Xm.ok) return Xm;
    Xy = parseMoney(o.yearlyExtra, 'The extra yearly payment', true); if (!Xy.ok) return Xy;
    ym = parseWhole(o.yearlyMonth, 'The month of the extra yearly payment', 1, 12, start.m); if (!ym.ok) return ym;
    if (stepRaw !== '') {
      if (o.stepKind === 'pct') { var sp = parseRate(stepRaw); if (!sp.ok) return { ok: false, error: 'The yearly increase of the extra monthly payment must be a percentage from 0 to 100 with at most four decimals, for example 10.' }; if (sp.N > 0n) step = { kind: 'pct', N: sp.N, d: sp.d, pct: sp.pct }; }
      else { var sa = parseMoney(stepRaw, 'The yearly increase of the extra monthly payment', true); if (!sa.ok) return sa; if (sa.c > 0n) step = { kind: 'amt', c: sa.c, d: 0 }; }
    }
    (o.lumps || []).forEach(function (l, k) {
      if (e) return; var yy, mm, cc; if (blank(l.y) && blank(l.m) && blank(l.amount)) return;
      yy = parseWhole(l.y, 'The loan year of one-time payment ' + (k + 1), 1, 100); if (!yy.ok) { e = yy; return; }
      mm = parseWhole(l.m, 'The month of one-time payment ' + (k + 1), 1, 12, 1); if (!mm.ok) { e = mm; return; }
      cc = parseMoney(l.amount, 'The amount of one-time payment ' + (k + 1), false); if (!cc.ok) { e = cc; return; }
      lumps.push({ n: (yy.v - 1) * 12 + mm.v, c: cc.c, y: yy.v, m: mm.v });
    });
    if (e) return e;
    var hasX = Xm.c > 0n || Xy.c > 0n || lumps.length > 0 || !!(step && step.kind === 'amt');
    if (step && step.kind === 'pct' && Xm.c === 0n) warnings.push('A percentage increase has no effect because the extra monthly payment is zero.');
    lumps.forEach(function (l) { if (l.n > n) warnings.push('One-time payment in year ' + l.y + ', month ' + l.m + ' (payment ' + l.n + ') is after the scheduled end of the loan (payment ' + n + ') and was ignored.'); });
    var balAt = parseWhole(o.balanceAt, 'The payment number for the balance', 0, MAXN, 12); if (!balAt.ok) return balAt;
    var wantTarget = !(blank(o.targetYears) && blank(o.targetMonths)), tY = parseWhole(o.targetYears, 'The target in years', 0, 100, 0), tM = parseWhole(o.targetMonths, 'The target in months', 0, 1200, 0), T = 0, targetError = '';
    if (wantTarget) { if (!tY.ok) targetError = tY.error; else if (!tM.ok) targetError = tM.error; else { T = tY.v * 12 + tM.v; if (T < 1) targetError = 'The target loan term must be at least one month.'; } if (targetError) wantTarget = false; }
    var cfg = { P: P, rate: rate, n: n, emi: emi, start: start }, orig = schedule(Object.assign({ extra: null }, cfg)), origInt = orig[orig.length - 1].cumInterest, bk = balAt.v;
    var out = { ok: true, hasExtras: hasX, warnings: warnings, principal: num(P), rate: rate.pct, n: n, emi: num(emi), startDate: fmtDate(start), howCredited: HOWCREDITED, balanceAt: bk, targetError: targetError, termText: span(n), lumps: lumps.map(function (l) { return { year: l.y, month: l.m, payment: l.n, amount: num(l.c) }; }), step: step ? { kind: step.kind, value: step.kind === 'amt' ? num(step.c) : step.pct } : null };
    out.orig = describe(orig, P, origInt, orig.length, bk); out.orig.interestSaved = 0; out.orig.monthsSaved = 0; out.orig.timeSaved = span(0);
    var X = { monthly: Xm.c, yearly: Xy.c, yearlyMonth: ym.v, lumps: lumps.map(function (l) { return { n: l.n, c: l.c }; }), step: step };
    /* target: the smallest extra monthly payment (Strategy A) that clears the loan within T payments, other extras unchanged */
    function targetOf() {
      var tr = { months: T, text: span(T) }, fits = function (x) { var Y = { monthly: x, yearly: X.yearly, yearlyMonth: X.yearlyMonth, lumps: X.lumps, step: X.step && (X.step.kind === 'amt' || x > 0n) ? X.step : null }; return schedule(Object.assign({ extra: Y, strategy: 'A' }, cfg)); };
      if (T >= n) { tr.status = 'beyond'; return tr; }
      var f0 = fits(0n); if (f0.length <= T) { tr.status = 'already'; tr.monthly = 0; tr.payoffDate = fmtDate(f0[f0.length - 1].date); tr.instalments = f0.length; tr.interest = num(f0[f0.length - 1].cumInterest); tr.interestSaved = num(origInt - f0[f0.length - 1].cumInterest); tr.timeSaved = span(orig.length - f0.length); return tr; }
      var lo = 0n, hi = P, mid; while (hi - lo > 1n) { mid = (lo + hi) / 2n; if (fits(mid).length <= T) hi = mid; else lo = mid; }
      var fr = fits(hi), fl = fr[fr.length - 1]; tr.status = 'found'; tr.monthly = num(hi); tr.payoffDate = fmtDate(fl.date); tr.instalments = fr.length; tr.interest = num(fl.cumInterest); tr.interestSaved = num(origInt - fl.cumInterest); tr.timeSaved = span(orig.length - fr.length); return tr;
    }
    if (!hasX) { if (wantTarget) out.target = targetOf(); out.verify = []; out.steps = base.steps; out.summary = 'Loan ' + M(P) + ' at ' + rate.pct + ' %, ' + span(n) + ': instalment ' + M(emi) + ', total interest ' + M(origInt) + '. No extra payment entered.'; out.sentence = M(P) + ' at ' + rate.pct + ' % for ' + span(n); return out; }
    var rA = schedule(Object.assign({ extra: X, strategy: 'A' }, cfg)), rB = schedule(Object.assign({ extra: X, strategy: 'B' }, cfg));
    out.A = describe(rA, P, origInt, orig.length, bk); out.B = describe(rB, P, origInt, orig.length, bk);
    /* when does the EMI change under B */
    var log = [], prev = null; rB.forEach(function (x) { if (prev === null || x.sched !== prev) { log.push({ n: x.n, date: fmtDate(x.date), emi: num(x.sched) }); prev = x.sched; } }); out.B.emiLog = log;
    /* year by year */
    var ya = annualBy(out.A.rows, 'loan'), yb = annualBy(out.B.rows, 'loan'), yo = annualBy(out.orig.rows, 'loan'); out.yearly = yo.map(function (a, k) { var x = ya[k], z = yb[k]; return { year: a.key, origClose: a.close, origInterest: a.interest, aClose: x ? x.close : 0, aInterest: x ? x.interest : 0, aExtra: x ? x.extra : 0, bClose: z ? z.close : 0, bInterest: z ? z.interest : 0, bExtra: z ? z.extra : 0 }; });
    /* working */
    var r12 = rate.zero ? '0' : (rate.f / 1200).toPrecision(8), firstEx = rB.find(function (x) { return x.extra > 0n; }), st = [], xs = [];
    if (Xm.c > 0n) xs.push(M(Xm.c) + ' every month'); if (step) xs.push('the monthly extra ' + (step.kind === 'amt' ? 'rises by ' + M(step.c) + ' every loan year' : 'rises by ' + step.pct + ' % every loan year')); if (Xy.c > 0n) xs.push(M(Xy.c) + ' every ' + MON[ym.v - 1]); lumps.forEach(function (l) { xs.push(M(l.c) + ' in year ' + l.y + ', month ' + l.m + ' (payment ' + l.n + ')'); });
    st.push(base.steps[0]); st.push(base.steps[1]);
    st.push('Extra payments: ' + xs.join('; ') + '. ' + HOWCREDITED);
    if (step) st.push('Step-up: the extra monthly payment in loan year k is ' + (step.kind === 'amt' ? 'the base amount + (k − 1) × ' + M(step.c) : 'the previous year’s amount × (1 + ' + step.pct + ' %), rounded half up to the cent each year') + '. It applies to the monthly extra only.');
    st.push('Original loan: instalment ' + M(emi) + ' for ' + orig.length + ' payments, total interest ' + M(origInt) + ', paid off ' + out.orig.payoffDate + '.');
    st.push('Strategy A (keep the instalment, shorten the loan): the instalment stays ' + M(emi) + ' every month, so the extra principal makes each later payment repay more principal and less interest. The loan ends after ' + rA.length + ' payments on ' + out.A.payoffDate + ' (' + out.A.timeSaved + ' sooner), with total interest ' + M(rA[rA.length - 1].cumInterest) + ' and a final instalment of ' + M(rA[rA.length - 1].regular) + '.');
    st.push(firstEx ? 'Strategy B (lower the instalment, keep the term): after the first extra payment, at payment ' + firstEx.n + ' (' + fmtDate(firstEx.date) + '), the balance is ' + M(firstEx.close) + ' with ' + (n - firstEx.n) + ' payments remaining, so the instalment becomes ' + M(firstEx.close) + ' × ' + r12 + ' ÷ (1 − (1 + ' + r12 + ')^−' + (n - firstEx.n) + ') = ' + M(BigInt(log.length > 1 ? log[1].emi : 0)) + '. The instalment is recalculated again after every later extra payment (' + (log.length - 1) + (log.length === 2 ? ' change' : ' changes') + ' in all) and the loan ends on schedule' + (rB.length < n ? ', or earlier when the balance runs out, after ' + rB.length + ' payments' : ' after ' + rB.length + ' payments') + '. Total interest ' + M(rB[rB.length - 1].cumInterest) + '.' : 'Strategy B: no extra payment falls inside the loan, so nothing changes.');
    out.steps = st;
    var chk = [], ok = function (t, b) { chk.push([t, !!b]); };
    [['A', rA], ['B', rB], ['Original', orig]].forEach(function (z) { var rr = z[1], sP = sum(rr, 'principal'), sE = sum(rr, 'extra'), sI = sum(rr, 'interest'), sR = sum(rr, 'regular'), lastr = rr[rr.length - 1];
      ok(z[0] + ': principal repaid (instalments ' + M(sP) + ' + extra ' + M(sE) + ') equals the loan amount ' + M(P), sP + sE === P);
      ok(z[0] + ': the balance after the last payment is exactly zero, and every month opening − principal − extra = closing', lastr.close === 0n && rr.every(function (x) { return x.open - x.principal - x.extra === x.close && x.close >= 0n; }));
      ok(z[0] + ': total paid ' + M(sR + sE) + ' = principal ' + M(P) + ' + interest ' + M(sI), sR + sE === P + sI); });
    ok('Strategy A ends no later than the original loan, and Strategy B no later than the original term', rA.length <= orig.length && rB.length <= n);
    ok('Both strategies pay no more interest than the original loan', rA[rA.length - 1].cumInterest <= origInt && rB[rB.length - 1].cumInterest <= origInt);
    ok('The extra principal paid is the same total in the schedule and in the comparison (A ' + M(sum(rA, 'extra')) + ', B ' + M(sum(rB, 'extra')) + ')', out.A.extraTotal === num(sum(rA, 'extra')) && out.B.extraTotal === num(sum(rB, 'extra')));
    out.verify = chk; out.verifyOk = chk.every(function (x) { return x[1]; });
    out.summary = 'Extra payment comparison: loan ' + M(P) + ', ' + rate.pct + ' % a year, ' + span(n) + ' from ' + fmtDate(start) + '.\nOriginal: instalment ' + M(emi) + ', ' + orig.length + ' payments, interest ' + M(origInt) + ', paid off ' + out.orig.payoffDate + '.\nA (keep instalment): ' + rA.length + ' payments, interest ' + M(rA[rA.length - 1].cumInterest) + ' (saves ' + M(origInt - rA[rA.length - 1].cumInterest) + ', ' + out.A.timeSaved + ' sooner), paid off ' + out.A.payoffDate + '.\nB (lower instalment): instalment from ' + M(emi) + ' to ' + M(BigInt(log[log.length - 1].emi)) + ', ' + rB.length + ' payments, interest ' + M(rB[rB.length - 1].cumInterest) + ' (saves ' + M(origInt - rB[rB.length - 1].cumInterest) + '), paid off ' + out.B.payoffDate + '.';
    out.sentence = M(P) + ' at ' + rate.pct + ' % for ' + span(n) + ' with extra payments';
    if (wantTarget) out.target = targetOf();
    return out;
  }

  /* ---- Mode 05 (Loan Scenario Comparison): up to six scenarios on the same loan amount and start date, each run through solve() (the Mode 01 engine). ----
     compare({ amount, start, balanceAt, baseline, scenarios:[{ rate, years, months, monthlyExtra, yearlyExtra, lumpYear, lumpAmount }], fmt })
     A scenario's extra payments follow Mode 01: credited to principal after the instalment, the instalment unchanged, so extra payments shorten the loan. The yearly extra is paid in the month of the start date; a one-time payment is paid with the first payment of its loan year. */
  var MAXSCEN = 6;
  function compare(o) {
    o = o || {}; var fmt = typeof o.fmt === 'function' ? o.fmt : plain, list = o.scenarios || [], res = [], i, k, s, r, nm, lumps, y, bk, bi = 0, baseTxt;
    if (list.length < 2) return { ok: false, error: 'Add at least two scenarios to compare.' };
    if (list.length > MAXSCEN) return { ok: false, error: 'Compare up to ' + MAXSCEN + ' scenarios at a time.' };
    for (i = 0; i < list.length; i++) {
      s = list[i]; nm = String.fromCharCode(65 + i); lumps = [];
      if (!blank(s.lumpYear) || !blank(s.lumpAmount)) {
        y = parseWhole(s.lumpYear, 'The loan year of the one-time payment', 1, 100); if (!y.ok) return { ok: false, error: 'Scenario ' + nm + ': ' + y.error, scenario: i };
        lumps.push({ n: String((y.v - 1) * 12 + 1), amount: s.lumpAmount });
      }
      r = solve({ amount: o.amount, rate: s.rate, years: s.years, months: s.months, start: o.start, monthlyExtra: s.monthlyExtra, yearlyExtra: s.yearlyExtra, yearlyMonth: '', lumps: lumps, balanceAt: o.balanceAt, fmt: fmt });
      if (!r.ok) { var shared = /loan amount|start date/i.test(r.error || ''), cls = /payment number for the balance/i.test(r.error || ''); return { ok: false, error: (shared || cls || r.empty ? '' : 'Scenario ' + nm + ': ') + (r.error || ''), empty: r.empty, hint: r.hint, scenario: shared || cls ? undefined : i, shared: shared, balance: cls }; }
      res.push({ name: nm, r: r, s: s });
    }
    var P = res[0].r.principal, mon = ['', '', '', '', '', '', '', '', '', '', '', ''];
    bk = res[0].r.sel.n; baseTxt = blank(o.baseline) ? 0 : parseInt(o.baseline, 10); bi = baseTxt >= 0 && baseTxt < res.length ? baseTxt : 0;
    var base = res[bi].r, out = { ok: true, principal: P, startDate: res[0].r.startDate, balanceAt: bk, baseline: bi, baselineName: res[bi].name, scenarios: [], warnings: [] }, Y = 0;
    res.forEach(function (z, j) {
      var r2 = z.r, sc = z.s, mx = parseMoney(sc.monthlyExtra, '', true), yx = parseMoney(sc.yearlyExtra, '', true), ex = [], ann = annualBy(r2.rows, 'loan');
      if (mx.ok && mx.c > 0n) ex.push(fmt(mx.c) + ' every month'); if (yx.ok && yx.c > 0n) ex.push(fmt(yx.c) + ' every year'); if (!blank(sc.lumpAmount)) ex.push(fmt(parseMoney(sc.lumpAmount, '', false).c) + ' once, loan year ' + parseInt(sc.lumpYear, 10));
      var item = { name: z.name, rate: r2.rate, n: r2.n, termText: r2.termText, emi: r2.emi, monthlyExtra: mx.ok ? num(mx.c) : 0, outgo: r2.emi + (mx.ok ? num(mx.c) : 0), extrasText: ex.length ? ex.join('; ') : 'None', hasExtras: r2.hasExtras, actual: r2.actual, actualText: r2.actualText, totalInterest: r2.totalInterest, totalPaid: r2.totalPaid, extraTotal: r2.extraTotal, interestPct: Math.round(r2.totalInterest / P * 1000) / 10,
        payoffDate: r2.payoffDate, payoffISO: r2.rows[r2.rows.length - 1].iso, balance: r2.sel.balance, balanceBeyond: r2.sel.beyond, interestToDate: r2.sel.cumInterest, interestVsBase: base.totalInterest - r2.totalInterest, monthsVsBase: base.actual - r2.actual, timeVsBase: span(Math.abs(base.actual - r2.actual)), rows: r2.rows, annual: ann, warnings: r2.warnings, verifyOk: r2.verify.every(function (v) { return v[1]; }), verifyCount: r2.verify.length, summary: r2.summary };
      out.scenarios.push(item); out.warnings = out.warnings.concat(r2.warnings.map(function (w) { return 'Scenario ' + z.name + ': ' + w; })); if (ann.length > Y) Y = ann.length;
    });
    out.years = Y;
    out.series = out.scenarios.map(function (it) { var bal = [P], ci = [0], cp = [0], iy = [], py = []; for (var q = 0; q < Y; q++) { var a = it.annual[q]; bal.push(a ? a.close : 0); ci.push(a ? a.cumInterest : it.totalInterest); cp.push(a ? a.cumPrincipal : P); iy.push(a ? a.interest : 0); py.push(a ? a.principal + a.extra : 0); } return { balance: bal, cumInterest: ci, cumPrincipal: cp, interest: iy, principal: py }; });
    var low = function (key) { var m = Infinity, ix = []; out.scenarios.forEach(function (it) { if (it[key] < m) m = it[key]; }); out.scenarios.forEach(function (it, q) { if (it[key] === m) ix.push(q); }); return ix; };
    out.best = { interest: low('totalInterest'), instalment: low('emi'), outgo: low('outgo'), duration: low('actual') };
    var names = function (ix) { return ix.map(function (q) { return out.scenarios[q].name; }).join(' and '); }, M = fmt, f = function (c) { return M(BigInt(Math.round(c))); };
    var who = function (ix, one, many) { return (ix.length > 1 ? 'scenarios ' : 'scenario ') + names(ix) + (ix.length > 1 ? many : one); };
    out.headline = who(out.best.interest, ' has', ' have').replace(/^./, function (c) { return c.toUpperCase(); }) + ' the lowest total interest (' + f(out.scenarios[out.best.interest[0]].totalInterest) + '), ' + who(out.best.duration, ' repays', ' repay') + ' soonest (' + out.scenarios[out.best.duration[0]].actualText + ') and ' + who(out.best.instalment, ' has', ' have') + ' the lowest instalment (' + f(out.scenarios[out.best.instalment[0]].emi) + ').';
    var chk = [], ok = function (t, b) { chk.push([t, !!b]); };
    out.scenarios.forEach(function (it, q) {
      ok('Scenario ' + it.name + ': ' + it.verifyCount + ' loan checks agree (principal repaid equals the loan, the balance ends at zero, total paid equals principal plus interest, and more)', it.verifyOk);
      var ai = 0, ap = 0; it.annual.forEach(function (a) { ai += a.interest; ap += a.principal + a.extra; });
      ok('Scenario ' + it.name + ': the yearly interest ' + f(ai) + ' and principal ' + f(ap) + ' in the chart data add up to the total interest and the loan amount', ai === it.totalInterest && ap === P);
      var sr = out.series[q]; ok('Scenario ' + it.name + ': the balance starts at the loan amount and ends at zero', sr.balance[0] === P && sr.balance[sr.balance.length - 1] === 0);
    });
    ok('Every scenario is compared with scenario ' + out.baselineName + ': interest savings = ' + f(base.totalInterest) + ' minus the scenario’s interest', out.scenarios.every(function (it) { return it.interestVsBase === base.totalInterest - it.totalInterest; }));
    out.verify = chk; out.verifyOk = chk.every(function (v) { return v[1]; });
    out.summary = 'Loan scenario comparison: ' + f(P) + ' from ' + out.startDate + '.\n' + out.scenarios.map(function (it) { return 'Scenario ' + it.name + ': ' + it.rate + ' %, ' + it.termText + ', extra: ' + it.extrasText + ' → instalment ' + f(it.emi) + ', total interest ' + f(it.totalInterest) + ', total repayment ' + f(it.totalPaid) + ', ' + it.actualText + ', paid off ' + it.payoffDate + '.'; }).join('\n') + '\n' + out.headline;
    out.sentence = f(P) + ', ' + out.scenarios.length + ' scenarios';
    return out;
  }
  var api = { solve: solve, compare: compare, optimize: optimize, annualBy: annualBy, toAnnualCsv: toAnnualCsv, searchRows: searchRows, monthDetail: monthDetail, toCsv: toCsv, schedule: schedule, annual: annual, emiCents: emiCents, parseMoney: parseMoney, parseRate: parseRate, parseDate: parseDate, addMonths: addMonths, fmtDate: fmtDate, plain: plain, span: span, MAXN: MAXN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LoanAmort = api;
})(typeof self !== 'undefined' ? self : this);
