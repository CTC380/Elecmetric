/* Tests for tools/round_methods_engine.js (Rounding Calculator, Mode 03, Rounding Methods). The nine results of every case are checked against the independent vectors of
   Mode 01 (tests/round_vectors.json, decimal places) and Mode 02 (tests/round_sig_vectors.json, significant figures); the bias totals against tests/round_methods_vectors.json
   (independent: gen_round_methods_vectors.py, Fraction only); and the built page calculators/rounding-methods-calculator/index.html. */
const R = require('../tools/round_engine.js'), M = require('../tools/round_methods_engine.js'), fs = require('fs'), path = require('path');
const V1 = require('./round_vectors.json'), V2 = require('./round_sig_vectors.json'), VB = require('./round_methods_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (t, tg, a, extra) => M.solve(Object.assign({ text: t, target: tg, amount: a }, extra || {}));
const plainOf = (neg, digs, e) => { const k = digs.length; let t; if (e >= k - 1) t = digs + '0'.repeat(e - k + 1); else if (e >= 0) t = digs.slice(0, e + 1) + '.' + digs.slice(e + 1); else t = '0.' + '0'.repeat(-e - 1) + digs; return (neg ? '-' : '') + t; };
const g1 = new Map(), g2 = new Map();
for (const [t, p, rule, res] of V1.cases) { const k = t + '|' + p; if (!g1.has(k)) g1.set(k, {}); g1.get(k)[rule] = res; }
for (const [t, sf, rule, digs, e] of V2.cases) { const k = t + '|' + sf; if (!g2.has(k)) g2.set(k, {}); g2.get(k)[rule] = plainOf(/^[-\u2212]/.test(t), digs, +e); }
const check = (map, target) => { for (const [key, byRule] of map) {
  const i = key.lastIndexOf('|'), t = key.slice(0, i), a = key.slice(i + 1); if (Object.keys(byRule).length !== 9) continue;
  if (target === 'places' && t.replace(/[^0-9]/g, '').length > 400) continue;
  const r = S(t, target, a, { keepZeros: true }), tag = '[' + t.slice(0, 30) + ' @' + a + ' ' + target + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  r.rows.forEach((x) => eq(x.result, byRule[x.id], x.id + ' ' + tag));
  eq(r.rows.length, 9, 'nine rows ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length, 7, 'seven checks ' + tag); eq(r.rows.filter((x) => x.current).length, 1, 'one highlighted row ' + tag);
  eq(r.groups.reduce((s, g) => s + g.ids.length, 0), 9, 'groups cover all nine ' + tag); eq(/undefined|NaN|\[object/.test(JSON.stringify([r.steps, r.notes, r.sentence, r.summary, r.rows, r.groups])), false, 'clean text ' + tag);
  eq(r.nearestAgree || r.tie, true, 'nearest rules agree unless a tie ' + tag);
} };
check(g1, 'places'); check(g2, 'sigfig');
// the CEO note tie table
const ties = { away: ['3', '-3'], toward0: ['2', '-2'], even: ['2', '-2'], odd: ['3', '-3'], posinf: ['3', '-2'], neginf: ['2', '-3'], ceiling: ['3', '-2'], floor: ['2', '-3'], truncate: ['2', '-2'] };
const a = S('2.5', 'places', '0'), b = S('-2.5', 'places', '0');
for (const k in ties) { eq(a.rows.find((x) => x.id === k).result, ties[k][0], 'tie table 2.5 ' + k); eq(b.rows.find((x) => x.id === k).result, ties[k][1], 'tie table -2.5 ' + k); }
eq(a.tie, true, '2.5 is a tie'); eq(a.distinct, 2, 'two distinct results for 2.5'); eq(S('2.4', 'places', '0').distinct, 2, 'two results for 2.4 (2 and 3)'); eq(S('2.4', 'places', '0').tie, false, '2.4 is not a tie'); eq(S('2', 'places', '0').distinct, 1, 'exact number, one result'); eq(S('2', 'places', '0').exact, true, 'exact flag');
eq(S('-5.5', 'places', '0').rows.find((x) => x.id === 'posinf').result, '-5', 'Calculator.net half up: -5.5 -> -5'); eq(S('2.675', 'places', '2').rows.find((x) => x.id === 'away').result, '2.68', '2.675 exact'); eq(S('2.5', 'places', '0').selected.id, 'away', 'default highlighted rule'); eq(S('2.5', 'places', '0', { rule: 'even' }).selected.result, '2', 'selected rule result');
eq(S('2.5', 'places', '0').rows.find((x) => x.id === 'away').signedDiff, '+0.5', 'signed difference'); eq(S('-2.5', 'places', '0').rows.find((x) => x.id === 'away').signedDiff, '-0.5', 'negative signed difference'); eq(S('2.5', 'places', '0').rows.find((x) => x.id === 'toward0').direction, 'down', 'direction');
eq(S('1234567.891', 'places', '1', { group: true }).rows[0].resultShown, '1,234,567.9', 'separators'); eq(S('15.5', 'places', '3').rows[0].result, '15.500', 'padded'); eq(S('15.5', 'places', '3', { keepZeros: false }).rows[0].result, '15.5', 'not padded');
eq(S('999.5', 'sigfig', '3').rows.find((x) => x.id === 'away').result, '1000', 'carry in sig figs'); eq(S('9.996', 'sigfig', '3').rows.find((x) => x.id === 'away').result, '10.0', '9.996 at 3 sf'); eq(S('0', 'sigfig', '3').rows[0].result, '0.00', 'zero at sf');
// errors
['abc', '1/8', '1,5', '1e1001', '', '  '].forEach((t) => { const r = S(t, 'places', '0'); eq(r.ok, false, 'refused [' + t + ']'); });
['x', '1.5', '1001', ' ', ''].forEach((v) => eq(S('1.5', 'places', v).ok, false, 'places refused [' + v + ']')); ['0', '31', 'x', ''].forEach((v) => eq(S('1.5', 'sigfig', v).ok, false, 'sf refused [' + v + ']')); eq(S('1.5', 'places', '0', { rule: 'nope' }).ok, false, 'unknown rule');
// bias: exact totals against the independent vectors
for (const [list, tg, amt, exactSum, rows] of VB) {
  const r = M.batch({ list: list, target: tg, amount: String(amt) }), tag = '[' + list.slice(0, 30) + ' ' + tg + ' ' + amt + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.exactSum, exactSum, 'exact sum ' + tag); eq(r.verifyOk, true, 'bias checks ' + tag);
  r.rows.forEach((x) => { const e = rows[x.id]; eq(x.total.replace(/^\+/, '') === '0' ? '0' : x.total, e[0] === '0' ? '0' : e[0], 'total error ' + x.id + ' ' + tag); eq(x.up, e[1], 'up count ' + x.id + ' ' + tag); eq(x.down, e[2], 'down count ' + x.id + ' ' + tag); eq(x.unchanged, e[3], 'unchanged count ' + x.id + ' ' + tag); eq(x.biased, e[0] !== '0', 'biased flag ' + x.id + ' ' + tag); });
}
const bb = M.batch({ list: '0.5 1.5 2.5 3.5 4.5 5.5 6.5 7.5', target: 'places', amount: '0' });
eq(bb.rows.find((x) => x.id === 'even').total, '0', 'half to even cancels'); eq(bb.rows.find((x) => x.id === 'away').total, '+4', 'half away drifts +4'); eq(bb.rows.find((x) => x.id === 'away').mean, '+0.5', 'mean error +0.5'); eq(bb.lowest.join('|'), 'Half to even (banker\u2019s rounding)|Half to odd', 'lowest bias'); eq(bb.ties, 8, 'ties counted');
eq(M.batch({ list: '1 2\n3;4  5', target: 'places', amount: '0' }).count, 5, 'list separators'); eq(M.batch({ list: '1 x', target: 'places', amount: '0' }).ok, false, 'bad item refused'); eq(M.batch({ list: '', target: 'places', amount: '0' }).empty, true, 'empty list hint'); eq(M.batch({ list: Array(501).fill('1').join(' '), target: 'places', amount: '0' }).ok, false, '501 numbers refused'); eq(M.batch({ list: Array(500).fill('1.5').join(' '), target: 'places', amount: '0' }).ok, true, '500 numbers accepted'); eq(M.batch({ list: '1.5', target: 'places', amount: 'q' }).ok, false, 'bad precision refused');
const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'round_methods_engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); ok(!/Math\.(round|floor|ceil)\(|toFixed|toPrecision|parseFloat/.test(src), 'engine does not use floating-point rounding');
// the built page
const hp = path.join(__dirname, '..', 'calculators', 'rounding-methods-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 160, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); ok(['ns-in', 'ns-target', 'ns-amt', 'ns-rule', 'ns-list', 'ns-out', 'ns-batch', 'ns-steps', 'ns-verify'].every((id) => html.indexOf('id="' + id + '"') >= 0), 'tool markup'); ok((html.match(/<option value=/g) || []).length === 11, 'nine rules and two targets');
  ok(!/undefined|NaN|\[object/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in the page text');
  ok(/aria-current="page">Mode 03 \u00b7 Rounding Methods/.test(html) && /href="\.\.\/rounding-calculator\/"/.test(html) && /href="\.\.\/round-to-significant-figures\/"/.test(html) && /href="\.\.\/engineering-rounding-calculator\/"[^>]*>Mode 05 \u00b7 Engineering Precision Analysis/.test(html), 'mode strip');
  ok(/Calculator\.net/.test(html) && /Half towards \+\u221e/.test(html) && /banker/.test(html), 'names on the page'); ok(/2\.68/.test(html) && /<td>\+4<\/td>/.test(html), 'values computed by the engine');
  for (const href of html.match(/href="\.\.\/[a-z0-9-]+\/"/g) || []) ok(fs.existsSync(path.join(__dirname, '..', 'calculators', href.slice(9, -2), 'index.html')), 'link target exists ' + href);
}
const m1 = path.join(__dirname, '..', 'calculators', 'rounding-calculator', 'index.html'); if (fs.existsSync(m1)) ok(/href="\.\.\/rounding-methods-calculator\/"[^>]*>Mode 03 \u00b7 Rounding Methods/.test(fs.readFileSync(m1, 'utf8')), 'Mode 01 page links to Mode 03');
console.log('rounding methods engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
