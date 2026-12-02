/* Tests for tools/pytriples_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 07, Pythagorean Triples Generator) against tests/pytriples_vectors.json
   (independent: gen_pytriples_vectors.py, brute force with math.isqrt and numpy for lists and counts, sympy divisors and factorint for large sides). */
const P = require('../tools/pytriples_engine.js'), V = require('./pytriples_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.sentence, r.title, r.verify, r.warnings, r.notes]));
const key = (r) => [r.a, r.b, r.c, r.primitive, r.k, r.base.join('-'), r.m, r.n].join('|');
const same = (got, want, m) => { eq(got.length, want.length, m + ' row count'); for (let i = 0; i < want.length; i++) if (key(got[i]) !== key(want[i])) { bad(m + ' row ' + i + ': got ' + key(got[i]) + ', expected ' + key(want[i])); return; } n++; };
V.lists.forEach((c, i) => {
  const r = P.list(c.in), tag = '[list #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.counts.total, c.counts.total, 'total ' + tag); eq(r.counts.primitive, c.counts.primitive, 'primitive count ' + tag); eq(r.counts.nonprimitive, c.counts.nonprimitive, 'non-primitive count ' + tag); eq(r.counts.all, c.counts.all, 'all count ' + tag);
  same(r.rows, c.rows, 'rows ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 5 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag); eq(clean(r), true, 'clean text ' + tag);
});
V.big.forEach((c) => { const r = P.list({ maxC: c.maxC, limit: '1' }); eq(r.counts.all, c.counts.all, 'count all, hypotenuse <= ' + c.maxC); eq(r.counts.primitive, c.counts.primitive, 'count primitive, hypotenuse <= ' + c.maxC); eq(r.counts.nonprimitive, c.counts.nonprimitive, 'count non-primitive, hypotenuse <= ' + c.maxC); eq(r.verifyOk, true, 'checks, hypotenuse <= ' + c.maxC); });
V.deep.forEach((c, i) => { const r = P.list(c.in), tag = '[deep page #' + i + ' ' + JSON.stringify(c.in) + ']'; eq(r.ok, true, 'accepted ' + tag); if (!r.ok) return; eq(r.counts.total, c.total, 'total ' + tag); same(r.rows, c.rows, 'rows ' + tag); eq(r.verifyOk, true, 'checks ' + tag); });
const cmpSearch = (r, c, tag) => {
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.counts.asLeg, c.legCount, 'leg count ' + tag); eq(r.counts.asHypotenuse, c.hypCount, 'hypotenuse count ' + tag); same(r.legRows, c.legRows, 'leg rows ' + tag);
  if (c.hypRows) same(r.hypRows, c.hypRows, 'hypotenuse rows ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag); eq(clean(r), true, 'clean text ' + tag);
};
V.searches.forEach((c) => cmpSearch(P.search({ side: c.side }), c, '[search ' + c.side + ']'));
V.bigsearch.forEach((c) => cmpSearch(P.search({ side: c.side }), c, '[big search ' + c.side + ']'));
V.euclid.forEach((c, i) => {
  const r = P.euclid(c.in), tag = '[euclid #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(key(r.triple), key(c.triple), 'triple ' + tag); eq(r.primitive, c.primitive, 'primitive flag ' + tag); eq(r.multiplesCount, c.count, 'multiple count ' + tag); same(r.multiples, c.multiples, 'multiples ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); eq(clean(r), true, 'clean text ' + tag);
});
V.check.forEach((c, i) => {
  const r = P.check(c.in), tag = '[check #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.isTriple, c.isTriple, 'is a triple ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(clean(r), true, 'clean text ' + tag);
  if (c.isTriple) { eq(key(r.triple), key(c.triple), 'triple ' + tag); eq(r.multiplesCount, c.count, 'multiple count ' + tag); same(r.multiples, c.multiples, 'multiples ' + tag); }
  else { eq(r.lhs, c.lhs, 'a^2 + b^2 ' + tag); eq(r.rhs, c.rhs, 'c^2 ' + tag); }
});
// the table in the CEO note: the seven primitive triples with hypotenuse up to 41, in order
const ceo = P.list({ maxC: '41', kind: 'primitive' }); eq(ceo.rows.map((r) => r.a + '-' + r.b + '-' + r.c).join(' '), '3-4-5 5-12-13 8-15-17 7-24-25 20-21-29 12-35-37 9-40-41', 'the CEO note table');
eq(P.list({ maxC: '100' }).counts.total, 52, '52 triples up to 100'); eq(P.list({ maxC: '100', kind: 'primitive' }).counts.total, 16, '16 primitive triples up to 100'); eq(P.list({ maxC: '1000000', limit: '1' }).counts.primitive, 159139, '159,139 primitive triples up to one million');
eq(P.search({ side: '65' }).counts.asHypotenuse, 4, '65 is a hypotenuse four ways'); eq(P.search({ side: '2' }).counts.total, 0, '2 is in no triple'); eq(P.search({ side: '1' }).counts.total, 0, '1 is in no triple');
eq(P.euclid({ m: '2', n: '1' }).triple.c, '5', 'Euclid 2, 1 gives 3-4-5'); eq(P.euclid({ m: '7', n: '3' }).primitive, false, 'm, n both odd is not primitive');
// refusals and hints
[{ maxC: '4' }, { maxC: '1000001' }, { maxC: 'abc' }, { maxC: '1.5' }, { maxC: '-5' }, { maxC: '100', limit: '0' }, { maxC: '100', limit: '501' }, { maxC: '100', minC: '200' }, { maxC: '100', kind: 'odd' }, { maxC: '100', offset: '-1' }, { maxC: '100', offset: '5000' },
 { mode: 'search', side: '0' }, { mode: 'search', side: '1e3' }, { mode: 'search', side: '1.5' }, { mode: 'search', side: '1000000000001' }, { mode: 'euclid', m: '2', n: '5' }, { mode: 'euclid', m: '5', n: '5' }, { mode: 'euclid', m: 'x', n: '2' }, { mode: 'euclid', m: '5', n: '0' }, { mode: 'euclid', m: '5', n: '2', maxC: '0' },
 { mode: 'check', a: '3', b: '4', c: '-5' }, { mode: 'check', a: '3', b: '4.5', c: '5' }, { mode: 'check', a: '3', b: '4', c: '5', maxC: '2000000' }].forEach((i) => { const r = P.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
[{}, { mode: 'search' }, { mode: 'euclid' }, { mode: 'euclid', m: '3' }, { mode: 'check' }, { mode: 'check', a: '3', b: '4' }, { maxC: '  ' }].forEach((i) => { const r = P.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or partial gives a hint ' + JSON.stringify(i)); });
eq(P.EXAMPLES.every((e) => { const r = P.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pytriples_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
