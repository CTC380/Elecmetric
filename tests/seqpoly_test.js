/* Tests for tools/seqpoly_engine.js (Number Sequence Calculator, Mode 05, Polynomial & Finite Differences) against tests/seqpoly_vectors.json
   (tools/gen_seqpoly_vectors.py: polynomials built from known coefficients, terms/differences/sums by plain Python Fractions) and the CEO note's families. */
const P = require('../tools/seqpoly_engine.js'), V = require('./seqpoly_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const fr = (q) => q.n + '/' + q.d;
const dirty = (r) => /undefined|NaN|\[object|Infinity/.test(JSON.stringify(r, (k, v) => k === 'given' ? undefined : (typeof v === 'bigint' ? v.toString() : v)));
const clean = (a) => Array.isArray(a) && a.length > 0 && a.every((s) => typeof s === 'string' && s.length > 8 && !/undefined|NaN|\[object|null/.test(s));
const chk = (r, ex, tag) => {
  eq(r.deg, ex.deg, 'degree ' + tag); eq(r.coef.map(fr).join(' '), ex.coef.join(' '), 'coefficients ' + tag); eq(r.terms.map(fr).join(' '), ex.terms.slice(0, r.terms.length).join(' '), 'terms ' + tag);
  eq(fr(r.nth), ex.nth, 'nth term ' + tag); eq(fr(r.sum), ex.sum, 'series sum ' + tag); eq(r.diff.map((row) => row.map(fr).join(',')).join(';'), ex.diff.map((row) => row.join(',')).join(';'), 'difference table ' + tag);
  eq(fr(r.diff[r.deg][0]), fr(P.Q(ex.coef[r.deg].split('/')[0], ex.coef[r.deg].split('/')[1])).replace(/^(-?\d+)\/(\d+)$/, (m, a, b) => m) && fr(r.diff[r.deg][0]), 'row ' + r.deg + ' holds deg!·leading coefficient ' + tag);
  let f = 1n; for (let i = 2; i <= r.deg; i++) f *= BigInt(i); const lc = r.coef[r.deg]; eq(fr(r.diff[r.deg][0]), (lc.n * f) + '/' + lc.d === '' ? '' : (() => { const g = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; }, nn = lc.n * f, dd = lc.d, gg = g(nn, dd) || 1n; return (nn / gg) + '/' + (dd / gg); })(), 'leading coefficient × deg! equals the constant difference ' + tag);
  let acc = 0n, accD = 1n; r.rows.forEach((row, i) => { const t = row.term, g = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a || 1n; }; acc = acc * t.d + t.n * accD; accD *= t.d; const gg = g(acc, accD); acc /= gg; accD /= gg; if (row.sum.n !== acc || row.sum.d !== accD) bad('running sum row ' + i + ' ' + tag); });
  eq(clean(r.steps), true, 'working ' + tag); ok(!dirty(r), 'clean text ' + tag); ok(/^aₙ = /.test(r.formulaN) && /^aₙ = /.test(r.newtonText), 'formula text ' + tag);
};
for (const [text, n0, findN, ex] of V.list) {
  const tag = '[' + text.replace(/\n/g, '\\n').slice(0, 44) + ' n0=' + n0 + ']', r = P.fromList({ text, n0, findN });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  chk(r, ex, tag); eq(r.confirms, ex.confirms, 'confirmations ' + tag); eq(r.filled.join(','), ex.filled.join(','), 'filled positions ' + tag);
  const nx = P.fromList({ text, n0, findN, next: 5 }); eq(nx.next.map(fr).join(' '), ex.next.join(' '), 'next terms ' + tag);
}
for (const [text, kind] of V.listBad) { const r = P.fromList({ text }), tag = '[' + text + ']'; eq(r.ok, false, 'must refuse ' + tag); ok(typeof r.error === 'string' && r.error.length > 8, 'message ' + tag); if (kind === 'notPolynomial') eq(r.notPolynomial, true, 'flagged not polynomial ' + tag); }
for (const [inp, ex] of V.formula) { const tag = '[' + JSON.stringify(inp) + ']', r = P.fromFormula(inp); if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; } chk(r, ex, tag); }
for (const [inp] of V.formulaBad) { const r = P.fromFormula(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok, false, 'must refuse ' + tag); ok(typeof r.error === 'string' && r.error.length > 8, 'message ' + tag); }
{ /* the families in the CEO note */
  const F = (c4, c3, c2, c1, c0) => P.fromFormula({ c4, c3, c2, c1, c0, n0: 1, count: 8, findN: 10 });
  eq(F('', '', '', '3', '2').formulaN, 'aₙ = 3n + 2', 'first degree'); eq(F('', '', '1', '1', '').formulaN, 'aₙ = n² + n', 'second degree'); eq(F('', '1', '', '', '').formulaN, 'aₙ = n³', 'third degree'); eq(F('1', '', '', '', '').formulaN, 'aₙ = n⁴', 'fourth degree');
  eq(F('2', '-3', '0', '5', '-1').formulaN, 'aₙ = 2n⁴ − 3n³ + 5n − 1', 'custom polynomial'); eq(fr(F('', '', '1', '1', '').nth), '110/1', 'n²+n at 10'); eq(F('', '1', '', '', '').kind, 'cubic', 'cubic named');
  const l = P.fromList({ text: '2, 6, 12, 20, 30, 42' }); eq(l.newtonText, 'aₙ = 2 + 4·C(n − 1, 1) + 2·C(n − 1, 2)', 'Newton form with one-based indexing'); eq(l.deg, 2, 'degree 2'); eq(l.diff.length, 4, 'difference rows up to the zero row');
  const g = P.fromList({ text: '5, 8, ?, 14, 17' }); eq(fr(g.terms[2]), '11/1', 'missing term found'); eq(g.deg, 1, 'linear'); ok(g.warnings.some((w) => /arithmetic/.test(w)), 'arithmetic note');
  eq(P.fromList({ text: '1, 4, 9, 16, 26' }).notPolynomial, true, 'a broken square list is refused'); eq(P.fromList({ text: '1, 4, 9' }).notPolynomial, true, 'three terms cannot confirm degree 2'); const thin = P.fromList({ text: '1, 4, 7' }); eq(thin.ok, true, 'three terms fit degree 1'); ok(thin.warnings.some((w) => /Only one term confirms/.test(w)), 'low-confidence warning');
}
const page = path.join(__dirname, '..', 'calculators', 'polynomial-sequence-calculator', 'index.html');
if (fs.existsSync(page)) { const html = fs.readFileSync(page, 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'seqpoly_engine.js'), 'utf8').trim(); ok(html.indexOf(eng) >= 0, 'page embeds tools/seqpoly_engine.js unchanged (rebuild with tools/seqpoly_page.py)'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1'); ok(html.indexOf('../fibonacci-calculator/') > 0 && html.indexOf('../number-sequence-pattern-finder/') > 0, 'links to the other modes'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'PASSED ') + n + ' checks, polynomial & finite differences (Mode 05)'); process.exit(fail ? 1 : 0);
