/* Elecmetric Dice platform: engine tests. Run: node tests/dice_test.js
   Writes tests/DR_register.md (the CEO note's independent verification register) when run with --register. */
'use strict';
const fs = require('fs'), path = require('path');
const D = require('../tools/dice_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'dice_vectors.json'), 'utf8'));
let pass = 0, fail = 0; const failures = [];
function ok(c, msg) { if (c) pass++; else { fail++; failures.push(msg); if (failures.length < 40) console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + String(a) + ', expected ' + String(b) + ')'); }
function near(a, b, tol, msg) { ok(Math.abs(a - b) <= tol, msg + ' (got ' + a + ', expected ' + b + ')'); }
const reg = [];                                           // DR register rows
function DR(id, input, expected, fn) { let res, good; try { res = fn(); good = res === true || (res && res.ok); } catch (e) { good = false; res = String(e); } ok(good, id + ' ' + input + ' -> ' + expected); reg.push([id, input, expected, good ? 'PASS' : 'FAIL']); }

/* deterministic scripted word source for rejection-sampling tests */
function scripted(words) { let i = 0; const f = () => { if (i >= words.length) throw new Error('script exhausted'); return words[i++]; }; f.used = () => i; return f; }
/* xorshift source for reproducible property tests (NOT used by the product) */
function xs(seed) { let x = seed >>> 0 || 88172645; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x; }; }

