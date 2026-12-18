/* Tests for tools/mmmr_engine.js (Mean, Median, Mode & Range Calculator: the shared engine behind all five modes) against tests/mmmr_vectors.json
   (independent: gen_mmmr_vectors.py, Python Fraction and the statistics module, which must agree before a vector is written), the worked
   examples and independent test cases of the CEO decision note, input forms, error messages, limits, speed, and (when built) the pages of the suite.
   Run: node tests/mmmr_test.js */
const M = require('../tools/mmmr_engine.js'), V = require('./mmmr_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const F = (v, dp) => M.fmt(v, dp === undefined ? 'auto' : dp).text;

// ---- independent vectors: every measure, through core() and through mean()
for (const v of V.vectors) {
  const tag = '[' + v.text.replace(/\s+/g, ' ').slice(0, 50) + ']';
  const P = M.parse(v.text); if (!P.ok) { bad(tag + ' rejected: ' + P.error); continue; }
  const C = M.core(P.values);
  eq(C.count, v.n, 'count ' + tag); eq(F(C.sum), v.sum, 'sum ' + tag); eq(F(C.mean), v.mean, 'mean ' + tag);
  eq(F(C.median.value), v.median, 'median ' + tag); eq(F(C.min), v.min, 'min ' + tag); eq(F(C.max), v.max, 'max ' + tag); eq(F(C.range), v.range, 'range ' + tag);
  eq(C.mode.cls, v.cls, 'mode class ' + tag); eq(C.mode.modes.map((r) => F(r.v)).join('|'), v.modes.join('|'), 'modes ' + tag);
  eq(C.mode.max, v.maxfreq, 'max frequency ' + tag); eq(C.mode.distinct, v.distinct, 'distinct ' + tag);
  eq(M.fracText(C.mean), v.frac, 'fraction ' + tag);
  for (const dp of Object.keys(v.dp)) eq(F(C.mean, +dp), v.dp[dp], 'mean at ' + dp + ' dp ' + tag);
  const r = M.mean(v.text); ok(r.ok, 'mean() ok ' + tag);
  if (r.ok) { eq(r.mean.text, v.mean, 'mean() text ' + tag); eq(r.sum.text, v.sum, 'mean() sum ' + tag); ok(r.verifyOk, 'checks pass ' + tag); eq(r.count, v.n, 'mean() count ' + tag); eq(r.fraction, v.frac, 'mean() fraction ' + tag); }
}

// ---- the brief's worked example and its six independent test cases
{
  const R = (t, o) => M.mean(t, o);
  let r = R('10, 2, 38, 23, 38, 23, 21'); eq(r.count, 7, 'example count'); eq(r.sum.text, '155', 'example sum'); eq(r.mean.text, '22.142857', 'example mean auto'); eq(r.fraction, '155/7', 'example fraction');
  eq(R('10, 2, 38, 23, 38, 23, 21', { dp: 3 }).mean.text, '22.143', 'example mean 3 dp (Calculator.net shows 22.143)');
  const C = M.core(M.parse('10, 2, 38, 23, 38, 23, 21').values);
  eq(F(C.median.value), '23', 'example median'); eq(C.mode.modes.map((x) => F(x.v)).join(' and '), '23 and 38', 'example modes'); eq(C.mode.cls, 'bimodal', 'example class'); eq(F(C.range), '36', 'example range'); eq(F(C.min), '2', 'example min'); eq(F(C.max), '38', 'example max');
  const C2 = M.core(M.parse('10, 2, 38, 23, 38, 23, 21, 1027892').values);
  eq(F(C2.mean), '128505.875', 'outlier mean'); eq(F(C2.median.value), '23', 'outlier median unchanged'); eq(F(C2.range), '1027890', 'outlier range'); eq(C2.mode.cls, 'bimodal', 'outlier modes unchanged');
  eq(M.fmt(C2.mean).grouped, '128,505.875', 'grouped display');
  for (const [t, mean, med, mode, rng] of [['2, 4, 6, 8, 10', '6', '6', 'none', '8'], ['2, 2, 3, 3, 4, 5', '3.166667', '3', '2|3', '3'], ['5, 5, 5, 5', '5', '5', '5', '0'], ['-5, -2, 0, 2, 5', '0', '0', 'none', '10'], ['10, 20, 30', '20', '20', 'none', '20'], ['1.5, 2.5, 3.5, 4.5', '3', '3', 'none', '3']]) {
    const c = M.core(M.parse(t).values);
    eq(F(c.mean), mean, 'brief mean ' + t); eq(F(c.median.value), med, 'brief median ' + t); eq(c.mode.modes.map((x) => F(x.v)).join('|') || 'none', mode, 'brief mode ' + t); eq(F(c.range), rng, 'brief range ' + t);
  }
  eq(F(M.core(M.parse('2, 2, 3, 3, 4, 5').values).mean, 3), '3.167', 'brief mean 3 dp');
  r = R('6.58, 6.60, 6.61, 6.59, 6.62'); eq(r.mean.text, '6.6', 'engineering example mean'); eq(r.sum.text, '33', 'engineering example sum'); eq(r.fraction, '33/5', 'engineering example fraction');
  eq(F(M.core(M.parse('3, 8, 2, 10, 5').values).median.value), '5', 'median example odd'); eq(F(M.core(M.parse('2, 4, 6, 8').values).median.value), '5', 'median example even');
  eq(M.core(M.parse('2, 3, 3, 4, 5').values).mode.cls, 'unimodal', 'mode example A'); eq(M.core(M.parse('2, 2, 3, 3, 4, 5').values).mode.cls, 'bimodal', 'mode example B'); eq(M.core(M.parse('1, 2, 3, 4, 5').values).mode.cls, 'none', 'mode example C');
  eq(M.core(M.parse('1, 1, 2, 2, 3, 3').values).mode.cls, 'multimodal', 'three tied modes are multimodal');
}

// ---- exactness: nothing is rounded until display
{
  eq(M.mean('0.1 0.2').mean.text, '0.15', '0.1 and 0.2'); eq(M.mean('0.1 0.2 0.3').mean.text, '0.2', '0.1 0.2 0.3 has no floating-point error'); eq(M.mean('0.1 0.2 0.3').sum.text, '0.6', 'sum 0.6 exactly');
  eq(M.mean('1e300 1e300').mean.text.length, 301, 'very large values stay exact'); eq(M.mean('1e-300 3e-300').mean.text, '0.' + '0'.repeat(299) + '2', 'very small values stay exact'); eq(M.mean('1e-300 3e-300').mean.sci, '2 x 10^-300', 'tiny value also given in scientific form'); eq(M.mean('1/3000000').mean.text, '0.000000333333', 'a tiny non-terminating value keeps 6 significant digits'); eq(M.fmt(M.mk(1n, 3n)).sci, null, 'no scientific form for ordinary values'); eq(M.mean('1e10 3e10').mean.sci, null, 'no scientific form below 16 integer digits'); eq(M.mean('1e30 3e30').mean.sci, '2 x 10^30', 'scientific form above 15 integer digits');
  eq(M.mean('1/3 1/3 1/3').mean.text, '0.333333', 'thirds'); eq(M.mean('1/3 1/3 1/3').sum.text, '1', 'three thirds sum to exactly 1');
  eq(M.mean('1e20 1 -1e20').mean.text, '0.333333', 'cancellation is exact'); eq(M.mean('1e20 1 -1e20').verifyOk, true, 'cancellation checks pass');
  eq(M.mean('0.005', { dp: 2 }).mean.text, '0.01', 'half rounds away from zero'); eq(M.mean('-0.005', { dp: 2 }).mean.text, '-0.01', 'negative half rounds away from zero'); eq(M.mean('-0.004', { dp: 2 }).mean.text, '0.00', 'no negative zero');
  eq(M.mean('2.5', { dp: 0 }).mean.text, '3', '2.5 to 0 dp'); eq(M.mean('1.005', { dp: 2 }).mean.text, '1.01', '1.005 to 2 dp is exact (a float would give 1.00)');
  eq(M.mean('2 3', { dp: 5 }).mean.text, '2.50000', 'trailing zeros kept at a chosen precision'); eq(M.mean('2 3').mean.text, '2.5', 'automatic precision is exact');
  eq(M.mean('1 2 4').meanExact.n + '/' + M.mean('1 2 4').meanExact.d, '7/3', 'exact mean value held'); eq(M.mean('1 2 4').mean.rounded, true, '7/3 is flagged rounded'); eq(M.mean('2 3').mean.rounded, false, '5/2 is not rounded');
}

// ---- input forms
{
  const vals = (t) => { const p = M.parse(t); return p.ok ? p.values.map((x) => x.txt).join('|') : 'ERR'; };
  eq(vals('1,2,3'), '1|2|3', 'commas'); eq(vals('1 2 3'), '1|2|3', 'spaces'); eq(vals('1\t2\t3'), '1|2|3', 'tabs'); eq(vals('1\n2\n3'), '1|2|3', 'new lines'); eq(vals('1\r\n2\r\n3\r\n'), '1|2|3', 'Windows new lines');
  eq(vals('1;2;3'), '1|2|3', 'semicolons'); eq(vals(' 1 ,  2 ,\n3 , '), '1|2|3', 'mixed with spaces and a trailing comma'); eq(vals(',,1,,2,,'), '1|2', 'empty fields ignored');
  eq(vals('-3 \u22124'), '-3|-4', 'unicode minus'); eq(vals('+3 .5 5. 1e3 1E+3 2.5e-2'), '+3|.5|5.|1e3|1E+3|2.5e-2', 'forms of numbers');
  eq(M.mean('+3 .5 5. 1e3 1E+3 2.5e-2').sum.text, '2008.525', 'forms are read correctly');
  eq(M.mean('3/4 -1/2').mean.text, '0.125', 'fractions'); eq(M.mean('3/4 0.75').core === undefined, true, 'no stray field');
  eq(M.mean('1/2\n1/3\n1/6').sum.text, '1', 'fractions column');
  ok(M.parse('3/0').ok === false && /zero denominator/.test(M.parse('3/0').error), 'zero denominator'); ok(!M.parse('1/-2').ok, 'sign in denominator refused'); ok(!M.parse('1/2/3').ok, 'double fraction refused');
  ok(!M.parse('1e999').ok && /exponent/.test(M.parse('1e999').error), 'huge exponent refused'); ok(!M.parse('1e').ok, 'bare e refused'); ok(!M.parse('--5').ok, 'double minus refused'); ok(!M.parse('5%').ok, 'percent refused'); ok(!M.parse('0x1F').ok, 'hex refused'); ok(!M.parse('1,5e').ok, 'broken exponent refused');
  ok(!M.parse('abc').ok && /not a number/.test(M.parse('abc').error), 'text refused'); ok(!M.parse('NaN').ok && !M.parse('Infinity').ok, 'NaN and Infinity refused'); ok(!M.parse('1.2.3').ok, 'two points refused'); ok(!M.parse('.').ok, 'lone point refused'); ok(!M.parse('+').ok, 'lone sign refused');
  const e = M.parse('1 2 x 4 y'); ok(!e.ok && e.invalid.length === 2 && e.invalid[0].pos === 3 && /value 3/.test(e.error) && /1 more value/.test(e.error), 'errors name the position and count the rest');
  const em = M.parse('   \n\t '); ok(!em.ok && em.empty === true && /Enter some numbers/.test(em.error), 'empty input'); ok(M.parse('').empty && M.parse(undefined).empty && M.parse(null).empty, 'empty variants');
  ok(M.mean('').empty === true && M.mean('abc').ok === false, 'mean() passes errors through');
  ok(M.parse('1,000').notices.length === 1 && /thousands/.test(M.parse('1,000').notices[0]), 'thousands separator warning'); ok(M.parse('1, 2, 3').notices.length === 0, 'no warning for a normal list'); ok(M.parse('10, 200, 3000').notices.length === 0, 'no warning for a spaced list'); ok(M.parse('1,000,000').notices.length === 1, 'warning for millions');
  ok(!M.parse('9'.repeat(401)).ok && /too long/.test(M.parse('9'.repeat(401)).error), 'overlong token refused'); eq(M.parse('9'.repeat(400)).ok, true, '400 digits accepted');
  ok(!M.parse(new Array(100001).fill('1').join(' ')).ok, '100001 values refused'); eq(M.parse(new Array(100000).fill('1').join(' ')).ok, true, '100000 values accepted');
}

// ---- the extreme-value panel and the single-value cases
{
  const r = M.mean('10, 2, 38, 23, 38, 23, 21'), x = r.extreme;
  eq(x.withoutMax.f.text, '19.5', 'mean without the largest'); eq(x.withoutMin.f.text, '25.5', 'mean without the smallest'); eq(x.median.f.text, '23', 'median shown'); eq(x.skewed, false, 'not skewed');
  const s = M.mean('1 2 3 4 1000').extreme; eq(s.skewed, true, 'skewed by one outlier'); eq(s.sign, 1, 'mean above median'); ok(/above the median/.test(s.verdict) && /high/.test(s.verdict), 'verdict words'); eq(s.withoutMax.f.text, '2.5', 'outlier removed'); eq(s.withoutMax.change, '-98.8%', 'change when the outlier goes (2.5 against 202)');
  eq(M.mean('4 4 4').extreme.verdict, 'All the values are equal, so the mean and the median are the same.', 'all equal'); eq(M.mean('1 2').extreme, null, 'panel needs 3 values'); eq(M.mean('7').single, true, 'single value flagged'); eq(M.mean('7').mean.text, '7', 'single value mean');
  eq(M.mean('0 0 0').extreme.withoutMax.change, null, 'no percentage change from a zero mean'); eq(M.mean('2, 10, 21, 23, 23, 38, 1027892').extreme.withoutMax.change, '-99.99%', 'a rounded 100% is not shown for a change that is not 100%'); eq(M.mean('0 0 6').extreme.withoutMax.change, '-100.0%', 'a true 100% change is shown as 100.0%');
}

// ---- the working, the checks, the exports
{
  const r = M.mean('6.58, 6.60, 6.61, 6.59, 6.62');
  ok(r.steps.length >= 4 && /n = 5/.test(r.steps[1]) && /6\.58 \+ 6\.60 \+ 6\.61 \+ 6\.59 \+ 6\.62 = 33/.test(r.steps[2]) && /33 \/ 5 = 6\.6/.test(r.steps[3]), 'steps of the engineering example');
  ok(/\(-3\)/.test(M.mean('-3 4').steps[2]), 'negatives in brackets in the sum'); ok(/\.\.\./.test(M.mean(Array.from({ length: 30 }, (_, i) => i + 1).join(' ')).steps[2]), 'long sums are shortened');
  ok(/155\/7/.test(M.mean('10, 2, 38, 23, 38, 23, 21').steps.join(' ')), 'exact fraction in the working'); ok(/Shown to 3 decimal places: 22\.143/.test(M.mean('10, 2, 38, 23, 38, 23, 21', { dp: 3 }).steps.join(' ')), 'chosen precision in the working');
  eq(r.verify.length >= 4, true, 'four or more checks'); ok(r.verify.every((v) => v.ok) && r.verifyOk, 'every check passes');
  eq(r.rows.map((x) => x.label).join(','), 'Mean,Sum,Count,Minimum,Maximum', 'result rows'); ok(/^Parameter,Result\n"Mean","6\.6"/.test(r.csv), 'csv'); ok(/Mean: 6\.6/.test(r.summary) && /Values: 5/.test(r.summary), 'summary text');
  eq(r.dev.length, 5, 'deviation rows'); eq(r.dev.map((d) => d.d).join(' '), '-0.02 0 0.01 -0.01 0.02', 'deviations'); const big = M.mean(Array.from({ length: 80 }, (_, i) => i).join(' ')); eq(big.dev.length, 50, 'deviation table capped'); eq(big.devCapped, true, 'cap flagged');
  eq(M.mean('1 2 3 4', { dp: 0 }).mean.text, '3', '2.5 at 0 dp is 3'); eq(M.mean('1 2 3 4', { dp: 'auto' }).mean.text, '2.5', 'auto'); eq(M.mean('1 2 3 4', { dp: 15 }).mean.text, '2.500000000000000', '15 dp');
}

// ---- speed and size
{
  const t0 = Date.now(), big = Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 10007) / 100).join('\n'), r = M.mean(big);
  ok(r.ok && r.count === 100000 && r.verifyOk, '100,000 values processed'); ok(Date.now() - t0 < 5000, '100,000 values in under 5 seconds (took ' + (Date.now() - t0) + ' ms)');
  const c = M.core(M.parse(big).values); ok(c.freq.length > 1000 && c.mode.max >= 1, 'frequency table of a large set');
}


