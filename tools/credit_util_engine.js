/* Elecmetric Credit Utilization Calculator: engine.
   Utilization = total outstanding revolving balance / total available credit limit x 100. It is NOT the debt-to-income ratio (which divides monthly
   debt PAYMENTS by income) and it is not a credit score. Money is held exactly in whole cents (BigInt). The ratio is an exact fraction returned in
   hundredths of a percent (h: 3333 = 33.33 %), rounded half up for display only. Bands (under 10, 10 to 30, 30 to 50, above 50 %) are decided on the exact
   fraction, never on the rounded figure. Pay-down amounts are rounded UP to the next cent so that the target is really met. */
(function (root) {
  'use strict';
  var MAXAMT = 100000000000n * 100n;
  function blank(s) { return s === undefined || s === null || String(s).trim() === ''; }
  function parseAmount(s, what) {
    if (blank(s)) return { ok: true, blank: true, c: 0n };
    var t = String(s).trim().replace(/^[₹$€£]\s*/, '').replace(/[,\s_]/g, '');
    if (/^-/.test(t)) return { ok: false, error: what + ' cannot be negative. Enter the amount as a positive number.' };
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: what + ' must be a number with at most two decimals, for example 150000 or 1,50,000.50.' };
    var p = t.split('.'), c = BigInt(p[0]) * 100n + BigInt(((p[1] || '') + '00').slice(0, 2));
    if (c > MAXAMT) return { ok: false, error: what + ' is above the limit of 100,000,000,000.' };
    return { ok: true, blank: false, c: c };
  }
  /* "30" or "12.5" -> hundredths of a percent (3000, 1250). 0 to 100, at most two decimals. */
  function parsePct(s, what) {
    if (blank(s)) return { ok: false, empty: true, error: what + ' is empty.' };
    var t = String(s).trim().replace(/%$/, '').replace(/\s/g, '');
    if (!/^\d+(\.\d{1,2})?$/.test(t)) return { ok: false, error: what + ' must be a percentage between 0 and 100 with at most two decimals.' };
    var p = t.split('.'), h = BigInt(p[0]) * 100n + BigInt(((p[1] || '') + '00').slice(0, 2));
    if (h > 10000n) return { ok: false, error: what + ' must be between 0 and 100.' };
    return { ok: true, h: h };
  }
  function divRound(n, d) { return (n * 2n + d) / (d * 2n); }
  function divCeil(n, d) { return (n + d - 1n) / d; }
  /* hundredths of a percent of balance/limit (limit > 0, balance >= 0) */
  function hOf(bal, lim) { return divRound(bal * 10000n, lim); }
  function band(bal, lim) { // exact comparisons: bal/lim against 10, 30, 50 %
    var x = bal * 100n;
    if (x < lim * 10n) return { id: 'under10', label: 'Under 10 %', note: 'Often described as a very low utilization.' };
    if (x <= lim * 30n) return { id: '10to30', label: '10 % to 30 %', note: 'The range commonly quoted as a comfortable level.' };
    if (x <= lim * 50n) return { id: '30to50', label: '30 % to 50 %', note: 'Higher than the commonly quoted 30 % guide.' };
    return { id: 'over50', label: 'Above 50 %', note: 'High. Lenders and score models commonly treat this as a warning sign.' };
  }
  function fmtPct(h) { var b = BigInt(h), neg = b < 0n, a = neg ? -b : b; return (neg ? '-' : '') + (a / 100n) + '.' + (a % 100n).toString().padStart(2, '0'); }
  function fmtAmt(c) { var b = BigInt(c), neg = b < 0n, a = neg ? -b : b; return (neg ? '-' : '') + (a / 100n) + '.' + (a % 100n).toString().padStart(2, '0'); }

  /* Pay-down needed to bring bal/lim to at most tgtH hundredths of a percent. */
  function payTo(bal, lim, tgtH) {
    var allowed = (lim * tgtH) / 10000n; // floor: balance must not exceed this
    var pay = bal > allowed ? bal - allowed : 0n;
    return { pay: pay, newBal: bal - pay, newRemaining: lim - (bal - pay), already: pay === 0n };
  }

  /* input: { cards:[{name, balance, limit}], other:'', totalLimit:'', targets:['30','10'], custom:'', whatIf:'' } -> result */
  function compute(inp) {
    var warnings = [], cards = [], i, c;
    var sumLim = 0n, sumBal = 0n, anyLimit = false;
    for (i = 0; i < (inp.cards || []).length; i++) {
      c = inp.cards[i]; var nm = (c.name && String(c.name).trim()) || ('Card ' + (i + 1));
      var b = parseAmount(c.balance, nm + ' balance'); if (!b.ok) return { ok: false, error: b.error };
      var l = parseAmount(c.limit, nm + ' limit'); if (!l.ok) return { ok: false, error: l.error };
      if (b.blank && l.blank) continue;
      cards.push({ name: nm, bal: b.c, lim: l.c, hasLimit: !l.blank });
      sumBal += b.c; if (!l.blank) { sumLim += l.c; anyLimit = true; }
    }
    var o = parseAmount(inp.other, 'Other revolving balances'); if (!o.ok) return { ok: false, error: o.error };
    var tl = parseAmount(inp.totalLimit, 'Total credit limit'); if (!tl.ok) return { ok: false, error: tl.error };
    sumBal += o.c;
    var limit, limitFrom;
    if (!tl.blank) {
      limit = tl.c; limitFrom = 'entered';
      if (anyLimit && sumLim > tl.c) warnings.push('The card limits add up to more than the total limit you entered, so the total you entered is used. Check which figure is right.');
      if (anyLimit && sumLim < tl.c) warnings.push('The total limit you entered is more than the card limits listed. The difference is treated as limit on revolving credit that is not listed above, so only listed cards get their own utilization.');
    } else if (anyLimit) { limit = sumLim; limitFrom = 'sum of the card limits'; } else { limit = 0n; limitFrom = 'none'; }
    if (sumBal === 0n && limit === 0n) return { ok: false, empty: true, error: 'Enter your total credit limit and your outstanding card balances.' };
    if (limit === 0n) return { ok: false, error: 'Utilization cannot be calculated without a credit limit. Enter the total limit, or a limit for each card. A limit of zero would mean dividing by zero.' };
    var h = hOf(sumBal, limit), over = sumBal > limit, bd = band(sumBal, limit);
    if (over) warnings.push('Your balance is above your credit limit (over-limit). Utilization is shown as calculated and can exceed 100 %.');
    var perCard = cards.map(function (k) {
      if (!k.hasLimit || k.lim === 0n) return { name: k.name, bal: k.bal, lim: k.lim, hasLimit: false, h: null, over: false, remaining: null, band: null };
      return { name: k.name, bal: k.bal, lim: k.lim, hasLimit: true, h: hOf(k.bal, k.lim), over: k.bal > k.lim, remaining: k.lim - k.bal, band: band(k.bal, k.lim) };
    });
    var r = { ok: true, warnings: warnings, limit: limit, limitFrom: limitFrom, balance: sumBal, other: o.c, h: h, remaining: limit - sumBal, over: over, band: bd, cards: perCard, scenarios: [], whatIf: null };
    var tg = (inp.targets || []).slice(); if (!blank(inp.custom)) tg.push(inp.custom);
    var seen = {};
    for (i = 0; i < tg.length; i++) {
      var p = parsePct(tg[i], 'Target utilization'); if (!p.ok) return { ok: false, error: p.error };
      if (seen[p.h]) continue; seen[p.h] = 1;
      var s = payTo(sumBal, limit, p.h); s.tgtH = p.h;
      s.perCard = perCard.filter(function (k) { return k.hasLimit; }).map(function (k) { var q = payTo(k.bal, k.lim, p.h); return { name: k.name, pay: q.pay, newBal: q.newBal }; });
      s.cardSum = s.perCard.reduce(function (a, k) { return a + k.pay; }, 0n);
      r.scenarios.push(s);
    }
    if (!blank(inp.whatIf)) {
      var w = parseAmount(inp.whatIf, 'Payment amount'); if (!w.ok) return { ok: false, error: w.error };
      var pay = w.c > sumBal ? sumBal : w.c, nb = sumBal - pay;
      r.whatIf = { paid: pay, capped: w.c > sumBal, newBal: nb, newH: hOf(nb, limit), newRemaining: limit - nb, band: band(nb, limit), dropH: h - hOf(nb, limit) };
    }
    return r;
  }
  var api = { compute: compute, parseAmount: parseAmount, parsePct: parsePct, fmtPct: fmtPct, fmtAmt: fmtAmt, band: band, payTo: payTo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CreditUtilEngine = api;
})(typeof window !== 'undefined' ? window : this);
