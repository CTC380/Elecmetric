/* Tests for tools/round_sig_engine.js (Rounding Calculator, Mode 02, Significant Figures) against tests/round_sig_vectors.json (independent: gen_round_sig_vectors.py,
   Python Decimal.quantize and Fraction, which must agree before a vector is written), the fixed cases from the Rounding Calculator CEO decision note,
   the floating-point comparison, the significant-figure counting rules, and the built page calculators/round-to-significant-figures/index.html. */
const R = require('../tools/round_engine.js'), G = require('../tools/round_sig_engine.js'), V = require('./round_sig_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (t, s, r, extra) => G.solve(Object.assign({ text: t, sf: s, rule: r || 'away' }, extra || {}));
const clean = (r) => !/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.notes, r.warnings, r.verify, r.alts, r.ladder]));
const plainOf = (neg, digs, e) => { const k = digs.length; let t; if (e >= k - 1) t = digs + '0'.repeat(e - k + 1); else if (e >= 0) t = digs.slice(0, e + 1) + '.' + digs.slice(e + 1); else t = '0.' + '0'.repeat(-e - 1) + digs; return (neg ? '-' : '') + t; };
const groups = new Map();
for (const [t, sf, rule, digs, e, , dir, tie, ad] of V.cases) {
  const neg = /^[-\u2212]/.test(t), tag = '[' + t.slice(0, 40) + ' @' + sf + ' sf ' + rule + ']', r = S(t, sf, rule, { keepZeros: true });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.digits, digs, 'digits ' + tag); eq(r.exp, e, 'exponent ' + tag); eq(r.result, plainOf(neg, digs, +e), 'plain result ' + tag);
  eq(r.sci, (neg ? '\u2212' : '') + digs.charAt(0) + (digs.length > 1 ? '.' + digs.slice(1) : '') + ' \u00d7 10^' + e, 'scientific notation ' + tag);
  eq(r.absDiff, ad, 'absolute difference ' + tag); eq(r.direction, dir, 'direction ' + tag); eq(r.tie, tie, 'tie flag ' + tag);
  eq(r.digits.length, sf, 'exactly n digits ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag); eq(r.verify.length, 7, 'number of checks ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 5 && r.steps.every((s) => typeof s === 'string' && s.length > 8), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(r.alts.length, 9, 'nine alternatives ' + tag); eq(r.alts.filter((a) => a.current).length, 1, 'one selected alternative ' + tag); eq(r.alts.find((a) => a.current).result, r.result, 'selected alternative is the result ' + tag);
  eq(r.ladder.filter((a) => a.current).length, 1, 'one selected ladder row ' + tag); eq(r.ladder.find((a) => a.current).result, r.result, 'ladder row is the result ' + tag);
  // rounding the result again changes nothing (checked through the public parser when the result fits its digit limit)
  if (r.result.replace(/^-|\./g, '').length <= R.MAX_DIGITS) eq(S(r.result, sf, rule).result, r.result, 'idempotent ' + tag);
  const key = t + '|' + sf; if (!groups.has(key)) groups.set(key, {}); groups.get(key)[rule] = r.result;
  // no-trailing-zeros option keeps the value
  const m = S(t, sf, rule, { keepZeros: false }); eq(m.ok && R.parseNumber(m.result).ok ? R.solve({ text: m.result, places: 400, rule: 'away' }).x : 'skip', m.ok && R.parseNumber(m.result).ok ? R.solve({ text: r.result, places: 400, rule: 'away' }).x : 'skip', 'trailing zeros option keeps the value ' + tag);
}
for (const [key, byRule] of groups) {
  const [t, sf] = [key.slice(0, key.lastIndexOf('|')), key.slice(key.lastIndexOf('|') + 1)], r = S(t, sf, 'away', { keepZeros: true });
  if (Object.keys(byRule).length === 9) r.alts.forEach((a) => eq(a.result, byRule[a.id], 'alternative ' + a.id + ' of [' + t.slice(0, 30) + ' @' + sf + ']'));
}
// the floating-point note against Python's exact binary value
for (const [t, sf, differs, stored] of V.floats) {
  const r = S(t, sf), tag = '[' + t + ' @' + sf + ' sf]';
  eq(r.floatNote !== null, differs, 'float note present ' + tag);
  if (differs) { eq(r.floatNote.stored, stored, 'stored binary value ' + tag); eq(/binary floating point/.test(r.floatNote.text), true, 'float text ' + tag); }
}
// the counting rules, from the textbook definition
V.counts.forEach(([t, c]) => eq(G.countSig(t), c, 'count of significant figures in [' + t + ']'));
V.err.forEach((t) => { const r = S(t, 3); eq(r.ok, false, 'must refuse [' + t.slice(0, 40) + ']'); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message for [' + t.slice(0, 40) + ']'); });
V.badSf.forEach((s) => { const r = S('1.5', s); eq(r.ok, false, 'significant figures must be refused [' + s + ']'); eq(typeof r.error === 'string' && r.error.length > 10, true, 'sf message [' + s + ']'); });
['', '   '].forEach((t) => { const r = S(t, 3); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 5, true, 'empty number flagged with a hint [' + t + ']'); });
eq(S('1.5', '').empty, true, 'empty figures flagged with a hint'); eq(S('1.5', undefined).empty, true, 'missing figures flagged with a hint'); eq(S('1.5', 3, 'nope').ok, false, 'unknown rule refused');
// the CEO note, by exact text
const exp = [['1234.567', 3, 'away', '1230'], ['3.14159265', 4, 'away', '3.142'], ['0.004876', 3, 'away', '0.00488'], ['125.678', 5, 'away', '125.68'], ['0.012345', 3, 'away', '0.0123'], ['98765', 2, 'away', '99000'], ['230.4567', 4, 'away', '230.5'], ['230.4567', 5, 'away', '230.46']];
exp.forEach(([t, s, rule, res]) => eq(S(t, s, rule).result, res, 'CEO note ' + t + ' @' + s + ' sf'));
eq(S('1234.567', 3, 'away', { group: true }).resultShown, '1,230', 'CEO note shows 1,230 with separators'); eq(S('98765', 2, 'away', { group: true }).resultShown, '99,000', 'CEO note shows 99,000 with separators');
eq(S('0.004876', 3).sci, '4.88 \u00d7 10^-3', 'CEO note scientific notation'); eq(S('0.004876', 3).sciE, '4.88e-3', 'E-notation');
// carry into a new digit keeps exactly n figures
eq(S('999.5', 3).result, '1000', '999.5 at 3 sf'); eq(S('999.5', 3).sci, '1.00 \u00d7 10^3', '999.5 sci keeps 3 figures'); eq(S('999.5', 3).carry, true, 'carry flagged'); eq(S('9.996', 3).result, '10.0', '9.996 at 3 sf is 10.0'); eq(S('9.996', 3).steps.some((x) => /carry/.test(x)), true, 'carry in the working');
eq(S('0.9996', 3).result, '1.00', '0.9996 at 3 sf is 1.00'); eq(S('-9.996', 3).result, '-10.0', 'negative carry'); eq(S('1234.567', 3).carry, false, 'no carry');
// trailing zeros, padding, ambiguity
eq(S('1.5', 4).result, '1.500', 'padded to four figures'); eq(S('1.5', 4, 'away', { keepZeros: false }).result, '1.5', 'not padded when switched off'); eq(S('1.5', 4).notes.some((x) => /only 2/.test(x)), true, 'more figures than the number has is explained');
eq(S('1500', 2).typedAmbiguous, 2, 'two ambiguous trailing zeros'); eq(S('1500', 2).notes.some((x) => /as typed are ambiguous/.test(x)), true, 'ambiguity note'); eq(S('1500.', 4).typedCount, 4, 'decimal point makes trailing zeros count'); eq(S('1500.', 4).notes.some((x) => /as typed are ambiguous/.test(x)), false, 'no ambiguity with a point');
eq(S('1.500e3', 4).typedCount, 4, 'exponent form counts its mantissa'); eq(S('1.500e3', 4).result, '1500', 'value of 1.500e3');
eq(S('1234.567', 3).notes.some((x) => /placeholder/.test(x)), true, 'placeholder zero note for 1230');
// zero
eq(S('0', 3).result, '0.00', 'zero to 3 figures'); eq(S('0', 1).result, '0', 'zero to 1 figure'); eq(S('0.000', 3).result, '0.00', 'zero with decimals'); eq(S('-0', 3).result, '0.00', 'negative zero is not negative'); eq(S('0', 3).verifyOk, true, 'zero checks'); eq(S('0', 3).typedCount, 0, 'zero has no counted figures'); eq(S('0', 3).sci, '0', 'zero scientific notation');
// scientific notation and separators on input
eq(S('1.5e3', 1).result, '2000', 'scientific input'); eq(S('1.5\u00d710^3', 2).result, '1500', 'times ten to the power input'); eq(S('1.5 \u00d7 10\u207b\u00b3', 2).result, '0.0015', 'superscript exponent input'); eq(S('\u22120.004876', 3).result, '-0.00488', 'unicode minus'); eq(S('1,234.567', 3).result, '1230', 'comma input');
// ties and rules
eq(S('2.5', 1, 'even').result, '2', 'half to even'); eq(S('3.5', 1, 'even').result, '4', 'half to even, 3.5'); eq(S('-2.5', 1, 'away').result, '-3', 'half away'); eq(S('-2.5', 1, 'posinf').result, '-2', 'half towards +inf'); eq(S('2.5', 1, 'ceiling').result, '3', 'ceiling'); eq(S('1.21', 2, 'ceiling').result, '1.3', 'ceiling, not a tie'); eq(S('1.29', 2, 'floor').result, '1.2', 'floor'); eq(S('-1.21', 2, 'ceiling').result, '-1.2', 'ceiling of a negative'); eq(S('1.29', 2, 'truncate').result, '1.2', 'truncate');
eq(S('1.005', 3).tie, true, '1.005 is a tie at 3 figures'); eq(S('1.005', 3).result, '1.01', 'exact decimal gives 1.01'); eq(S('1.005', 3).floatNote.floatResult, '1.00', 'binary floating point gives 1.00'); eq(S('1.005', 3).floatNote.stored, '1.00499999999999989341858963598497211933135986328125', 'exact stored value of 1.005'); eq(S('1234.567', 3).floatNote, null, 'no float note where binary agrees');
// errors
eq(S('1234.567', 3).absDiff, '4.567', 'absolute difference'); eq(S('1234.567', 3).relPercent, '0.369927', 'relative error, first six digits'); eq(S('125.678', 5).absDiff, '0.002', 'absolute difference 0.002'); eq(S('1.5', 4).relPercent, '0', 'no error when nothing is dropped'); eq(S('1.5', 4).direction, 'none', 'direction none');
eq(S('1234.567', 3).lower + '/' + S('1234.567', 3).upper, '1230/1240', 'neighbouring multiples'); eq(S('1230', 3).lower, null, 'exact number has no neighbours'); eq(S('1234.567', 3).halfUnit, '5', 'half a unit'); eq(S('1234.567', 3).unit, '10', 'unit of the last kept place');
// the ladder: the CEO voltage example
const ladder = S('230.4567', 5).ladder; eq(ladder.map((l) => l.result).slice(0, 6).join(' '), '200 230 230 230.5 230.46 230.457', 'precision ladder of 230.4567');
// limits and independence from floating point
eq(S('1' + '0'.repeat(999), 3).ok, true, '1000 digits accepted'); eq(S('1' + '0'.repeat(1000), 3).ok, false, '1001 digits refused'); eq(S('1.5', 30).result, '1.50000000000000000000000000000', '30 figures accepted'); eq(S('1.5', 31).ok, false, '31 figures refused'); eq(S('1.5', 0).ok, false, '0 figures refused');
eq(S('1e1000', 1).result, '1' + '0'.repeat(1000), '10^1000 to 1 figure'); eq(S('1e1001', 1).ok, false, 'exponent beyond 1000 refused'); eq(S('1e-1000', 2).result, '0.' + '0'.repeat(999) + '10', '10^-1000 to 2 figures');
eq(G.roundSig('0.004876', 3), '0.00488', 'roundSig'); eq(G.roundSig('abc', 3), null, 'roundSig refuses'); eq(S('0.30000000000000004', 16).result, '0.3000000000000000', 'a floating-point artefact rounds to 0.3');
// the engine source does not use Math.round, floor, ceil or toPrecision to produce a result
const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'round_sig_engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/Math\.round|Math\.floor|Math\.ceil|toPrecision|toFixed/.test(src), 'engine does not use Math.round, floor, ceil, toPrecision or toFixed'); ok((src.match(/toExponential/g) || []).length === 1, 'toExponential is used once, only for the floating-point comparison');
// the built page
const hp = path.join(__dirname, '..', 'calculators', 'round-to-significant-figures', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 160, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); ok(/id="ns-in"/.test(html) && /id="ns-sf"/.test(html) && /id="ns-rule"/.test(html) && /id="ns-out"/.test(html) && /id="ns-steps"/.test(html) && /id="ns-verify"/.test(html), 'tool markup');
  ok((html.match(/<option value=/g) || []).length === 9, 'nine rounding rules in the selector');
  ok(!/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in the page text');
  ok(/<nav class="fmodes"/.test(html) && /href="\.\.\/rounding-calculator\/"/.test(html) && /aria-current="page">Mode 02 \u00b7 Significant Figures/.test(html) && /href="\.\.\/engineering-rounding-calculator\/"[^>]*>Mode 05 \u00b7 Engineering Precision Analysis/.test(html), 'mode strip with Mode 01 linked, Mode 02 current and later modes marked coming');
  ok(!/href="\.\.\/significant-figures-calculator\/" aria-current/.test(html), 'Mode 02 does not take over the Scientific Notation Mode 04 slug');
  ok(/href="\.\.\/significant-figures-calculator\/"/.test(html) && /href="\.\.\/rounding-sig-figs\/"/.test(html), 'related links to the existing pages');
  ok(/0\.00488/.test(html) && /1\.00499999999999989341858963598497211933135986328125/.test(html) && /1,230/.test(html) && /99,000/.test(html), 'worked values on the page, computed by the engine');
  ok(/230\.46 V/.test(html) && /230\.5 V/.test(html), 'voltage reporting table');
  ok(/banker/.test(html), 'rule names on the page');
  for (const href of html.match(/href="\.\.\/[a-z0-9-]+\/"/g) || []) ok(fs.existsSync(path.join(__dirname, '..', 'calculators', href.slice(9, -2), 'index.html')), 'link target exists ' + href);
}
// Mode 01 page: Mode 02 is now a link
const m1 = path.join(__dirname, '..', 'calculators', 'rounding-calculator', 'index.html');
if (fs.existsSync(m1)) { const h1 = fs.readFileSync(m1, 'utf8'); ok(/href="\.\.\/round-to-significant-figures\/"[^>]*>Mode 02 \u00b7 Significant Figures/.test(h1), 'Mode 01 page links to Mode 02'); }
console.log('significant figures engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
