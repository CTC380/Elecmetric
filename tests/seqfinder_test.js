/* Tests for Number Sequence Calculator Mode 01 (Automatic Sequence Pattern Finder).
   The engine lives inside calculators/number-sequence-pattern-finder/index.html (window.NSeq), so this test extracts it.
   Usage: node tests/seqfinder_test.js [path to the Mode 01 page or to a standalone engine .js]
   Vectors: the "Independent calculation test cases" table and pattern list of the Number Sequence CEO Product Decision. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = process.argv[2] || path.join(__dirname, '..', 'calculators', 'number-sequence-pattern-finder', 'index.html');
const h = fs.readFileSync(src, 'utf8');
let code = h;
if (/\.html?$/i.test(src)) { const m = /<script>\s*\/\* Elecmetric Number Sequence Calculator, Mode 01[\s\S]*?<\/script>/.exec(h); if (!m) { console.log('FAIL engine script not found in page'); process.exit(1); } code = m[0].replace(/^<script>/, '').replace(/<\/script>$/, ''); }
const ctx = { module: { exports: {} } }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(code, ctx);
const N = ctx.module.exports.analyse ? ctx.module.exports : ctx.NSeq;
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL ' + m); } }; const eq = (a, b, m) => ok(String(a) === String(b), m + ': got ' + a + ', expected ' + b);
const run = (s, o) => N.analyse(s, Object.assign({ n0: 1, findN: 10, nextCount: 3 }, o || {}));
const lab = (r) => r.primary.label, next = (r) => r.nextText.join(',');
const has = (r, re) => r.candidates.some((c) => re.test(c.label + ' ' + (c.name || '')));
let r;
// CEO table
r = run('2, 5, 8, 11'); eq(lab(r), 'Arithmetic sequence', 'arith'); eq(next(r), '14,17,20', 'arith next'); eq(r.nth.text, '29', 'arith 10th'); eq(r.sumN.text, '155', 'arith S10');
r = run('2, 6, 12, 20, 30'); eq(lab(r), 'Quadratic sequence', 'quad'); eq(next(r), '42,56,72', 'quad next'); eq(r.nth.text, '110', 'quad 10th');
r = run('2, 6, 12, 20, 30', { n0: 0 }); eq(r.nth.text, '132', 'quad 10th, zero-based');
r = run('3, 6, 12, 24'); eq(lab(r), 'Geometric sequence', 'geo'); eq(next(r), '48,96,192', 'geo next'); eq(r.nth.text, '1536', 'geo 10th');
r = run('0, 1, 1, 2, 3, 5'); ok(/Fibonacci/.test(lab(r)), 'fib label'); eq(next(r), '8,13,21', 'fib next');
r = run('1, 8, 27, 64'); ok(/Cubic/.test(lab(r)), 'cubic'); eq(next(r), '125,216,343', 'cubic next');
r = run('10, 7, 4, 1'); eq(lab(r), 'Arithmetic sequence', 'arith neg d'); eq(next(r), '−2,−5,−8', 'neg d next');
r = run('2, -4, 8, -16'); eq(lab(r), 'Geometric sequence', 'geo r=-2'); eq(next(r), '32,−64,128', 'geo r=-2 next');
r = run('12, 6, 3, 1.5'); eq(lab(r), 'Geometric sequence', 'geo 1/2'); ok(/S∞ = a\/\(1 − r\) = 12\/\(1 − 1\/2\) = 24/.test(r.primary.steps.join(' ')), 'infinite sum 24 shown');
r = run('5, 5, 5, 5'); eq(lab(r), 'Constant sequence', 'constant'); eq(next(r), '5,5,5', 'constant next');
r = run('1, 2, 4'); ok(r.candidates.length >= 2, 'ambiguous: several candidates'); ok(has(r, /Geometric/) && has(r, /Quadratic/), 'ambiguous: geometric and quadratic both shown');
ok(r.candidates.find((c) => /Geometric/.test(c.label)).next.map((x) => N.fmtQ(x, 'decimal'))[0] === '8', 'ambiguous: geometric next 8'); ok(r.candidates.find((c) => /Quadratic/.test(c.label)).next.map((x) => N.fmtQ(x, 'decimal'))[0] === '7', 'ambiguous: quadratic next 7');
ok(r.warnings.some((w) => /does not uniquely/.test(w)), 'non-uniqueness warning'); ok(r.warnings.some((w) => /More than one rule/.test(w)), 'multiple-rule warning');
r = run('1/2, 1, 3/2, 2'); eq(lab(r), 'Arithmetic sequence', 'fractions'); eq(next(r), '5/2,3,7/2', 'fraction next');
r = N.analyse('', { n0: 1, findN: 10 }); ok(r.ok === false && /at least two/i.test(r.error), 'empty input is a validation error');
// pattern list
const named = [['1, 4, 9, 16, 25', /Square/], ['1, 8, 27, 64, 125', /Cube/], ['1, 3, 6, 10, 15', /Triangular/], ['1, 2, 6, 24, 120', /Factorial/], ['2, 3, 5, 7, 11', /Prime/], ['1, -1, 1, -1', /alternating|r = −1/i], ['2, 3, 5, 8, 13', /Fibonacci/]];
for (const [s, re] of named) { r = run(s); ok(has(r, re), 'named pattern ' + s); }
// indexing, large index, validation, exactness
r = run('2, 4, 8, 16', { findN: 1000000000 }); ok(!!r.nth.text && r.nth.text.length < 200, 'huge index handled without hanging');
ok(run('1, 2, 3', { n0: 5000 }).ok === false, 'index out of range rejected'); ok(run('1, 2, 3', { findN: 0 }).ok === false, 'term number before first term rejected');
ok(run('7').ok === false, 'single term rejected'); ok(run('a, b, c').ok === false, 'non-numeric rejected');
r = run('0.1, 0.2, 0.3, 0.4'); eq(lab(r), 'Arithmetic sequence', 'decimals exact'); eq(next(r), '0.5,0.6,0.7', 'decimal next');
// every candidate reproduces the supplied terms (the engine self-check) and no output is dirty
for (const s of ['2, 6, 12, 20, 30', '1, 2, 4', '1, 1, 2, 3, 5, 8', '3, 1, 4, 1, 5', '-3, 0, 5, 12, 21']) { r = run(s); if (!r.ok) continue; ok(!/undefined|NaN|\[object/.test(JSON.stringify(r, (k, v) => typeof v === 'bigint' ? v.toString() : v)), 'clean output ' + s); }
console.log(fail ? 'FAILED ' + fail + ' of ' + n : 'PASSED ' + n + ' checks, automatic sequence pattern finder (Mode 01)'); process.exit(fail ? 1 : 0);
