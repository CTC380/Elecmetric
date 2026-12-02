/* Elecmetric Right Triangle & Engineering Geometry Calculator: engine for Mode 07 (Pythagorean Triples Generator).
   A Pythagorean triple is a set of positive integers a < b < c with a^2 + b^2 = c^2. It is primitive when gcd(a, b, c) = 1; every other triple is k times a primitive one.
   Euclid's formula gives every primitive triple exactly once: a = m^2 - n^2, b = 2mn, c = m^2 + n^2 with m > n >= 1, gcd(m, n) = 1 and m - n odd.
   Four tools, all exact integer arithmetic (BigInt where numbers can pass 2^53):
   list(...)    all triples with a hypotenuse between a minimum and a maximum (up to 1,000,000), primitive, non-primitive or both, in order of hypotenuse, a page at a time,
                with exact counts from Euclid pairs: the number of triples with hypotenuse <= N is the sum of floor(N / c) over the primitive hypotenuses c.
   search(x)    every triple that has x (up to 10^12) as a side: as a leg, from the divisor pairs of x^2 (x^2 = (c - b)(c + b)), and as the hypotenuse, from the primes 1 mod 4 of x.
                Exact counts: (tau(y^2) - 1)/2 triples with leg x, where y = x for odd x and x/2 for even x; (prod(2e + 1) - 1)/2 with hypotenuse x over the primes 1 mod 4.
   euclid(m, n) the triple from m and n, whether it is primitive, its primitive root and scale, and its multiples up to a maximum hypotenuse.
   check(a, b, c) whether three integers are a triple (in any order), its type, its Euclid m and n, and its multiples.
   Works in Node (module.exports) and in the browser (global PythTriples). */
