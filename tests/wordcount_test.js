/* Tests for tools/textstats_engine.js (Text Analysis Engine) and the Word Counter page (Text Tools 01).
   Independent vectors: tests/wordcount_vectors.json, written by tests/gen_wordcount_vectors.py (Python unicodedata, no engine code); the 'spaces' method and the sentence cases.
   Chinese, Japanese and Thai splitting depends on the ICU dictionary of the engine in use, so it is checked by invariants, not by fixed counts. */
const T = require('../tools/textstats_engine.js'), V = require('./wordcount_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 20) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (t, o) => T.analyse(t, Object.assign({ method: 'spaces' }, o || {}));
const j = (s) => JSON.stringify(s).slice(0, 60);

// independent vectors
for (const [t, e] of V.cases) {
  const r = S(t), m = j(t);
  eq(r.words, e.words, 'words ' + m); eq(r.characters, e.chars, 'characters ' + m); eq(r.charactersNoSpace, e.charsNoSpace, 'without spaces ' + m); eq(r.codePoints, e.codePoints, 'code points ' + m);
  eq(r.utf8Bytes, e.utf8, 'utf8 ' + m); eq(r.lines, e.lines, 'lines ' + m); eq(r.nonEmptyLines, e.nonEmpty, 'non-empty lines ' + m); eq(r.paragraphs, e.paragraphs, 'paragraphs ' + m);
  eq(r.avgWordLength, e.avgWord, 'average word length ' + m); eq(Math.round(r.readSeconds), e.readSec, 'reading seconds ' + m); eq(Math.round(r.speakSeconds), e.speakSec, 'speaking seconds ' + m);
  eq(T.analyse(t, { method: 'auto' }).words, e.words, 'auto equals spaces for text without Han, Kana or Thai ' + m);
}
for (const [t, k] of V.sentences) eq(S(t).sentences, k, 'sentences ' + j(t));
for (const [w, rate, sec] of V.times) { const r = S(Array(w).fill('x').join(' '), { readWpm: rate }); eq(Math.round(r.readSeconds), sec, w + ' words at ' + rate); }

// the Word Counter decision note: WC-001 to WC-015
const W = (t) => T.analyse(t);
eq(W('Hello World').words, 2, 'WC-001'); eq(W("don't stop").words, 2, 'WC-002'); eq(W('e-mail address').words, 2, 'WC-003'); eq(W('3.14 is a number').words, 4, 'WC-004'); eq(W('2026').words, 1, 'WC-005');
eq(W('& - !').words, 0, 'WC-006'); eq(W('Hello\nWorld').lines, 2, 'WC-007 lines'); eq(W('Hello\nWorld').words, 2, 'WC-007 words'); eq(W('Hello\n\nWorld').paragraphs, 2, 'WC-008'); eq(W('A B C').words, 3, 'WC-009');
eq(W('Hello World').characters, 11, 'WC-010'); eq(W('Hello World').charactersNoSpace, 10, 'WC-011'); eq(W('Hello. How are you?').sentences, 2, 'WC-012'); eq(W('Hello world').words, 2, 'WC-013');
const z = W(''); eq([z.words, z.characters, z.charactersNoSpace, z.lines, z.paragraphs, z.sentences, z.codePoints, z.utf8Bytes, z.nonEmptyLines].join(), '0,0,0,0,0,0,0,0,0', 'WC-015 empty text');
eq(z.readTime, '0 sec', 'empty reading time'); eq(z.avgWordLength + ',' + z.avgSentenceLength, '0,0', 'empty averages');
eq(W('Hello world. Hello').wordList.filter((w) => /^hello/i.test(w)).length, 2, 'WC-014 word list holds Hello twice');

// line endings and trailing line breaks
eq(W('a\r\nb\r\nc').lines, 3, 'CRLF lines'); eq(W('a\nb\nc').lines, 3, 'LF lines'); eq(W('a\rb').lines, 2, 'CR lines');
for (const k of ['words', 'characters', 'charactersNoSpace', 'lines', 'paragraphs', 'utf8Bytes', 'codePoints']) eq(W('one two\r\n\r\nthree\r\nfour')[k], W('one two\n\nthree\nfour')[k], 'CRLF equals LF for ' + k);
eq(W('a\nb\n').lines, 2, 'one trailing line break'); eq(W('a\nb\n\n').lines, 3, 'two trailing line breaks'); eq(W('\n').lines, 1, 'a single line break is one empty line'); eq(W('\n').nonEmptyLines, 0, 'and no non-empty line');
eq(W('a\n \nb').paragraphs, 2, 'a whitespace-only line separates paragraphs'); eq(W('a\nb\nc').paragraphs, 1, 'lines inside one paragraph'); eq(W('\n\n\na').paragraphs, 1, 'leading blank lines'); eq(W('   ').paragraphs, 0, 'whitespace only');

// characters, code points, bytes
const fam = '\u{1F468}\u200d\u{1F469}\u200d\u{1F467}'; let r = W(fam);
eq(r.characters, 1, 'family emoji is one character'); eq(r.codePoints, 5, 'family emoji is five code points'); eq(r.utf8Bytes, 18, 'family emoji is 18 UTF-8 bytes'); eq(r.words, 0, 'emoji alone is not a word');
r = W('e\u0301'); eq(r.characters + ',' + r.codePoints + ',' + r.utf8Bytes, '1,2,3', 'combining accent'); r = W('\u00e9'); eq(r.characters + ',' + r.codePoints + ',' + r.utf8Bytes, '1,1,2', 'precomposed accent');
r = W('\u{1F600}'); eq(r.characters + ',' + r.codePoints + ',' + r.utf8Bytes, '1,1,4', 'emoji'); r = W('\u20ac'); eq(r.utf8Bytes, 3, 'euro bytes'); eq(W('caf\u00e9').words, 1, 'accented Latin word'); eq(W('\u00a0').charactersNoSpace, 0, 'no-break space is whitespace');
eq(W('\u0928\u092e\u0938\u094d\u0924\u0947 \u0926\u0941\u0928\u093f\u092f\u093e').words, 2, 'Hindi with combining marks, two space-separated words'); ok(W('\u0928\u092e\u0938\u094d\u0924\u0947').characters < W('\u0928\u092e\u0938\u094d\u0924\u0947').codePoints, 'Hindi characters are fewer than code points');

// words: apostrophes, hyphens, numbers, URLs, e-mail addresses, abbreviations
eq(W('https://elecmetric.com/pages/x?a=1').words, 1, 'URL is one word'); eq(W('name@example.com wrote').words, 2, 'e-mail address is one word'); eq(W('1,000.50 kW').words, 2, 'number with separators');
eq(W('rock-and-roll').words, 1, 'hyphenated'); eq(T.analyse('rock-and-roll', { method: 'unicode' }).words, 3, 'unicode method splits at hyphens'); eq(T.analyse("don't", { method: 'unicode' }).words, 1, 'unicode keeps an apostrophe inside a word');
eq(W('a  b\t\tc\u00a0d\u2003e').words, 5, 'mixed whitespace'); eq(W('word.').words, 1, 'trailing punctuation'); eq(W('...').words, 0, 'punctuation only'); eq(W('  leading and trailing  ').words, 3, 'edge whitespace');

// sentences
eq(W('Dr. Sharma works in engineering. He prepares technical reports.').sentences, 2, 'abbreviation Dr.'); eq(W('Pi is 3.14 and e is 2.72. Both are constants.').sentences, 2, 'decimal numbers do not end a sentence');
eq(W('Meet Prof. Rao at 5. Bring the report.').sentences, 2, 'Prof.'); eq(W('J. K. Rowling wrote it. Yes.').sentences, 2, 'initials'); eq(W('Use e.g. a motor. Or a pump.').sentences, 2, 'e.g.'); eq(W('What? Really! Yes.').sentences, 3, 'mixed terminators');
eq(W('No full stop at the end').sentences, 1, 'one sentence without a full stop'); eq(W('...?!').sentences, 0, 'punctuation is not a sentence'); eq(W('First line\nSecond line').sentences, 2, 'a line break ends a sentence');
eq(W('\u0928\u092e\u0938\u094d\u0924\u0947\u0964 \u092f\u0939 \u090f\u0915 \u0935\u093e\u0915\u094d\u092f \u0939\u0948\u0964').sentences, 2, 'Hindi danda ends a sentence');
eq(W('Hello. How are you?').avgSentenceLength, 2, 'average sentence length');

// multilingual: Chinese, Japanese, Thai (invariants, not fixed counts)
if (T.hasSegmenter()) {
  const zh = '\u4f60\u597d\u4e16\u754c\uff0c\u6211\u7231\u4f60\u3002', ja = '\u79c1\u306f\u5b66\u751f\u3067\u3059\u3002\u4eca\u65e5\u306f\u5929\u6c17\u304c\u3044\u3044\u3067\u3059\u3002', th = '\u0e2a\u0e27\u0e31\u0e2a\u0e14\u0e35\u0e04\u0e23\u0e31\u0e1a \u0e1c\u0e21\u0e0a\u0e37\u0e48\u0e2d\u0e2a\u0e21\u0e0a\u0e32\u0e22';
  for (const [t, nm] of [[zh, 'Chinese'], [ja, 'Japanese'], [th, 'Thai']]) {
    const a = T.analyse(t, { method: 'auto' }), s = T.analyse(t, { method: 'spaces' }), u = T.analyse(t, { method: 'unicode' });
    ok(a.words >= s.words && a.words >= 1, nm + ': auto counts at least the space-separated blocks'); ok(a.words <= a.characters, nm + ': never more words than characters'); ok(a.notes.some((x) => /Chinese, Japanese or Thai/.test(x)), nm + ': note about reading speed');
    ok(Math.abs(u.words - a.words) <= 1 || nm === 'Thai', nm + ': auto and unicode agree closely when no spaces or hyphens'); ok(a.wordList.join('') !== '' && a.wordList.every((w) => /[\p{L}\p{N}]/u.test(w)), nm + ': every counted word holds a letter');
  }
  eq(T.analyse(zh, { method: 'spaces' }).words, 1, 'Chinese without spaces is one block under the spaces method'); ok(T.analyse(zh, { method: 'auto' }).words > 1, 'Chinese is split by the auto method');
  eq(T.analyse('hello ' + zh + ' world', { method: 'auto' }).wordList[0], 'hello', 'Latin words are kept whole beside Chinese'); eq(T.analyse('e-mail ' + zh).wordList[0], 'e-mail', 'auto keeps e-mail whole');
  ok(T.analyse(ja, { method: 'auto', locale: 'ja' }).sentences === 2, 'Japanese sentences end at the ideographic full stop'); ok(T.analyse(zh, { locale: 'zh' }).sentences === 1, 'Chinese sentence');
}
ok(W('A\u3000B').words === 2, 'ideographic space separates words');

// time, settings and limits
eq(T.fmtTime(0), '0 sec', 'time 0'); eq(T.fmtTime(4.79), '5 sec', 'time 4.79'); eq(T.fmtTime(59.4), '59 sec', 'time 59.4'); eq(T.fmtTime(59.5), '1 min', 'time 59.5 rounds to 1 min'); eq(T.fmtTime(90), '1 min 30 sec', 'time 90'); eq(T.fmtTime(3600), '1 hr 0 min', 'time 3600'); eq(T.fmtTime(7384), '2 hr 3 min', 'time 7384');
const w19 = Array(19).fill('word').join(' '); eq(W(w19).readTime, '5 sec', '19 words at the default speed'); eq(W(w19).readWpm + ',' + W(w19).speakWpm, '238,150', 'default speeds'); eq(T.analyse(w19, { readWpm: 19 }).readTime, '1 min', '19 words at 19 per minute');
eq(T.analyse(w19, { readWpm: 0 }).readWpm, 238, 'a zero speed falls back'); eq(T.analyse(w19, { readWpm: 'abc' }).readWpm, 238, 'a non-number speed falls back'); eq(T.analyse(w19, { speakWpm: 99999 }).speakWpm, 150, 'a huge speed falls back'); eq(T.analyse(w19, { method: 'nonsense' }).method, 'auto', 'unknown method falls back');
eq(T.analyse(null).words, 0, 'null text'); eq(T.analyse(undefined).words, 0, 'undefined text'); eq(T.analyse(12345).words, 1, 'a number is read as text'); eq(T.analyse('x'.repeat(T.MAX_CHARS + 1)).ok, false, 'over the size limit is refused'); eq(T.analyse('x'.repeat(T.MAX_CHARS)).ok, true, 'exactly the size limit is allowed');
let t0 = Date.now(); const big = T.analyse(('The quick brown fox jumps over the lazy dog. ').repeat(20000)); ok(big.ok && big.words === 180000 && Date.now() - t0 < 4000, 'a 900,000-character text finishes in time (' + (Date.now() - t0) + ' ms)'); eq(big.sentences, 20000, 'sentences in the large text');
eq(W('a\nb').avgWordLength, 1, 'average word length'); eq(W('hello world').avgWordLength, 5, 'average of two five-letter words'); eq(W('ab abc').avgWordLength, 2.5, 'average 2.5'); eq(W("don't").avgWordLength, 4, 'punctuation is not counted in word length');

// the built page
const hp = path.join(__dirname, '..', 'calculators', 'word-counter', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1');
  ['ns-text', 'ns-out', 'ns-details', 'ns-rules', 'ns-method', 'ns-locale', 'ns-rr', 'ns-sr', 'ns-err'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ['sample', 'copytext', 'copyres', 'clear', 'reset'].forEach((a) => ok(html.indexOf('data-act="' + a + '"') >= 0, 'button ' + a));
  ok(!/NaN|\[object/.test(txt) && !/undefined/.test(txt), 'no undefined or NaN in the page text');
  ok(/<nav class="fmodes" aria-label="Text Tools"/.test(html) && /aria-current="page">Tool 01 · Word Counter/.test(html), 'tool strip with Tool 01 current');
  ok(/href="\.\.\/character-counter\/">Tool 02 · Character Counter/.test(html) && /Tool 03 · Keyword Density \(coming\)/.test(html) && /Tool 08 · SEO Content Analysis \(coming\)/.test(html) && !/href="\.\.\/keyword-density-checker\/"/.test(html), 'Tool 02 is a link, Tools 03 to 08 stay plain text');
  ['ascii-converter', 'unicode-converter', 'number-system-converter', 'hex-calculator', 'big-number-calculator', 'random-number-generator', 'descriptive-statistics-calculator'].forEach((s) => ok(html.indexOf('href="../' + s + '/"') >= 0, 'related link ' + s));
  for (let i = 1; i <= 15; i++) ok(txt.indexOf('WC-' + String(i).padStart(3, '0')) >= 0, 'verification register row WC-' + String(i).padStart(3, '0'));
  ok(!/External independent review/.test(txt) && !/Verified by|Approved by/.test(txt), 'the page does not imply an external independent-review requirement or claim approval');
  ok(/window\.TXTS|root\.TXTS/.test(html) && /id="ns-text"/.test(html) && require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'engine inlined and nothing is stored');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts in the page');
  ok(txt.indexOf('Dr. Sharma works in engineering. He prepares technical reports.') >= 0, 'sentence example on the page');
}
console.log('word counter engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