/* ---------------- 1. random generation ---------------- */
{
  const lim6 = D.acceptLimit(6);
  eq(lim6, 4294967292, 'accept limit for 6 sides');
  const s = scripted([4294967295, 4294967293, 4294967292, 12]);
  eq(D.randBelow(6, s), 0, 'values >= limit are rejected, 12 % 6 = 0'); eq(s.used(), 4, 'rejection loop consumed 4 words (3 rejected)');
  eq(D.randBelow(6, scripted([4294967291])), 4294967291 % 6, 'largest accepted word maps by modulo');
  for (const n of [2, 3, 5, 6, 7, 8, 10, 12, 20, 100, 1000, 65536, 999999, 1000000, 4294967295, 4294967296]) {
    const lim = D.acceptLimit(n); ok(lim % n === 0, 'accept limit is a multiple of ' + n); ok(4294967296 - lim < n, 'rejected span smaller than ' + n);
    for (let r = 0; r < n && r < 50; r++) ok(D.randBelow(n, scripted([r * (n > 50 ? 1 : 1)])) === (r % n), 'residue maps for ' + n);
  }
  eq(D.randBelow(1, () => { throw new Error('should not draw'); }), 0, 'a 1-valued range needs no random word');
  let threw = false; try { D.randBelow(0, () => 0); } catch (e) { threw = true; } ok(threw, 'randBelow(0) rejects');
  threw = false; try { D.randBelow(2.5, () => 0); } catch (e) { threw = true; } ok(threw, 'randBelow(2.5) rejects');
  // 53-bit path
  const big = 2 ** 40 + 1, s2 = scripted([0x1FFFFF, 0xFFFFFFFF, 5, 7]); const lim53 = Number(9007199254740992n - (9007199254740992n % BigInt(big)));
  const v53 = D.randBelow(big, s2); ok(v53 >= 0 && v53 < big, '53-bit path stays in range'); ok(lim53 % big === 0, '53-bit accept limit multiple');
  // exact uniformity of the mapping: any window of consecutive accepted words whose length is a multiple of n hits every face equally often
  for (const n of [3, 6, 7, 10, 20]) {
    const lim = D.acceptLimit(n), win = n * 500;
    [0, lim - win].forEach(startW => { const c = new Array(n).fill(0); for (let u = startW; u < startW + win; u++) c[D.randBelow(n, scripted([u]))]++; ok(c.every(x => x === 500), 'accepted words map evenly onto ' + n + ' faces'); });
    ok(D.randBelow(n, scripted([lim, lim + 1, 0])) === 0, 'first word at the limit is rejected for ' + n);
  }
  // static check: Math.random is never called by the engine
  const code = fs.readFileSync(path.join(__dirname, '../tools/dice_engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/Math\.random\s*\(/.test(code), 'engine never calls Math.random()');
  ok(/getRandomValues/.test(code), 'engine uses crypto.getRandomValues');
}

/* ---------------- 2. field validation ---------------- */
{
  const bad = [['', 'empty'], ['abc', 'letters'], ['2.5', 'decimal'], ['-3', 'negative'], ['0', 'zero'], ['1e3', 'exponent'], ['1001', 'too many'], ['99999999999999999', 'huge']];
  bad.forEach(b => ok(!D.checkDice(b[0]).ok, 'dice count rejects ' + b[1] + ' (' + b[0] + ')'));
  ['1', '2', '6', '1000', ' 12 ', '1,000'].forEach(g => ok(D.checkDice(g).ok, 'dice count accepts ' + g));
  ['', '0', '1', '-6', '-1', '1.5', 'six', '1000001', '2e3'].forEach(b => ok(!D.checkSides(b).ok, 'sides rejects "' + b + '"'));
  ['2', '6', '20', '100', '1000000', '1,000'].forEach(g => ok(D.checkSides(g).ok, 'sides accepts ' + g));
  eq(D.checkModifier('').value, 0, 'blank modifier is 0'); eq(D.checkModifier('+3').value, 3, '+3'); eq(D.checkModifier('-4').value, -4, '-4');
  ok(!D.checkModifier('2.5').ok, 'modifier rejects decimal'); ok(!D.checkModifier('1000000001').ok, 'modifier rejects over limit'); ok(!D.checkModifier('x').ok, 'modifier rejects letters');
}

/* ---------------- 3. notation parser ---------------- */
{
  const good = { '1d6': [1, 6], '2d6': [2, 6], '3d8': [3, 8], '1d20+5': [1, 20], '2d10+3': [2, 10], '4d6-2': [4, 6], '4d6kh3': [4, 6], '4d6dl1': [4, 6], 'd20': [1, 20], 'D20': [1, 20], '2 d 6 + 3': [2, 6], 'd%': [1, 100], '2d%': [2, 100], '4d6k3': [4, 6], '2d20kl1': [2, 20], '5d6dh2': [5, 6], '1d4+1d6+2': [1, 4], '-1d6': [1, 6] };
  Object.keys(good).forEach(k => { const p = D.parseNotation(k); ok(p.ok, 'parses ' + k); if (p.ok) { eq(p.terms.find(t => t.kind === 'dice').n, good[k][0], k + ' dice count'); eq(p.terms.find(t => t.kind === 'dice').s, good[k][1], k + ' sides'); } });
  const bad = ['', '   ', '0d6', '1d1', '1d0', '1d-6', 'd', '2d', '2d6+', '+', 'abc', '2d6x', '1001d6', '1d1000001', '4d6kh5', '4d6kh0', '4d6dl4', '4d6dl0', '1d6dl1', '4d6kh2kl1', '2d6++3', '3', '5+5', '2d6 3', '2d6*2', '1d6.5', '1.5d6', 'd6d6', '4d6k', '4d6kh', '4d6dl2dl1', '1d6+' + '1+'.repeat(25) + '1', 'x'.repeat(250), '99999999999d6', '1d99999999999'];
  bad.forEach(b => { const p = D.parseNotation(b); if (b === '4d6k' || b === '4d6kh') ok(p.ok, b + ' means keep 1'); else ok(!p.ok && typeof p.error === 'string' && p.error.length > 5, 'rejects "' + b.slice(0, 20) + '"'); });
  let p = D.parseNotation('4d6dl1'); eq(p.terms[0].keep.dir, 'high', 'dl1 keeps highest'); eq(p.terms[0].keep.count, 3, 'dl1 on 4 dice keeps 3'); eq(p.canonical, '4d6dl1', 'canonical form');
  p = D.parseNotation('4d6kh3'); eq(p.terms[0].keep.count, 3, 'kh3 keeps 3'); eq(p.terms[0].keep.dir, 'high', 'kh3 high');
  p = D.parseNotation('2d20kl1'); eq(p.terms[0].keep.dir, 'low', 'kl1 keeps lowest'); eq(p.terms[0].keep.count, 1, 'kl1 count');
  p = D.parseNotation('5d6dh2'); eq(p.terms[0].keep.dir, 'low', 'dh2 keeps lowest'); eq(p.terms[0].keep.count, 3, 'dh2 on 5 keeps 3');
  p = D.parseNotation('2D6 + 3 - 1d4'); eq(p.canonical, '2d6+3-1d4', 'canonical form with signs'); eq(p.diceCount, 3, 'dice count over groups');
  eq(D.describe(D.parseNotation('4d6dl1'))[0], 'Roll 4 6-sided dice (d6, faces 1 to 6), drop the lowest die and keep the 3 highest, then add the kept dice.', 'description of drop lowest');
  eq(D.describe(D.parseNotation('1d20+5')).join(' '), 'Roll 1 20-sided die (d20, faces 1 to 20), then add the kept dice. Add 5.'.replace(', then add the kept dice', ''), 'description of 1d20+5');
  eq(D.describe(D.parseNotation('2d6+3')).length, 2, 'two sentences for 2d6+3');
  eq(D.parseNotation('1d6+').error.indexOf("ends with '+'") >= 0, true, 'trailing operator message');
}

/* ---------------- 4. exact distributions vs independent vectors ---------------- */
function cmpDist(d, v, label) {
  eq(d.min, v.min, label + ' min'); eq(d.counts.length, v.counts.length, label + ' length');
  let sum = 0n, good = d.counts.length === v.counts.length;
  for (let i = 0; i < v.counts.length && good; i++) { if (d.counts[i] !== BigInt(v.counts[i])) { good = false; } sum += BigInt(v.counts[i]); }
  ok(good, label + ' counts match'); eq(d.total, sum, label + ' total = sum of counts');
}
V.sums.forEach(v => { if (v.n * v.s <= D.LIMITS.MAX_EXACT_RANGE) cmpDist(D.sumDist(v.n, v.s), v, v.n + 'd' + v.s); });
V.keeps.forEach(v => { const keep = { op: v.op, k: v.k, dir: (v.op === 'kh' || v.op === 'dl') ? 'high' : 'low', count: (v.op === 'kh' || v.op === 'kl') ? v.k : v.n - v.k }; cmpDist(D.keepDist(v.n, v.s, keep), v, v.n + 'd' + v.s + v.op + v.k); });
V.exprs.forEach(v => { const p = D.parseNotation(v.expr); ok(p.ok, 'vector expression parses ' + v.expr); if (p.ok) cmpDist(D.exprDist(p), v, v.expr); });

/* closed forms and statistics */
{
  [[1, 6], [2, 6], [3, 6], [1, 20], [10, 6], [4, 8], [50, 12], [100, 6], [7, 100]].forEach(([n, s]) => {
    const d = D.sumDist(n, s), st = D.distStats(d), th = D.theory(n, s, 0);
    eq(st.min, th.min, n + 'd' + s + ' min'); eq(st.max, th.max, n + 'd' + s + ' max');
    eq(st.meanNum * 2n, BigInt(n * (s + 1)) * st.meanDen, n + 'd' + s + ' exact mean = N(S+1)/2');
    eq(st.varNum * 12n, BigInt(n) * BigInt(s * s - 1) * st.varDen, n + 'd' + s + ' exact variance = N(S^2-1)/12');
    near(st.sd, th.sd, 1e-9 * th.sd + 1e-12, n + 'd' + s + ' sd'); eq(st.total, th.outcomes, n + 'd' + s + ' outcomes S^N'); eq(st.sumCounts, st.total, n + 'd' + s + ' counts sum to S^N');
    const half = d.counts.length; for (let i = 0; i < half; i++) if (d.counts[i] !== d.counts[half - 1 - i]) { ok(false, n + 'd' + s + ' symmetric'); break; }
  });
  // modifier shifts only
  const a = D.exprDist(D.parseNotation('2d6')), b = D.exprDist(D.parseNotation('2d6+3'));
  eq(b.min, a.min + 3, 'modifier shifts min'); ok(a.counts.every((c, i) => c === b.counts[i]), 'modifier does not change the shape');
  const ma = D.exprDist(D.parseNotation('2d6-3')); eq(ma.min, -1, '2d6-3 min'); eq(D.distStats(ma).max, 9, '2d6-3 max');
  // keep-drop identities
  eq(D.distStats(D.exprDist(D.parseNotation('4d6kh4'))).mean, D.distStats(D.exprDist(D.parseNotation('4d6'))).mean, 'kh all dice equals plain sum');
  const k3 = D.distStats(D.exprDist(D.parseNotation('4d6dl1'))); near(k3.mean, 15869 / 1296, 1e-9, '4d6 drop lowest mean = 15869/1296'); // known value 12.2446
  const adv = D.distStats(D.exprDist(D.parseNotation('2d20kh1'))); near(adv.mean, 13.825, 1e-9, 'advantage mean 13.825'); const dis = D.distStats(D.exprDist(D.parseNotation('2d20kl1'))); near(dis.mean, 7.175, 1e-9, 'disadvantage mean 7.175');
  // too large errors are reported, not hangs
  let e1 = null; try { D.exprDist(D.parseNotation('1000d1000')); } catch (e) { e1 = e; } ok(e1 && e1.tooLarge, '1000d1000 reports too large for an exact distribution');
  e1 = null; try { D.exprDist(D.parseNotation('20d6kh3')); } catch (e) { e1 = e; } ok(e1 && e1.tooLarge, '20d6kh3 reports too large for exact keep distribution');
}

/* ---------------- 5. probabilities and formatting ---------------- */
{
  const d = D.sumDist(2, 6), T = d.total;
  eq(D.countAt(d, 7), 6n, 'six ways to make 7'); eq(D.fmtPct(D.countAt(d, 7), T), '16.6667%', 'P(7) text');
  eq(D.fmtRatio(1n, 6n, 6), '0.166667', '1/6'); eq(D.fmtRatio(1n, 20n, 6), '0.05', '1/20'); eq(D.fmtPct(1n, 20n), '5%', '5%');
  eq(D.fracStr(6n, 36n), '1/6', 'reduced fraction'); eq(D.fracStr(0n, 36n), '0', 'zero fraction');
  const table = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1]; table.forEach((c, i) => eq(D.countAt(d, i + 2), BigInt(c), 'two-dice table row ' + (i + 2)));
  const pcts = ['2.77778%', '5.55556%', '8.33333%', '11.1111%', '13.8889%', '16.6667%', '13.8889%', '11.1111%', '8.33333%', '5.55556%', '2.77778%']; pcts.forEach((p, i) => eq(D.fmtPct(D.countAt(d, i + 2), T), p, 'two-dice % row ' + (i + 2)));
  eq(D.countLE(d, 7) + D.countGE(d, 8), T, 'cumulative <= and > partition the outcomes'); eq(D.countGE(d, 2), T, 'P(>=min) = 1'); eq(D.countGE(d, 13), 0n, 'P(>=max+1) = 0'); eq(D.countLE(d, 1), 0n, 'P(<=min-1) = 0');
  eq(D.fmtRatio(1n, 6n ** 100n, 6).slice(-4), 'e-78', 'tiny probability uses scientific notation'); ok(/^1\.2\d*e-9$/.test(D.fmtRatio(1n, 800000000n, 3)) || D.fmtRatio(1n, 800000000n, 3) === '1.25e-9', 'scientific format ' + D.fmtRatio(1n, 800000000n, 3));
  eq(D.fmtRatio(999999n, 1000000n, 3), '1', 'rounding carries'); eq(D.fmtRatio(123456789n, 1n, 4), '123500000', 'large value positional');
  near(D.toNumber(1n, 3n), 1 / 3, 1e-15, 'toNumber 1/3'); eq(D.fmtBig(1234567n), '1,234,567', 'fmtBig groups'); ok(D.fmtBig(10n ** 40n).indexOf('41 digits') > 0, 'fmtBig abbreviates long values');
  const ep = D.expectedProduct(2, 6); eq(ep.num, 49n, 'E[product of 2d6] numerator 49'); eq(ep.den, 4n, 'denominator 4'); // 12.25
}

/* ---------------- 6. rolling ---------------- */
{
  const src = xs(12345);
  for (let t = 0; t < 400; t++) {
    const n = 1 + (src() % 20), s = 2 + (src() % 30), v = D.rollDice(n, s, src);
    ok(v.length === n && v.every(x => Number.isInteger(x) && x >= 1 && x <= s), 'dice within 1..' + s);
    eq(D.productOf(v), v.reduce((a, b) => a * BigInt(b), 1n), 'product matches');
  }
  ['4d6kh3', '4d6dl1', '2d20kh1', '2d20kl1', '5d6dh2', '3d8+2d4-1', '1d20+5'].forEach(ex => {
    const p = D.parseNotation(ex);
    for (let t = 0; t < 300; t++) {
      const r = D.rollExpr(p, src); let tot = 0;
      r.terms.forEach((tm, i) => {
        if (tm.kind === 'const') { tot += tm.subtotal; return; }
        const ts = p.terms[i], k = tm.kept.filter(Boolean).length; eq(k, ts.keep ? ts.keep.count : ts.n, ex + ' kept count');
        const kv = tm.values.filter((_, j) => tm.kept[j]), dv = tm.values.filter((_, j) => !tm.kept[j]);
        if (ts.keep && dv.length) { if (ts.keep.dir === 'high') ok(Math.min.apply(null, kv) >= Math.max.apply(null, dv), ex + ' kept are highest'); else ok(Math.max.apply(null, kv) <= Math.min.apply(null, dv), ex + ' kept are lowest'); }
        eq(tm.subtotal, tm.sign * kv.reduce((a, b) => a + b, 0), ex + ' subtotal'); tot += tm.subtotal;
      });
      eq(r.total, tot, ex + ' total'); const d = D.exprDist(p), st = D.distStats(d); ok(r.total >= st.min && r.total <= st.max, ex + ' total within the exact range');
    }
  });
  // large product stays exact
  const big = D.rollDice(1000, 1000000, D.cryptoSource()), pr = D.productOf(big); ok(pr > 0n && pr.toString().length > 1000, '1000 x d1000000 product is exact (' + pr.toString().length + ' digits)');
}

/* ---------------- 7. statistical verification with the production source (Web Crypto) ---------------- */
{
  const src = D.cryptoSource();
  function gof(sides, N) {
    const c = new Array(sides).fill(0); for (let i = 0; i < N; i++) c[D.rollDie(sides, src) - 1]++;
    const r = D.chiSquareGOF(c, c.map(() => 1 / sides), N); return { c: c, r: r };
  }
  const ALPHA = 1e-4;                                       // one false alarm in 10,000 runs
  const st = [];
  [[6, 600000], [20, 600000], [7, 350000], [100, 1000000], [3, 300000], [12, 480000], [2, 400000]].forEach(([s, N]) => {
    const g = gof(s, N); ok(g.r.p > ALPHA, 'chi-square d' + s + ' over ' + N.toLocaleString() + ' rolls: chi2=' + g.r.chi.toFixed(2) + ', df=' + g.r.df + ', p=' + g.r.p.toFixed(4)); st.push('d' + s + ' ' + N + ' rolls chi2=' + g.r.chi.toFixed(2) + ' df=' + g.r.df + ' p=' + g.r.p.toFixed(4));
    if (s === 6) { const mx = Math.max.apply(null, g.c) / N, mn = Math.min.apply(null, g.c) / N; ok(Math.abs(mx - 1 / 6) < 0.004 && Math.abs(mn - 1 / 6) < 0.004, 'every d6 face within 0.4 points of 1/6'); }
  });
  // two-dice sums vs the exact distribution
  const N = 720000, c = new Array(11).fill(0); for (let i = 0; i < N; i++) c[D.rollDie(6, src) + D.rollDie(6, src) - 2]++;
  const d = D.sumDist(2, 6), pr = d.counts.map(x => D.toNumber(x, d.total)), r = D.chiSquareGOF(c, pr, N);
  ok(r.p > ALPHA, '2d6 sums vs exact distribution, ' + N.toLocaleString() + ' rolls: chi2=' + r.chi.toFixed(2) + ', df=' + r.df + ', p=' + r.p.toFixed(4)); st.push('2d6 sum ' + N + ' rolls chi2=' + r.chi.toFixed(2) + ' df=' + r.df + ' p=' + r.p.toFixed(4));
  // independence: serial pairs of d6 (36 cells)
  const M = 720000, pc = new Array(36).fill(0); let prev = D.rollDie(6, src) - 1; for (let i = 0; i < M; i++) { const cur = D.rollDie(6, src) - 1; pc[prev * 6 + cur]++; prev = cur; }
  const r2 = D.chiSquareGOF(pc, pc.map(() => 1 / 36), M); ok(r2.p > ALPHA, 'consecutive-pair independence, ' + M.toLocaleString() + ' pairs: chi2=' + r2.chi.toFixed(2) + ', df=' + r2.df + ', p=' + r2.p.toFixed(4)); st.push('pairs ' + M + ' chi2=' + r2.chi.toFixed(2) + ' df=' + r2.df + ' p=' + r2.p.toFixed(4));
  // known-bad generator is caught by the same test (sanity of the test itself): a modulo-biased d6 from an 8-valued source
  const biased = new Array(6).fill(0); for (let i = 0; i < 600000; i++) biased[(src() & 7) % 6]++; const rb = D.chiSquareGOF(biased, biased.map(() => 1 / 6), 600000);
  ok(rb.p < 1e-6, 'the chi-square test detects a modulo-biased die (p=' + rb.p.toExponential(2) + ')'); st.push('control (biased d6) p=' + rb.p.toExponential(2));
  global.__stats = st;
}

/* ---------------- 8. chi-square implementation vs scipy ---------------- */
V.chi.forEach(v => { const got = D.chiSqSf(v.x, v.df); near(got / v.sf, 1, 1e-9, 'chi2 sf(x=' + v.x + ', df=' + v.df + ') = ' + v.sf + ' (got ' + got + ')'); });

/* ---------------- 9. history store ---------------- */
{
  const mem = {}, st = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  const h = D.makeHistory(st, 'k'); eq(h.load().length, 0, 'empty history');
  for (let i = 0; i < 120; i++) h.push({ t: i, expr: '1d6', total: i % 6 + 1, values: [i % 6 + 1] }, 100);
  eq(h.load().length, 100, 'retention caps at 100'); eq(h.load()[0].t, 119, 'newest first'); h.push({ t: 999, expr: '2d6', total: 7, values: [3, 4] }, 10); eq(h.load().length, 10, 'retention 10 trims'); h.clear(); eq(h.load().length, 0, 'clear');
  mem.k = '{bad json'; eq(h.load().length, 0, 'corrupt storage is ignored'); mem.k = JSON.stringify([{ t: 1 }, { t: 2, expr: 'x', total: 3, values: [] }]); eq(h.load().length, 1, 'malformed entries are dropped');
  mem.k = JSON.stringify([{ t: 1, expr: '1000d6 (product)', total: null, totalText: '1.2 x 10^500', values: [1] }, { t: 2, expr: 'x', total: null, values: [] }]); eq(h.load().length, 1, 'a null total is kept only with its text form');
  const none = D.makeHistory({ getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } }, 'z'); eq(none.load().length, 0, 'blocked storage does not throw'); eq(none.save([]), false, 'blocked save returns false');
}

