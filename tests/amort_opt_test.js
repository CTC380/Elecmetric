/* Tests for optimize() in tools/amort_engine.js (Loan Amortization Calculator, Mode 04) against tests/amort_opt_vectors.json (independent: gen_amort_opt_vectors.py, Python Decimal),
   plus cross-checks with solve() (Strategy A must equal Mode 01's schedule), input validation, and the built page. Run: node tests/amort_opt_test.js */
const fs = require('fs'), path = require('path'), A = require('../tools/amort_engine.js'), V = require('./amort_opt_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const c2 = (x) => (x / 100).toFixed(2), inputs = (v) => ({ amount: v.amount, rate: v.rate, years: v.years, months: v.months, start: v.start, monthlyExtra: v.mx, yearlyExtra: v.yx, yearlyMonth: v.ym, lumps: v.lumps.map((l) => ({ y: l[0], m: l[1], amount: l[2] })), stepUp: v.step ? v.step[1] : '', stepKind: v.step ? v.step[0] : 'amt', balanceAt: String(v.bk), targetYears: v.T ? '0' : '', targetMonths: v.T ? String(v.T) : '' });
for (const v of V.opt) {
  const tag = '[' + [v.amount, v.rate + '%', v.years + 'y' + v.months + 'm', v.start, 'mx' + v.mx, 'yx' + v.yx, JSON.stringify(v.lumps), JSON.stringify(v.step), 'bk' + v.bk, 'T' + v.T].join(' ') + ']', o = A.optimize(inputs(v));
  if (!o.ok) { bad(tag + ' rejected: ' + o.error); continue; }
  eq(c2(o.orig.interest), v.orig.interest, 'original interest ' + tag); eq(o.orig.instalments, v.orig.instalments, 'original instalments ' + tag); eq(o.orig.payoffDate, v.orig.payoff, 'original payoff ' + tag);
  if (!o.hasExtras) { bad('extras expected ' + tag); continue; }
  for (const k of ['A', 'B']) {
    const e = v[k], g = o[k], t = tag + ' ' + k;
    eq(c2(g.interest), e.interest, 'interest ' + t); eq(g.instalments, e.instalments, 'instalments ' + t); eq(Number(c2(g.extraTotal)), Number(e.extra), 'extra principal paid ' + t); eq(g.payoffDate, e.payoff, 'payoff date ' + t);
    eq(c2(g.lastInstalment), e.lastpay, 'final instalment ' + t); eq(c2(g.lastScheduled), e.lastsched, 'scheduled instalment at the end ' + t); eq(g.emiLog ? g.emiLog.length : e.changes, e.changes, 'number of instalment values ' + t);
    if (g.emiLog) e.emilog.forEach((x, i) => eq(c2(g.emiLog[i].emi), x, 'instalment value ' + i + ' ' + t));
    eq(g.interestSaved, Math.round(Number(v.orig.interest) * 100) - Math.round(Number(e.interest) * 100), 'interest saved ' + t);
    eq(g.monthsSaved, v.orig.instalments - e.instalments, 'instalments saved ' + t); eq(Number(c2(g.balance)), Number(k === 'A' ? v.balA : v.balB), 'balance after payment ' + v.bk + ' ' + t);
    eq(g.rows[g.rows.length - 1].close, 0, 'ends at zero ' + t);
  }
  eq(Number(c2(o.orig.balance)), Number(v.balO), 'original balance after payment ' + v.bk + ' ' + tag); eq(o.verifyOk, true, 'self-checks agree ' + tag + ' ' + JSON.stringify((o.verify || []).filter((x) => !x[1])));
  eq(o.B.instalments <= v.orig.instalments, true, 'B never runs past the original term ' + tag); eq(o.A.instalments <= v.orig.instalments, true, 'A never runs past the original term ' + tag);
  if (v.T) { const t = o.target; eq(t.status, v.target.status, 'target status ' + tag); if (v.target.monthly !== undefined) eq(c2(t.monthly), v.target.monthly, 'target extra monthly payment ' + tag); }
  // A is exactly the Mode 01 schedule when there is no step-up
  if (!v.step) {
    const s = A.solve({ amount: v.amount, rate: v.rate, years: v.years, months: v.months, start: v.start, monthlyExtra: v.mx, yearlyExtra: v.yx, yearlyMonth: v.ym, lumps: v.lumps.map((l) => ({ n: String((Number(l[0]) - 1) * 12 + Number(l[1])), amount: l[2] })), balanceAt: '1' });
    eq(s.totalInterest, o.A.interest, 'Strategy A interest equals solve() ' + tag); eq(s.actual, o.A.instalments, 'Strategy A instalments equal solve() ' + tag);
    s.rows.forEach((x, i) => { const y = o.A.rows[i]; if (x.close !== y.close || x.interest !== y.interest || x.extra !== y.extra || x.regular !== y.regular) eq(i, 'identical', 'Strategy A row ' + (i + 1) + ' differs from solve() ' + tag); });
  }
}
// Strategy B on a hand-checkable case: $10,000 at 12 % for 12 months, one $1,000 prepayment in month 3
{ const o = A.optimize({ amount: '10000', rate: '12', years: '1', months: '0', start: '2027-01-01', lumps: [{ y: '1', m: '3', amount: '1000' }] });
  eq(c2(o.emi), '888.49', 'instalment'); eq(o.A.instalments, 11, 'A: 11 payments'); eq(o.B.instalments, 12, 'B keeps 12 payments'); eq(c2(o.B.rows[2].close), '6610.80', 'balance after the prepayment (month 3): 10,000 grown 3 months at 1 % less three instalments, less 1,000'); eq(c2(o.B.rows[3].sched), '771.75', 'new instalment: 6,610.80 over 9 months at 1 % a month'); eq(o.B.emiLog.length, 2, 'B changes the instalment once');
  eq(c2(o.A.rows[3].sched), '888.49', 'A keeps the instalment'); eq(o.B.interest < o.orig.interest && o.A.interest < o.B.interest, true, 'A saves more interest than B here'); }
// validation and edge cases
{ const base = { amount: '100000', rate: '9', years: '5', months: '0', start: '2027-01-01' }, t = (x) => A.optimize(Object.assign({}, base, x));
  eq(t({}).ok && !t({}).hasExtras, true, 'no extras: the original loan only'); eq(t({ monthlyExtra: 'x' }).ok, false, 'bad monthly extra'); eq(t({ monthlyExtra: '100', lumps: [{ y: '0', m: '1', amount: '5' }] }).ok, false, 'year 0'); eq(t({ monthlyExtra: '100', lumps: [{ y: '1', m: '13', amount: '5' }] }).ok, false, 'month 13');
  eq(t({ monthlyExtra: '100', lumps: [{ y: '1', m: '1', amount: '' }] }).ok, false, 'lump with no amount'); eq(t({ monthlyExtra: '100', stepUp: 'abc', stepKind: 'pct' }).ok, false, 'bad step %'); eq(t({ monthlyExtra: '100', stepUp: '-5', stepKind: 'amt' }).ok, false, 'negative step');
  eq(t({ monthlyExtra: '100', balanceAt: '2000' }).ok, false, 'balance payment beyond the limit'); { const z = t({ monthlyExtra: '100', targetMonths: '0', targetYears: '0' }); eq(z.ok && !!z.targetError && !z.target && z.hasExtras, true, 'a zero target is reported inside the result, not as a failure'); const w = t({ monthlyExtra: '100', targetYears: 'x' }); eq(w.ok && !!w.targetError, true, 'a bad target is reported inside the result'); } eq(t({ amount: 'abc', monthlyExtra: '100' }).ok, false, 'loan errors come through');
  const l = t({ monthlyExtra: '100', lumps: [{ y: '9', m: '1', amount: '5000' }] }); eq(l.warnings.length, 1, 'a one-time payment after the loan ends is ignored with a warning'); const z = t({ stepUp: '10', stepKind: 'pct' }); eq(z.hasExtras, false, 'a percentage step on no extra does nothing'); eq(z.warnings.length >= 0, true, 'no crash');
  const sa = t({ stepUp: '500', stepKind: 'amt' }); eq(sa.hasExtras, true, 'an amount step-up from zero starts extra payments in year 2'); eq(sa.A.rows[11].extra, 0, 'nothing extra in year 1'); eq(sa.A.rows[12].extra, 50000, '500 extra from month 13');
  const sp = t({ monthlyExtra: '1000', stepUp: '10', stepKind: 'pct' }); eq(sp.A.rows[0].extra, 100000, 'year 1 extra'); eq(sp.A.rows[12].extra, 110000, 'year 2 extra is 10 % more'); eq(sp.A.rows[24].extra, 121000, 'year 3 extra'); eq(t({ monthlyExtra: '1000', targetMonths: '60' }).target.status, 'beyond', 'a target as long as the loan needs nothing');
  eq(t({ monthlyExtra: '1000', targetMonths: '1' }).target.status, 'found', 'a one-month target is reachable'); eq(t({ monthlyExtra: '1000', targetMonths: '1' }).target.instalments, 1, 'and clears the loan in one payment'); eq(t({ monthlyExtra: '100000', targetMonths: '12' }).target.status, 'found', 'the target solver replaces the entered monthly extra'); eq(t({ lumps: [{ y: '1', m: '1', amount: '99000' }], targetMonths: '12' }).target.status, 'already', 'one-time payments alone already meet the target'); }
// built page
const pf = path.join(__dirname, '../calculators/extra-payment-calculator/index.html');
if (fs.existsSync(pf)) {
  const html = fs.readFileSync(pf, 'utf8'), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  eq(/<title>[^<]{20,80}<\/title>/.test(html), true, 'title'); eq((html.match(/<h1[ >]/g) || []).length, 1, 'one h1'); eq(/undefined|NaN|\[object/.test(text), false, 'no undefined or NaN text on the page');
  eq(/aria-current="page"[^>]*>Mode 04/.test(html), true, 'Mode 04 marked current'); eq(/class="chip soon"/.test(html), false, 'later modes are plain text, not links'); const ids = html.match(/ id="[^"]+"/g) || []; eq(ids.length, new Set(ids).size, 'ids are unique');
  const desc = /name="description" content="([^"]*)"/.exec(html); eq(desc && desc[1].length <= 160, true, 'description fits a search result');
}
console.log(fail ? fail + ' FAILED of ' + n : 'amort_opt_test: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
