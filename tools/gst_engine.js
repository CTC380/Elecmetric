/* Elecmetric GST Calculator, shared arithmetic engine (Mode 01 uses calcAdd).
   Exact integer arithmetic (BigInt): amounts in paise, rates in 1/10,000 of a percent. No floating point anywhere.
   Rounding: GST is rounded half-up to the nearest paise, once per calculation. The engine knows nothing about rate
   classification: that lives in gst-rates.js so the arithmetic stays stable when notifications change. */
(function (root) {
  'use strict';
  var MAX_INT_DIGITS = 13, MAX_AMT_FRAC = 2, MAX_RATE_FRAC = 4;
  function clean(s) { return String(s === undefined || s === null ? '' : s).replace(/[\s,\u20B9]/g, '').replace(/^rs\.?/i, ''); }
  function parse(s, maxFrac, label) {
    var t = clean(s);
    if (t === '') return { empty: true };
    if (/^[-\u2212]/.test(t)) return { error: label + ' cannot be negative.' };
    if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return { error: label + ' must be a number, for example 10000 or 2499.50.' };
    var p = t.split('.'), ip = p[0] || '0', fp = p[1] || '';
    fp = fp.replace(/0+$/, '');
    if (ip.replace(/^0+/, '').length > MAX_INT_DIGITS) return { error: label + ' is too large. Enter up to ' + MAX_INT_DIGITS + ' digits before the decimal point.' };
    if (fp.length > maxFrac) return { error: label + ' can have at most ' + maxFrac + ' decimal places.' };
    while (fp.length < maxFrac) fp += '0';
    return { v: BigInt(ip + fp) };
  }
  function group(intStr) { // Indian grouping: 12,34,56,789
    if (intStr.length <= 3) return intStr;
    var last3 = intStr.slice(-3), rest = intStr.slice(0, -3);
    return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
  }
  function paise(n) { // BigInt paise -> '1,234.50'
    var neg = n < 0n; if (neg) n = -n;
    var s = n.toString(); while (s.length < 3) s = '0' + s;
    return (neg ? '-' : '') + group(s.slice(0, -2)) + '.' + s.slice(-2);
  }
  function rupeesExact(num, den10) { // num / 10^den10 as trimmed decimal string
    var s = num.toString(), neg = s[0] === '-'; if (neg) s = s.slice(1);
    while (s.length <= den10) s = '0' + s;
    var i = s.slice(0, s.length - den10), f = s.slice(s.length - den10).replace(/0+$/, '');
    return (neg ? '-' : '') + group(i) + (f ? '.' + f : '');
  }
  function rateText(R) { // rate in 1/10000 % -> '0.25'
    var s = R.toString(); while (s.length < 5) s = '0' + s;
    var i = s.slice(0, -4), f = s.slice(-4).replace(/0+$/, '');
    return i + (f ? '.' + f : '');
  }
  function roundHalfUp(num, den) { return (num * 2n + den) / (2n * den); } // num >= 0
  /* Mode 01: add GST to a taxable (GST-exclusive) amount. */
  function calcAdd(inp) {
    var a = parse(inp.amount, MAX_AMT_FRAC, 'Amount'), r = parse(inp.rate, MAX_RATE_FRAC, 'GST rate');
    if (a.error) return { ok: false, error: a.error };
    if (r.error) return { ok: false, error: r.error };
    if (a.empty || r.empty) return { ok: false, empty: true, hint: a.empty ? 'Enter the taxable amount in rupees.' : 'Choose a GST rate or enter your own.' };
    var A = a.v, R = r.v;
    if (R > 1000000n) return { ok: false, error: 'GST rate must be between 0% and 100%.' };
    var prod = A * R, DEN = 1000000n;               // exact GST in paise = A*R / 1e6
    var gst = roundHalfUp(prod, DEN), total = A + gst, isExact = prod % DEN === 0n;
    var amtS = paise(A), gstS = paise(gst), totS = paise(total), rS = rateText(R);
    var steps = [
      'Taxable value = \u20B9' + amtS,
      'GST rate = ' + rS + '%',
      'GST = ' + amtS + ' \u00D7 ' + rS + ' \u00F7 100 = \u20B9' + (isExact ? gstS : rupeesExact(prod, 8) + ' \u2248 \u20B9' + gstS + ' (rounded to the nearest paisa)'),
      'Total = ' + amtS + ' + ' + gstS + ' = \u20B9' + totS
    ];
    return { ok: true, rate: rS, taxable: amtS, gst: gstS, total: totS, exact: isExact,
      gstExact: isExact ? gstS : rupeesExact(prod, 8), paise: { taxable: A.toString(), gst: gst.toString(), total: total.toString() },
      steps: steps, formula: 'GST = A \u00D7 R \u00F7 100;  Total = A + GST',
      sentence: '\u20B9' + amtS + ' plus ' + rS + '% GST = \u20B9' + totS + ' (GST \u20B9' + gstS + ')' };
  }

  function decStr(num, den, places) { // num/den (BigInt, num>=0) truncated to `places` decimals, Indian grouping, trailing zeros trimmed
    var sc = 10n ** BigInt(places), q = (num * sc) / den, st = q.toString(); while (st.length <= places) st = '0' + st;
    var i = st.slice(0, st.length - places), f = st.slice(st.length - places).replace(/0+$/, ''); return group(i) + (f ? '.' + f : '');
  }
  /* Mode 02: remove GST from a GST-inclusive amount. Taxable = G x 100 / (100 + R), rounded half-up to the paisa; GST = G - Taxable,
     so the two parts always add back to the amount entered exactly. */
  function calcInc(inp) {
    var a = parse(inp.amount, MAX_AMT_FRAC, 'Amount'), r = parse(inp.rate, MAX_RATE_FRAC, 'GST rate');
    if (a.error) return { ok: false, error: a.error };
    if (r.error) return { ok: false, error: r.error };
    if (a.empty || r.empty) return { ok: false, empty: true, hint: a.empty ? 'Enter the GST-inclusive amount in rupees.' : 'Choose a GST rate or enter your own.' };
    var Gp = a.v, R = r.v;
    if (R > 1000000n) return { ok: false, error: 'GST rate must be between 0% and 100%.' };
    var den = 1000000n + R, num = Gp * 1000000n, base = roundHalfUp(num, den), gst = Gp - base, isExact = num % den === 0n;
    var gS = paise(Gp), bS = paise(base), tS = paise(gst), rS = rateText(R);
    var baseExact = isExact ? bS : decStr(num, den * 100n, 6);
    var steps = [
      'GST-inclusive amount = \u20B9' + gS,
      'GST rate = ' + rS + '%',
      'Taxable value = ' + gS + ' \u00D7 100 \u00F7 (100 + ' + rS + ') = \u20B9' + (isExact ? bS : baseExact + ' \u2248 \u20B9' + bS + ' (rounded to the nearest paisa)'),
      'GST = ' + gS + ' \u2212 ' + bS + ' = \u20B9' + tS,
      'Check: ' + bS + ' + ' + tS + ' = ' + gS
    ];
    return { ok: true, rate: rS, inclusive: gS, taxable: bS, gst: tS, total: gS, exact: isExact, baseExact: baseExact,
      paise: { inclusive: Gp.toString(), taxable: base.toString(), gst: gst.toString() }, steps: steps,
      formula: 'Taxable = G \u00D7 100 \u00F7 (100 + R);  GST = G \u2212 Taxable',
      sentence: '\u20B9' + gS + ' including ' + rS + '% GST = \u20B9' + bS + ' + GST \u20B9' + tS };
  }

  function halfRateText(R) { // R in 1/10,000 %; R/2 shown exactly, up to 5 decimals
    var s = (R * 5n).toString(); while (s.length < 6) s = '0' + s;
    var i = s.slice(0, -5), f = s.slice(-5).replace(/0+$/, ''); return i + (f ? '.' + f : '');
  }
  /* Mode 03: split GST into tax heads. Total GST comes from Mode 01 (add) or Mode 02 (remove), so totals agree across modes and the parts add back to the
     amount. Within a state or union territory: CGST = floor(GST / 2) in paise and SGST (or UTGST) = GST - CGST, so when the total GST is an odd number of
     paise the state or UT head carries the extra paisa. Inter-state: IGST = GST. supply: 'intra' (CGST + SGST), 'ut' (CGST + UTGST), 'inter' (IGST). */
  function calcSplit(inp) {
    var kind = inp.kind === 'incl' ? 'incl' : 'add', supply = inp.supply === 'inter' || inp.supply === 'ut' ? inp.supply : 'intra';
    var b = kind === 'incl' ? calcInc(inp) : calcAdd(inp); if (!b.ok) return b;
    var R = parse(inp.rate, MAX_RATE_FRAC, 'GST rate').v, g = BigInt(b.paise.gst), heads, steps = b.steps.slice(), odd = false, half = halfRateText(R);
    if (supply === 'inter') { heads = [{ name: 'IGST', rate: b.rate, paise: g }]; steps.push('Inter-state supply: the whole GST is IGST at ' + b.rate + '% = \u20B9' + paise(g)); }
    else {
      var c = g / 2n, s2 = g - c, n2 = supply === 'ut' ? 'UTGST' : 'SGST'; odd = g % 2n === 1n;
      heads = [{ name: 'CGST', rate: half, paise: c }, { name: n2, rate: half, paise: s2 }];
      steps.push((supply === 'ut' ? 'Supply within a union territory' : 'Supply within one state') + ': GST splits into CGST and ' + n2 + ' at ' + half + '% each (half of ' + b.rate + '%)',
        'CGST = ' + paise(g) + ' \u00F7 2 = \u20B9' + paise(c) + (odd ? ' (rounded down)' : ''), n2 + ' = ' + paise(g) + ' \u2212 ' + paise(c) + ' = \u20B9' + paise(s2) + (odd ? ' (carries the extra paisa)' : ''));
    }
    var hs = heads.map(function (h) { return { name: h.name, rate: h.rate, amount: paise(h.paise), paise: h.paise.toString() }; });
    steps.push('Check: ' + hs.map(function (h) { return h.amount; }).join(' + ') + ' = ' + b.gst);
    var where = supply === 'inter' ? 'inter-state' : supply === 'ut' ? 'within a union territory' : 'within a state', hl = hs.map(function (h) { return h.name + ' \u20B9' + h.amount; }).join(' + ');
    return { ok: true, kind: kind, supply: supply, rate: b.rate, taxable: b.taxable, gst: b.gst, total: b.total, inclusive: kind === 'incl' ? b.inclusive : b.total, heads: hs, odd: odd, exact: b.exact, gstExact: b.gstExact, baseExact: b.baseExact,
      paise: b.paise, steps: steps, formula: supply === 'inter' ? 'IGST = GST = Taxable \u00D7 R \u00F7 100' : 'CGST = GST \u00F7 2;  ' + (supply === 'ut' ? 'UTGST' : 'SGST') + ' = GST \u2212 CGST',
      sentence: kind === 'incl' ? '\u20B9' + b.inclusive + ' including ' + b.rate + '% GST, ' + where + ': taxable \u20B9' + b.taxable + ' + ' + hl : '\u20B9' + b.taxable + ' plus ' + b.rate + '% GST, ' + where + ': ' + hl + ' = GST \u20B9' + b.gst + ', total \u20B9' + b.total };
  }

  function ceilDiv(a, b) { return (a + b - 1n) / b; } // a >= 0, b > 0
  function pct6(num, den) { // num/den as a percentage string rounded half-up to 6 decimals; exact flag if no rounding was needed
    var big = num * 1000000n, sc = roundHalfUp(big, den), st = sc.toString(); while (st.length < 7) st = '0' + st;
    var i = st.slice(0, -6), f = st.slice(-6).replace(/0+$/, ''); return { text: group(i) + (f ? '.' + f : ''), exact: big % den === 0n };
  }
  /* Mode 04: reverse GST. given: 'incl_rate' (final price + rate), 'gst_rate' (GST amount + rate), 'tax_gst' (taxable + GST), 'incl_gst' (final + GST), 'tax_incl' (taxable + final).
     inp.a and inp.b are the two known values in the order named; inp.presets is an optional list of rate strings used only to report which of them reproduce the GST.
     Cases that find a rate report the exact rate (6 decimals, half-up) and which preset rates are consistent with the paise-rounded amounts. */
  function calcReverse(inp) {
    var g = inp.given, P = inp.presets || [];
    if (g === 'incl_rate') { var x = calcInc({ amount: inp.a, rate: inp.b }); if (x.ok) x.given = g; return x; }
    var L = { gst_rate: ['GST amount', 'GST rate'], tax_gst: ['Taxable value', 'GST amount'], incl_gst: ['GST-inclusive amount', 'GST amount'], tax_incl: ['Taxable value', 'GST-inclusive amount'] }[g];
    if (!L) return { ok: false, error: 'Choose what you know.' };
    var a = parse(inp.a, MAX_AMT_FRAC, L[0]), b = parse(inp.b, g === 'gst_rate' ? MAX_RATE_FRAC : MAX_AMT_FRAC, L[1]);
    if (a.error) return { ok: false, error: a.error }; if (b.error) return { ok: false, error: b.error };
    if (a.empty || b.empty) return { ok: false, empty: true, hint: a.empty ? 'Enter the ' + L[0].toLowerCase() + ' in rupees.' : (g === 'gst_rate' ? 'Choose a GST rate or enter your own.' : 'Enter the ' + L[1].toLowerCase() + ' in rupees.') };
    var T, Gv, F, steps, rng = null;
    if (g === 'gst_rate') {
      Gv = a.v; var R = b.v;
      if (R > 1000000n) return { ok: false, error: 'GST rate must be between 0% and 100%.' };
      if (R === 0n) return { ok: false, error: 'At a 0% rate there is no GST, so the taxable value cannot be found from the GST amount.' };
      if (Gv === 0n) return { ok: false, error: 'The GST amount must be more than 0 to work back to a taxable value.' };
      T = roundHalfUp(Gv * 1000000n, R); F = T + Gv;
      if (F >= 10n ** BigInt(MAX_INT_DIGITS + 2)) return { ok: false, error: 'The taxable value works out larger than this calculator can show. Check the GST amount and the rate.' };
      var lo = ceilDiv((2n * Gv - 1n) * 1000000n, 2n * R), hi = ceilDiv((2n * Gv + 1n) * 1000000n, 2n * R) - 1n; rng = { lo: lo, hi: hi };
      var chkG = roundHalfUp(T * R, 1000000n), rS = rateText(R), exact = (Gv * 1000000n) % R === 0n;
      steps = ['GST amount = \u20B9' + paise(Gv), 'GST rate = ' + rS + '%',
        'Taxable value = ' + paise(Gv) + ' \u00D7 100 \u00F7 ' + rS + ' = \u20B9' + (exact ? paise(T) : decStr(Gv * 1000000n, R * 100n, 6) + ' \u2248 \u20B9' + paise(T) + ' (rounded to the nearest paisa)'),
        'Total including GST = ' + paise(T) + ' + ' + paise(Gv) + ' = \u20B9' + paise(F),
        'Check: ' + paise(T) + ' \u00D7 ' + rS + ' \u00F7 100 gives GST \u20B9' + paise(chkG) + (chkG === Gv ? ', the GST you entered' : ', not the GST you entered')];
      if (hi > lo) steps.push('GST is rounded to the paisa, so any taxable value from \u20B9' + paise(lo) + ' to \u20B9' + paise(hi) + ' gives \u20B9' + paise(Gv) + ' of GST at ' + rS + '%');
      return { ok: true, given: g, rate: rS, rateExact: true, matches: [], taxable: paise(T), gst: paise(Gv), total: paise(F), exact: exact, range: hi > lo ? { lo: paise(lo), hi: paise(hi) } : null,
        paise: { taxable: T.toString(), gst: Gv.toString(), total: F.toString() }, steps: steps, formula: 'Taxable = GST \u00D7 100 \u00F7 R;  Total = Taxable + GST',
        sentence: '\u20B9' + paise(Gv) + ' of GST at ' + rS + '% means a taxable value of \u20B9' + paise(T) + (exact ? '' : ' (about)') + ' and a total of \u20B9' + paise(F) };
    }
    var pre;
    if (g === 'tax_gst') { T = a.v; Gv = b.v; F = T + Gv; pre = ['Taxable value = \u20B9' + paise(T), 'GST amount = \u20B9' + paise(Gv)]; }
    else if (g === 'incl_gst') { F = a.v; Gv = b.v; if (Gv >= F) return { ok: false, error: 'The GST amount must be less than the GST-inclusive amount.' }; T = F - Gv; pre = ['GST-inclusive amount = \u20B9' + paise(F), 'GST amount = \u20B9' + paise(Gv), 'Taxable value = ' + paise(F) + ' \u2212 ' + paise(Gv) + ' = \u20B9' + paise(T)]; }
    else { T = a.v; F = b.v; if (F < T) return { ok: false, error: 'The GST-inclusive amount cannot be less than the taxable value.' }; Gv = F - T; pre = ['Taxable value = \u20B9' + paise(T), 'GST-inclusive amount = \u20B9' + paise(F), 'GST = ' + paise(F) + ' \u2212 ' + paise(T) + ' = \u20B9' + paise(Gv)]; }
    if (T === 0n) return { ok: false, error: 'The taxable value must be more than 0 to work out a rate.' };
    var rt = pct6(Gv * 100n, T), m = P.filter(function (q) { var c = calcAdd({ amount: paise(T).replace(/,/g, ''), rate: q }); return c.ok && c.paise.gst === Gv.toString(); });
    steps = pre.concat(['GST rate = ' + paise(Gv) + ' \u00F7 ' + paise(T) + ' \u00D7 100 = ' + (rt.exact ? '' : '\u2248 ') + rt.text + '%',
      m.length ? 'Rate check: ' + m.map(function (q) { return rateText(parse(q, MAX_RATE_FRAC, 'r').v) + '%'; }).join(', ') + ' applied to \u20B9' + paise(T) + ' gives exactly \u20B9' + paise(Gv) + ' of GST' : 'Rate check: no preset rate gives exactly \u20B9' + paise(Gv) + ' of GST on \u20B9' + paise(T)]);
    return { ok: true, given: g, rate: rt.text, rateExact: rt.exact, matches: m.map(function (q) { return rateText(parse(q, MAX_RATE_FRAC, 'r').v); }), taxable: paise(T), gst: paise(Gv), total: paise(F), exact: true, range: null,
      paise: { taxable: T.toString(), gst: Gv.toString(), total: F.toString() }, steps: steps, formula: 'Rate = GST \u00F7 Taxable \u00D7 100',
      sentence: 'Taxable \u20B9' + paise(T) + ' and GST \u20B9' + paise(Gv) + ' mean a GST rate of ' + (rt.exact ? '' : '\u2248 ') + rt.text + '% (total \u20B9' + paise(F) + ')' };
  }

  function fmtDec(v, scale, minFrac) { // BigInt v scaled by 10^scale -> '1,234.5' (grouped, trailing zeros trimmed down to minFrac decimals)
    var st = v.toString(); while (st.length <= scale) st = '0' + st;
    var i = st.slice(0, st.length - scale), f = st.slice(st.length - scale).replace(/0+$/, ''); while (f.length < (minFrac || 0)) f += '0'; return group(i) + (f ? '.' + f : '');
  }
  /* Mode 05: multi-item invoice. Each line: qty (3 decimals), unit price (4 decimals), optional discount (% or rupees), GST rate, optional description and HSN/SAC.
     Rules (all exact, BigInt): line amount = qty x price rounded half-up to the paisa; percentage discount = amount x D / 100 rounded half-up; taxable value = amount - discount;
     exclusive prices: GST = taxable x R / 100 rounded half-up, line total = taxable + GST; inclusive prices (amount includes GST): taxable = net x 100 / (100 + R) rounded half-up, GST = net - taxable,
     line total = net. Tax heads are formed per rate group on the group's total GST (CGST = floor(GST / 2), SGST or UTGST = the rest; IGST = GST). Optional round-off to the whole rupee, half up. */
  function calcInvoice(inp) {
    var lines = inp.lines || [], mode = inp.mode === 'incl' ? 'incl' : 'excl', supply = inp.supply === 'inter' || inp.supply === 'ut' ? inp.supply : 'intra', MAXL = 50, LIM = 10n ** BigInt(MAX_INT_DIGITS + 2);
    if (lines.length > MAXL) return { ok: false, error: 'An invoice can have up to ' + MAXL + ' lines.' };
    var out = [], gmap = {}, order = [], tot = { gross: 0n, disc: 0n, taxable: 0n, gst: 0n, total: 0n };
    for (var i = 0; i < lines.length; i++) {
      var L = lines[i], n = i + 1, pre = 'Line ' + n + ' ', blank = function (v) { return String(v === undefined || v === null ? '' : v).trim() === ''; };
      if (blank(L.qty) && blank(L.price) && blank(L.desc) && blank(L.hsn) && blank(L.disc)) continue;
      var q = parse(L.qty, 3, pre + 'quantity'), pr = parse(L.price, 4, pre + 'unit price'), rt = parse(L.rate, MAX_RATE_FRAC, pre + 'GST rate');
      if (q.error) return { ok: false, error: q.error }; if (pr.error) return { ok: false, error: pr.error }; if (rt.error) return { ok: false, error: rt.error };
      if (q.empty) return { ok: false, error: pre + 'needs a quantity.' }; if (pr.empty) return { ok: false, error: pre + 'needs a unit price.' }; if (rt.empty) return { ok: false, error: pre + 'needs a GST rate.' };
      if (q.v === 0n) return { ok: false, error: pre + 'quantity must be more than 0.' };
      if (rt.v > 1000000n) return { ok: false, error: pre + 'GST rate must be between 0% and 100%.' };
      var hs = String(L.hsn === undefined || L.hsn === null ? '' : L.hsn).trim();
      if (hs !== '' && !/^(\d{2}|\d{4}|\d{6}|\d{8})$/.test(hs)) return { ok: false, error: pre + 'HSN or SAC code must be 2, 4, 6 or 8 digits, or left blank.' };
      var gross = roundHalfUp(q.v * pr.v, 100000n), disc = 0n, dtext = '', byPct = L.discType !== 'amt';
      if (!blank(L.disc)) {
        if (byPct) { var d = parse(L.disc, MAX_RATE_FRAC, pre + 'discount'); if (d.error) return { ok: false, error: d.error }; if (d.v > 1000000n) return { ok: false, error: pre + 'discount cannot be more than 100%.' }; disc = roundHalfUp(gross * d.v, 1000000n); dtext = fmtDec(d.v, 4, 0) + '%'; }
        else { var da = parse(L.disc, MAX_AMT_FRAC, pre + 'discount'); if (da.error) return { ok: false, error: da.error }; if (da.v > gross) return { ok: false, error: pre + 'discount cannot be more than the line amount \u20B9' + paise(gross) + '.' }; disc = da.v; dtext = '\u20B9' + paise(da.v); }
      }
      var R = rt.v, net = gross - disc, taxable, gst, total;
      if (mode === 'incl') { taxable = roundHalfUp(net * 1000000n, 1000000n + R); gst = net - taxable; total = net; } else { taxable = net; gst = roundHalfUp(net * R, 1000000n); total = net + gst; }
      if (total >= LIM || gross >= LIM) return { ok: false, error: pre + 'amount is larger than this calculator can show.' };
      var rS = rateText(R), st = [pre.trim() + (L.desc && String(L.desc).trim() ? ' (' + String(L.desc).trim().slice(0, 60) + ')' : '') + ': ' + fmtDec(q.v, 3, 0) + ' \u00D7 ' + fmtDec(pr.v, 4, 2) + ' = \u20B9' + paise(gross) + (mode === 'incl' ? ' (GST included)' : '')];
      if (disc > 0n) st.push('Discount ' + (byPct ? dtext + ' = ' : '') + '\u2212\u20B9' + paise(disc) + ', ' + (mode === 'incl' ? 'net \u20B9' : 'taxable value \u20B9') + paise(net));
      if (mode === 'incl') st.push('Taxable value = ' + paise(net) + ' \u00D7 100 \u00F7 (100 + ' + rS + ') = \u20B9' + paise(taxable) + '; GST = ' + paise(net) + ' \u2212 ' + paise(taxable) + ' = \u20B9' + paise(gst));
      else st.push('GST = ' + paise(taxable) + ' \u00D7 ' + rS + ' \u00F7 100 = \u20B9' + paise(gst));
      st.push('Line total = \u20B9' + paise(total));
      out.push({ n: n, desc: L.desc ? String(L.desc).trim() : '', hsn: hs, qty: fmtDec(q.v, 3, 0), price: fmtDec(pr.v, 4, 2), gross: paise(gross), discount: paise(disc), discountText: dtext, taxable: paise(taxable), rate: rS, gst: paise(gst), total: paise(total),
        paise: { gross: gross.toString(), discount: disc.toString(), taxable: taxable.toString(), gst: gst.toString(), total: total.toString() }, steps: st });
      var key = R.toString(); if (!gmap[key]) { gmap[key] = { R: R, taxable: 0n, gst: 0n, lines: 0 }; order.push(key); }
      gmap[key].taxable += taxable; gmap[key].gst += gst; gmap[key].lines++;
      tot.gross += gross; tot.disc += disc; tot.taxable += taxable; tot.gst += gst; tot.total += total;
    }
    if (!out.length) return { ok: false, empty: true, hint: 'Enter at least one item: quantity, unit price and GST rate.' };
    order.sort(function (a, b) { var x = gmap[a].R, y = gmap[b].R; return x < y ? -1 : x > y ? 1 : 0; });
    var names = supply === 'inter' ? ['IGST'] : ['CGST', supply === 'ut' ? 'UTGST' : 'SGST'], headTot = names.map(function () { return 0n; });
    var groups = order.map(function (k) {
      var g = gmap[k], hv = supply === 'inter' ? [g.gst] : [g.gst / 2n, g.gst - g.gst / 2n], hr = supply === 'inter' ? rateText(g.R) : halfRateText(g.R);
      hv.forEach(function (v, j) { headTot[j] += v; });
      return { rate: rateText(g.R), lines: g.lines, taxable: paise(g.taxable), gst: paise(g.gst), heads: hv.map(function (v, j) { return { name: names[j], rate: hr, amount: paise(v), paise: v.toString() }; }), paise: { taxable: g.taxable.toString(), gst: g.gst.toString() } };
    });
    var payable = inp.roundOff ? roundHalfUp(tot.total, 100n) * 100n : tot.total, ro = payable - tot.total, nI = out.length;
    var ht = names.map(function (nm, j) { return { name: nm, amount: paise(headTot[j]), paise: headTot[j].toString() }; });
    var steps = []; out.forEach(function (l) { l.steps.forEach(function (x) { steps.push(x); }); });
    steps.push('Totals: taxable value \u20B9' + paise(tot.taxable) + ', GST \u20B9' + paise(tot.gst) + ' (' + ht.map(function (h) { return h.name + ' \u20B9' + h.amount; }).join(' + ') + ')' + ', total \u20B9' + paise(tot.total));
    if (inp.roundOff) steps.push('Round-off to the nearest rupee = ' + (ro < 0n ? '\u2212' : '+') + '\u20B9' + paise(ro < 0n ? -ro : ro) + ', amount payable \u20B9' + paise(payable));
    return { ok: true, mode: mode, supply: supply, lines: out, groups: groups, heads: ht, roundOff: !!inp.roundOff,
      totals: { gross: paise(tot.gross), discount: paise(tot.disc), taxable: paise(tot.taxable), gst: paise(tot.gst), total: paise(tot.total), roundOff: (ro < 0n ? '-' : '') + paise(ro < 0n ? -ro : ro), payable: paise(payable) },
      paise: { gross: tot.gross.toString(), discount: tot.disc.toString(), taxable: tot.taxable.toString(), gst: tot.gst.toString(), total: tot.total.toString(), roundOff: ro.toString(), payable: payable.toString() },
      steps: steps, formula: mode === 'incl' ? 'Taxable = Net \u00D7 100 \u00F7 (100 + R);  GST = Net \u2212 Taxable' : 'Taxable = Qty \u00D7 Price \u2212 Discount;  GST = Taxable \u00D7 R \u00F7 100',
      sentence: 'Invoice with ' + nI + (nI === 1 ? ' item' : ' items') + ': taxable \u20B9' + paise(tot.taxable) + ', GST \u20B9' + paise(tot.gst) + ', ' + (inp.roundOff ? 'amount payable \u20B9' + paise(payable) : 'total \u20B9' + paise(tot.total)) };
  }

  /* Mode 06: one supply with a discount and additional charges (freight, packing, handling and the like).
     goods value V (exclusive of GST) and goods rate; discount (% of V or rupees, at most V) with treat 'before' (recorded on the invoice at the time of supply, so it reduces the taxable value)
     or 'after' (not deducted before GST: GST is charged on the full goods value and the discount only reduces the amount payable). Up to 10 charges, each: label, amount, taxable
     (part of the value of supply) or not (outside GST, for example a pure-agent reimbursement), and its own rate or 'same' as the goods. GST per component is rounded half-up to the paisa;
     tax heads are formed per rate group as in Modes 03 and 05; optional round-off to the whole rupee. */
  function calcCharges(inp) {
    var supply = inp.supply === 'inter' || inp.supply === 'ut' ? inp.supply : 'intra', treat = inp.treat === 'after' ? 'after' : 'before', LIM = 10n ** BigInt(MAX_INT_DIGITS + 2), charges = inp.charges || [];
    var blank = function (v) { return String(v === undefined || v === null ? '' : v).trim() === ''; };
    var v = parse(inp.value, MAX_AMT_FRAC, 'Goods value'), r = parse(inp.rate, MAX_RATE_FRAC, 'GST rate');
    if (v.error) return { ok: false, error: v.error }; if (r.error) return { ok: false, error: r.error };
    if (v.empty || r.empty) return { ok: false, empty: true, hint: v.empty ? 'Enter the value of the goods or services before discount and GST.' : 'Choose a GST rate or enter your own.' };
    if (r.v > 1000000n) return { ok: false, error: 'GST rate must be between 0% and 100%.' };
    if (charges.length > 10) return { ok: false, error: 'You can add up to 10 additional charges.' };
    var V = v.v, Rg = r.v, D = 0n, dtext = '', byPct = inp.discType !== 'amt';
    if (!blank(inp.disc)) {
      if (byPct) { var d = parse(inp.disc, MAX_RATE_FRAC, 'Discount'); if (d.error) return { ok: false, error: d.error }; if (d.v > 1000000n) return { ok: false, error: 'Discount cannot be more than 100%.' }; D = roundHalfUp(V * d.v, 1000000n); dtext = fmtDec(d.v, 4, 0) + '%'; }
      else { var da = parse(inp.disc, MAX_AMT_FRAC, 'Discount'); if (da.error) return { ok: false, error: da.error }; if (da.v > V) return { ok: false, error: 'Discount cannot be more than the goods value \u20B9' + paise(V) + '.' }; D = da.v; dtext = '\u20B9' + paise(da.v); }
    }
    var Tg = treat === 'before' ? V - D : V, Gg = roundHalfUp(Tg * Rg, 1000000n), comps = [], gmap = {}, order = [], steps = [], rS = rateText(Rg);
    var addG = function (R, t, g) { var k = R.toString(); if (!gmap[k]) { gmap[k] = { R: R, taxable: 0n, gst: 0n, n: 0 }; order.push(k); } gmap[k].taxable += t; gmap[k].gst += g; gmap[k].n++; };
    steps.push('Goods value = \u20B9' + paise(V));
    if (D > 0n) steps.push(treat === 'before' ? 'Discount ' + (byPct ? dtext + ' = ' : '') + '\u2212\u20B9' + paise(D) + ', deducted before GST: taxable value of goods = ' + paise(V) + ' \u2212 ' + paise(D) + ' = \u20B9' + paise(Tg)
      : 'Discount ' + (byPct ? dtext + ' = ' : '') + '\u2212\u20B9' + paise(D) + ' is not deducted before GST: GST is charged on the full \u20B9' + paise(V) + ' and the discount only reduces the amount payable');
    steps.push('GST on goods = ' + paise(Tg) + ' \u00D7 ' + rS + ' \u00F7 100 = \u20B9' + paise(Gg));
    comps.push({ kind: 'goods', label: 'Goods or services', amount: paise(V), taxable: paise(Tg), taxableFlag: true, rate: rS, gst: paise(Gg), total: paise(Tg + Gg), paise: { amount: V.toString(), taxable: Tg.toString(), gst: Gg.toString() } });
    addG(Rg, Tg, Gg);
    var ctax = 0n, cnon = 0n, cgst = 0n, nC = 0;
    for (var i = 0; i < charges.length; i++) {
      var c = charges[i], n = i + 1, pre = 'Charge ' + n + ' '; if (blank(c.amount) && blank(c.label)) continue;
      var a = parse(c.amount, MAX_AMT_FRAC, pre + 'amount'); if (a.error) return { ok: false, error: a.error }; if (a.empty) return { ok: false, error: pre + 'needs an amount.' }; if (a.v === 0n) return { ok: false, error: pre + 'amount must be more than 0.' };
      var lab = blank(c.label) ? 'Charge ' + n : String(c.label).trim().slice(0, 40), tx = c.taxable !== false && c.taxable !== 'no', R = Rg;
      if (tx && c.rate !== undefined && c.rate !== 'same' && !blank(c.rate)) { var cr = parse(c.rate, MAX_RATE_FRAC, pre + 'GST rate'); if (cr.error) return { ok: false, error: cr.error }; if (cr.v > 1000000n) return { ok: false, error: pre + 'GST rate must be between 0% and 100%.' }; R = cr.v; }
      else if (tx && c.rate !== undefined && c.rate !== 'same' && blank(c.rate)) return { ok: false, error: pre + 'needs a GST rate.' };
      nC++;
      if (tx) { var g = roundHalfUp(a.v * R, 1000000n); comps.push({ kind: 'charge', label: lab, amount: paise(a.v), taxable: paise(a.v), taxableFlag: true, rate: rateText(R), gst: paise(g), total: paise(a.v + g), paise: { amount: a.v.toString(), taxable: a.v.toString(), gst: g.toString() } }); addG(R, a.v, g); ctax += a.v; cgst += g;
        steps.push(lab + ' \u20B9' + paise(a.v) + ' is part of the value of supply: GST = ' + paise(a.v) + ' \u00D7 ' + rateText(R) + ' \u00F7 100 = \u20B9' + paise(g)); }
      else { comps.push({ kind: 'charge', label: lab, amount: paise(a.v), taxable: '0.00', taxableFlag: false, rate: '\u2014', gst: '0.00', total: paise(a.v), paise: { amount: a.v.toString(), taxable: '0', gst: '0' } }); cnon += a.v; steps.push(lab + ' \u20B9' + paise(a.v) + ' is outside GST (not part of the value of supply): added without GST'); }
    }
    var taxable = Tg + ctax, gst = Gg + cgst, invoice = taxable + gst + cnon, dAfter = treat === 'after' ? D : 0n, total = invoice - dAfter;
    if (invoice >= LIM) return { ok: false, error: 'The invoice is larger than this calculator can show.' };
    var payable = inp.roundOff ? roundHalfUp(total, 100n) * 100n : total, ro = payable - total;
    order.sort(function (x, y) { var a1 = gmap[x].R, b1 = gmap[y].R; return a1 < b1 ? -1 : a1 > b1 ? 1 : 0; });
    var names = supply === 'inter' ? ['IGST'] : ['CGST', supply === 'ut' ? 'UTGST' : 'SGST'], headTot = names.map(function () { return 0n; });
    var groups = order.map(function (k) { var g = gmap[k], hv = supply === 'inter' ? [g.gst] : [g.gst / 2n, g.gst - g.gst / 2n], hr = supply === 'inter' ? rateText(g.R) : halfRateText(g.R);
      hv.forEach(function (x, j) { headTot[j] += x; }); return { rate: rateText(g.R), lines: g.n, taxable: paise(g.taxable), gst: paise(g.gst), heads: hv.map(function (x, j) { return { name: names[j], rate: hr, amount: paise(x), paise: x.toString() }; }), paise: { taxable: g.taxable.toString(), gst: g.gst.toString() } }; });
    var heads = names.map(function (nm, j) { return { name: nm, amount: paise(headTot[j]), paise: headTot[j].toString() }; });
    steps.push('Taxable value \u20B9' + paise(taxable) + ' + GST \u20B9' + paise(gst) + (cnon > 0n ? ' + charges outside GST \u20B9' + paise(cnon) : '') + ' = \u20B9' + paise(invoice));
    if (dAfter > 0n) steps.push('Less discount not deducted before GST \u2212\u20B9' + paise(dAfter) + ' = \u20B9' + paise(total));
    if (inp.roundOff) steps.push('Round-off to the nearest rupee = ' + (ro < 0n ? '\u2212' : '+') + '\u20B9' + paise(ro < 0n ? -ro : ro) + ', amount payable \u20B9' + paise(payable));
    return { ok: true, supply: supply, treat: treat, roundOff: !!inp.roundOff, comps: comps, groups: groups, heads: heads, nCharges: nC,
      totals: { goods: paise(V), discount: paise(D), taxable: paise(taxable), gst: paise(gst), nonTaxable: paise(cnon), invoice: paise(invoice), discountAfter: paise(dAfter), total: paise(total), roundOff: (ro < 0n ? '-' : '') + paise(ro < 0n ? -ro : ro), payable: paise(payable) },
      paise: { goods: V.toString(), discount: D.toString(), taxable: taxable.toString(), gst: gst.toString(), nonTaxable: cnon.toString(), invoice: invoice.toString(), discountAfter: dAfter.toString(), total: total.toString(), roundOff: ro.toString(), payable: payable.toString() },
      steps: steps, formula: treat === 'before' ? 'Taxable = Goods \u2212 Discount + taxable charges;  GST = Taxable \u00D7 R \u00F7 100 on each part' : 'Taxable = Goods + taxable charges (discount not deducted);  Payable = Total \u2212 Discount',
      sentence: 'Goods \u20B9' + paise(V) + (D > 0n ? ', discount \u20B9' + paise(D) + (treat === 'before' ? ' before GST' : ' not deducted before GST') : '') + (nC ? ', ' + nC + (nC === 1 ? ' charge' : ' charges') : '') + ': taxable \u20B9' + paise(taxable) + ', GST \u20B9' + paise(gst) + ', ' + (inp.roundOff ? 'amount payable \u20B9' + paise(payable) : 'total \u20B9' + paise(total)) };
  }
  function calc(inp) { return inp.kind === 'incl' ? calcInc(inp) : calcAdd(inp); }
  var api = { calcCharges: calcCharges, calcInvoice: calcInvoice, calcReverse: calcReverse, calcSplit: calcSplit, calc: calc, calcInc: calcInc, calcAdd: calcAdd, paise: paise, group: group, rateText: rateText, _parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GstEngine = api;
})(typeof window !== 'undefined' ? window : this);