/* ---------------- advantage / disadvantage ---------------- */
{
  const a = D.withAdvantage(D.parseNotation('1d20+5'), 'adv'), b = D.withAdvantage(D.parseNotation('d20-1'), 'dis');
  ok(a.ok && a.canonical === '2d20kh1+5', 'advantage canonical ' + a.canonical); ok(b.ok && b.canonical === '2d20kl1-1', 'disadvantage canonical ' + b.canonical);
  near(D.distStats(D.exprDist(a)).mean, 18.825, 1e-9, 'advantage +5 mean'); near(D.distStats(D.exprDist(b)).mean, 6.175, 1e-9, 'disadvantage -1 mean');
  ok(!D.withAdvantage(D.parseNotation('2d6'), 'adv').ok, 'advantage rejects 2d6'); ok(!D.withAdvantage(D.parseNotation('4d6dl1'), 'adv').ok, 'advantage rejects keep groups'); ok(!D.withAdvantage(D.parseNotation('1d4+1d6'), 'dis').ok === false, 'advantage on first single die of 1d4+1d6');
  const d = D.exprDist(a); eq(D.fmtPct(D.countGE(d, 25), d.total, 4), '9.75%', 'P(natural 20 with advantage) = 9.75%');
}

/* ---------------- rangeOf and sampleTotal (Mode 05 fast path) ---------------- */
{
  ['2d6+3', '4d6dl1', '2d20kh1-1d4', '3d6-1d6', '-1d6', '5d6dh2+2d4-3', '1d100', '10d10kl4'].forEach(e => { const p = D.parseNotation(e), r = D.rangeOf(p), d = D.exprDist(p), st = D.distStats(d); eq(r.min, st.min, e + ' rangeOf min'); eq(r.max, st.max, e + ' rangeOf max'); });
  const src = D.cryptoSource();
  ['2d6+3', '4d6dl1', '2d20kl1', '3d6-1d6', '5d6dh2+2d4-3'].forEach(e => {
    const p = D.parseNotation(e), d = D.exprDist(p), N = 300000, c = new Array(d.counts.length).fill(0);
    let inRange = true; for (let i = 0; i < N; i++) { const t = D.sampleTotal(p, src); if (t < d.min || t >= d.min + d.counts.length) { inRange = false; break; } c[t - d.min]++; } ok(inRange, e + ' every sample is a possible total');
    const r = D.chiSquareGOF(c, d.counts.map(x => D.toNumber(x, d.total)), N); ok(r.p > 1e-4, 'sampleTotal ' + e + ' matches the exact distribution: chi2=' + r.chi.toFixed(1) + ' df=' + r.df + ' p=' + r.p.toFixed(4));
  });
  const sc = scripted([5, 1, 3, 2, 4, 0]); // 4d6dl1 with raw words -> faces 6,2,4,3 (wrapped by mod 6 after acceptance) : kept = 6+4+3 = 13
  eq(D.sampleTotal(D.parseNotation('4d6dl1'), scripted([5, 1, 3, 2])), 13, 'sampleTotal keeps the highest three of 6,2,4,3');
  eq(D.sampleTotal(D.parseNotation('4d6kl2'), scripted([5, 1, 3, 2])), 5, 'sampleTotal keeps the lowest two of 6,2,4,3');
}

