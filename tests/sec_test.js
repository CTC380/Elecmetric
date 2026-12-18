// node tests/sec_test.js -- statistical and exact checks of the secure generation engine
const S = require('../tools/sec_engine.js'), fs = require('fs'), path = require('path');
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL', m); } }
function eq(a, b, m) { ok(String(a) === String(b), m + ' got ' + a + ' want ' + b); }
// 1. randBelow uniformity (chi-square), including non-power-of-two sizes where modulo bias would show
function chi(n, N) { const c = new Array(n).fill(0); for (let i = 0; i < N; i++) c[S.randBelow(n)]++; const e = N / n; let x = 0; c.forEach(v => x += (v - e) * (v - e) / e); return { x, df: n - 1 }; }
for (const n of [2, 3, 10, 26, 62, 94, 100, 256, 1000]) { const r = chi(n, 300000); const z = (r.x - r.df) / Math.sqrt(2 * r.df); ok(Math.abs(z) < 5, 'chi-square n=' + n + ' z=' + z.toFixed(2)); }
// 2. rejection sampling really rejects: a mock source returns values in the biased tail first
{ const real = globalThis.crypto; const seq = [4294967295, 4294967290, 4294967254, 7, 100, 94 * 5 + 3];
  Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues(a) { for (let i = 0; i < a.length; i++) a[i] = seq[i % seq.length]; return a; } }, configurable: true });
  delete require.cache[require.resolve('../tools/sec_engine.js')]; const S3 = require('../tools/sec_engine.js');
  // for n=94, limit = 4294967296 - 42 = 4294967254, so the first three values must be thrown away
  eq(S3.randBelow(94), 7, 'tail values rejected, first accepted is 7'); eq(S3.randBelow(94), 100 % 94, 'next value'); eq(S3.randBelow(94), 3, 'next value mod');
  Object.defineProperty(globalThis, 'crypto', { value: real, configurable: true }); delete require.cache[require.resolve('../tools/sec_engine.js')]; }
// 3. no fallback when crypto is missing
{ const real = globalThis.crypto; Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
  const S2 = (() => { delete require.cache[require.resolve('../tools/sec_engine.js')]; return require('../tools/sec_engine.js'); })();
  let threw = false; try { S2.randBelow(10); } catch (e) { threw = /no cryptographically secure/.test(e.message); } ok(threw, 'throws without CSPRNG');
  Object.defineProperty(globalThis, 'crypto', { value: real, configurable: true }); }
// 4. exact counts vs brute-force enumeration on tiny pools
function brute(classes, L, noRep, req) { const pool = classes.flat(); let cnt = 0; const cur = [];
  (function rec(d) { if (d === L) { if (!req || classes.every(c => c.some(x => cur.includes(x)))) cnt++; return; }
    for (const ch of pool) { if (noRep && cur.includes(ch)) continue; cur.push(ch); rec(d + 1); cur.pop(); } })(0); return cnt; }
const cls = [['a', 'b', 'c'], ['1', '2'], ['#']];
for (let L = 1; L <= 5; L++) for (const nr of [false, true]) for (const rq of [false, true]) {
  eq(S.countStrings(cls.map(c => c.length), L, nr, rq), brute(cls, L, nr, rq), 'countStrings L=' + L + ' nr=' + nr + ' rq=' + rq); }
// 5. generated passwords satisfy constraints
const pi = S.buildPool({ lower: 1, upper: 1, digits: 1, symbols: 1, symbolSet: 'all', noAmbig: 1, noBrackets: 1, exclude: 'xyz' });
for (const ch of 'Il1|O0o()[]{}<>xyz') ok(!pi.pool.includes(ch), 'excluded ' + ch);
for (let i = 0; i < 3000; i++) { const L = 4 + (i % 40), r = S.genPassword(pi, L, { requireEach: true, noRepeat: i % 2 === 0 });
  ok(r.text.length === L, 'len'); ok(pi.classes.every(c => c.chars.some(x => r.text.includes(x))), 'each class');
  if (i % 2 === 0) ok(new Set(r.text).size === L, 'no repeat'); ok([...r.text].every(c => pi.pool.includes(c)), 'in pool'); }
// 6. doc entropy table
const T = [[8, 26, 37.60], [12, 62, 71.45], [16, 62, 95.27], [20, 94, 131.09], [24, 94, 157.31], [32, 94, 209.75]];
T.forEach(([L, N, b]) => eq(S.fmtBits(S.log2Big(S.ipow(N, L))), b.toFixed(2), 'entropy ' + L + 'x' + N));
eq(S.fmtBits(S.log2Big(S.ipow(10, 6))), '19.93', '6-digit PIN'); eq(S.fmtBits(S.passphraseBits(7776, 6, {})), '77.55', '6 EFF words');
eq(S.EFF_WORDS.length, 7776, 'EFF size'); eq(new Set(S.EFF_WORDS).size, 7776, 'EFF unique'); eq(S.EFF_WORDS[0], 'abacus', 'EFF first'); eq(S.EFF_WORDS[7775], 'zoom', 'EFF last');
// 7. PIN counts vs brute force
for (let L = 1; L <= 5; L++) for (const nl of [false, true]) for (const aw of [false, true]) {
  let c = 0; for (let v = 0; v < 10 ** L; v++) { const s = String(v).padStart(L, '0'); if (nl && s[0] === '0') continue; if (aw && S.pinWeak(s)) continue; c++; }
  eq(S.pinCount(L, nl, aw), c, 'pinCount L=' + L + ' nl=' + nl + ' aw=' + aw); }
