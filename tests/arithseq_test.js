/* Tests for tools/arithseq_engine.js (Number Sequence Calculator, Mode 02, Arithmetic Sequence & Series)
   against tests/arithseq_vectors.json, which tools/gen_arithseq_vectors.py makes with Python Fractions and a generic
   linear solver over n (independent of the engine's closed forms), plus the worked cases of the CEO product decision note. */
const A = require('../tools/arithseq_engine.js'), V = require('./arithseq_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const fr = (q) => q.n + '/' + q.d;
const dirty = (r) => /undefined|NaN|\[object|null|Infinity/.test(JSON.stringify(r, (k, v) => k === 'given' ? undefined : (typeof v === 'bigint' ? v.toString() : v)));
const txtClean = (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((s) => typeof s === 'string' && s.length > 8 && !/undefined|NaN|\[object|null/.test(s));
/* ---- lists */
for (const [text, n0, findN, ex] of V.list) {
  const tag = '[' + text.replace(/\n/g, '\\n').slice(0, 44) + ' n0=' + n0 + ' n=' + findN + ']', r = A.fromList({ text, n0, findN });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(fr(r.d), ex.d, 'd ' + tag); eq(fr(r.a1), ex.a1, 'first term ' + tag); eq(fr(r.nth), ex.nth, 'nth term ' + tag); eq(fr(r.sum), ex.sum, 'series sum ' + tag);
  eq(r.terms.map(fr).join(' '), ex.terms.join(' '), 'filled terms ' + tag); eq(r.filled.join(','), ex.filled.join(','), 'filled positions ' + tag); eq(r.checked, ex.checked, 'terms that checked the rule ' + tag);
  eq(r.count, findN - n0 + 1, 'number of terms summed ' + tag); eq(r.kind, ex.d === '0/1' ? 'constant' : (ex.d[0] === '-' ? 'decreasing' : 'increasing'), 'kind ' + tag);
  // running sum column is cumulative and ends at the sum of the entered terms
  let run = 0n, runD = 1n; r.rows.forEach((row, i) => { const t = row.term; run = run * t.d + t.n * runD; runD = runD * t.d; const g = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; }, gg = g(run, runD) || 1n; run /= gg; runD /= gg; if (row.sum.n !== run || row.sum.d !== runD) bad('running sum row ' + i + ' ' + tag); });
  n++; eq(r.rows.length, r.n + r.next.length, 'row count ' + tag); eq(txtClean(r.steps), true, 'working ' + tag); ok(!dirty(r), 'no undefined or NaN text ' + tag);
  ok(/^aₙ = /.test(r.formulaN), 'formula text ' + tag);
}
for (const [text, kind] of V.listBad) {
  const r = A.fromList({ text, n0: 1, findN: 5 }), tag = '[' + text.slice(0, 40) + ']';
  eq(r.ok, false, 'must refuse ' + tag); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + tag);
  if (kind === 'notArithmetic') eq(r.notArithmetic, true, 'flagged not arithmetic ' + tag);
}
eq(A.fromList({ text: '' }).empty, true, 'blank flagged'); eq(A.fromList({ text: '1, 2, 3', n0: 5000 }).ok, false, 'index range'); eq(A.fromList({ text: '1, 2, 3', n0: 1, findN: 0 }).ok, false, 'n below first index');
eq(A.fromList({ text: '1, 2, 3', n0: 1, findN: 2000000000 }).ok, false, 'n above the limit'); eq(A.fromList({ text: '1, 2, 3', n0: 1.5 }).ok, false, 'fractional index');
/* ---- solve */
for (const [inp, want] of V.solve) {
  const tag = '[' + JSON.stringify(inp) + ']', r = A.solve(inp);
  if (!r.ok || r.underdetermined) { bad(tag + ' not solved: ' + (r.error || r.message)); continue; }
  const got = r.solutions.map((s) => [fr(s.a1), fr(s.d), fr(s.n), fr(s.an), fr(s.sn)]).sort().map((x) => x.join(' ')).join(' | '), exp = want.map((x) => x.join(' ')).join(' | ');
  eq(got, exp, 'solutions ' + tag);
  r.solutions.forEach((s) => { eq(s.verified, true, 'both relations hold ' + tag); eq(s.rows.length, s.n.n > 20n ? 20 : Number(s.n.n), 'table rows ' + tag); ok(/^aₙ = /.test(s.formulaN), 'formula ' + tag); });
  eq(txtClean(r.steps), true, 'working ' + tag); ok(!dirty(r), 'no undefined or NaN text ' + tag);
  eq(r.solved.length, 5 - Object.keys(inp).length, 'solved list ' + tag);
}
for (const [inp, kind] of V.solveBad) {
  const r = A.solve(inp), tag = '[' + JSON.stringify(inp) + ']';
  eq(r.ok, false, 'must not solve ' + tag); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + tag);
  if (kind === 'inconsistent') eq(r.inconsistent, true, 'flagged inconsistent ' + tag);
  if (kind === 'noSolution') eq(r.noSolution, true, 'flagged no solution ' + tag);
  if (kind === 'needMore') eq(r.needMore, true, 'asks for more values ' + tag);
}
for (const inp of V.under) { const r = A.solve(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok === true && r.underdetermined === true && typeof r.message === 'string' && r.message.length > 10, true, 'underdetermined ' + tag); ok(!dirty(r), 'clean ' + tag); }
/* ---- worked cases of the CEO note */
{
  const r = A.fromList({ text: '2, 5, 8, 11, 14', n0: 1, findN: 10 });
  eq(fr(r.a1), '2/1', 'note: first term'); eq(fr(r.d), '3/1', 'note: common difference'); eq(fr(r.nth), '29/1', 'note: 10th term'); eq(fr(r.sum), '155/1', 'note: sum of 10 terms'); eq(r.formulaN, 'aₙ = 3n − 1', 'note: general formula');
  eq(A.fromList({ text: '10, 7, 4, 1' }).formulaN, 'aₙ = −3n + 13', 'decreasing formula'); eq(A.fromList({ text: '5, 5, 5, 5' }).formulaN, 'aₙ = 5', 'constant formula');
  eq(A.fromList({ text: '1/2, 1, 3/2, 2' }).formulaN, 'aₙ = (1/2)n', 'fraction formula'); eq(A.fromList({ text: '0, 3, 6', n0: 0 }).formulaN, 'aₙ = 3n', 'zero-based index');
  const two = A.solve({ a1: '10', d: '-2', sn: '30' }); eq(two.solutions.length, 2, 'two whole-number answers for n'); eq(two.solutions.map((s) => Number(s.n.n)).sort().join(','), '5,6', 'n = 5 or 6'); ok(two.notes.length >= 1, 'two-root note');
  eq(A.solve({ a1: '2', d: '3', n: '10' }).solutions[0].text.sn, '155', 'solve: Sₙ'); eq(A.solve({ a1: '2', d: '3', an: '101' }).solutions[0].text.n, '34', 'which term is 101');
  eq(A.solve({ a1: '0.5', d: '0.25', n: '5' }).solutions[0].text.an, '1.5', 'decimal input'); eq(A.solve({ a1: '1/3', d: '1/6', n: '4' }).solutions[0].text.an, '5/6', 'fraction input');
}
/* ---- display rules: terms and sums stay exact, big n is direct */
{
  const t0 = Date.now(), r = A.fromList({ text: '1, 3', n0: 1, findN: 1000000000 }); eq(fr(r.sum), '1000000000000000000/1', 'sum of 10^9 odd numbers is 10^18'); ok(Date.now() - t0 < 200, 'large n is direct, not iterated');
  eq(A.fmtQ(A.Q(1, 3)), '1/3 (≈ 0.33333333)', 'repeating decimal shown with its fraction'); eq(A.fmtQ(A.Q(1, 8)), '0.125', 'terminating decimal exact'); eq(A.fmtQ(A.Q(-7, 2), 'fraction'), '−7/2', 'fraction style');
  eq(A.solve({ a1: '1', d: '1', n: '1000000000' }).solutions[0].text.sn, '500000000500000000', 'solve with n = 10^9');
}
/* ---- the page carries this exact engine */
const page = path.join(__dirname, '..', 'calculators', 'arithmetic-sequence-calculator', 'index.html');
if (fs.existsSync(page)) {
  const html = fs.readFileSync(page, 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'arithseq_engine.js'), 'utf8').trim();
  ok(html.indexOf(eng) >= 0, 'the page embeds tools/arithseq_engine.js unchanged (rebuild with tools/arithseq_page.py)');
  ok(/<title>[^<]*Arithmetic Sequence/.test(html), 'page title'); ok((html.match(/<h1>/g) || []).length === 1, 'exactly one h1');
  ok(html.indexOf('../number-sequence-pattern-finder/') > 0, 'links to Mode 01');
}
console.log((fail ? 'FAILED ' + fail + ' of ' : 'PASSED ') + n + ' checks, arithmetic sequence & series (Mode 02)'); process.exit(fail ? 1 : 0);