/* ---------------- 10. CEO verification register DR-001 .. DR-012 ---------------- */
DR('DR-001', '1d6', 'Possible faces 1-6', () => { const s = xs(7), seen = new Set(); for (let i = 0; i < 5000; i++) seen.add(D.rollDie(6, s)); return seen.size === 6 && Math.min(...seen) === 1 && Math.max(...seen) === 6; });
DR('DR-002', '2d6', 'Minimum 2, maximum 12', () => { const t = D.theory(2, 6, 0), s = D.distStats(D.exprDist(D.parseNotation('2d6'))); return t.min === 2 && t.max === 12 && s.min === 2 && s.max === 12; });
DR('DR-003', '2d6', 'Expected total 7', () => D.theory(2, 6, 0).mean === 7 && D.distStats(D.sumDist(2, 6)).mean === 7);
DR('DR-004', '2d6', 'P(sum = 7) = 16.6667%', () => D.fmtPct(D.countAt(D.sumDist(2, 6), 7), 36n) === '16.6667%');
DR('DR-005', '1d20', 'Each face probability = 5%', () => { const d = D.sumDist(1, 20); return d.counts.length === 20 && d.counts.every(c => D.fmtPct(c, d.total) === '5%'); });
DR('DR-006', '3d6', 'Minimum 3, maximum 18', () => { const s = D.distStats(D.sumDist(3, 6)); return s.min === 3 && s.max === 18; });
DR('DR-007', '3d6', 'Expected total 10.5', () => D.distStats(D.sumDist(3, 6)).mean === 10.5 && D.theory(3, 6, 0).mean === 10.5);
DR('DR-008', '2d6+3', 'Minimum 5, maximum 15', () => { const s = D.distStats(D.exprDist(D.parseNotation('2d6+3'))); return s.min === 5 && s.max === 15; });
DR('DR-009', '4d6 drop lowest', 'Retain highest three', () => { const p = D.parseNotation('4d6dl1'), s = xs(99); for (let i = 0; i < 2000; i++) { const r = D.rollExpr(p, s).terms[0], kept = r.values.filter((_, j) => r.kept[j]).sort(), all = r.values.slice().sort(); if (kept.length !== 3) return false; if (kept.join() !== all.slice(1).join()) return false; } return true; });
DR('DR-010', '0 dice', 'Validation error', () => !D.checkDice('0').ok && !D.parseNotation('0d6').ok);
DR('DR-011', '1-sided die', 'Validation error under chosen model (minimum 2 faces)', () => !D.checkSides('1').ok && !D.parseNotation('1d1').ok);
DR('DR-012', 'Negative number of sides', 'Validation error', () => !D.checkSides('-6').ok && !D.parseNotation('1d-6').ok);