// ---- Mode 02: Median (every independent vector, then the brief's cases, positions, extremes, checks)
for (const v of V.vectors) {
  const r = M.runMedian(v.text), tag = '[' + v.text.replace(/\s+/g, ' ').slice(0, 50) + ']';
  ok(r.ok, 'runMedian ok ' + tag); if (!r.ok) continue;
  eq(r.median.text, v.median, 'median ' + tag); ok(r.verifyOk, 'median checks pass ' + tag); eq(r.even, v.n % 2 === 0, 'parity ' + tag); eq(r.mids.length, v.n % 2 ? 1 : 2, 'middle values ' + tag);
  eq(r.lo, v.n % 2 ? (v.n + 1) / 2 : v.n / 2, 'lower middle position ' + tag);
}
{
  const R2 = (t, o) => M.runMedian(t, o);
  let r = R2('3, 8, 2, 10, 5'); eq(r.median.text, '5', 'odd'); eq(r.lo, 3, 'odd position'); eq(r.sorted.map((d) => d.t).join(' '), '2 3 5 8 10', 'sorted'); eq(r.sorted.filter((d) => d.mid).map((d) => d.t).join(), '5', 'middle marked');
  r = R2('2, 4, 6, 8'); eq(r.median.text, '5', 'even'); eq(r.lo + ',' + r.hi, '2,3', 'even positions'); eq(r.mids.join(' '), '4 6', 'even middles'); eq(r.sorted.filter((d) => d.mid).length, 2, 'two marked');
  eq(R2('1 1 3 3').median.text, '2', 'two equal-pair middle'); eq(R2('4 4 4 4').steps.join(' ').includes('the same value'), true, 'equal middle values noted'); eq(R2('4 4 4 4').median.text, '4', 'all equal');
  eq(R2('0.1 0.2').median.text, '0.15', 'exact average'); eq(R2('1/3 2/3').median.text, '0.5', 'fraction average'); eq(R2('1 2').median.text, '1.5', 'two values'); eq(R2('7').single, true, 'one value'); eq(R2('7').median.text, '7', 'one value median');
  eq(R2('1 2', { dp: 0 }).median.text, '2', '1.5 to 0 dp'); eq(R2('1 2', { dp: 3 }).steps.join(' ').includes('Shown to 3 decimal places: 1.500'), true, 'chosen precision step');
  eq(R2('1/3 1/2').fraction, '5/12', 'median fraction'); eq(R2('1/3 1/2').median.text, '0.416667', 'median auto 6 dp');
  const x = R2('10, 2, 38, 23, 38, 23, 21'); eq(x.extreme.withoutMax.f.text, '22', 'median without largest'); eq(x.extreme.withoutMin.f.text, '23', 'median without smallest'); eq(x.extreme.mean.f.text, '22.142857', 'mean for comparison'); eq(x.extreme.unchanged, false, 'not unchanged');
  eq(R2('1 2 3 4 5').extreme.unchanged, false, 'moves to neighbour'); eq(R2('1 5 5 5 9').extreme.unchanged, true, 'unchanged when middle repeated'); eq(R2('1 2').extreme, null, 'panel needs 3');
  const c = R2('2, 10, 21, 23, 23, 38, 1027892'); eq(c.median.text, '23', 'outlier median'); eq(c.extreme.withoutMax.f.text, '22', 'outlier removed median (21 and 23 average)');
  const big = R2(Array.from({ length: 1001 }, (_, i) => 1001 - i).join(' ')); eq(big.median.text, '501', '1001 values median'); eq(big.sortedCapped, true, 'long list windowed'); eq(big.sorted.length, 41, 'window of 41'); eq(big.sorted.filter((d) => d.mid)[0].t, '501', 'window holds the middle'); eq(big.sortedFrom, 481, 'window start');
  eq(R2('abc').ok, false, 'error passes through'); eq(R2('').empty, true, 'empty passes through');
  ok(/^Parameter,Result\n"Median","5"/.test(R2('3, 8, 2, 10, 5').csv), 'csv'); ok(/Median: 5/.test(R2('3, 8, 2, 10, 5').summary) && /Middle value: 5/.test(R2('3, 8, 2, 10, 5').summary), 'summary'); ok(/Middle values: 4 and 6/.test(R2('2 4 6 8').summary), 'even summary');
  ok(/n = 4, which is even/.test(R2('2 4 6 8').steps[2]) && /\(4 \+ 6\) \/ 2 = 5/.test(R2('2 4 6 8').steps[4]), 'even steps');
  const t0 = Date.now(), r2 = R2(Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 10007) / 100).join('\n')); ok(r2.ok && r2.verifyOk && Date.now() - t0 < 5000, '100,000 values median in under 5 s');
}

