/* Tests for tools/sn_sig_engine.js (Scientific Notation Calculator, Mode 04, Significant Figures & Numerical Precision) against tests/sn_sig_vectors.json
   (independent: gen_sn_sig_vectors.py; Decimal.quantize and exact Fraction, which must agree for every rounding vector), the CEO note's 1,234,567 table, significant figures as typed
   (leading, captive and trailing zeros), the eight rounding methods on ties and carries, the error arithmetic, input errors, and (when built) the page
   calculators/significant-figures-calculator/index.html.   Run: node tests/sn_sig_test.js */
const S = require('../tools/sn_sig_engine.js'), V = require('./sn_sig_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const X = (t) => String(t).replace(/\u00d7/g, 'x');
const R = (v, o) => S.run(Object.assign({ v }, o || {}));
const row = (r, k) => r.rows.find((x) => x.key === k).text;
for (const [t, mode, k, method, dtext, stext] of V.cases) {
  const r = R(t, { mode, n: k, method }), tag = '[' + t + ' ' + mode + ' ' + k + ' ' + method + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.decimalText, dtext, 'decimal ' + tag); eq(X(row(r, 'scientific')), X(stext), 'scientific ' + tag); eq(r.verifyOk, true, 'checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v.ok)));
  if (n % 7 === 0) { ok(r.steps.length >= 4 && r.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag); ok(!/undefined|NaN|\[object|Infinity|null/.test(JSON.stringify([r.steps, r.rows.map((x) => [x.text === null ? '' : x.text, x.copy === null ? '' : x.copy]), r.summary, r.notes, r.verify, r.compare, r.methods.map((m) => m.text)])), 'no undefined or NaN text ' + tag); }
  ok(r.methods.length === 8 && r.methods.filter((m) => m.selected).length === 1 && r.methods.find((m) => m.selected).same, 'method table marks the chosen method ' + tag);
}
for (const [t, a, b] of V.typed) { const r = R(t), r2 = R(t, { trail: 'yes' }); eq(r.analysis.sigCount, a, 'typed sig figs ' + t); eq(r2.analysis.sigCountYes, b, 'typed sig figs, trailing zeros counted ' + t); }
// the CEO note table
for (const [k, s, e] of [[2, '1.2 \u00d7 10^6', '1.2E6'], [3, '1.23 \u00d7 10^6', '1.23E6'], [4, '1.235 \u00d7 10^6', '1.235E6'], [5, '1.2346 \u00d7 10^6', '1.2346E6'], [6, '1.23457 \u00d7 10^6', '1.23457E6']]) { const r = R('1234567', { n: k }); eq(row(r, 'scientific'), s, 'note ' + k); eq(row(r, 'e'), e, 'note E ' + k); eq(r.facts.sigFigsInResult, k, 'preserved count ' + k); }
eq(R('1234567', { n: 3 }).decimalText, '1230000', 'plain 3 sf'); eq(R('1234567', { n: 3 }).rounding.abs, '-4.567 \u00d7 10^3', 'rounding error 3 sf'); eq(R('1234567', { n: 7 }).rounding.abs, '0', 'no error at 7 sf');
const c = R('1234567', { n: 3 }).compare; eq(c.length, 7, 'comparison rows (1 to 7 digits)'); eq(c[c.length - 1].exact, true, 'last row is exact'); eq(c[c.length - 1].sig, 7, 'last row has 7 digits'); eq(c[2].abs, '-4.567 \u00d7 10^3', 'comparison 3 sf error'); eq(c[2].selected, true, 'selected row marked');
// digit preservation, carries and zeros added
eq(R('1.5', { n: 4 }).decimalText, '1.500', 'padded'); eq(row(R('1.5', { n: 4 }), 'scientific'), '1.500 \u00d7 10^0', 'padded sci'); eq(R('1.5', { n: 4 }).rounding.abs, '0', 'padding has no error'); ok(R('1.5', { n: 4 }).notes.some((s) => /Nothing is dropped/.test(s)), 'padding note');
eq(R('9.995', { n: 3 }).decimalText, '10.0', 'carry 9.995'); eq(row(R('9.995', { n: 3 }), 'scientific'), '1.00 \u00d7 10^1', 'carry sci'); ok(R('9.995', { n: 3 }).notes.some((s) => /carried/.test(s)), 'carry note'); eq(R('999.5', { n: 3 }).decimalText, '1000', 'carry 999.5'); eq(row(R('999.5', { n: 3 }), 'engineering'), '1.00 \u00d7 10^3', 'carry engineering');
eq(R('9.995', { mode: 'dp', n: 2 }).decimalText, '10.00', 'carry in decimal places'); eq(R('0.000456', { mode: 'dp', n: 2 }).decimalText, '0.00', 'rounds to zero'); eq(R('0.000456', { mode: 'dp', n: 2 }).facts.sigFigsInResult, 0, 'zero has no figures'); eq(R('1234.5678', { mode: 'dp', n: -2 }).decimalText, '1200', 'to hundreds'); eq(R('1234.5678', { mode: 'dp', n: 0 }).decimalText, '1235', 'to whole'); eq(R('1234.5678', { mode: 'dp', n: 2 }).decimalText, '1234.57', 'two decimals');
// methods on ties
for (const [t, k, m, exp] of [['2.5', 1, 'half-away', '3'], ['2.5', 1, 'half-up', '3'], ['2.5', 1, 'half-down', '2'], ['2.5', 1, 'half-even', '2'], ['3.5', 1, 'half-even', '4'], ['-2.5', 1, 'half-away', '-3'], ['-2.5', 1, 'half-up', '-2'], ['-2.5', 1, 'half-down', '-2'], ['-2.5', 1, 'half-even', '-2'], ['2.1', 1, 'ceil', '3'], ['-2.9', 1, 'ceil', '-2'], ['2.9', 1, 'floor', '2'], ['-2.1', 1, 'floor', '-3'], ['2.9', 1, 'trunc', '2'], ['-2.9', 1, 'trunc', '-2'], ['2.1', 1, 'away', '3'], ['-2.1', 1, 'away', '-3']]) eq(R(t, { n: k, method: m }).decimalText, exp, 'method ' + m + ' on ' + t);
eq(R('2.5', { n: 1, method: 'half-even' }).methods.map((x) => x.text).join(','), '3,3,2,2,2,3,2,3', 'all eight methods on 2.5');
// typed-number analysis
let a = R('0.004050').analysis; eq(a.digits.map((d) => d.c + d.cls[0]).join(' '), '0l 0l 0l 4s 0s 5s 0t', 'digit classes'); eq(a.sigCount, 4, '0.004050 has 4'); eq(a.lastPlace, -6, 'resolution place'); eq(a.decimals, 6, 'decimals typed');
a = R('1500').analysis; eq(a.sigCount, 2, '1500 has 2 by default'); eq(a.ambiguous, true, '1500 is ambiguous'); eq(R('1500', { trail: 'yes' }).analysis.lastPlace, 0, 'ones place when trailing zeros count'); eq(a.lastPlace, 2, 'hundreds place by default'); ok(R('1500', { n: 3 }).notes.some((s) => /Trailing zeros/.test(s)), 'ambiguity note'); ok(!R('1500.', { n: 3 }).notes.some((s) => /Trailing zeros/.test(s)), 'no note when the point is written');
eq(R('4.7k').analysis.sigCount, 2, 'prefix form'); eq(R('1.20e-3').analysis.lastPlace, -5, 'e-notation resolution'); eq(R('0').analysis.zero, true, 'zero flagged'); eq(R('0', { mode: 'dp', n: 2 }).decimalText, '0.00', 'zero to 2 decimals'); eq(R('0').decimalText, '0', 'zero to 3 sf');
// big and small
eq(R('1.2345678901234567890e-30', { n: 6 }).decimalText.length > 25, true, 'small value printed in full'); eq(row(R('1.2345678901234567890e-30', { n: 6 }), 'scientific'), '1.23457 \u00d7 10^-30', 'small value sci'); eq(R('1e100000', { n: 3 }).rows[0].text !== undefined, true, 'huge exponent handled');
// errors
for (const [v, o, what] of [['abc', {}, 'text'], ['', {}, 'empty'], ['1', { n: 0 }, 'sig 0'], ['1', { n: 101 }, 'sig 101'], ['1', { n: 2.5 }, 'sig fraction'], ['1', { mode: 'dp', n: 101 }, 'dp 101'], ['1', { mode: 'dp', n: -101 }, 'dp -101'], ['1', { method: 'nope' }, 'bad method'], ['1', { n: 'x' }, 'n text']]) { let q; try { q = R(v, o); } catch (e) { bad('threw for ' + what); continue; } eq(q.ok, false, 'rejected ' + what); ok(typeof q.error === 'string' && q.error.length > 3, 'message ' + what); }
eq(R('').empty, true, 'empty flag'); eq(R('1', { n: 0 }).errors.n !== undefined, true, 'error attached to n');
// the built page, when present
const pg = path.join(__dirname, '..', 'calculators', 'significant-figures-calculator', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>[^<]{20,70}<\/title>/.test(h), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(h); ok(d && d[1].length >= 80 && d[1].length <= 175, 'page description length');
  ok((h.match(/<h1[ >]/g) || []).length === 1, 'one h1'); ok(/id="faq"/.test(h), 'visible FAQ');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|region1\.google-analytics|analytics\.google|elecmetric\.com|schema\.org|www\.w3\.org)/.test(require('./approved_remote.js').stripApproved(h).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external hosts');
  ok(!/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')), 'no undefined or NaN text on the page');
  for (const id of ['nu-v', 'nu-n', 'nu-mode', 'nu-method', 'nu-trail', 'nu-out', 'nu-digits', 'nu-compare', 'nu-methods', 'nu-steps', 'nu-verify', 'nu-hist']) ok(h.indexOf('id="' + id + '"') >= 0, 'page has #' + id);
  ok(h.indexOf('SciNotation') >= 0 && h.indexOf('SciSig') >= 0, 'both engines inlined');
  for (const hr of [...h.matchAll(/href="(\.\.\/[^"#]+)"/g)].map((m) => m[1])) fs.existsSync(path.join(__dirname, '..', 'calculators', 'log-solver')) && ok(fs.existsSync(path.join(path.dirname(pg), hr, 'index.html')) || fs.existsSync(path.join(path.dirname(pg), hr)), 'link resolves ' + hr);
}
console.log(fail ? fail + ' of ' + n + ' checks failed' : 'sn_sig_test: ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