// ---- Mode 08: decision tools ----
{
  const src = D.cryptoSource(), ALPHA = 1e-4;
  eq(D.longestRun([1, 1, 0, 0, 0, 1]), 3, 'longestRun'); eq(D.longestRun([]), 0, 'longestRun empty'); eq(D.longestRun([1]), 1, 'longestRun one');
  let ce = D.coinExact(10, 5); eq(ce.exact, 252n, 'C(10,5)'); eq(ce.total, 1024n, '2^10'); eq(ce.twoSided, 1024n, 'p(5 of 10) two-sided = 1');
  ce = D.coinExact(10, 9); eq(ce.twoSided, 22n, 'two-sided 9 of 10 = (1+10+10+1)/1024'); ce = D.coinExact(10, 0); eq(ce.twoSided, 2n, '0 of 10');
  ce = D.coinExact(100, 60); eq(ce.exact, 13746234145802811501267369720n, 'C(100,60)');
  { const x = D.coinExact(7, 3), sum = [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, h) => a + D.coinExact(7, h).exact, 0n); eq(sum, 128n, 'binomial row sums to 2^7'); eq(x.twoSided, 128n, '3 of 7 two-sided'); }
  // shuffle: result is a permutation, input untouched
  const base = [1, 2, 3, 4, 5, 6, 7, 8]; const sh = D.shuffle(base, src); eq(sh.slice().sort().join(), base.join(), 'shuffle is a permutation'); eq(base.join(), '1,2,3,4,5,6,7,8', 'shuffle leaves input alone'); eq(D.shuffle([], src).length, 0, 'shuffle empty');
  // uniform over all 6 permutations of 3 items
  { const N = 120000, cnt = {}; for (let i = 0; i < N; i++) { const k = D.shuffle([0, 1, 2], src).join(''); cnt[k] = (cnt[k] || 0) + 1; } const keys = Object.keys(cnt); eq(keys.length, 6, 'all 6 permutations appear'); const r = D.chiSquareGOF(keys.sort().map(k => cnt[k]), keys.map(() => 1 / 6), N); ok(r.p > ALPHA, 'shuffle uniform over 3! permutations, chi2=' + r.chi.toFixed(2) + ' p=' + r.p.toFixed(4)); }
  // each position of a 5-item shuffle is uniform
  { const N = 100000, pos = Array.from({ length: 5 }, () => new Array(5).fill(0)); for (let i = 0; i < N; i++) D.shuffle([0, 1, 2, 3, 4], src).forEach((v, p) => pos[p][v]++); pos.forEach((row, p) => { const r = D.chiSquareGOF(row, row.map(() => 0.2), N); ok(r.p > ALPHA, 'position ' + p + ' uniform, p=' + r.p.toFixed(4)); }); }
  // pickUnique: distinct, in range, right length, errors, full-range permutation, subset uniformity
  { const u = D.pickUnique(-5, 5, 11, src); eq(new Set(u).size, 11, 'all 11 distinct'); ok(u.every(x => x >= -5 && x <= 5), 'in range'); eq(D.pickUnique(3, 3, 1, src)[0], 3, 'single value'); eq(D.pickUnique(1, 10, 0, src).length, 0, 'k = 0'); let thrown = false; try { D.pickUnique(1, 5, 6, src); } catch (e) { thrown = true; } ok(thrown, 'k > n throws');
    const big = D.pickUnique(1, 1e15, 1000, src); eq(new Set(big).size, 1000, '1000 distinct from 1e15'); ok(big.every(x => x >= 1 && x <= 1e15 && Number.isInteger(x)), 'big range values');
    const N = 120000, cnt = {}; for (let i = 0; i < N; i++) { const k = D.pickUnique(1, 4, 2, src).sort().join(); cnt[k] = (cnt[k] || 0) + 1; } const keys = Object.keys(cnt).sort(); eq(keys.length, 6, '6 subsets of 2 from 4'); const r = D.chiSquareGOF(keys.map(k => cnt[k]), keys.map(() => 1 / 6), N); ok(r.p > ALPHA, 'pairs uniform, p=' + r.p.toFixed(4));
    const first = new Array(4).fill(0); for (let i = 0; i < 80000; i++) first[D.pickUnique(1, 4, 4, src)[0] - 1]++; const r2 = D.chiSquareGOF(first, [.25, .25, .25, .25], 80000); ok(r2.p > ALPHA, 'first drawn uniform, p=' + r2.p.toFixed(4)); }
  // coin: heads fraction
  { const N = 200000; let h = 0; for (let i = 0; i < N; i++) h += D.randBelow(2, src); const r = D.chiSquareGOF([h, N - h], [.5, .5], N); ok(r.p > ALPHA, 'coin fair, p=' + r.p.toFixed(4)); }
}

console.log((pass + fail).toLocaleString('en-US') + ' checks, ' + (fail ? fail + ' FAILED' : 'all passing'));
if (process.argv.includes('--register') || process.env.DR_REGISTER) {
  const today = new Date().toISOString().slice(0, 10);
  let md = '# Dice platform: independent verification register\n\nGenerated ' + today + ' by tests/dice_test.js. Reviewer and approval columns are left for your sign-off.\n\n| Test ID | Input | Expected | Result | Calculation author | Reviewer | Approval date |\n|---|---|---|---|---|---|---|\n';
  reg.forEach(r => { md += '| ' + r.join(' | ') + ' | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |\n'; });
  md += '\n## Statistical verification (Web Crypto source, rejection sampling)\n\nAlpha = 0.0001 per test. A pass does not prove a generator is perfectly fair; it detects gross defects and bias.\n\n' + (global.__stats || []).map(s => '- ' + s).join('\n') + '\n';
  fs.writeFileSync(path.join(__dirname, 'DR_register.md'), md); console.log('wrote tests/DR_register.md');
}
process.exit(fail ? 1 : 0);