// ---- Mode 03: Mode (every independent vector; the brief's examples; categories; table; checks)
for (const v of V.vectors) {
  const r = M.runMode(v.text), tag = '[' + v.text.replace(/\s+/g, ' ').slice(0, 50) + ']';
  ok(r.ok, 'runMode ok ' + tag); if (!r.ok) continue;
  eq(r.cls, v.cls, 'class ' + tag); eq(r.modes.map((m) => m.t).join('|'), v.modes.join('|'), 'modes ' + tag); eq(r.maxFreq, v.maxfreq, 'max frequency ' + tag); eq(r.distinct, v.distinct, 'distinct ' + tag); eq(r.count, v.n, 'observations ' + tag);
  ok(r.verifyOk, 'mode checks pass ' + tag); eq(r.table.reduce((a, x) => a + x.count, 0), v.n, 'table adds up ' + tag);
}
{
  const R3 = (t, o) => M.runMode(t, o);
  let r = R3('2, 3, 3, 4, 5'); eq(r.headline, 'Mode = 3', 'example A'); eq(r.cls, 'unimodal', 'A class');
  r = R3('2, 2, 3, 3, 4, 5'); eq(r.headline, 'Modes = 2 and 3', 'example B'); eq(r.cls, 'bimodal', 'B class'); eq(r.modes.map((m) => m.count).join(), '2,2', 'B frequencies');
  r = R3('1, 2, 3, 4, 5'); eq(r.headline, 'No repeated mode', 'example C'); eq(r.cls, 'none', 'C class'); eq(r.modes.length, 0, 'C has no mode'); eq(r.table.some((x) => x.isMode), false, 'C marks no mode');
  eq(R3('5 5 5 5').headline, 'Mode = 5', 'single distinct value'); eq(R3('5 5 5 5').cls, 'unimodal', 'single distinct class'); eq(R3('7').headline, 'Mode = 7', 'one observation'); eq(R3('7').single, true, 'one observation flagged');
  eq(R3('1 1 2 2 3 3 4').headline, 'Modes = 1, 2 and 3', 'three modes'); eq(R3('1 1 2 2 3 3 4').cls, 'multimodal', 'three modes class'); eq(R3('1 1 2 2').cls, 'bimodal', 'two tied pairs are bimodal');
  eq(R3('1.10 1.1 1.100 2').headline, 'Mode = 1.1', 'equal values merge'); eq(R3('1.10 1.1 1.100 2').modes[0].count, 3, 'merged frequency'); eq(R3('0.1 0.1 0.30000000000000004 0.3').headline, 'Mode = 0.1', 'exact comparison, no float splitting'); eq(R3('1e3 1000 3/4 0.75').headline, 'Modes = 0.75 and 1000', 'e-notation and fractions merge');
  eq(R3('-2 -2 3').headline, 'Mode = -2', 'negative mode'); eq(R3('1/3 2/6 0.5').headline, 'Mode = 0.333333', 'non-terminating value'); eq(R3('2 3 3 4 5').maxPct, '40.00', 'percent');
  eq(R3('2, 2, 3, 3, 4, 5').table.map((x) => x.t + ':' + x.count + ':' + x.pct + ':' + x.cumPct).join(' '), '2:2:33.33:33.33 3:2:33.33:66.67 4:1:16.67:83.33 5:1:16.67:100.00', 'frequency table with percentages');
  eq(R3('4 1 1 2 2 2 3', { sort: 'freq' }).table.map((x) => x.t).join(), '2,1,3,4'.replace('3,4', '3,4'), 'most frequent first, ties in value order'); eq(R3('4 1 1 2 2 2 3').table.map((x) => x.t).join(), '1,2,3,4', 'by value');
  eq(R3('abc').ok, false, 'numeric input validated'); ok(/not a number/.test(R3('1 2 x').error), 'invalid token message'); eq(R3('').empty, true, 'empty'); eq(R3('', { type: 'cat' }).empty, true, 'empty categories'); eq(R3(' , ; \n', { type: 'cat' }).error, 'Enter some categories.', 'only separators');
  // categories
  const c = R3('open circuit, Short circuit, open circuit; short circuit\nearth fault, OPEN CIRCUIT', { type: 'cat' });
  eq(c.headline, 'Mode = open circuit', 'categorical mode'); eq(c.maxFreq, 3, 'categorical frequency'); eq(c.count, 6, 'categorical count'); eq(c.distinct, 3, 'categorical distinct (case ignored)'); eq(c.table.map((x) => x.t + ':' + x.count).join(' '), 'earth fault:1 open circuit:3 Short circuit:2', 'categorical table in alphabetical order');
  const cs = R3('red, Red, blue', { type: 'cat', ignoreCase: false }); eq(cs.distinct, 3, 'case kept apart'); eq(cs.cls, 'none', 'case kept apart: all once'); eq(R3('red, Red, blue', { type: 'cat' }).headline, 'Mode = red', 'case merged, first spelling kept');
  eq(R3('a b, a b, c', { type: 'cat' }).headline, 'Mode = a b', 'spaces stay inside a category'); eq(R3('a  b,a b', { type: 'cat' }).headline, 'Mode = a b', 'repeated spaces collapsed'); eq(R3('x;y;x', { type: 'cat' }).headline, 'Mode = x', 'semicolons'); eq(R3('x\r\ny\r\nx', { type: 'cat' }).headline, 'Mode = x', 'Windows new lines');
  eq(R3('1, 2, 2', { type: 'cat' }).notices.length, 1, 'numbers entered as categories get a notice'); eq(R3('a, b', { type: 'cat' }).notices.length, 0, 'no notice for text');
  eq(R3('a, b, a, b, c', { type: 'cat' }).headline, 'Modes = a and b', 'categorical bimodal'); eq(R3('a, b, c', { type: 'cat' }).cls, 'none', 'categorical no repeated mode');
  ok(!R3('x'.repeat(201), { type: 'cat' }).ok, 'overlong category refused'); eq(R3('x'.repeat(200), { type: 'cat' }).ok, true, '200 characters accepted');
  // big and exports
  const big = Array.from({ length: 1000 }, (_, i) => 'v' + i).join(','); const bt = R3(big, { type: 'cat' }); eq(bt.tableCapped, true, 'table capped'); eq(bt.table.length, 200, '200 rows shown'); eq(bt.tableTotal, 1000, 'total rows'); eq(bt.cls, 'none', '1000 distinct is no repeated mode'); ok(bt.verifyOk, 'big checks pass');
  ok(/^Parameter,Result\n"Observations",5\n"Distinct",4\n"Result","Mode = 3"/.test(R3('2, 3, 3, 4, 5').csv), 'csv header'); ok(/Value,Frequency,Percent,Cumulative percent,Mode\n"2",1,20.00,20.00,/.test(R3('2, 3, 3, 4, 5').csv), 'csv table'); ok(/Result: Modes = 2 and 3/.test(R3('2, 2, 3, 3, 4, 5').summary) && /Highest frequency: 2 \(33.33%\)/.test(R3('2, 2, 3, 3, 4, 5').summary), 'summary');
  ok(/never picks just one|never picks/.test(R3('2, 2, 3, 3').steps.join(' ')), 'tie step'); ok(/Every value occurs once/.test(R3('1 2 3').steps.join(' ')), 'no-mode step'); ok(/1\.10 and 1\.1 are the same value/.test(R3('1 2').steps[0]), 'numeric step note'); ok(/treated as different/.test(R3('a', { type: 'cat', ignoreCase: false }).steps[0]), 'case step note');
  const t0 = Date.now(), r2 = R3(Array.from({ length: 100000 }, (_, i) => (i * 7919) % 1009).join('\n')); ok(r2.ok && r2.verifyOk && Date.now() - t0 < 5000, '100,000 values mode in under 5 s (took ' + (Date.now() - t0) + ' ms)');
}