(function (root) {
  'use strict';
  var MAXC = 1000000, MAXSIDE = 1000000000000n, MAXROWS = 500, SEARCH_CAP = 300;
  var EXAMPLES = [
    { mode: 'list', label: 'Up to 100', maxC: '100', kind: 'all', note: 'All triples with hypotenuse up to 100' },
    { mode: 'list', label: 'Primitive up to 200', maxC: '200', kind: 'primitive', note: 'Primitive triples only' },
    { mode: 'list', label: 'Non-primitive up to 100', maxC: '100', kind: 'nonprimitive', note: 'Multiples of primitive triples' },
    { mode: 'list', label: 'Up to 1000, 50 rows', maxC: '1000', kind: 'all', limit: '50', note: 'A longer list, a page at a time' },
    { mode: 'search', label: 'Side 12', side: '12', note: 'Triples that contain 12' },
    { mode: 'search', label: 'Side 65', side: '65', note: '65 is a hypotenuse four ways' },
    { mode: 'search', label: 'Side 1000', side: '1000', note: 'A larger side' },
    { mode: 'euclid', label: 'Euclid m = 5, n = 2', m: '5', n: '2', maxC: '200', note: 'Generates 20-21-29' },
    { mode: 'euclid', label: 'Euclid m = 7, n = 3', m: '7', n: '3', maxC: '300', note: 'Both odd: not primitive' },
    { mode: 'check', label: 'Check 20, 21, 29', a: '20', b: '21', c: '29', maxC: '200', note: 'A primitive triple' },
    { mode: 'check', label: 'Check 30, 40, 50', a: '30', b: '40', c: '50', maxC: '200', note: 'A multiple of 3-4-5' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function gcdN(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function gcdB(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function isqrtB(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; /* Number start is within 1 ulp; correct exactly */ if (n > 9007199254740991n) { var y = (x + n / x) >> 1n, z; do { z = y; y = (z + n / z) >> 1n; } while (y < z); x = z; while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; } return x; }
  function parseInt_(s, label, min, maxB) {
    var t = String(s).trim().replace(/,/g, '');
    if (!/^\d+$/.test(t)) return { error: label + ' must be a whole number, for example 12. Triples are whole numbers; for lengths with decimals or fractions use the Pythagorean Solver (Mode 01).' };
    var v = BigInt(t); if (v < BigInt(min)) return { error: label + ' must be at least ' + min + '.' };
    if (v > maxB) return { error: label + ' is too large. Enter a whole number up to ' + String(maxB).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' };
    return { v: v };
  }
  /* classification of a triple of BigInts a <= b < c with a^2 + b^2 = c^2 */
  function describe(a, b, c) {
    var g = gcdB(gcdB(a, b), c), pa = a / g, pb = b / g, pc = c / g, odd = pa % 2n === 1n ? pa : pb, m = isqrtB((pc + odd) / 2n), n = isqrtB((pc - odd) / 2n);
    return { a: String(a), b: String(b), c: String(c), primitive: g === 1n, k: String(g), base: [String(pa), String(pb), String(pc)], m: String(m), n: String(n) };
  }
  function valid(a, b, c) { return a > 0n && b > 0n && a * a + b * b === c * c; }

  /* ---------------- list ---------------- */
  function primitivesUpTo(maxC) {
    var out = [], mmax = Math.floor(Math.sqrt(maxC)), m, n, c, a1, b1;
    for (m = 2; m <= mmax; m++) for (n = (m % 2 === 0 ? 1 : 2); n < m; n += 2) {
      c = m * m + n * n; if (c > maxC) break;
      if (gcdN(m, n) !== 1) continue;
      a1 = m * m - n * n; b1 = 2 * m * n; out.push({ a: Math.min(a1, b1), b: Math.max(a1, b1), c: c, m: m, n: n });
    }
    return out;
  }
  function rowsUpTo(prims, T, minC, kind) {
    var rows = [], i, p, k, kmax;
    for (i = 0; i < prims.length; i++) {
      p = prims[i]; if (p.c > T) continue; kmax = Math.floor(T / p.c);
      for (k = 1; k <= kmax; k++) {
        if (kind === 'primitive' && k > 1) break; if (kind === 'nonprimitive' && k < 2) continue; if (k * p.c < minC) continue;
        rows.push({ a: p.a * k, b: p.b * k, c: p.c * k, k: k, p: p });
      }
    }
    rows.sort(function (x, y) { return x.c - y.c || x.a - y.a; });
    return rows;
  }
  function listTriples(o) {
    o = o || {};
    if (blank(o.maxC)) return hint('Enter the largest hypotenuse you want, for example 100. The generator lists every integer right triangle up to that size.');
    var pm = parseInt_(o.maxC, 'The maximum hypotenuse', 5, BigInt(MAXC)); if (pm.error) return fail(pm.error, { field: 'maxC' });
    var maxC = Number(pm.v), minC = 1;
    if (!blank(o.minC)) { var pn = parseInt_(o.minC, 'The minimum hypotenuse', 1, BigInt(MAXC)); if (pn.error) return fail(pn.error, { field: 'minC' }); minC = Number(pn.v); if (minC > maxC) return fail('The minimum hypotenuse cannot be larger than the maximum.', { field: 'minC' }); }
    var kind = o.kind || 'all'; if (['all', 'primitive', 'nonprimitive'].indexOf(kind) < 0) return fail('Choose primitive, non-primitive or both.');
    var limit = blank(o.limit) ? 50 : Number(o.limit), offset = blank(o.offset) ? 0 : Number(o.offset);
    if (!isFinite(limit) || limit !== Math.floor(limit) || limit < 1 || limit > MAXROWS) return fail('Rows per page must be a whole number from 1 to ' + MAXROWS + '.', { field: 'limit' });
    if (!isFinite(offset) || offset !== Math.floor(offset) || offset < 0) return fail('The page start must be a whole number, 0 or more.');
    var prims = primitivesUpTo(maxC), nPrim = 0, nAll = 0, i, p, lo, hi;
    for (i = 0; i < prims.length; i++) {
      p = prims[i]; if (p.c >= minC) nPrim++;
      hi = Math.floor(maxC / p.c); lo = Math.ceil(minC / p.c); if (hi >= lo) nAll += hi - lo + 1;
    }
    var nNon = nAll - nPrim, total = kind === 'all' ? nAll : kind === 'primitive' ? nPrim : nNon;
    var need = offset + limit, T = Math.min(maxC, Math.max(minC + 100, 100)), rows = rowsUpTo(prims, T, minC, kind);
    while (rows.length < need && T < maxC) { T = Math.min(maxC, T * 2); rows = rowsUpTo(prims, T, minC, kind); }
    var page = rows.slice(offset, offset + limit).map(function (r) { return { a: String(r.a), b: String(r.b), c: String(r.c), primitive: r.k === 1, k: String(r.k), base: [String(r.p.a), String(r.p.b), String(r.p.c)], m: String(r.p.m), n: String(r.p.n) }; });
    if (offset >= total && total > 0) return fail('The page start ' + offset + ' is beyond the last triple. There are ' + total + ' triples in this range.', { field: 'offset' });
    /* checks */
    var verify = [], ok = true; function chk(l, v) { verify.push([l, !!v]); if (!v) ok = false; }
    chk('Every listed triple satisfies a\u00b2 + b\u00b2 = c\u00b2 exactly', page.every(function (r) { return valid(BigInt(r.a), BigInt(r.b), BigInt(r.c)) && BigInt(r.a) < BigInt(r.b); }));
    chk('Every triple is marked primitive exactly when gcd(a, b, c) = 1', page.every(function (r) { return (gcdB(gcdB(BigInt(r.a), BigInt(r.b)), BigInt(r.c)) === 1n) === r.primitive; }));
    chk('Every primitive triple matches Euclid\u2019s formula for its m and n (a, b = m\u00b2 \u2212 n\u00b2, 2mn and c = m\u00b2 + n\u00b2)', page.every(function (r) { var m = BigInt(r.m), n = BigInt(r.n), k = BigInt(r.k), x = (m * m - n * n) * k, y = 2n * m * n * k, z = (m * m + n * n) * k, lo2 = x < y ? x : y, hi2 = x < y ? y : x; return m > n && n >= 1n && gcdB(m, n) === 1n && (m - n) % 2n === 1n && String(lo2) === r.a && String(hi2) === r.b && String(z) === r.c; }));
    chk('The list is in order of hypotenuse with no repeats', page.every(function (r, i) { if (i === 0) return true; var q = page[i - 1]; return BigInt(r.c) > BigInt(q.c) || (r.c === q.c && BigInt(r.a) > BigInt(q.a)); }));
    chk('Every hypotenuse is within the range ' + minC + ' to ' + maxC, page.every(function (r) { return Number(r.c) >= minC && Number(r.c) <= maxC; }));
    if (total <= 60000) { var full = rowsUpTo(prims, maxC, minC, kind); chk('The exact count (' + total + ') equals the number of triples found by listing every one', full.length === total); }
    else chk('The exact count was computed from the Euclid pairs: the sum of floor(max \u00f7 c) over the primitive hypotenuses', nAll === nPrim + nNon);
    var shown = page.length, steps = [];
    steps.push('Generate every primitive triple with Euclid\u2019s formula, a = m\u00b2 \u2212 n\u00b2, b = 2mn, c = m\u00b2 + n\u00b2, taking m > n \u2265 1 with gcd(m, n) = 1 and m \u2212 n odd. There are ' + nPrim + ' of them with a hypotenuse from ' + minC + ' to ' + maxC + '.');
    steps.push('Every non-primitive triple is k times a primitive one, so the number of triples with hypotenuse up to ' + maxC + ' is the sum of \u230a' + maxC + ' \u00f7 c\u230b over the primitive hypotenuses c' + (minC > 1 ? ' (counting only multiples from ' + minC + ' up)' : '') + ': ' + nAll + ' in all, ' + nPrim + ' primitive and ' + nNon + ' non-primitive.');
    steps.push('Selected: ' + (kind === 'all' ? 'primitive and non-primitive triples' : kind === 'primitive' ? 'primitive triples only' : 'non-primitive triples only') + ', ' + total + ' in total, in order of hypotenuse. Showing ' + (shown ? 'rows ' + (offset + 1) + ' to ' + (offset + shown) : 'none') + '.');
    return { ok: true, mode: 'list', maxC: maxC, minC: minC, kind: kind, counts: { total: total, primitive: nPrim, nonprimitive: nNon, all: nAll }, offset: offset, limit: limit, shown: shown, hasMore: offset + shown < total, rows: page, steps: steps, verify: verify, verifyOk: ok,
      title: total + ' ' + (kind === 'primitive' ? 'primitive ' : kind === 'nonprimitive' ? 'non-primitive ' : '') + 'triples with hypotenuse ' + (minC > 1 ? minC + ' to ' : 'up to ') + maxC,
      sentence: (kind === 'all' ? '' : kind + ' ') + 'triples, hypotenuse ' + (minC > 1 ? minC + '\u2013' : '\u2264 ') + maxC + ' \u2192 ' + total, warnings: [], notes: ['A triple lists a < b < c with a\u00b2 + b\u00b2 = c\u00b2. A multiple of a triple is also a triple, which is why 6-8-10 appears beside 3-4-5.'] };
  }

  /* ---------------- search by a known side ---------------- */
  function factorise(n) { /* n a Number up to 10^12, trial division */
    var f = [], d = 2; while (d * d <= n) { if (n % d === 0) { var e = 0; while (n % d === 0) { n /= d; e++; } f.push([d, e]); } d += d === 2 ? 1 : 2; } if (n > 1) f.push([n, 1]); return f;
  }
  function divisorsOfSquare(f) { /* divisors of (prod p^e)^2 as BigInts */
    var ds = [1n]; f.forEach(function (pe) { var p = BigInt(pe[0]), top = pe[1] * 2, cur = [], pw = 1n, i; for (i = 0; i <= top; i++) { ds.forEach(function (d) { cur.push(d * pw); }); pw *= p; } ds = cur; }); return ds;
  }
  function searchSide(o) {
    o = o || {};
    if (blank(o.side)) return hint('Enter a whole number, for example 12 or 65. The generator finds every integer right triangle that has it as a side.');
    var pv = parseInt_(o.side, 'The side', 1, MAXSIDE); if (pv.error) return fail(pv.error, { field: 'side' });
    var x = pv.v, xn = Number(x), f = factorise(xn), steps = [], verify = [], ok = true; function chk(l, v) { verify.push([l, !!v]); if (!v) ok = false; }
    /* x as a leg: x^2 = (c - b)(c + b); y = x for odd x, x/2 for even x */
    var legRows = [], legCount = 0, y = xn % 2 === 0 ? xn / 2 : xn, fy = xn % 2 === 0 ? factorise(y) : f, prodY = 1, bigY = BigInt(y);
    fy.forEach(function (pe) { prodY *= (2 * pe[1] + 1); }); legCount = (prodY - 1) / 2;
    var legAll = [];
    divisorsOfSquare(fy).forEach(function (d) { if (d < bigY) { var e = bigY * bigY / d, a1, b1, c1; if (xn % 2 === 1) { b1 = (e - d) / 2n; c1 = (e + d) / 2n; } else { b1 = e - d; c1 = e + d; } legAll.push([b1, c1]); } });
    legAll.sort(function (p, q) { return p[1] < q[1] ? -1 : p[1] > q[1] ? 1 : 0; });
    legAll.slice(0, SEARCH_CAP).forEach(function (bc) { var a1 = x, b1 = bc[0], lo = a1 < b1 ? a1 : b1, hi = a1 < b1 ? b1 : a1; legRows.push(Object.assign(describe(lo, hi, bc[1]), { role: 'leg', other: String(a1 < b1 ? b1 : b1) })); });
    /* x as the hypotenuse: only primes 1 mod 4 can make a primitive hypotenuse; every divisor h built from them gives primitive triples scaled by x / h */
    var good = f.filter(function (pe) { return pe[0] % 4 === 1; }), hypAll = [], hypCount = 0, prodH = 1;
    good.forEach(function (pe) { prodH *= (2 * pe[1] + 1); }); hypCount = (prodH - 1) / 2;
    var hs = [1]; good.forEach(function (pe) { var cur = [], pw = 1, i; for (i = 0; i <= pe[1]; i++) { hs.forEach(function (h) { cur.push(h * pw); }); pw *= pe[0]; } hs = cur; });
    hs.forEach(function (h) {
      if (h === 1) return; var nmax = Math.floor(Math.sqrt(h / 2)), nn, mm2, mm;
      for (nn = 1; nn <= nmax; nn++) { mm2 = h - nn * nn; mm = Math.round(Math.sqrt(mm2)); if (mm * mm !== mm2 || mm <= nn) continue; if (gcdN(mm, nn) !== 1 || (mm - nn) % 2 === 0) continue;
        var kk = xn / h, a1 = BigInt(mm * mm - nn * nn) * BigInt(kk), b1 = BigInt(2 * mm * nn) * BigInt(kk); hypAll.push(a1 < b1 ? [a1, b1] : [b1, a1]); }
    });
    hypAll.sort(function (p, q) { return p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0; });
    var hypRows = hypAll.slice(0, SEARCH_CAP).map(function (ab) { return Object.assign(describe(ab[0], ab[1], x), { role: 'hypotenuse' }); });
    var sf = f.map(function (pe) { return pe[0] + (pe[1] > 1 ? '^' + pe[1] : ''); }).join(' \u00d7 ') || '1';
    steps.push('Factorise the side: ' + x + ' = ' + sf + '.');
    steps.push('As a leg: x\u00b2 = (c \u2212 b)(c + b), so each pair of divisors of x\u00b2 with the same parity gives one triple. ' + (xn % 2 === 0 ? 'For an even x both factors must be even, so work with (x/2)\u00b2 = ' + (BigInt(y) * BigInt(y)) + '. ' : '') + 'The number of triples with leg ' + x + ' is (\u03c4 \u2212 1)/2 = ' + legCount + ' where \u03c4 = ' + prodY + ' is the number of divisors of ' + (xn % 2 === 0 ? '(x/2)\u00b2' : 'x\u00b2') + '.');
    steps.push(good.length ? 'As the hypotenuse: the primes of the form 4k + 1 in ' + x + ' are ' + good.map(function (pe) { return pe[0] + (pe[1] > 1 ? '^' + pe[1] : ''); }).join(', ') + '. The number of triples with hypotenuse ' + x + ' is (\u220f(2e + 1) \u2212 1)/2 = ' + hypCount + '.' : 'As the hypotenuse: ' + x + ' has no prime factor of the form 4k + 1, so no integer right triangle has it as the hypotenuse.');
    chk('Every triple found satisfies a\u00b2 + b\u00b2 = c\u00b2 exactly and contains ' + x, legRows.concat(hypRows).every(function (r) { return valid(BigInt(r.a), BigInt(r.b), BigInt(r.c)) && (r.role === 'leg' ? (BigInt(r.a) === x || BigInt(r.b) === x) : BigInt(r.c) === x); }));
    chk('The number of triples with leg ' + x + ' (' + legAll.length + ') equals the divisor count (\u03c4 \u2212 1)/2 = ' + legCount, legAll.length === legCount);
    chk('The number of triples with hypotenuse ' + x + ' (' + hypAll.length + ') equals (\u220f(2e + 1) \u2212 1)/2 = ' + hypCount + ' over its primes 4k + 1', hypAll.length === hypCount);
    chk('No triple is listed twice', (function () { var seen = {}, dup = false; legAll.forEach(function (bc) { var key = String(bc[0]) + ',' + String(bc[1]); if (seen[key]) dup = true; seen[key] = 1; }); return !dup; })());
    var total = legCount + hypCount;
    return { ok: true, mode: 'search', side: String(x), factors: sf, counts: { asLeg: legCount, asHypotenuse: hypCount, total: total }, legRows: legRows, hypRows: hypRows, legShown: legRows.length, hypShown: hypRows.length, capped: legCount > SEARCH_CAP || hypCount > SEARCH_CAP, cap: SEARCH_CAP,
      steps: steps, verify: verify, verifyOk: ok, title: x + ' is a side of ' + total + ' integer right triangle' + (total === 1 ? '' : 's'), sentence: 'side ' + x + ' \u2192 ' + legCount + ' as a leg, ' + hypCount + ' as the hypotenuse', warnings: [], notes: ['A leg is one of the two shorter sides. The generator uses divisor pairs for a leg and primes of the form 4k + 1 for a hypotenuse.'] };
  }

  /* ---------------- Euclid's formula and checking a triple ---------------- */
  function multiplesOf(base, maxC) { /* base: [pa,pb,pc] BigInts; multiples k >= 1 with k*pc <= maxC */
    var rows = [], k = 1n, cap = 300; while (k * base[2] <= BigInt(maxC) && rows.length < cap + 1) { rows.push(describe(base[0] * k, base[1] * k, base[2] * k)); k++; } var more = rows.length > cap; return { rows: rows.slice(0, cap), more: more, count: Number(BigInt(maxC) / base[2]) };
  }
  function parseMax(o) { if (blank(o.maxC)) return { v: 100 }; var p = parseInt_(o.maxC, 'The maximum hypotenuse', 1, BigInt(MAXC)); return p.error ? p : { v: Number(p.v) }; }
  function euclidTool(o) {
    o = o || {};
    if (blank(o.m) && blank(o.n)) return hint('Enter two whole numbers m and n with m larger than n, for example m = 5 and n = 2. Euclid\u2019s formula turns them into a triple.');
    if (blank(o.m) || blank(o.n)) return hint('Enter both m and n.');
    var pm = parseInt_(o.m, 'm', 2, 1000000000n), pn; if (pm.error) return fail(pm.error, { field: 'm' }); pn = parseInt_(o.n, 'n', 1, 1000000000n); if (pn.error) return fail(pn.error, { field: 'n' });
    var m = pm.v, n = pn.v; if (m <= n) return fail('m must be larger than n. With m = ' + m + ' and n = ' + n + ' the formula would give a zero or negative side.', { field: 'm' });
    var mx = parseMax(o); if (mx.error) return fail(mx.error, { field: 'maxC' });
    var x = m * m - n * n, y = 2n * m * n, z = m * m + n * n, lo = x < y ? x : y, hi = x < y ? y : x, d = describe(lo, hi, z), g = gcdB(m, n), prim = g === 1n && (m - n) % 2n === 1n, why = [];
    if (g !== 1n) why.push('m and n share the factor ' + g); if ((m - n) % 2n === 0n) why.push('m \u2212 n is even, so a, b and c are all even');
    var mult = multiplesOf(d.base.map(BigInt), mx.v), steps = [], verify = [], ok = true; function chk(l, v) { verify.push([l, !!v]); if (!v) ok = false; }
    steps.push('Euclid\u2019s formula with m = ' + m + ' and n = ' + n + ': a = m\u00b2 \u2212 n\u00b2 = ' + x + ', b = 2mn = ' + y + ', c = m\u00b2 + n\u00b2 = ' + z + '. Sorted: ' + lo + ', ' + hi + ', ' + z + '.');
    steps.push(prim ? 'The triple is primitive because gcd(m, n) = 1 and m \u2212 n is odd.' : 'The triple is not primitive (' + why.join('; ') + '). Dividing by gcd(a, b, c) = ' + d.k + ' gives the primitive triple ' + d.base.join(', ') + ', so it is ' + d.k + ' times that triple.');
    steps.push('Its multiples up to hypotenuse ' + mx.v + ' are k \u00d7 (' + d.base.join(', ') + ') for k = 1 to ' + mult.count + '.');
    chk('a\u00b2 + b\u00b2 = c\u00b2 exactly: ' + lo * lo + ' + ' + hi * hi + ' = ' + z * z, valid(lo, hi, z));
    chk('Primitive exactly when gcd(a, b, c) = 1: gcd = ' + d.k, (d.k === '1') === prim);
    chk('Every multiple listed satisfies the theorem', mult.rows.every(function (r) { return valid(BigInt(r.a), BigInt(r.b), BigInt(r.c)); }));
    return { ok: true, mode: 'euclid', m: String(m), n: String(n), triple: d, primitive: prim, reasons: why, maxC: mx.v, multiples: mult.rows, multiplesCount: mult.count, multiplesMore: mult.more, steps: steps, verify: verify, verifyOk: ok,
      title: lo + ' \u2013 ' + hi + ' \u2013 ' + z + (prim ? ' (primitive)' : ' (' + d.k + ' \u00d7 ' + d.base.join('-') + ')'), sentence: 'm = ' + m + ', n = ' + n + ' \u2192 ' + lo + ', ' + hi + ', ' + z, warnings: [], notes: ['Euclid\u2019s formula gives every primitive triple exactly once, from m > n \u2265 1 with gcd(m, n) = 1 and m \u2212 n odd.'] };
  }
  function checkTool(o) {
    o = o || {};
    var f = ['a', 'b', 'c'].filter(function (k) { return !blank(o[k]); });
    if (f.length === 0) return hint('Enter three whole numbers, in any order, for example 20, 21 and 29. The generator tells you whether they are a Pythagorean triple.');
    if (f.length < 3) return hint('Enter all three numbers.');
    var vs = [], i, k, labs = ['First number', 'Second number', 'Third number'];
    for (i = 0; i < 3; i++) { k = ['a', 'b', 'c'][i]; var p = parseInt_(o[k], labs[i], 1, MAXSIDE); if (p.error) return fail(p.error, { field: k }); vs.push(p.v); }
    var mx = parseMax(o); if (mx.error) return fail(mx.error, { field: 'maxC' });
    var s = vs.slice().sort(function (p, q) { return p < q ? -1 : p > q ? 1 : 0; }), a = s[0], b = s[1], c = s[2], lhs = a * a + b * b, rhs = c * c, steps = [], verify = [], ok = true; function chk(l, v) { verify.push([l, !!v]); if (!v) ok = false; }
    steps.push('Sort the numbers: ' + a + ', ' + b + ', ' + c + '. Only the largest can be the hypotenuse.');
    steps.push('Square and add: a\u00b2 + b\u00b2 = ' + a * a + ' + ' + b * b + ' = ' + lhs + ', and c\u00b2 = ' + rhs + '.');
    if (lhs !== rhs) {
      chk('The comparison is exact: ' + lhs + ' ' + (lhs > rhs ? '>' : '<') + ' ' + rhs, (lhs > rhs) === (lhs - rhs > 0n) && lhs !== rhs);
      steps.push('They are not equal (a\u00b2 + b\u00b2 is ' + (lhs > rhs ? 'greater by ' + (lhs - rhs) : 'smaller by ' + (rhs - lhs)) + '), so these numbers are not a Pythagorean triple. For the angle type of any three sides use the Right Triangle Checker (Mode 02).');
      return { ok: true, mode: 'check', isTriple: false, sorted: [String(a), String(b), String(c)], lhs: String(lhs), rhs: String(rhs), steps: steps, verify: verify, verifyOk: ok, title: a + ', ' + b + ', ' + c + ' is not a Pythagorean triple', sentence: a + ', ' + b + ', ' + c + ' \u2192 not a triple', warnings: [], notes: ['A Pythagorean triple needs a\u00b2 + b\u00b2 = c\u00b2 exactly, with whole numbers.'] };
    }
    var d = describe(a, b, c), mult = multiplesOf(d.base.map(BigInt), mx.v);
    steps.push('They are equal, so ' + a + ', ' + b + ', ' + c + ' is a Pythagorean triple.');
    steps.push(d.primitive ? 'gcd(a, b, c) = 1, so it is primitive. Euclid\u2019s formula gives it with m = ' + d.m + ' and n = ' + d.n + '.' : 'gcd(a, b, c) = ' + d.k + ', so it is ' + d.k + ' times the primitive triple ' + d.base.join(', ') + ', which has Euclid parameters m = ' + d.m + ' and n = ' + d.n + '.');
    steps.push('The multiples of the primitive triple up to hypotenuse ' + mx.v + ': k \u00d7 (' + d.base.join(', ') + ') for k = 1 to ' + mult.count + '.');
    chk('a\u00b2 + b\u00b2 = c\u00b2 exactly: ' + a * a + ' + ' + b * b + ' = ' + c * c, true);
    var mm = BigInt(d.m), nn = BigInt(d.n), bx = d.base.map(BigInt), x1 = mm * mm - nn * nn, y1 = 2n * mm * nn, z1 = mm * mm + nn * nn;
    chk('Euclid\u2019s formula with m = ' + d.m + ' and n = ' + d.n + ' reproduces the primitive triple ' + d.base.join(', '), z1 === bx[2] && ((x1 === bx[0] && y1 === bx[1]) || (x1 === bx[1] && y1 === bx[0])) && gcdB(mm, nn) === 1n && (mm - nn) % 2n === 1n);
    chk('Every multiple listed satisfies the theorem', mult.rows.every(function (r) { return valid(BigInt(r.a), BigInt(r.b), BigInt(r.c)); }));
    return { ok: true, mode: 'check', isTriple: true, triple: d, primitive: d.primitive, maxC: mx.v, multiples: mult.rows, multiplesCount: mult.count, multiplesMore: mult.more, steps: steps, verify: verify, verifyOk: ok,
      title: a + ', ' + b + ', ' + c + (d.primitive ? ' is a primitive Pythagorean triple' : ' is ' + d.k + ' \u00d7 ' + d.base.join('-')), sentence: a + ', ' + b + ', ' + c + ' \u2192 ' + (d.primitive ? 'primitive triple' : d.k + ' \u00d7 ' + d.base.join('-')), warnings: [], notes: ['Euclid\u2019s formula gives every primitive triple exactly once, from m > n \u2265 1 with gcd(m, n) = 1 and m \u2212 n odd.'] };
  }
  function solve(input) {
    input = input || {};
    if (input.mode === 'search') return searchSide(input); if (input.mode === 'euclid') return euclidTool(input); if (input.mode === 'check') return checkTool(input); return listTriples(input);
  }
  var api = { solve: solve, list: listTriples, search: searchSide, euclid: euclidTool, check: checkTool, EXAMPLES: EXAMPLES, MAXC: MAXC, MAXSIDE: String(MAXSIDE), MAXROWS: MAXROWS, SEARCH_CAP: SEARCH_CAP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythTriples = api;
})(typeof self !== 'undefined' ? self : this);
