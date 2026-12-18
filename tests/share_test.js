#!/usr/bin/env node
/* Share result test (share.js). Usage: node tests/share_test.js
   Part 1: the pure link logic (EmShareCore). Part 2: every built page loads share.js from the same place as nav.js, once, and the deploy lists carry the file. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), nav = require('../tools/build_nav.js'), C = require('../share.js');
let fails = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fails++; console.log('  FAIL ' + m); } };
const rel = (f) => path.relative(root, f).split(path.sep).join('/');
const B = 'https://elecmetric.com/calculators/ohms-law/';

/* ---- link logic ---- */
let l = C.buildLink(B, [{ key: 'V', value: '400', def: '230' }, { key: 'V_u', value: 'V', def: 'V' }, { key: 'R_u', value: '\u03A9', def: '\u03A9' }]);
ok(l.mode === 'all' && l.url === B + '?V=400&V_u=V&R_u=%CE%A9', 'link carries every value, units encoded: ' + l.url);
ok(C.buildLink(B, []).url === B, 'no fields: the bare page address');
l = C.buildLink(B, [{ key: 'a', value: '', def: '' }, { key: 'b', value: '', def: '5' }]);
ok(l.url === B + '?b=', 'a field emptied by the reader is sent empty, an untouched empty one is not: ' + l.url);
ok(C.buildLink(B, [{ key: 'x', value: 'a&b=c#d', def: '' }]).url === B + '?x=a%26b%3Dc%23d', 'reserved characters are encoded');
const many = []; for (let i = 0; i < 260; i++) many.push({ key: 'field' + i, value: i === 7 ? '999' : '1', def: '1' });
l = C.buildLink(B, many);
ok(l.mode === 'changed' && l.url === B + '?field7=999', 'too long: only the changed values are sent: ' + l.mode);
const wild = []; for (let i = 0; i < 400; i++) wild.push({ key: 'field' + i, value: 'x' + i, def: 'y' });
l = C.buildLink(B, wild);
ok(l.mode === 'plain' && l.url === B, 'still too long: the plain page address, never a broken link');
ok(C.buildLink(B, [{ key: 'v', value: 'z'.repeat(C.MAX_VALUE + 1), def: '' }]).url === B, 'a value over the length limit is left out');
ok(C.buildLink(B, [{ key: 'a', value: '1', def: '' }]).url.length <= C.MAX_URL, 'links stay under the limit');
ok(JSON.stringify(C.uniqueKeys(['a', 'b', 'a', 'a', 'b'])) === '["a","b","a~2","a~3","b~2"]', 'repeated keys get a suffix');

/* ---- reading a link back ---- */
const fields = [{ key: 'V' }, { key: 'V_u' }, { key: 'R' }];
let r = C.readParams('?V=400&V_u=kV&junk=1&R=%CE%A9+x&V=999', fields);
ok(r.length === 3 && r[0][1] === '400' && r[1][1] === 'kV' && r[2][1] === '\u03A9 x', 'known keys are read, unknown ignored, first value wins, + is a space');
ok(C.readParams('?V=%E0%A4%A', fields).length === 0, 'a malformed escape is dropped, not thrown');
ok(C.readParams('', fields).length === 0 && C.readParams('?', fields).length === 0, 'no parameters: nothing to apply');
ok(C.readParams('?V=' + 'z'.repeat(C.MAX_VALUE + 1), fields).length === 0, 'an over-long value is not applied');
ok(C.readParams('?__proto__=1&constructor=2', [{ key: 'toString' }]).length === 0, 'object-prototype names are not treated as keys');

/* ---- the files ---- */
const src = fs.readFileSync(path.join(root, 'share.js'), 'utf8');
ok(!/\b(fetch|XMLHttpRequest|localStorage|sessionStorage|document\.cookie|eval)\b/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'share.js makes no network request, stores nothing and uses no eval');
const pages = nav.pages().filter((f) => { const s = fs.readFileSync(f, 'utf8'); return /<script defer src="[^"]*nav\.js" data-em>/.test(s); });
ok(pages.length > 900, 'found the pages that load nav.js (' + pages.length + ')');
const bad = [];
pages.forEach((f) => {
  const s = fs.readFileSync(f, 'utf8'), nv = s.match(/<script defer src="([^"]*)nav\.js" data-em>/)[1]; /* same prefix as nav.js: relative depth, or "/" on 404.html */
  const m = s.match(/<script defer src="([^"]*share\.js)" data-em><\/script>/g) || [];
  if (m.length !== 1 || m[0].indexOf('"' + nv + 'share.js"') < 0) bad.push(rel(f));
});
ok(!bad.length, 'every page loads share.js once, from the same place as nav.js: ' + bad.slice(0, 3));
ok(/nav\.js (i18n\.js i18n\/? )?share\.js nav-data\.js/.test(fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8')), 'the deploy workflow copies share.js into the site');
ok(/nav\.js (i18n\.js i18n\/? )?share\.js nav-data\.js/.test(fs.readFileSync(path.join(root, 'DEPLOY.md'), 'utf8')), 'DEPLOY.md lists share.js');

console.log('share: ' + (total - fails) + '/' + total + ' checks pass');
process.exit(fails ? 1 : 0);