// ---- Mode 04: Range (every independent vector; the brief's example; positions; extremes; checks)
for (const v of V.vectors) {
  const r = M.runRange(v.text), tag = '[' + v.text.replace(/\s+/g, ' ').slice(0, 50) + ']';
  ok(r.ok, 'runRange ok ' + tag); if (!r.ok) continue;
  eq(r.range.text, v.range, 'range ' + tag); eq(r.min.text, v.min, 'min ' + tag); eq(r.max.text, v.max, 'max ' + tag); ok(r.verifyOk, 'range checks pass ' + tag); eq(r.count, v.n, 'count ' + tag); eq(r.allEqual, v.range === '0', 'all equal ' + tag);
}
{
  const R4 = (t, o) => M.runRange(t, o);
  let r = R4('2, 10, 21, 23, 23, 38, 38'); eq(r.range.text, '36', 'brief example'); eq(r.min.text, '2', 'brief min'); eq(r.max.text, '38', 'brief max'); eq(r.minPos.join(), '1', 'min position'); eq(r.maxPos.join(), '6,7', 'max positions'); eq(r.rel, '162.58%', 'range as % of mean (36 / 22.142857)');
  eq(R4('38 2 21').minPos.join() + '|' + R4('38 2 21').maxPos.join(), '2|1', 'positions in entered order'); eq(R4('-5, -2, 0, 2, 5').range.text, '10', 'negatives'); eq(R4('-9 -3').range.text, '6', 'all negative'); eq(R4('-9 -3').rel, null, 'no relative range for a negative mean'); eq(R4('5 5 5').rel, '0.00%', 'zero range'); eq(R4('0 0 0').rel, null, 'zero mean has no relative range'); eq(R4('-1 1').rel, null, 'no relative range for a zero mean');
  eq(R4('5 5 5').allEqual, true, 'all equal'); eq(R4('5 5 5').range.text, '0', 'all equal range'); ok(/no spread/.test(R4('5 5 5').steps.join(' ')), 'all equal step'); eq(R4('5 5 5').sorted.some((d) => d.hi), false, 'no largest marker when all equal'); eq(R4('7').single, true, 'one value'); eq(R4('7').range.text, '0', 'one value range');
  eq(R4('0.3 0.1').range.text, '0.2', 'exact subtraction'); eq(R4('1/3 1').range.fraction === undefined, true, 'no stray'); eq(R4('1/3 1').fraction, '2/3', 'fraction range'); eq(R4('1/3 1').range.text, '0.666667', 'fraction range auto'); eq(R4('1 4', { dp: 3 }).range.text, '3.000', 'chosen precision');
  eq(R4('1e300 -1e300').range.text, '2' + '0'.repeat(300), 'huge range exact'); eq(R4('1e300 -1e300').verifyOk, true, 'huge checks pass'); eq(R4('1e-300 3e-300').range.sci, '2 x 10^-300', 'tiny range'); eq(R4('1e20 1 -1e20').range.text, '200000000000000000000', 'cancellation-free');
  const x = R4('2, 10, 21, 23, 23, 38, 1027892').extreme; eq(x.withoutMax.f.text, '36', 'range without the largest'); eq(x.withoutMax.change, '-100.0%'.replace('-100.0', '-100.00'), 'change without the largest'); eq(x.withoutMin.f.text, '1027882', 'range without the smallest');
  eq(R4('2, 10, 21, 23, 23, 38, 38').extreme.withoutMax.f.text, '36', 'duplicate maximum keeps the range'); eq(R4('2, 10, 21, 23, 23, 38, 38').extreme.withoutMax.change, '0.0%', 'no change'); eq(R4('1 2').extreme, null, 'panel needs 3');
  eq(R4('5 5 5').extreme.withoutMax.change, null, 'no change from a zero range');
  ok(/Formula: range = largest value - smallest value/.test(r.steps[0]) && /position 1 of your list/.test(r.steps[1]) && /occurs 2 times/.test(r.steps[2]) && /38 - 2 = 36/.test(r.steps[3]), 'steps'); ok(/\(-5\)/.test(R4('-5 5').steps[3]), 'negative minimum in brackets');
  ok(/^Parameter,Result\n"Range","36"\n"Minimum","2"\n"Maximum","38"/.test(r.csv), 'csv'); ok(/Range: 36/.test(r.summary) && /Minimum: 2/.test(r.summary), 'summary'); eq(r.rows.find((x) => x.key === 'max').sub, 'positions 6, 7', 'positions text'); eq(R4(new Array(12).fill('3').join(' ')).rows.find((x) => x.key === 'min').sub.includes('(12 in all)'), true, 'long position list shortened');
  eq(R4('abc').ok, false, 'error passes through'); eq(R4('').empty, true, 'empty'); ok(R4('1,000').notices.length === 1, 'thousands warning');
  const big = R4(Array.from({ length: 1001 }, (_, i) => 1001 - i).join(' ')); eq(big.range.text, '1000', '1001 values'); eq(big.sortedCapped, true, 'long list windowed'); eq(big.sorted.length, 40, '20 smallest and 20 largest'); eq(big.sorted.filter((d) => d.gap).length, 1, 'gap marker'); eq(big.sorted[0].t + ',' + big.sorted[39].t, '1,1001', 'window ends');
  const t0 = Date.now(), r2 = R4(Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 10007) / 100).join('\n')); ok(r2.ok && r2.verifyOk && Date.now() - t0 < 5000, '100,000 values range in under 5 s');
}

