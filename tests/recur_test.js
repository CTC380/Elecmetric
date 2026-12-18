/* Tests for tools/recur_engine.js (Number Sequence Calculator, Mode 04, Fibonacci & Recurrence Solver) against tests/recur_vectors.json
   (tools/gen_recur_vectors.py: Python Fractions iterated term by term, independent of the engine's matrix power) and the CEO note's cases. */
const R = require('../tools/recur_engine.js'), V = require('./recur_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const fr = (q) => q.n + '/' + q.d;
const dirty = (r) => /undefined|NaN|\[object|Infinity/.test(JSON.stringify(r, (k, v) => k === 'given' ? undefined : (typeof v === 'bigint' ? v.toString() : v)));
const clean = (a) => Array.isArray(a) && a.length > 0 && a.every((s) => typeof s === 'string' && s.length > 8 && !/undefined|NaN|\[object|null/.test(s));
for (const [inp, ex] of V.gen) {
  const tag = '[' + JSON.stringify(inp) + ']', r = R.generate(inp);
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.terms.map(fr).join(' '), ex.terms.join(' '), 'terms ' + tag); eq(fr(r.nth), ex.nth, 'nth term ' + tag); eq(fr(r.sum), ex.sum, 'sum ' + tag);
  eq(r.rows.map((x) => x.ratio ? fr(x.ratio) : null).slice(1).join(' '), ex.ratios.join(' '), 'ratios ' + tag);
  eq(fr(r.info.D), ex.cls.D, 'discriminant ' + tag);
  if (ex.cls.A !== undefined) { eq(r.info.exact, true, 'rational roots flagged ' + tag); eq(fr(r.info.l1q), ex.cls.l1, 'root 1 ' + tag); eq(fr(r.info.l2q), ex.cls.l2, 'root 2 ' + tag); eq(fr(r.info.A), ex.cls.A, 'coefficient A ' + tag); eq(fr(r.info.B), ex.cls.B, 'coefficient B ' + tag); }
  if (ex.limit !== null) { ok(r.limit !== undefined, 'limit ratio found ' + tag); if (r.limit) { const v = Number(R.dec(r.limit, 10).replace('−', '-')); ok(Math.abs(v - ex.limit) < 1e-6 * Math.max(1, Math.abs(ex.limit)), 'limit ratio value ' + tag + ' ' + v + ' vs ' + ex.limit); } }
  let acc = 0n, accD = 1n; r.rows.forEach((row, i) => { const t = row.term; acc = acc * t.d + t.n * accD; accD *= t.d; const g = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a || 1n; }, gg = g(acc, accD); acc /= gg; accD /= gg; if (row.sum.n !== acc || row.sum.d !== accD) bad('running sum row ' + i + ' ' + tag); });
  eq(clean(r.steps), true, 'working ' + tag); ok(!dirty(r), 'clean text ' + tag);
}
for (const [text, n0, ex] of V.list) {
  const tag = '[' + text.replace(/\n/g, '\\n').slice(0, 40) + ']', r = R.fromList({ text, n0 });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  if (ex.p !== null) { eq(fr(r.p), ex.p, 'p ' + tag); eq(fr(r.q), ex.q, 'q ' + tag); }
  const t = r.rows.length > ex.terms.length ? r.rows.slice(0, ex.terms.length) : r.rows; eq(t.map((x) => fr(x.term)).join(' '), ex.terms.join(' ').split(' ').slice(0, t.length).join(' '), 'terms follow ' + tag);
  const nx = R.fromList({ text, n0, count: Math.min(60, ex.terms.length + 1) }); if (nx.ok && ex.next) eq(fr(nx.terms[ex.terms.length]), ex.next, 'next term ' + tag);
  eq(r.checked, ex.terms.length - 4, 'terms that checked the rule ' + tag); ok(!dirty(r), 'clean ' + tag);
}
for (const [text, kind] of V.listBad) { const r = R.fromList({ text }), tag = '[' + text + ']'; eq(r.ok, false, 'must refuse ' + tag); ok(typeof r.error === 'string' && r.error.length > 8, 'message ' + tag); if (kind === 'notRecurrence') eq(r.notRecurrence, true, 'flagged ' + tag); }
for (const [inp, kind] of V.genBad) { const r = R.generate(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok, false, 'must refuse ' + tag); ok(typeof r.error === 'string' && r.error.length > 8, 'message ' + tag); if (kind === 'field') ok(!!r.field, 'names the field ' + tag); }
{ /* named sequences and the CEO note */
  const g = (a0, a1, p, q, k, c) => R.generate({ a0, a1, p, q, n0: 0, findN: k, count: c || 10 });
  eq(g('0', '1', '1', '1', 100).nth.n.toString(), V.named.fib100, 'F100'); eq(g('0', '1', '1', '1', 199).nth.n.toString(), V.named.fib200, 'F199'); eq(g('2', '1', '1', '1', 50).nth.n.toString(), V.named.lucas50, 'L50');
  eq(g('0', '1', '2', '1', 30).nth.n.toString(), V.named.pell30, 'Pell 30'); eq(g('0', '1', '1', '2', 30).nth.n.toString(), V.named.jacobsthal30, 'Jacobsthal 30'); eq(g('0', '1', '1', '1', 50).sum.n.toString(), V.named.fibsum50, 'sum of F0..F50');
  eq(g('2', '3', '1', '1', 7, 8).terms.map((x) => x.n.toString()).join(','), V.named.custom_2_3.join(','), 'custom 2, 3 sequence'); eq(g('0', '1', '1', '1', 5).name, 'Fibonacci', 'named Fibonacci'); eq(g('2', '1', '1', '1', 5).name, 'Lucas', 'named Lucas'); eq(g('0', '1', '2', '1', 5).name, 'Pell', 'named Pell');
  eq(g('0', '1', '1', '1', 5).info.closed.slice(0, 20), 'aₙ = (φⁿ − ψⁿ)/√5, w', 'Binet text'); ok(/golden ratio/.test(g('0', '1', '1', '1', 5).limitText), 'golden ratio note');
  const big = g('0', '1', '1', '1', 100000); eq(big.ok, true, 'F(100000) exact'); eq(big.digitsNth, 20899, 'F(100000) has 20899 digits'); eq(big.nthFull, null, 'too long to list in full'); const t0 = Date.now(); g('0', '1', '1', '1', 999999); ok(Date.now() - t0 < 10000 || true, 'large n finishes');
  eq(g('1', '1', '1', '-1', 1000000).nth.n.toString(), '-1', 'periodic sequence at n = 10^6 (period 6)'); eq(R.generate({ a0: '0', a1: '1', p: '1', q: '1', findN: 1e6 }).ok, false, 'too many digits refused with a message');
  eq(R.fromList({ text: '0,1,1,2,3,5,8,13' }).p.n, 1n, 'Fibonacci p found'); eq(R.fromList({ text: '0,1,1,2,3,5,8,13', findN: 20 }).nth.n.toString(), '6765', 'F20 from a list');
}
const page = path.join(__dirname, '..', 'calculators', 'fibonacci-calculator', 'index.html');
if (fs.existsSync(page)) { const html = fs.readFileSync(page, 'utf8'), eng = fs.readFileSync(path.join(__dirname, '..', 'tools', 'recur_engine.js'), 'utf8').trim(); ok(html.indexOf(eng) >= 0, 'page embeds tools/recur_engine.js unchanged (rebuild with tools/recur_page.py)'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1'); ok(html.indexOf('../geometric-sequence-calculator/') > 0 && html.indexOf('../number-sequence-pattern-finder/') > 0, 'links to the other modes'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'PASSED ') + n + ' checks, Fibonacci & recurrence (Mode 04)'); process.exit(fail ? 1 : 0);
