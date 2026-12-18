/* Tests for tools/round_multiple_engine.js (Rounding Calculator, Mode 04, Custom Multiple & Fraction Rounding) against tests/round_multiple_vectors.json
   (independent: gen_round_multiple_vectors.py, fractions.Fraction only), the fixed examples of the CEO note, and the built page calculators/rounding-to-nearest-calculator/index.html. */
const R = require('../tools/round_engine.js'), M = require('../tools/round_multiple_engine.js'), V = require('./round_multiple_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (x, i, rule, extra) => M.solve(Object.assign({ text: x, inc: i, rule: rule || 'away' }, extra || {}));
for (const [x, inc, rule, K, Rv, dir, tie] of V.cases) {
  const tag = '[' + x.slice(0, 30) + ' ~ ' + inc + ' ' + rule + ']', r = S(x, inc, rule);
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.multiples, K, 'number of increments ' + tag); eq(r.resultFraction, Rv, 'result as a reduced fraction ' + tag); eq(r.direction, dir, 'direction ' + tag); eq(r.tie, tie, 'tie flag ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length, 7, 'seven checks ' + tag); eq(r.alts.length, 9, 'nine alternatives ' + tag); eq(r.alts.find((a) => a.current).result, r.result, 'selected alternative ' + tag);
  eq(r.alts.find((a) => a.id === rule).K, K, 'alternative K ' + tag); eq(r.common.length, 14, 'fourteen common increments ' + tag); eq(/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.notes, r.verify, r.alts, r.common])), false, 'clean text ' + tag);
  eq(r.steps.length >= 5, true, 'working ' + tag);
  if (r.terminating) { const f = Number.isFinite(1) ? r.result.replace(/,/g, '') : ''; ok(!/\//.test(f), 'terminating result is a decimal ' + tag); } else ok(/\u2248/.test(r.resultText), 'non-terminating shows an approximation ' + tag);
}
// the CEO note, by exact text
[['37', '5', '35'], ['38', '5', '40'], ['12.37', '0.25', '12.25'], ['12.39', '0.25', '12.50'], ['15.65', '1/8', '15.625'], ['15.80', '1/8', '15.75'], ['1499', '100', '1,500']].forEach(([x, i, res]) => eq(S(x, i, 'away', { group: true }).resultShown, res, 'CEO note ' + x + ' ~ ' + i));
eq(S('15.80', '1/8').resultMixed, '15 3/4', 'mixed number'); eq(S('15.80', '1/8').resultImproper, '63/4', 'improper fraction'); eq(S('15.65', '1/8').multiples, '125', '125 eighths'); eq(S('12.39', '0.25', 'away', { keepZeros: false }).result, '12.5', 'padding off'); eq(S('12.39', '0.25').result, '12.50', 'padded to the increment decimals'); eq(S('12.39', '1/4').result, '12.5', 'fraction increments are not padded');
eq(S('10', '1/3').result, '10', '10 is 30 thirds'); eq(S('10', '1/3').terminating, true, 'a multiple of 1/3 can terminate'); eq(S('0.5', '1/3').resultText.slice(0, 14), '2/3 (\u2248 0.66666', 'non-terminating shown as a fraction'); eq(S('0.5', '1/3').resultFraction, '2/3', '0.5 to a third (tie, away)'); eq(S('1', '1/3').exact, true, '1 is three thirds'); eq(S('0.5', '1/3').tie, true, '0.5 is a tie between 1/3 and 2/3 ... of a third');
eq(S('-2.5', '1').result, '-3', 'negative tie away'); eq(S('2.5', '5').result, '5', '2.5 to 5'); eq(S('0', '5').result, '0', 'zero'); eq(S('-0', '5').result, '0', 'negative zero'); eq(S('2.5', '5', 'even').result, '0', 'half to even on 0.5 increments'); eq(S('7.5', '5', 'even').result, '10', 'half to even, 1.5 increments');
eq(S('1.5e3', '2.5e2').result, '1500', 'scientific notation both'); eq(S('3', '\u00bd').result, '3', 'vulgar fraction'); eq(S('3.4', '\u00be').resultFraction, '15/4', 'three quarters'); eq(S('7', '1 1/2').multiples, '5', 'mixed increment'); eq(S('7', '1\u00bd').multiples, '5', 'vulgar mixed increment');
eq(S('37', '5').notes.length, 0, 'no notes for a plain case'); eq(S('35', '5').exact, true, 'exact multiple'); eq(S('35', '5').notes.some((x) => /already an exact multiple/.test(x)), true, 'exact multiple note'); eq(S('37.5', '5').notes.some((x) => /tie/.test(x)), true, 'tie note');
eq(S('37', '5').absDiff, '2', 'absolute difference'); eq(S('37', '5').relPercent, '5.4054', 'relative error'); eq(S('12.37', '0.25').lower + '/' + S('12.37', '0.25').upper, '12.25/12.5', 'neighbouring multiples'); eq(S('35', '5').lower, null, 'no neighbours for an exact multiple'); eq(S('37', '5').quotient, '7.4', 'quotient');
eq(S('1' + '0'.repeat(999), '7').ok, true, '1000-digit number'); eq(S('1', '1' + '0'.repeat(100)).ok, false, '101-digit increment refused'); eq(S('1', '1' + '0'.repeat(99)).ok, true, '100-digit increment');
V.badX.forEach((x) => { const r = S(x, '5'); eq(r.ok, false, 'must refuse number [' + x + ']'); eq(typeof r.error === 'string' && r.error.length > 10, true, 'message [' + x + ']'); });
V.badInc.forEach((i) => { const r = S('7', i); eq(r.ok, false, 'must refuse increment [' + i + ']'); eq(typeof r.error === 'string' && r.error.length > 10, true, 'message for increment [' + i + ']'); if (i === '') eq(r.empty === true && typeof r.hint === 'string', true, 'empty increment hint'); });
['', '   '].forEach((x) => eq(S(x, '5').empty, true, 'empty number hint')); eq(S('7', '5', 'nope').ok, false, 'unknown rule');
eq(M.roundToMultiple('15.65', '1/8', 'away'), '15.625', 'roundToMultiple'); eq(M.roundToMultiple('abc', '1/8'), null, 'roundToMultiple refuses'); eq(M.parseInc('0.10').pad, 2, 'typed decimals are kept for padding'); eq(M.parseInc('5').pad, 0, 'integer increment has no padding'); eq(M.parseInc('1/8').fraction, true, 'fraction flag');
eq(S('0.1', '0.2', 'away').result, '0.2', '0.1 to 0.2 is exact, a tie, away'); eq(S('0.3', '0.2', 'even').result, '0.4', '0.3 to 0.2, half to even: 1.5 -> 2'); eq(S('0.30000000000000004', '0.1').result, '0.3', 'floating-point artefact');
const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'round_multiple_engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); ok(!/Math\.(round|floor|ceil)\(|toFixed|toPrecision|parseFloat|[^a-zA-Z]Number\(/.test(src), 'engine uses no floating-point arithmetic');
const hp = path.join(__dirname, '..', 'calculators', 'rounding-to-nearest-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 160, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); ok(['ns-in', 'ns-inc', 'ns-rule', 'ns-out', 'ns-steps', 'ns-verify'].every((id) => html.indexOf('id="' + id + '"') >= 0), 'tool markup'); ok((html.match(/<option value=/g) || []).length === 9, 'nine rules');
  ok(!/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in the page text');
  ok(/aria-current="page">Mode 04 \u00b7 Custom Multiple &amp; Fraction Rounding/.test(html) && /href="\.\.\/engineering-rounding-calculator\/"[^>]*>Mode 05 \u00b7 Engineering Precision Analysis/.test(html) && /href="\.\.\/rounding-methods-calculator\/"/.test(html), 'mode strip');
  ok(/15\.625/.test(html) && /1,500/.test(html) && /12\.25/.test(html), 'CEO note values on the page'); ok(/<h2>[^<]*[Rr]uler/.test(html) && /1\.5875/.test(html) && /25\.4/.test(html), 'ruler chart with exact millimetres');
  const rows = (html.match(/<tr><td>\d+\/\d+<\/td>/g) || []).length; ok(rows >= 15, 'ruler chart rows');
  for (const href of html.match(/href="\.\.\/[a-z0-9-]+\/"/g) || []) ok(fs.existsSync(path.join(__dirname, '..', 'calculators', href.slice(9, -2), 'index.html')), 'link target exists ' + href);
}
console.log('custom multiple engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
