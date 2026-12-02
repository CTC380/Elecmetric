/* Elecmetric Ratio Calculator: exact engine for Mode 04 (Ratio Distribution).
   Splits a total in a ratio of two to twelve terms. Everything is exact rational arithmetic (BigInt numerator and denominator, tools/quad_engine.js), so the
   shares of the total are exact and always add back to the total. Two directions: share out a known total, or work back from one known share to the total.
   Rounding is explicit. "Largest remainder" (the default) rounds every share to the chosen decimal places and hands the leftover units to the shares with the
   largest rounded-off parts, so the rounded shares add up to the total exactly. "Round each share" rounds on its own and reports the rounding difference.
   "Exact" shows each share as an exact decimal where it terminates. A zero term gets a zero share.
   Works in Node (module.exports) and in the browser (global RatioDist, after Quad and Ratio). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var Rt = typeof require === 'function' && typeof module !== 'undefined' ? require('./ratio_engine.js') : root.Ratio;
  var R = Q.R, O = Q.ops, rs = Q.rs, mn = Q.mn;
  var MAXPLACES = 8;

  function fail(msg, field) { return { ok: false, error: msg, field: field || '' }; }
  function empty(hint, field) { return { ok: false, empty: true, error: hint, hint: hint, field: field || '' }; }
  function babs(x) { return x < 0n ? -x : x; }

  /* rational -> text with p decimals (rounded half away from zero), plain digits; returns {int, frac, neg} */
  function scaled(q, p) { var S = 10n ** BigInt(p), n = babs(q.n); return { v: (n * S * 2n + q.d) / (q.d * 2n), neg: q.n < 0n }; }
  function group(intStr, style) {
    if (style === 'none') return intStr;
    if (style === 'in') { if (intStr.length <= 3) return intStr; var h = intStr.slice(-3), r = intStr.slice(0, -3); return r.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + h; }
    return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function fixedText(q, p, style) {
    var s = scaled(q, p), S = 10n ** BigInt(p), ip = s.v / S, fp = String(s.v % S);
    if (p) fp = '0'.repeat(Math.max(0, p - fp.length)) + fp;
    return (s.neg && s.v !== 0n ? '-' : '') + group(String(ip), style) + (p ? '.' + fp : '');
  }
  /* number of decimal places of a terminating rational (null when it does not terminate) */
  function decPlaces(q) {
    var d = q.d, a = 0, b = 0; while (d % 2n === 0n) { d /= 2n; a++; } while (d % 5n === 0n) { d /= 5n; b++; }
    return d === 1n ? Math.max(a, b) : null;
  }
  /* exact decimal text when the decimal terminates within 12 places, otherwise rounded to p places and marked approximate */
  function exactDec(q, p, style) {
    var dp = decPlaces(q);
    if (dp !== null && dp <= 12) return { text: fixedText(q, dp, style), exact: true };
    return { text: fixedText(q, p, style), exact: false };
  }
  function pctText(q) { var x = O.mul(q, O.ri(100)), dp = decPlaces(x); if (dp !== null && dp <= 12) return fixedText(x, dp, 'none') + '%'; return '≈ ' + fixedText(x, 4, 'none') + '%'; }
  function lead(e) { return e.exact ? '' : '≈ '; }

  function parseLabels(text, n) {
    var s = String(text === undefined || text === null ? '' : text).replace(/[\u0000-\u001f\u007f]/g, ' ');
    var parts = s.split(/[,;\n]/).map(function (x) { return x.trim(); }).filter(function (x) { return x !== ''; });
    if (parts.length > n) return { error: 'You gave ' + parts.length + ' names but the ratio has ' + n + ' terms. Give one name per term, or leave the names empty.' };
    for (var i = 0; i < parts.length; i++) if (parts[i].length > 24) return { error: 'Each name can be at most 24 characters. “' + parts[i].slice(0, 24) + '…” is too long.' };
    var out = []; for (i = 0; i < n; i++) out.push(parts[i] || (i < 26 ? String.fromCharCode(65 + i) : 'T' + (i + 1)));
    return { labels: out, custom: parts.length > 0 };
  }
  function styleFor(unit, g) {
    if (g === 'none' || g === 'intl' || g === 'in') return g;
    return /^(₹|inr|rs\.?|rupees?)$/i.test(unit) ? 'in' : 'intl';
  }
  function money(txt, unit) {
    if (!unit) return txt;
    if (/^[₹$€£¥]$/.test(unit)) return (txt.charAt(0) === '-' ? '-' : '') + unit + txt.replace(/^-/, '');
    return txt + ' ' + unit;
  }

  function distribute(input) {
    input = input || {};
    var mode = input.mode === 'known' ? 'known' : 'total';
    var places = input.places === undefined || input.places === '' || input.places === null ? 2 : Number(input.places);
    if (!isFinite(places) || places !== Math.floor(places) || places < 0 || places > MAXPLACES) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.', 'places');
    var policy = input.policy === 'round' || input.policy === 'exact' ? input.policy : 'largest';
    var unit = String(input.unit === undefined || input.unit === null ? '' : input.unit).replace(/[\u0000-\u001f\u007f<>&"]/g, '').trim();
    if (unit.length > 12) return fail('The unit can be at most 12 characters.', 'unit');
    var style = styleFor(unit, input.grouping || 'auto');

    var pt = Rt.parseTerms(input.ratio);
    if (!pt.ok) { pt.field = 'ratio'; return pt; }
    var T = pt.terms, n = T.length, i, j;
    if (T.every(function (t) { return O.isZero(t.q); })) return fail('At least one term must be greater than 0. A ratio of all zeros cannot share out a total.', 'ratio');
    var simp = Rt.simplify({ ratio: input.ratio });
    if (!simp.ok) return simp;
    var parts = simp.simplified.map(function (s) { return BigInt(s); }), P = BigInt(simp.total);
    var lb = parseLabels(input.labels, n);
    if (lb.error) return fail(lb.error, 'labels');
    var labels = lb.labels;

    /* the total (or the known share) */
    var which = 0, valueText = '', total;
    if (mode === 'known') {
      which = Number(input.which === undefined || input.which === '' ? 1 : input.which);
      if (!isFinite(which) || which !== Math.floor(which) || which < 1 || which > n) return fail('Choose which term the known amount belongs to, from 1 to ' + n + '.', 'which');
      if (parts[which - 1] === 0n) return fail('The known amount belongs to a term of 0, so it cannot tell the total. Choose a term above 0.', 'which');
      var pk = Q.parseNum(input.known); if (pk.empty) return empty('Enter the amount that one share is known to be.', 'known');
      if (pk.error) return fail('Known amount: ' + pk.error, 'known');
      if (O.sgn(pk.v) < 0) return fail('The known amount cannot be negative. Enter it as a positive amount.', 'known');
      valueText = String(input.known).trim();
      total = O.div(O.mul(pk.v, O.ri(P)), O.ri(parts[which - 1]));
    } else {
      var ptot = Q.parseNum(input.total); if (ptot.empty) return empty('Enter the total amount to share out, for example 90000.', 'total');
      if (ptot.error) return fail('Total: ' + ptot.error, 'total');
      if (O.sgn(ptot.v) < 0) return fail('The total cannot be negative. Enter the amount to share out as a positive number.', 'total');
      total = ptot.v; valueText = String(input.total).trim();
    }
    var totalExact = decPlaces(total) !== null && decPlaces(total) <= 12;

    /* exact shares */
    var exact = parts.map(function (p) { return O.div(O.mul(total, O.ri(p)), O.ri(P)); });
    var frac = parts.map(function (p) { return R(p, P); });

    /* final (rounded) shares, in integer units of 10^-E */
    var E = places, units = null, plain = null, adjustedIdx = [], roundedTotalNote = '';
    var S10 = function (e) { return 10n ** BigInt(e); };
    function roundUnits(q, e) { return scaled(q, e).v; }
    if (policy === 'largest') {
      var dpT = decPlaces(total); if (dpT !== null && dpT <= MAXPLACES && dpT > E) E = dpT;
      var N = roundUnits(total, E);
      if (R(N, S10(E)).n !== total.n || R(N, S10(E)).d !== total.d) roundedTotalNote = 'The total ' + fixedText(total, E, 'none') + ' is not a whole number of ' + (E ? '10^-' + E : 'whole') + ' units, so it was rounded to ' + E + ' decimal places before sharing the units.';
      var base = [], rem = [], sumB = 0n;
      for (i = 0; i < n; i++) { var scl = O.mul(exact[i], O.ri(S10(E))); var fl = scl.n / scl.d; base.push(fl); rem.push(O.sub(scl, O.ri(fl))); sumB += fl; }
      var left = N - sumB; if (left < 0n) left = 0n;
      var order = []; for (i = 0; i < n; i++) if (parts[i] !== 0n) order.push(i);
      order.sort(function (a, b) { var c = rem[a].n * rem[b].d - rem[b].n * rem[a].d; return c > 0n ? -1 : c < 0n ? 1 : a - b; });
      units = base.slice(); for (i = 0; i < order.length && BigInt(i) < left; i++) { units[order[i]] += 1n; }
      plain = exact.map(function (q) { return roundUnits(q, E); });
      for (i = 0; i < n; i++) if (units[i] !== plain[i]) adjustedIdx.push(i);
    } else if (policy === 'round') {
      units = exact.map(function (q) { return roundUnits(q, E); }); plain = units;
    }
    var finals = units ? units.map(function (u) { return R(u, S10(E)); }) : exact;
    var finalSum = finals.reduce(function (a, q) { return O.add(a, q); }, O.ri(0));
    var diff = O.sub(finalSum, total);

    /* display */
    function showAmt(q, e) { return money(fixedText(q, e, style), unit); }
    var shares = [];
    for (i = 0; i < n; i++) {
      var ed = exactDec(exact[i], E, style);
      var finalText = policy === 'exact' ? (ed.exact ? '' : '\u2248 ') + money(ed.text, unit) : showAmt(finals[i], E);
      shares.push({ label: labels[i], term: T[i].text, part: String(parts[i]), fraction: rs(frac[i]), percent: pctText(frac[i]), exactFrac: rs(exact[i]), exactText: (ed.exact ? '' : '≈ ') + money(ed.text, unit),
        final: finalText, finalUnits: units ? String(units[i]) : null, adjusted: adjustedIdx.indexOf(i) >= 0 });
    }
    var totalDec = exactDec(total, Math.max(E, 2), style);
    var totalText = (totalDec.exact ? '' : '≈ ') + money(totalDec.text, unit);

    /* working */
    var steps = [];
    var partsText = parts.map(String).join(' + ');
    steps.push(simp.already ? 'The ratio ' + simp.ratioText + ' is already in simplest form, so the shares are ' + parts.map(String).join(', ') + ' parts.' : 'The ratio ' + simp.enteredText + ' simplifies to ' + simp.ratioText + ', so the shares are ' + parts.map(String).join(', ') + ' parts.');
    steps.push('Total number of parts = ' + partsText + ' = ' + P + '.');
    if (mode === 'known') {
      steps.push('The known amount ' + money(valueText, unit) + ' is the share of ' + labels[which - 1] + ', which is ' + parts[which - 1] + ' of the ' + P + ' parts.');
      steps.push('One part = ' + valueText + ' ÷ ' + parts[which - 1] + ' = ' + rs(O.div(Q.parseNum(input.known).v, O.ri(parts[which - 1]))) + '. Total = one part × ' + P + ' = ' + rs(total) + ' (' + totalText + ').');
    } else steps.push('Total to share out = ' + totalText + '.');
    for (i = 0; i < n; i++) steps.push(labels[i] + ' = ' + rs(total) + ' × ' + parts[i] + '/' + P + ' = ' + rs(exact[i]) + (decPlaces(exact[i]) !== null && decPlaces(exact[i]) <= 12 ? '' : ' (' + shares[i].exactText + ')') + '.');
    if (policy === 'largest') steps.push('Rounded to ' + E + ' decimal places with the largest-remainder method: every share is rounded down, then the units still unassigned go, one each, to the shares with the largest rounded-off parts' + (adjustedIdx.length ? ' (' + adjustedIdx.map(function (k) { return labels[k]; }).join(', ') + ' got an extra unit).' : ' (no share needed an extra unit).'));
    else if (policy === 'round') steps.push('Each share was rounded to ' + E + ' decimal places on its own' + (O.isZero(diff) ? ' and the rounded shares still add up to the total.' : ', so the rounded shares add up to ' + showAmt(finalSum, E) + ', which differs from the total by ' + showAmt(diff, E) + '.'));
    else steps.push('Shares are shown exactly where the decimal ends and rounded (≈) where it does not; no rounding is applied to the calculation.');
    steps.push('Check: ' + shares.map(function (s) { return s.final; }).join(' + ') + ' = ' + (policy === 'exact' ? totalText : showAmt(finalSum, E)) + '.');

    /* exact checks */
    var verify = [], ok = true;
    function chk(label, v) { verify.push([label, !!v]); if (!v) ok = false; }
    var sumExact = exact.reduce(function (a, q) { return O.add(a, q); }, O.ri(0));
    chk('The exact shares add up to the total exactly', O.eq(sumExact, total));
    var fsum = frac.reduce(function (a, q) { return O.add(a, q); }, O.ri(0));
    chk('The fractions of the total add up to exactly 1 (100%)', O.eq(fsum, O.ri(1)));
    var prop = true; for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) if (!O.eq(O.mul(exact[i], O.ri(parts[j])), O.mul(exact[j], O.ri(parts[i])))) prop = false;
    chk('Every pair of shares is in the ratio you entered (cross-multiplication)', prop);
    chk('No share is negative and a zero term has a zero share', exact.every(function (q, k) { return O.sgn(q) >= 0 && (parts[k] !== 0n || O.isZero(q)); }));
    if (policy === 'largest') chk('The rounded shares add up to the total at ' + E + ' decimal places', O.isZero(diff));
    if (mode === 'known') chk('The known share equals the amount you entered', O.eq(exact[which - 1], Q.parseNum(input.known).v));

    var notes = [], warnings = [];
    notes.push('A ratio of ' + simp.ratioText + ' shares a total in parts: each share is its term divided by the sum of all the terms. This is part to whole, which is different from comparing one term with another.');
    if (roundedTotalNote) warnings.push(roundedTotalNote);
    if (policy === 'largest' && E > places) warnings.push('The total has ' + E + ' decimal places, so the shares are shown to ' + E + ' places instead of ' + places + ' to keep the total exact.');
    if (policy === 'round' && !O.isZero(diff)) warnings.push('Rounding each share on its own made the shares add up to ' + showAmt(finalSum, E) + ' instead of ' + totalText + '. Use the largest-remainder method if the shares must add up exactly.');
    if (T.some(function (t) { return O.isZero(t.q); })) warnings.push('A term of 0 receives a share of 0.');
    if (mode === 'known' && !totalExact) warnings.push('The total works out to a repeating decimal, so it is shown rounded.');
    if (policy === 'largest' && adjustedIdx.length) warnings.push('To make the rounded shares add up to the total, ' + adjustedIdx.map(function (k) { return labels[k]; }).join(', ') + (adjustedIdx.length > 1 ? ' were' : ' was') + ' rounded up where ordinary rounding would have rounded down.');

    var headline = shares.map(function (s) { return s.label + ' ' + s.final; }).join(' : ');
    var L2 = ['Ratio: ' + simp.enteredText + (simp.already ? '' : ' = ' + simp.ratioText), 'Total parts: ' + P, (mode === 'known' ? 'Known share: ' + labels[which - 1] + ' = ' + money(valueText, unit) + '; total = ' : 'Total: ') + totalText];
    shares.forEach(function (s) { L2.push(s.label + ': ' + s.final + ' (' + s.fraction + ' of the total, ' + s.percent + ')'); });
    L2.push('Rounding: ' + (policy === 'largest' ? 'largest remainder at ' + E + ' decimal places' : policy === 'round' ? 'each share rounded to ' + E + ' decimal places' : 'exact where the decimal ends'));

    return {
      ok: true, mode: mode, n: n, policy: policy, places: E, ratioText: simp.ratioText, enteredText: simp.enteredText, already: simp.already, parts: parts.map(String), partsTotal: String(P), partsText: partsText,
      total: rs(total), totalText: totalText, totalIsExact: totalExact, which: which, shares: shares, finalSum: rs(finalSum), finalSumText: fixedText(finalSum, Math.max(E, 2), 'none'), difference: rs(diff), sumsToTotal: O.isZero(diff) || policy === 'exact',
      adjusted: adjustedIdx.map(function (k) { return labels[k]; }), headline: headline, steps: steps, verify: verify, verifyOk: ok, notes: notes, warnings: warnings, summary: L2.join('\n'), unit: unit
    };
  }

  var api = { distribute: distribute, MAXPLACES: MAXPLACES, fixedText: fixedText, group: group, decPlaces: decPlaces, mn: mn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RatioDist = api;
})(typeof self !== 'undefined' ? self : this);
