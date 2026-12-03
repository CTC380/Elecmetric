/* Tests for TXTS.charStats (Character Counter, Text Tools 02) against tests/charcount_vectors.json (independent: gen_charcount_vectors.py) and fixed cases, plus the built page. */
const T = require('../tools/textstats_engine.js'), V = require('./charcount_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const j = (s) => JSON.stringify(s).slice(0, 50);
for (const [t, o, e] of V.cases) {
  const r = T.charStats(t, { limit: o.limit === null ? undefined : o.limit, unit: o.unit, top: o.top, ignoreCase: o.ic }), m = j(t);
  eq(r.characters, e.characters, 'characters ' + m); eq(r.charactersNoSpace, e.noSpace, 'no space ' + m); eq(r.charactersNoLineBreaks, e.noLB, 'no line breaks ' + m); eq(r.codePoints, e.codePoints, 'code points ' + m);
  eq(r.utf16Units, e.utf16, 'utf16 units ' + m); eq(r.utf16Bytes, e.utf16 * 2, 'utf16 bytes ' + m); eq(r.utf8Bytes, e.utf8, 'utf8 ' + m); eq(r.unique, e.unique, 'unique ' + m);
  for (const k of Object.keys(e.kinds)) eq(r.kinds[k], e.kinds[k], 'kind ' + k + ' ' + m);
  eq(JSON.stringify(r.frequency.map((x) => [x.ch, x.n, x.pct])), JSON.stringify(e.freq), 'frequency ' + m);
  if (e.limit) eq([r.limit.used, r.limit.remaining, r.limit.over].join(), e.limit.join(), 'limit ' + m); else ok(!r.limit, 'no limit ' + m);
}
const C = (t, o) => T.charStats(t, o);
eq(C('Hello World').characters, 11, 'Hello World'); eq(C('Hello World').charactersNoSpace, 10, 'without spaces'); eq(C('').characters, 0, 'empty'); eq(C('').unique, 0, 'empty unique'); eq(C('').frequency.length, 0, 'empty frequency');
eq(C('a\r\nb').characters, 3, 'CRLF is one character'); eq(C('a\r\nb').utf8Bytes, 3, 'CRLF is one byte'); eq(C('a\r\nb').kinds.lineBreaks, 1, 'one line break');
const fam = '\u{1F468}\u200d\u{1F469}\u200d\u{1F467}'; eq([C(fam).characters, C(fam).codePoints, C(fam).utf16Units, C(fam).utf8Bytes].join(), '1,5,8,18', 'family emoji');
eq([C('\u{1F600}').characters, C('\u{1F600}').utf16Units, C('\u{1F600}').utf8Bytes, C('\u{1F600}').kinds.symbols].join(), '1,2,4,1', 'emoji is one symbol, two units');
eq(C('\u00e9').utf8Bytes + ',' + C('e\u0301').utf8Bytes + ',' + C('e\u0301').characters, '2,3,1', 'accents');
eq(C('Ab', { ignoreCase: true }).frequency[0].ch, 'a', 'ignore case merges'); eq(C('aAa').frequency[0].n, 2, 'case-sensitive frequency'); eq(C('aAa', { ignoreCase: true }).frequency[0].n, 3, 'ignore case count');
eq(C('a b', { top: 1 }).frequency.length, 1, 'top 1'); eq(C('abcdef', { top: 99 }).frequency.length, 6, 'top above 50 still capped by distinct characters'); eq(C('x', { top: 0 }).frequency.length, 1, 'top 0 falls back'); eq(C(' ').frequency[0].name, 'space', 'space named'); eq(C('\t').frequency[0].name, 'tab', 'tab named');
eq(C('abc', { limit: 3 }).limit.over, false, 'at the limit is not over'); eq(C('abcd', { limit: 3 }).limit.remaining, -1, 'over by one'); eq(C('\u00e9', { limit: 1, unit: 'bytes' }).limit.over, true, 'byte limit'); eq(C('abc', { limit: '' }).limit, undefined, 'blank limit'); eq(C('abc', { limit: -1 }).limit, undefined, 'negative limit ignored'); eq(C('abc', { limit: 'x' }).limit, undefined, 'non-numeric limit ignored');
eq(C('x'.repeat(T.MAX_CHARS + 1)).ok, false, 'size limit'); eq(C(null).characters, 0, 'null');
let t0 = Date.now(); const big = C('The quick brown fox, 123! '.repeat(30000)); ok(big.ok && Date.now() - t0 < 4000, 'large text in time (' + (Date.now() - t0) + ' ms)'); eq(big.kinds.digits, 90000, 'digits in large text');
const hp = path.join(__dirname, '..', 'calculators', 'character-counter', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); eq((html.match(/<h1>/g) || []).length, 1, 'one h1');
  ['ns-text', 'ns-out', 'ns-details', 'ns-freq', 'ns-limit', 'ns-unit', 'ns-top', 'ns-case', 'ns-limitout', 'ns-err'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object/.test(txt) && !/undefined/.test(txt), 'no undefined or NaN'); ok(/aria-current="page">Tool 02 · Character Counter/.test(html) && /href="\.\.\/word-counter\/"/.test(html) && /Tool 03 · Keyword Density \(coming\)/.test(html), 'tool strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && /window\.TXTS|root\.TXTS/.test(html), 'nothing stored, engine inlined');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('character counter engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