for (let i = 0; i < 2000; i++) { const p = S.genPin(4 + i % 6, true, true); ok(p[0] !== '0' && !S.pinWeak(p), 'pin ok ' + p); }
// 8. passphrases
for (let i = 0; i < 500; i++) { const p = S.genPassphrase(S.EFF_WORDS, 5, { sep: ' ', caps: 'first', digits: 2 }); ok(/^([A-Z][a-z-]+ ){5}\d\d$/.test(p) || /^([A-Z][a-z-]+ ){4}[A-Z][a-z-]+ \d\d$/.test(p), 'passphrase shape ' + p); }
// word-pick uniformity over a 7776 list
{ const c = new Map(); const N = 777600; for (let i = 0; i < N; i++) { const w = S.pick(S.EFF_WORDS); c.set(w, (c.get(w) || 0) + 1); } let x = 0; const e = N / 7776; c.forEach(v => x += (v - e) ** 2 / e); const z = (x - 7775) / Math.sqrt(2 * 7775); ok(Math.abs(z) < 5 && c.size > 7700, 'EFF pick chi-square z=' + z.toFixed(2)); }
// 9. uuid and alphabets
for (let i = 0; i < 500; i++) ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(S.uuid4()), 'uuid4');
for (const k in S.ALPHABETS) { const a = S.cps(S.ALPHABETS[k].chars); ok(new Set(a).size === a.length, 'alphabet unique ' + k); }
eq(S.group('ABCDEFGHIJ', 4, '-'), 'ABCD-EFGH-IJ', 'group');
// 10. analyser
for (const w of ['password', 'Password123!', 'qwerty', '123456', 'aaaaaaaaaaaa', 'abcdef123']) ok(['Very weak', 'Weak'].includes(S.analyze(w).band), 'weak: ' + w + ' ' + S.analyze(w).band);
ok(S.analyze('Tr0ub4dor&3').band !== 'Strong' && S.analyze('Tr0ub4dor&3').band !== 'Very strong', 'short password capped');
const rp = S.genPassword(S.buildPool({ lower: 1, upper: 1, digits: 1, symbols: 1, symbolSet: 'all' }), 20, {}).text; ok(S.analyze(rp).band === 'Very strong', 'random 20 is very strong');
// 12. word-list registry (language selection): EFF registered, bad lists rejected, good list usable
ok(S.WORDLISTS.length >= 1 && S.WORDLISTS[0].id === 'eff' && S.WORDLISTS[0].lang === 'en' && S.WORDLISTS[0].words.length === 7776, 'registry has EFF English');
eq(S.getWordlist('nope').id, 'eff', 'unknown id falls back to EFF');
for (const bad of [{ id: 'X', label: 'x', lang: 'xx', credit: 'c', words: [] }, { id: 'xx-short', label: 'x', lang: 'xx', credit: 'c', words: ['a', 'b'] }, { id: 'eff', label: 'x', lang: 'xx', credit: 'c', words: S.EFF_WORDS }, { id: 'xx-nocredit', label: 'x', lang: 'xx', words: S.EFF_WORDS }]) { let threw = false; try { S.registerWordlist(bad); } catch (e) { threw = true; } ok(threw, 'registry rejects ' + bad.id); }
{ const dup = Array.from({ length: 2048 }, (_, i) => 'w' + (i % 2047)); let threw = false; try { S.registerWordlist({ id: 'xx-dup', label: 'x', lang: 'xx', credit: 'c', words: dup }); } catch (e) { threw = /duplicates/.test(e.message); } ok(threw, 'registry rejects duplicates'); }
{ const good = Array.from({ length: 2048 }, (_, i) => 'palabra' + i.toString(36)); const e = S.registerWordlist({ id: 'xx-test', label: 'Test', lang: 'xx', credit: 'test', words: good }); eq(e.words.length, 2048, 'registered size'); eq(S.fmtBits(S.passphraseBits(2048, 6, {})), '66.00', '6 words of 2048 = 66 bits'); ok(S.genPassphrase(S.getWordlist('xx-test').words, 4, { sep: '-' }).split('-').length === 4, 'passphrase from registered list'); }
// 11. source hygiene: nothing in the engine or the built pages may use weak randomness or touch the network
for (const f of [path.join(__dirname, '../tools/sec_engine.js'), ...['password-generator','passphrase-generator','pin-generator','password-strength-checker','password-entropy-calculator','recovery-code-generator','password-policy-checker','random-string-generator'].map(d => path.join(__dirname, '../calculators', d, 'index.html'))]) {
  const t = fs.readFileSync(f, 'utf8'); const scripts = f.endsWith('.html') ? (t.match(/<script[^>]*>[\s\S]*?<\/script>/g) || []).join('\n') : t; const code = scripts.replace(/\/\*[\s\S]*?\*\//g, '');
  ok(!/Math\.random/.test(code), 'no Math.random in ' + path.basename(path.dirname(f)));
  if (f.endsWith('.html')) { ok(!/XMLHttpRequest|sendBeacon|WebSocket|fetch\s*\(|googletagmanager|gtag\(|dataLayer/.test(code), 'no network/analytics in ' + path.basename(path.dirname(f))); ok(/connect-src 'none'/.test(t), 'CSP connect none ' + path.basename(path.dirname(f))); }
}
console.log('security engine: ' + pass + ' checks passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
