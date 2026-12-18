// Mode 04 extension: correlation, one-way ANOVA, chi-square. References from scipy (see tools/gen_samplesize_power_ext_vectors.py).
const E = require('../tools/samplesize_engine.js'), V = require('./samplesize_vectors_power_ext.json');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; if (fail < 20) console.log('FAIL', m); } }
const close = (a, b, rel) => Math.abs(a - b) <= rel * Math.max(1e-6, Math.abs(b));
function run(test, o) { return E.solvePower(Object.assign({ test: test, alpha: String(o.alpha) }, o.extra)); }
V.corr.forEach(t => {
  const base = { x: String(t.r), tails: String(t.tails), power: String(t.target * 100) };
  let r = run('corr', { alpha: t.alpha, extra: Object.assign({ solve: 'n' }, base) }); ok(r.ok && r.n1 === t.n_for_target, 'corr n ' + JSON.stringify(t) + ' got ' + r.n1);
  r = run('corr', { alpha: t.alpha, extra: Object.assign({ solve: 'power', n: String(t.n0) }, base) }); ok(r.ok && close(r.power, t.power_at_n0, 1e-7), 'corr power');
  if (t.mde_at_n0 !== null) { r = run('corr', { alpha: t.alpha, extra: { solve: 'effect', tails: String(t.tails), power: String(t.target * 100), n: String(t.n0) } }); ok(r.ok && close(r.x, t.mde_at_n0, 1e-6), 'corr mde ' + (r.ok ? r.x : r.error) + ' vs ' + t.mde_at_n0); }
});
V.anova.forEach(t => {
  const base = { x: String(t.f), k: String(t.k), power: String(t.target * 100) };
  let r = run('anova', { alpha: t.alpha, extra: Object.assign({ solve: 'n' }, base) }); ok(r.ok && r.n1 === t.n_for_target, 'anova n ' + JSON.stringify(t) + ' got ' + r.n1);
  r = run('anova', { alpha: t.alpha, extra: Object.assign({ solve: 'power', n: String(t.n0) }, base) }); ok(r.ok && close(r.power, t.power_at_n0, 1e-6), 'anova power ' + (r.ok ? r.power : r.error) + ' vs ' + t.power_at_n0);
  r = run('anova', { alpha: t.alpha, extra: { solve: 'effect', k: String(t.k), power: String(t.target * 100), n: String(t.n0) } }); ok(r.ok && close(r.x, t.mde_at_n0, 1e-5), 'anova mde ' + (r.ok ? r.x : r.error) + ' vs ' + t.mde_at_n0);
});
V.chisq.forEach(t => {
  const base = { x: String(t.w), df: String(t.df), power: String(t.target * 100) };
  let r = run('chisq', { alpha: t.alpha, extra: Object.assign({ solve: 'n' }, base) }); ok(r.ok && r.n1 === t.n_for_target, 'chisq n ' + JSON.stringify(t) + ' got ' + r.n1);
  r = run('chisq', { alpha: t.alpha, extra: Object.assign({ solve: 'power', n: String(t.n0) }, base) }); ok(r.ok && close(r.power, t.power_at_n0, 1e-6), 'chisq power ' + (r.ok ? r.power : r.error) + ' vs ' + t.power_at_n0);
  r = run('chisq', { alpha: t.alpha, extra: { solve: 'effect', df: String(t.df), power: String(t.target * 100), n: String(t.n0) } }); ok(r.ok && close(r.x, t.mde_at_n0, 1e-5), 'chisq mde ' + (r.ok ? r.x : r.error) + ' vs ' + t.mde_at_n0);
});
// published values
let r = E.solvePower({ test: 'anova', solve: 'n', alpha: '0.05', power: '80', x: '0.25', k: '3' }); ok(r.n1 === V.known.anova_f025_k3_n && r.nTotal === 159, 'G*Power ANOVA f=.25 k=3 -> 159 total');
r = E.solvePower({ test: 'chisq', solve: 'n', alpha: '0.05', power: '80', x: '0.3', df: '1' }); ok(r.n1 === V.known.chisq_w03_df1_N, 'G*Power chi-square w=.3 df=1 -> 88');
// validation
const bad = (o, f) => { const x = E.solvePower(o); ok(x.ok === false && (!f || x.field === f), 'should reject ' + JSON.stringify(o) + ' -> ' + (x.ok ? 'accepted' : x.field)); };
bad({ test: 'corr', solve: 'n', alpha: '0.05', power: '80', x: '0' }, 'x'); bad({ test: 'corr', solve: 'n', alpha: '0.05', power: '80', x: '1' }, 'x'); bad({ test: 'corr', solve: 'power', alpha: '0.05', x: '0.3', n: '3' }, 'n');
bad({ test: 'anova', solve: 'n', alpha: '0.05', power: '80', x: '0.25', k: '1' }, 'k'); bad({ test: 'anova', solve: 'n', alpha: '0.05', power: '80', x: '0.25', k: '2.5' }, 'k'); bad({ test: 'anova', solve: 'n', alpha: '0.05', power: '80', x: '-1', k: '3' }, 'x');
bad({ test: 'chisq', solve: 'n', alpha: '0.05', power: '80', x: '0.3', df: '0' }, 'df'); bad({ test: 'chisq', solve: 'n', alpha: '0.05', power: '80', x: '0', df: '2' }, 'x'); bad({ test: 'chisq', solve: 'n', alpha: '0.7', power: '80', x: '0.3', df: '2' }, 'alpha'); bad({ test: 'chisq', solve: 'n', alpha: '0.05', power: '10', x: '0.3', df: '2' }, 'power');
// sign of r is ignored for the two-sided test
const a = E.solvePower({ test: 'corr', solve: 'n', alpha: '0.05', tails: '2', power: '80', x: '-0.3' }), b = E.solvePower({ test: 'corr', solve: 'n', alpha: '0.05', tails: '2', power: '80', x: '0.3' }); ok(a.n1 === b.n1, 'negative r same n');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