// ---- Mode 05: all four measures (every independent vector) and the outlier impact comparison
for (const v of V.vectors) {
  const r = M.runAll(v.text), tag = '[' + v.text.replace(/\s+/g, ' ').slice(0, 50) + ']';
  ok(r.ok, 'runAll ok ' + tag); if (!r.ok) continue;
  eq(r.mean.mean.text, v.mean, 'mean ' + tag); eq(r.median.median.text, v.median, 'median ' + tag); eq(r.range.range.text, v.range, 'range ' + tag); eq(r.cls, v.cls, 'mode class ' + tag); eq(r.modeVals.join('|'), v.modes.join('|'), 'modes ' + tag); eq(r.mean.sum.text, v.sum, 'sum ' + tag); eq(r.count, v.n, 'count ' + tag); ok(r.verifyOk, 'all checks pass ' + tag);
}
{
  const A = M.runAll('10, 2, 38, 23, 38, 23, 21'); eq(A.mean.mean.text, '22.142857', 'brief interface mean'); eq(A.median.median.text, '23', 'brief median'); eq(A.modeText, '23 and 38', 'brief mode'); eq(A.clsText, 'Bimodal', 'brief classification'); eq(A.range.range.text, '36', 'brief range'); eq(A.rows.map((x) => x.label + '=' + x.text).join(' '), 'Sum=155 Count=7 Minimum=2 Maximum=38', 'additional information'); eq(A.sortedLine, '2, 10, 21, 23, 23, 38, 38', 'sorted data');
  eq(A.steps.join(' | '), 'Mean = 155 / 7 = 22.142857 (exactly 155/7). | Median = 23, the middle value (position 4 of 7). | Modes = 23 and 38 (bimodal, frequency 2). | Range = 38 - 2 = 36.', 'calculation explanation');
  eq(M.runAll('10, 2, 38, 23, 38, 23, 21', { dp: 3 }).mean.mean.text, '22.143', 'precision applies'); eq(M.runAll('2, 4, 6, 8, 10').cls, 'none', 'no repeated mode'); eq(M.runAll('2, 4, 6, 8, 10').steps[2], 'Mode: no repeated mode, because every value occurs once.', 'no-mode step'); ok(/Mode: no repeated mode/.test(M.runAll('2 4 6').summary), 'no-mode summary');
  ok(/^Parameter,Result\n"Count",7\n"Sum","155"\n"Mean","22.142857"\n"Median","23"\n"Mode","23 and 38"\n"Mode classification","Bimodal"\n"Range","36"/.test(A.csv), 'csv'); ok(/Value,Frequency,Percent,Cumulative percent,Mode\n"2",1,14.29,14.29,/.test(A.csv), 'csv frequency table');
  eq(M.runAll('abc').ok, false, 'error'); eq(M.runAll('').empty, true, 'empty'); eq(M.runAll('7').mean.mean.text, '7', 'one value'); eq(M.runAll(Array.from({ length: 300 }, (_, i) => i).join(' ')).sortedLine, null, 'long sorted list is windowed'); eq(M.runAll(Array.from({ length: 300 }, (_, i) => i).join(' ')).sorted.length, 40, '20 smallest and 20 largest shown');
  // the brief's before-and-after table
  const I = M.runImpact('2, 10, 21, 23, 23, 38, 38', '1027892', ''); ok(I.ok, 'impact ok'); const g = (k) => I.rows.find((r) => r.key === k);
  eq(g('mean').before.text, '22.142857', 'impact mean before'); eq(M.fmt(M.mk(155n, 7n), 3).text, '22.143', 'brief 22.143 at 3 decimal places'); eq(g('mean').after.grouped, '128,505.875', 'impact mean after'); eq(g('median').before.text, '23', 'median before'); eq(g('median').after.text, '23', 'median after'); eq(g('median').change, '0.0%', 'median unchanged'); eq(g('median').same, true, 'median same flag');
  eq(g('mode').before.text, '23 and 38', 'mode before'); eq(g('mode').after.text, '23 and 38', 'mode after'); eq(g('mode').change, 'unchanged', 'mode unchanged'); eq(g('range').before.text, '36', 'range before'); eq(g('range').after.grouped, '1,027,890', 'range after'); eq(g('range').change, '+2855150.0%', 'range change');
  eq(g('mean').change, '+580249.1%', 'mean change'); eq(g('count').before.text + '>' + g('count').after.text, '7>8', 'counts'); eq(I.unchanged.join(), 'median,mode', 'unchanged list'); eq(I.changed.join(), 'mean,range', 'changed list'); eq(I.sentence, 'The median and mode did not change; the mean and range did.', 'sentence'); ok(/median depends on the middle/.test(I.note), 'teaching note');
  eq(I.rows.find((r) => r.key === 'mean').wb + ',' + I.rows.find((r) => r.key === 'mean').wa, '1,100', 'bar widths mean'); eq(g('median').wb + ',' + g('median').wa, '100,100', 'bar widths median'); eq(g('mode').wb, undefined, 'no bar for the mode');
  ok(/Mean: 22.142857 -> 128505.875 \(\+580249.1%\)/.test(I.summary), 'summary line'); ok(/^Parameter,Original,With changes,Change\n"Mean","22.142857","128505.875","\+580249.1%"/.test(I.csv), 'impact csv');
  // remove
  let r = M.runImpact('2, 10, 21, 23, 23, 38, 38', '', '2'); eq(r.ok, true, 'remove ok'); eq(r.removed.join(), '2', 'removed value'); eq(r.rows.find((x) => x.key === 'range').after.text, '28', 'range after removing the smallest'); eq(r.n1, 6, 'count after remove');
  r = M.runImpact('1 2 2 3', '', '2 2'); eq(r.n1, 2, 'two removals take two occurrences'); r = M.runImpact('1 2 2 3', '', '2 2 2'); eq(r.ok, false, 'third removal fails'); ok(/2 is not in the data/.test(r.error), 'removal message'); eq(r.field, 'remove', 'error field');
  r = M.runImpact('1 2 3', '', '1.0'); eq(r.ok, true, 'removal matches exactly (1.0 is 1)'); eq(M.runImpact('1', '', '1').ok, false, 'cannot remove everything'); ok(/no observations would remain/.test(M.runImpact('1', '', '1').error), 'empty message');
  r = M.runImpact('1 2 3', '10', '1'); eq(r.n1, 3, 'add and remove together'); eq(r.rows.find((x) => x.key === 'mean').after.text, '5', 'mean of 2, 3, 10'); eq(M.runImpact('1 2 3', '', '').noChange, true, 'no change flag'); eq(M.runImpact('1 2 3', 'x', '').field, 'add', 'add error field'); ok(/Values to add: /.test(M.runImpact('1 2 3', 'x', '').error), 'add message'); eq(M.runImpact('abc', '1', '').field, 'data', 'data error');
  eq(M.runImpact('5 5 5', '5', '').sentence, 'None of the four measures changed.', 'nothing changes'); eq(M.runImpact('1 2 3', '100', '').rows.find((x) => x.key === 'range').change, '+4850.0%', 'range change from 2 to 99');
  eq(M.runImpact('0 0 0', '5', '').rows.find((x) => x.key === 'range').change, null, 'no percentage from a zero base (range)'); eq(M.runImpact('-4 -2', '-1', '').rows.find((x) => x.key === 'mean').before.text, '-3', 'negatives');
  eq(M.tenTimesMax('2, 10, 38'), '380', 'ten times the largest'); eq(M.tenTimesMax('0.5 1.25'), '12.5', 'ten times a decimal'); eq(M.tenTimesMax('1/3'), '3.333333', 'ten times a fraction'); eq(M.tenTimesMax('x'), null, 'ten times: bad input'); eq(M.tenTimesMax('-5 -2'), '-20', 'ten times a negative largest');
  const t0 = Date.now(), big = M.runAll(Array.from({ length: 100000 }, (_, i) => ((i * 7919) % 10007) / 100).join('\n')); ok(big.ok && big.verifyOk && Date.now() - t0 < 5000, '100,000 values, all four measures, in under 5 s (took ' + (Date.now() - t0) + ' ms)');
}

