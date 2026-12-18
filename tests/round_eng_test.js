/* Tests for tools/round_eng_engine.js (Rounding Calculator, Mode 05, Engineering Precision Analysis) against tests/round_eng_vectors.json (independent: gen_round_eng_vectors.py,
   fractions.Fraction and decimal.Decimal only): uncertainty-consistent reporting, engineering notation and SI prefixes, and the 'round at the end' comparison; plus the CEO note's
   voltage table, units, applications, refusals, and the built page calculators/engineering-rounding-calculator/index.html. */
const R = require('../tools/round_engine.js'), E = require('../tools/round_eng_engine.js'), V = require('./round_eng_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const frEq = (text, fr, m) => { const p = R.parseNumber(text); const [a, b] = String(fr).split('/').map(BigInt); const den = b === undefined ? 1n : b; n++; if (!p.ok || BigInt(p.s) * p.N * den !== a * 10n ** BigInt(p.k)) bad(m + ': ' + text + ' is not ' + fr); };
const S = (o) => E.solve(Object.assign({ method: 'sigfig', amount: '5' }, o));
// uncertainty reporting
for (const [x, tol, mode, usf, ur, rule, utxt, vtxt, pu, compact, diff, urFr] of V.unc) {
  const tag = '[' + x + ' \u00b1 ' + tol + (mode === 'pct' ? '%' : '') + ' ' + usf + 'sf ' + ur + ' ' + rule + ']', r = S({ text: x, unit: 'V', tol: tol, tolMode: mode, uncSf: String(usf), uncRound: ur, rule: rule });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  const u = r.uncertainty; eq(u.rounded, utxt, 'rounded uncertainty ' + tag); eq(u.value, vtxt, 'value at the uncertainty place ' + tag); eq(u.place, pu, 'place ' + tag);
  eq(u.compact, compact === null ? null : compact + ' V', 'compact form ' + tag); eq(u.statementUnit, vtxt + ' \u00b1 ' + utxt + ' V', 'statement ' + tag); frEq(u.valueDiff, diff, 'value rounding difference ' + tag); frEq(u.rounded, urFr, 'uncertainty as a fraction ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.every((v) => v[1] === true), true, 'every check passed ' + tag); eq(/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.summary, r.warnings, r.sentence, r.verify, u.statement, u.rounded, u.value])), false, 'clean text ' + tag);
  eq(r.representations.length, 8, 'eight representations ' + tag);
}
// engineering notation and prefixes
for (const [x, nn, unit, val, sci, pref] of V.eng) {
  const tag = '[' + x + ' @' + nn + ' sf ' + JSON.stringify(unit) + ']', r = S({ text: x, unit: unit, amount: String(nn) });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.eng.value, val, 'engineering notation ' + tag); eq(r.eng.sciE, sci, 'scientific notation ' + tag); eq(r.eng.prefixed === null ? null : r.eng.prefixed.replace('\u2212', '-'), pref, 'SI prefix ' + tag); eq(r.verifyOk, true, 'checks ' + tag);
}
// round at the end
for (const [a, b, op, nn, exact, fin, inputs, guard] of V.chain) {
  const tag = '[' + a + ' ' + op + ' ' + b + ' @' + nn + ']', c = E.chain({ a: a, b: b, op: op, sf: String(nn) });
  if (!c.ok) { bad(tag + ' rejected: ' + c.error); continue; }
  eq(c.exact, exact, 'exact result ' + tag); eq(c.rows[0].result, fin, 'final-only rounding ' + tag); eq(c.rows[1].result, inputs, 'inputs rounded first ' + tag); eq(c.rows[2].result, guard, 'inputs with a guard digit ' + tag);
  eq(c.rows[1].differs, inputs !== fin, 'differs flag ' + tag); eq(c.anyDiffers, inputs !== fin || guard !== fin, 'any differs ' + tag);
}
// the CEO voltage table
const v = S({ text: '230.4567', unit: 'V', app: 'voltage' }), tab = {}; v.representations.forEach((x) => { tab[x.label] = x.display; });
eq(tab['0 decimal places'], '230 V', 'CEO 0 dp'); eq(tab['1 decimal place'], '230.5 V', 'CEO 1 dp'); eq(tab['2 decimal places'], '230.46 V', 'CEO 2 dp'); eq(tab['3 decimal places'], '230.457 V', 'CEO 3 dp'); eq(tab['4 significant figures'], '230.5 V', 'CEO 4 sf'); eq(tab['5 significant figures'], '230.46 V', 'CEO 5 sf');
eq(v.reportedDisplay, '230.46 V', 'reported display'); eq(v.representations.filter((x) => x.current).length, 1, 'selected representation'); eq(v.representations.find((x) => x.current).label, '5 significant figures', 'selected is 5 sf');
// methods
eq(S({ text: '230.4567', method: 'places', amount: '2' }).result, '230.46', 'decimal places method'); eq(S({ text: '230.4567', method: 'step', amount: '0.5' }).result, '230.5', 'instrument step method'); eq(S({ text: '312.7', unit: 'kVA', method: 'step', amount: '25' }).result, '325', 'step of 25 (12.508 steps rounds to 13)'); eq(S({ text: '230.4567', method: 'step', amount: '1/8' }).result, '230.5', 'fraction step'); eq(S({ text: '1499.5', unit: 'kWh', method: 'places', amount: '0' }).result, '1500', 'kWh to whole');
eq(S({ text: '1499.5', unit: 'kWh', method: 'places', amount: '0', group: true }).reportedDisplay, '1,500 kWh', 'grouped display'); eq(S({ text: '87.456', unit: '%', method: 'places', amount: '1' }).reportedDisplay, '87.5 %', 'percent display'); eq(S({ text: '12', unit: '\u00b0', method: 'places', amount: '0' }).reportedDisplay, '12\u00b0', 'degree has no space');
eq(S({ text: '2.675', method: 'places', amount: '2' }).result, '2.68', '2.675 exact'); eq(S({ text: '0.0123456', unit: 'A', amount: '3' }).eng.prefixed, '12.3 mA', 'milliamps'); eq(S({ text: '4700', unit: '\u03a9', amount: '3' }).eng.prefixed, '4.70 k\u03a9', 'kilo-ohm keeps three figures'); eq(S({ text: '1499.5', unit: 'W', amount: '4' }).eng.prefixed, '1.500 kW', 'kilowatt'); eq(S({ text: '1499.5', unit: 'kW', amount: '4' }).eng.prefixed, null, 'no double prefix'); eq(S({ text: '1499.5', unit: 'kW', amount: '4' }).eng.prefixedNote !== null, true, 'prefix note');
eq(S({ text: '4700', unit: '\u03a9', amount: '3' }).eng.eng, '4.70 \u00d7 10^3', 'engineering notation'); eq(S({ text: '0', unit: 'V', amount: '3' }).eng, null, 'zero has no engineering form'); eq(S({ text: '1e15', unit: 'W', amount: '2' }).eng.prefixed, null, 'beyond tera: no prefix'); eq(S({ text: '1e15', unit: 'W', amount: '2' }).eng.prefixedNote !== null, true, 'beyond tera note');
// applications, warnings
eq(E.APPS.length, 9, 'nine applications'); eq(E.APPS.map((a) => a.id).join(), 'voltage,current,resistance,power,energy,cable,transformer,photometry,percentage', 'application ids');
eq(S({ text: '312.7', unit: 'kVA', app: 'transformer' }).warnings.some((w) => /standard sizes/.test(w) && /valid standard selection/.test(w)), true, 'transformer warning'); eq(S({ text: '25.4', unit: 'mm', app: 'cable' }).warnings.some((w) => /valid standard selection/.test(w)), true, 'cable warning'); eq(S({ text: '230.4567', unit: 'V', app: 'voltage' }).warnings.some((w) => /intermediate/.test(w)), true, 'voltage: round the final result');
eq(S({ text: '230.4567', unit: 'V', app: 'voltage' }).steps[0].indexOf('Voltage Rounding') === 13 || S({ text: '230.4567', app: 'voltage' }).steps[0].indexOf('Voltage Rounding') >= 0, true, 'application in the working');
// uncertainty judgement and warnings
eq(S({ text: '230.4567', unit: 'V', tol: '0.12' }).uncertainty.statement, '230.46 V \u00b1 0.12 V', 'statement'); eq(S({ text: '230.4567', unit: 'V', tol: '0.12' }).uncertainty.compact, '230.46(12) V', 'compact'); eq(S({ text: '230.4567', unit: 'V', tol: '0.05', tolMode: 'pct' }).uncertainty.absolute, '0.11522835', 'percent uncertainty converted exactly');
ok(S({ text: '230.4567', method: 'places', amount: '0', tol: '0.12' }).warnings.some((w) => /coarser than the uncertainty/.test(w)), 'coarser than the uncertainty warned');
ok(S({ text: '230.4567', method: 'places', amount: '3', tol: '0.12' }).warnings.some((w) => /digits the uncertainty does not support/.test(w)), 'finer than the uncertainty warned');
eq(S({ text: '230.4567', method: 'places', amount: '2', tol: '0.12' }).warnings.some((w) => /coarser|does not support/.test(w)), false, 'comparable resolution is not warned');
eq(S({ text: '1500', unit: 'W', tol: '25', uncSf: '1' }).uncertainty.statement, '1500 W \u00b1 30 W', 'one-figure uncertainty at tens'); eq(S({ text: '1500', unit: 'W', tol: '25', uncSf: '1' }).uncertainty.compact, null, 'no compact form when the place is not a decimal');
eq(S({ text: '0', unit: 'V', tol: '5', tolMode: 'pct' }).ok, false, 'percent of zero refused'); eq(S({ text: '0', unit: 'V', tol: '0.5' }).uncertainty.statement, '0.00 V \u00b1 0.50 V', 'zero with absolute uncertainty');
// refusals
['abc', '1/8', '1,5', '1e1001', ''].forEach((t) => eq(S({ text: t }).ok, false, 'must refuse [' + t + ']')); ['x', '0', '31', '1.5'].forEach((a) => eq(S({ text: '1.5', amount: a }).ok, false, 'sf refused [' + a + ']')); ['x', '1001', '1.5', ''].forEach((a) => eq(S({ text: '1.5', method: 'places', amount: a }).ok, false, 'places refused [' + a + ']')); ['0', '-5', '1/0', 'x', ''].forEach((a) => eq(S({ text: '1.5', method: 'step', amount: a }).ok, false, 'step refused [' + a + ']'));
['0', '-1', 'abc', '1e1001'].forEach((t) => eq(S({ text: '230.4567', tol: t }).ok, false, 'uncertainty refused [' + t + ']')); eq(S({ text: '230.4567', tol: 'abc' }).error.slice(0, 11), 'Uncertainty', 'uncertainty message names the field');
['Volts and more text', 'V<script>', '12345678901234'].forEach((u) => { const r = S({ text: '1.5', unit: u }); eq(r.ok, false, 'unit refused [' + u + ']'); eq(/^Unit/.test(r.error), true, 'unit message'); }); ['V', 'kW', '\u03a9', '%', 'mm', 'lx', '\u00b0C', 'm/s', ''].forEach((u) => eq(S({ text: '1.5', unit: u }).ok, true, 'unit accepted [' + u + ']')); eq(S({ text: '1.5', rule: 'nope' }).ok, false, 'unknown rule');
['', 'x'].forEach((a) => eq(E.chain({ a: a, b: '1', op: '*', sf: '3' }).ok, false, 'chain refuses A [' + a + ']')); eq(E.chain({ a: '1', b: 'x', op: '*', sf: '3' }).ok, false, 'chain refuses B'); eq(E.chain({ a: '1', b: '2', op: '*', sf: '0' }).ok, false, 'chain refuses sf'); eq(E.chain({ a: '1.5', b: '2.5', op: '*', sf: '2', rule: 'zz' }).ok, false, 'chain refuses rule');
eq(E.chain({ a: '230.4567', b: '12.3456', op: '*', sf: '4' }).rows[1].result, '2847', 'inputs first changes the product'); eq(E.chain({ a: '230.4567', b: '12.3456', op: '*', sf: '4' }).rows[0].result, '2845', 'correct product'); eq(E.chain({ a: '230.4567', b: '12.3456', op: '*', sf: '4' }).anyDiffers, true, 'differs flag'); eq(E.chain({ a: '2', b: '3', op: '+', sf: '3' }).anyDiffers, false, 'no difference for exact values');
const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'round_eng_engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); ok(!/Math\.(round|ceil)\(|toFixed|toPrecision|parseFloat|[^a-zA-Z]Number\(/.test(src), 'engine uses no floating-point rounding or arithmetic'); ok(!/toExponential/.test(src), 'no toExponential');
const hp = path.join(__dirname, '..', 'calculators', 'engineering-rounding-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 160, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); ok(['ns-in', 'ns-unit', 'ns-app', 'ns-method', 'ns-amt', 'ns-rule', 'ns-tol', 'ns-tolmode', 'ns-uncsf', 'ns-uncround', 'ns-out', 'ns-steps', 'ns-verify', 'ns-ca', 'ns-cb', 'ns-op', 'ns-csf', 'ns-chain'].every((id) => html.indexOf('id="' + id + '"') >= 0), 'tool markup');
  ok(!/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in the page text');
  ok(/aria-current="page">Mode 05 \u00b7 Engineering Precision Analysis/.test(html) && !/\(coming\)/.test(html) && /href="\.\.\/rounding-to-nearest-calculator\/"/.test(html), 'mode strip: all five modes live');
  ok(/230\.46 V/.test(html) && /230\.457 V/.test(html) && /230\.46\(12\) V/.test(html) && /12\.3 mA/.test(html) && /4\.70 k\u03a9/.test(html) && /2845/.test(html) && /2847/.test(html), 'values computed by the engine on the page');
  ok(/valid standard selection/.test(html) && /not in the middle/.test(html), 'critical rules on the page'); ok((html.match(/<tr><td>[^<]*Rounding<\/td>/g) || []).length >= 9, 'nine applications in the table');
  for (const href of html.match(/href="\.\.\/[a-z0-9-]+\/"/g) || []) ok(fs.existsSync(path.join(__dirname, '..', 'calculators', href.slice(9, -2), 'index.html')), 'link target exists ' + href);
}
const m1 = path.join(__dirname, '..', 'calculators', 'rounding-calculator', 'index.html'); if (fs.existsSync(m1)) ok(/href="\.\.\/engineering-rounding-calculator\/"[^>]*>Mode 05 \u00b7 Engineering Precision Analysis/.test(fs.readFileSync(m1, 'utf8')), 'Mode 01 page links to Mode 05');
console.log('engineering precision engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
