#!/usr/bin/env node
/* Browse by division: data, component logic and home-page wiring. Usage: node tests/division_test.js
 * Guards three things: (1) the generated data matches the registers, so a tool added to the registry cannot be missing from the browser;
 * (2) every live calculator page can be reached by browsing; (3) the component and the home page stay wired together. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
let fails = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fails++; console.log('  FAIL', m); } };
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const gen = require('../tools/build_division_data.js');
const built = gen.build();
ok(built.problems.length === 0, 'generator reports no problems: ' + built.problems.slice(0, 3).join('; '));

/* 1. generated files are current */
Object.keys(built.files).forEach((f) => ok(fs.existsSync(path.join(root, f)) && read(f) === built.files[f], f + ' is out of date: run node tools/build_division_data.js'));
const dd = path.join(root, 'division-data');
fs.readdirSync(dd).forEach((f) => ok(!!built.files['division-data/' + f], 'stale file division-data/' + f));

/* 2. the taxonomy is complete and consistent */
const sb = { window: {} }; vm.createContext(sb); vm.runInContext(read('division-data.js'), sb);
const D = sb.window.EM_DIV;
const reg = require('../tools/master_register.json'), sp = require('../tools/site_pages.json');
ok(D.cats.length === reg.categories.length, 'every register division is in the browser (' + D.cats.length + ')');
ok(D.cats.every((c) => c.desc && c.desc.length > 20), 'every division has a description in tools/division_meta.json');
ok(new Set(D.cats.map((c) => c.id)).size === D.cats.length, 'division ids are unique');
ok(D.cats.every((c) => c.subs.every((s) => s[0].indexOf(c.id + '-') === 0)), 'subcategory ids sit under their division');
ok(D.types.length === reg.toolTypes.length && D.types.every((t) => t[3]), 'every tool type has a short label');
ok(D.total === reg.tools.length + sp.pages.length, 'total equals engine tools plus standalone pages (' + D.total + ')');

/* 3. every tool: counted once, link resolves, indexes valid */
let seen = new Set(), sumCounts = 0, linkProblems = [];
D.cats.forEach((c) => {
  const s2 = { window: {} }; vm.createContext(s2); vm.runInContext(read('division-data/' + c.id.toLowerCase() + '.js'), s2);
  const list = s2.window.EM_DIV_T[c.id];
  ok(Array.isArray(list), c.id + ' shard loads');
  ok(list.length === c.n.reduce((a, b) => a + b, 0), c.id + ' shard length equals its count (' + list.length + ')');
  ok(c.subs.reduce((a, s) => a + s[2].reduce((x, y) => x + y, 0), 0) === list.length, c.id + ' subcategory counts add up to the division count');
  list.forEach((t) => {
    sumCounts++;
    if (seen.has(t[1])) linkProblems.push('duplicate ' + t[1]); seen.add(t[1]);
    if (!(t[2] >= 0 && t[2] < c.subs.length)) linkProblems.push(t[1] + ' bad subcategory index');
    if (!(t[3] >= 0 && t[3] < D.types.length)) linkProblems.push(t[1] + ' bad type index');
    if (/^\//.test(t[1])) linkProblems.push(t[1] + ' starts with a slash (links must be relative)');
    if (!fs.existsSync(path.join(root, t[1])) && !fs.existsSync(path.join(root, t[1], 'index.html'))) linkProblems.push(t[1] + ' does not exist');
  });
});
ok(sumCounts === D.total, 'shards add up to the total');
ok(linkProblems.length === 0, 'every tool link resolves: ' + linkProblems.slice(0, 4).join('; '));

/* 4. every live calculator page can be found by browsing */
const missing = gen.uncovered(built.tools);
ok(missing.length === 0, 'live calculator pages missing from every division (add them to site_pages.json): ' + missing.join(', '));

/* 5. size budget: the first load (taxonomy) must stay small even when the library grows */
ok(fs.statSync(path.join(root, 'division-data.js')).size < 60000, 'division-data.js stays under 60 KB');
D.cats.forEach((c) => ok(fs.statSync(path.join(root, 'division-data/' + c.id.toLowerCase() + '.js')).size < 120000, c.id + ' shard stays under 120 KB; split the division if it grows past this'));

/* 6. component logic */
const L = require('../division.js');
ok(L.score('Cable Size for Voltage Drop', 'wire gauge', '', L.tokens('cable size')) > 0, 'search matches words in the name');
ok(L.score('Cable Size for Voltage Drop', '', '', L.tokens('cable motor')) === 0, 'search needs every word to match');
ok(L.score('Voltage Drop', '', '', L.tokens('voltage')) > L.score('Cable Voltage Drop', '', '', L.tokens('voltage')), 'a match at the start of the name ranks first');
ok(L.score('Ohm\u2019s Law', '', '', L.tokens('ohm')) > 0 && L.score('Half-Life', '', '', L.tokens('half life')) > 0, 'punctuation does not block a match');
ok(L.score('Conduit Fill', 'cable tray', 'cable conductor', L.tokens('cable')) > 0, 'keywords and division names are searched too');
ok(L.score('Anything', '', '', []) > 0, 'an empty query matches everything');
ok(L.sum([1, 2, 3], -1) === 6 && L.sum([1, 2, 3], 1) === 2, 'type filter picks one count');

/* 7. the home page uses the component and no longer carries the old division code */
const idx = read('index.html');
ok(!/id="dvb-mount"/.test(idx) && !/division\.js/.test(idx), 'index.html no longer mounts the division browser (removed from the home page)');
ok(!/id="dv-q"|class="dv-grid"|mathsHtml/.test(idx), 'index.html no longer carries the old division list');
const sw = read('sw.js');
['./division.js', './division.css', './division-data.js'].forEach((f) => ok(sw.indexOf("'" + f + "'") === -1, 'sw.js no longer precaches ' + f + ' (the home page does not load it)'));
const wf = read('.github/workflows/pages.yml');
ok(/division\.js division\.css division-data\.js division-data/.test(wf) && /division\.js division\.css division-data\.js division-data/.test(read('DEPLOY.md')), 'deploy copy list and DEPLOY.md include the division files');

console.log('division browser: ' + total + ' checks'); if (fails) { console.log(fails + ' FAILED'); process.exit(1); }