// ---- pages of the suite (only those that exist)
const pages = [['mean-calculator', 'Mode 01'], ['median-calculator', 'Mode 02'], ['mode-calculator', 'Mode 03'], ['range-calculator', 'Mode 04'], ['mean-median-mode-range-calculator', 'Mode 05']];
for (const [dir, tag] of pages) {
  const f = path.join(__dirname, '..', 'calculators', dir, 'index.html'); if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8');
  ok(/<title>[^<]+\| Elecmetric|<title>[^<]+<\/title>/.test(h), dir + ': title'); ok(/<h1>[^<]+<\/h1>/.test(h), dir + ': one h1'); eq((h.match(/<h1>/g) || []).length, 1, dir + ': exactly one h1');
  ok(/id="nu-v"/.test(h) && /id="nu-out"/.test(h), dir + ': input and output'); ok(/class="fmodes"/.test(h), dir + ': mode strip'); ok(h.indexOf('var Mmmr') >= 0 || h.indexOf('root.Mmmr') >= 0, dir + ': engine inlined');
  ok(!/(<script[^>]+src=|<link[^>]+href=|<img[^>]+src=)["']https?:/i.test(h.replace(/<script async src="https:\/\/www\.googletagmanager\.com[^>]*><\/script>/, '')) && !/url\(\s*["']?https?:/i.test(h), dir + ': no remote scripts, styles, images or fonts');
  const ids = [...h.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); eq(new Set(ids).size, ids.length, dir + ': ids are unique');
  for (const m of h.matchAll(/href="\.\.\/([a-z0-9-]+)\/"/g)) { const t = path.join(__dirname, '..', 'calculators', m[1], 'index.html'); ok(fs.existsSync(t), dir + ': link target exists: ' + m[1]); }
  ok(/maximum-scale/.test(h) === false, dir + ': zoom not blocked');
}
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' checks' + (fail ? '' : ' passed'));
process.exit(fail ? 1 : 0);
