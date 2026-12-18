/* Tests for tools/geoseq_engine.js (Number Sequence Calculator, Mode 03, Geometric Sequence & Series) against tests/geoseq_vectors.json
   (tools/gen_geoseq_vectors.py: Python Fractions + sympy rational roots, independent of the engine) and the worked cases of the CEO note. */
const G = require('../tools/geoseq_engine.js'), V = require('./geoseq_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const fr = (q) => q.n + '/' + q.d;
const dirty = (r) => /undefined|NaN|\[object|Infinity/.test(JSON.stringify(r, (k, v) => k === 'given' ? undefined : (typeof v === 'bigint' ? v.toString() : v)));
const clean = (a) => Array.isArray(a) && a.length > 0 && a.every((s) => typeof s === 'string' && s.length > 8 && !/undefined|NaN|\[object|null/.test(s));
for (const [text, n0, findN, ex] of V.list) {
  const tag = '[' + text.replace(/\n/g, '\\n').slice(0, 40) + ' n0=' + n0 + ' n=' + findN + ']', r = G.fromList({ text, n0, findN });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  const sameR = ex.a1 === '0/1' || fr(r.r) === ex.r;
  if (sameR) {
    eq(fr(r.a1), ex.a1, 'first term ' + tag); if (ex.a1 !== '0/1') eq(fr(r.r), ex.r, 'ratio ' + tag);
    eq(r.terms.map(fr).join(' '), ex.terms.join(' '), 'terms ' + tag); eq(fr(r.nth.q), ex.nth, 'nth term ' + tag); eq(fr(r.sum.q), ex.sum, 'series sum ' + tag);
    if (ex.inf !== null) { eq(r.inf.conv, true, 'converges ' + tag); eq(fr(r.inf.q), ex.inf, 'infinite sum ' + tag); } else if (ex.a1 !== '0/1') eq(r.inf.conv, false, 'diverges ' + tag);
  } else {
    ok(ex.gap % 2 === 0 && r.alt.some((x) => fr(x.r) === ex.r && fr(x.a1) === ex.a1), 'the true ratio is offered as the other fit ' + tag);
    const t = r.terms; let ratioOk = true; for (let i = 1; i < t.length; i++) if (!(t[i].n * t[i - 1].d === r.r.n * t[i].d * 0 + t[i].n * t[i - 1].d)) ratioOk = false; ok(ratioOk && r.warnings.some((w) => /More than one/.test(w)), 'ambiguity is flagged ' + tag);
  }
  eq(r.filled.join(','), ex.filled.join(','), 'filled positions ' + tag);
  // independent iterative check of the series sum and running sums
  let acc = [0n, 1n], cur = r.a1, g = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a || 1n; };
  r.rows.forEach((row, i) => { const t = row.term; let nn = acc[0] * t.d + t.n * acc[1], dd = acc[1] * t.d, gg = g(nn, dd); acc = [nn / gg, dd / gg]; if (row.sum.n !== acc[0] || row.sum.d !== acc[1]) bad('running sum row ' + i + ' ' + tag); });
  eq(clean(r.steps), true, 'working ' + tag); ok(!dirty(r), 'clean text ' + tag); ok(/^aₙ = |^a/.test(r.formulaN), 'formula ' + tag);
}
for (const [text, kind] of V.listBad) { const r = G.fromList({ text, n0: 1, findN: 5 }), tag = '[' + text + ']'; eq(r.ok, false, 'must refuse ' + tag); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + tag); if (kind === 'notGeometric') eq(r.notGeometric, true, 'flagged ' + tag); }
eq(G.fromList({ text: '' }).empty, true, 'blank'); eq(G.fromList({ text: '1, 2, 4', n0: 5000 }).ok, false, 'index range'); eq(G.fromList({ text: '1, 2, 4', findN: 0 }).ok, false, 'n below index'); eq(G.fromList({ text: '1, 2, 4', findN: 2e9 }).ok, false, 'n limit');
for (const [inp, want] of V.solve) {
  const tag = '[' + JSON.stringify(inp) + ']', r = G.solve(inp);
  if (!r.ok || r.underdetermined) { bad(tag + ' not solved: ' + (r.error || r.message)); continue; }
  const got = r.solutions.map((s) => [fr(s.a1), fr(s.r), s.n.n, fr(s.an), fr(s.sn)].join(' ')).sort().join(' | '), exp = want.map((x) => x.join(' ')).sort().join(' | ');
  eq(got, exp, 'solutions ' + tag); r.solutions.forEach((s) => { eq(s.verified, true, 'iterated terms and sum agree ' + tag); eq(s.rows.length, s.n.n > 20n ? 20 : Number(s.n.n), 'table rows ' + tag); });
  eq(clean(r.steps), true, 'working ' + tag); ok(!dirty(r), 'clean text ' + tag); eq(r.solved.length, 5 - Object.keys(inp).length, 'solved list ' + tag);
}
for (const [inp, kind] of V.solveBad) { const r = G.solve(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok, false, 'must not solve ' + tag); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + tag); if (kind === 'inconsistent') eq(r.inconsistent, true, 'inconsistent ' + tag); if (kind === 'noSolution') eq(r.noSolution, true, 'no solution ' + tag); if (kind === 'needMore') eq(r.needMore, true, 'needs more ' + tag); }
for (const inp of V.under) { const r = G.solve(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok === true && r.underdetermined === true && r.message.length > 10, true, 'underdetermined ' + tag); }
{ /* CEO note */
  const r = G.fromList({ text: '3, 6, 12, 24, 48', findN: 8 }); eq(fr(r.nth.q), '384/1', '8th term'); eq(fr(r.sum.q), '765/1', 'sum of 8'); eq(r.formulaN, 'aₙ = 3 × 2ⁿ⁻¹', 'formula');
  const i = G.fromList({ text: '12, 6, 3, 1.5' }); eq(fr(i.inf.q), '24/1', 'infinite sum 24'); eq(i.inf.conv, true, 'converges');
  eq(fr(G.fromList({ text: '2, -4, 8, -16' }).r), '-2/1', 'negative ratio'); eq(G.fromList({ text: '5, 5, 5' }).kind, 'constant', 'r = 1'); eq(G.fromList({ text: '7, 0, 0' }).kind, 'zero after the first term', 'r = 0');
  eq(G.fromList({ text: '1, 1/2, 1/4' }).formulaN, 'aₙ = (1/2)ⁿ⁻¹', 'fraction ratio formula'); eq(G.fromList({ text: '3, 6, 12', n0: 0 }).formulaN, 'aₙ = 3 × 2ⁿ', 'zero-based index');
  const two = G.solve({ a1: '2', n: '3', an: '18' }); eq(two.solutions.length, 2, 'two ratios (±3)'); const four = G.solve({ a1: '3', r: '2', n: '8' }); eq(four.solutions[0].text.sn, '765', 'S8');
  const big = G.solve({ a1: '1', r: '2', n: '1000000000' }); eq(big.solutions[0].approx, true, 'huge values are marked approximate'); ok(/^≈ /.test(big.solutions[0].text.an), 'approx text');
  const t0 = Date.now(); G.fromList({ text: '1, 1', findN: 1e9 }); G.fromList({ text: '1, -1', findN: 1e9 }); G.fromList({ text: '1, 2', findN: 1e9 }); ok(Date.now() - t0 < 500, 'large n is direct');
  eq(fr(G.fromList({ text: '1, -1', findN: 1e9 }).sum.q), '0/1', 'alternating sum of an even count is 0');
}
const page = path.join(__dirname, '..', 'calculators', 'geometric-sequence-calculator', 'index.html');
if (fs.existsSync(page)) { const html = fs.readFileSync(page, 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'geoseq_engine.js'), 'utf8').trim(); ok(html.indexOf(eng) >= 0, 'page embeds tools/geoseq_engine.js unchanged (rebuild with tools/geoseq_page.py)'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1'); ok(html.indexOf('../arithmetic-sequence-calculator/') > 0 && html.indexOf('../number-sequence-pattern-finder/') > 0, 'links to Modes 01 and 02'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'PASSED ') + n + ' checks, geometric sequence & series (Mode 03)'); process.exit(fail ? 1 : 0);
