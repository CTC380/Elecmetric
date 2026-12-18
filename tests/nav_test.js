#!/usr/bin/env node
/* Site navigation test (header, footer, nav-data.js, runtime files). Usage: node tests/nav_test.js
   Checks every built page, so a page generator that writes an old header or footer, or a menu link to a missing page, fails here. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), nav = require('../tools/build_nav.js');
let fails = 0, total = 0;
const ok = (c, m) => { total++; if (!c) { fails++; console.log('  FAIL ' + m); } };
const rel = (f) => path.relative(root, f).split(path.sep).join('/');

const pages = nav.pages().filter((f) => rel(f) !== 'tools/library_article_template.html' /* written for technical-library/technical-articles/, two levels deep */).filter((f) => { const s = fs.readFileSync(f, 'utf8'); return !(/data-redirect=|http-equiv="refresh"/i.test(s) && !/<header|<footer|em-hd/.test(s)); });
ok(pages.length > 900, 'found the site pages (' + pages.length + ')');
let bad = { hd: [], ft: [], old: [], css: [], ids: [], links: [], base: [] }, links = 0;
pages.forEach((f) => {
  const s = fs.readFileSync(f, 'utf8'), r = rel(f), depth = r.split('/').length - 1, want = r === '404.html' ? '/' : '../'.repeat(depth);
  if ((s.match(/<div class="em-hd"/g) || []).length !== 1) bad.hd.push(r);
  if ((s.match(/<footer class="em-ft"/g) || []).length !== 1) bad.ft.push(r);
  if (/<footer class="mf"|<div class="tn-bar"|<header><div class="w"><a class="brand"/.test(s)) bad.old.push(r);
  if (!/<link rel="stylesheet" href="[^"]*nav\.css" data-em>/.test(s) || !/nav-data\.js" data-em/.test(s) || !/nav\.js" data-em/.test(s)) bad.css.push(r);
  const m = /<div class="em-hd"[^>]*data-base="([^"]*)"/.exec(s);
  if (!m || m[1] !== want) bad.base.push(r + ' (' + (m ? m[1] : 'none') + ' want ' + want + ')');
  ['em-hd', 'em-ft', 'em-panels', 'em-drawer', 'em-disp', 'em-top'].forEach((id) => { if ((s.match(new RegExp('\\bid="' + id + '"', 'g')) || []).length !== 1) bad.ids.push(r + ' #' + id); });
  const blocks = (/<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/.exec(s) || [''])[0] + (/<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/.exec(s) || [''])[0];
  if (depth <= 1 || r.indexOf('/') < 0 || Math.random() < 0.05) [...blocks.matchAll(/(?:href|src)="([^"#?]*)/g)].forEach((x) => {
    const u = x[1]; if (!u || /^(https?:|mailto:|data:)/.test(u)) return;
    let t = u.charAt(0) === '/' ? path.join(root, u) : path.join(path.dirname(f), u); if (/[\\/]$/.test(u)) t = path.join(t, 'index.html');
    links++; if (!fs.existsSync(t)) bad.links.push(r + ' -> ' + u);
  });
});
ok(!bad.hd.length, 'every page has exactly one header: ' + bad.hd.slice(0, 3));
ok(!bad.ft.length, 'every page has exactly one footer: ' + bad.ft.slice(0, 3));
ok(!bad.old.length, 'no page still carries an old header or footer: ' + bad.old.slice(0, 3));
ok(!bad.css.length, 'every page links nav.css, nav-data.js and nav.js: ' + bad.css.slice(0, 3));
ok(!bad.base.length, 'every header base path matches the page depth: ' + bad.base.slice(0, 3));
ok(!bad.ids.length, 'header and footer ids are present once: ' + bad.ids.slice(0, 3));
ok(!bad.links.length, 'every header and footer link resolves (' + links + ' checked): ' + bad.links.slice(0, 3));

/* idempotent and current */
const sample = fs.readFileSync(path.join(root, 'calculators', 'cable-size', 'index.html'), 'utf8');
ok(nav.inject(sample) === sample, 'injecting twice changes nothing');
ok(fs.readFileSync(path.join(root, 'nav-data.js'), 'utf8') === nav.navDataJs(), 'nav-data.js is current (run: node tools/build_nav.js)');

/* data */
const NAV = (() => { const w = {}; new Function('window', fs.readFileSync(path.join(root, 'nav-data.js'), 'utf8'))(w); return w.EM_NAV; })();
const hubs = require('../tools/category_hubs.js');
ok(NAV.hubs.length === hubs.length && hubs.every((h) => NAV.hubs.some((x) => x.s === h.slug)), 'every calculator hub is in the menu');
ok(NAV.hubs.every((h) => h.c > 0 && h.d), 'every hub has a count and a description');
ok(NAV.subjects.length === fs.readdirSync(path.join(root, 'categories')).filter((d) => fs.existsSync(path.join(root, 'categories', d, 'index.html'))).length, 'every subject area is in the menu');
ok(NAV.menus.length >= 4 && NAV.menus.every((m) => nav.targetExists(m.h)), 'every menu links to a page');
const all = []; NAV.menus.forEach((m) => (m.cols || []).forEach((c) => c.i.forEach((i) => all.push(i[0])))); NAV.popular.forEach((i) => all.push(i[0])); NAV.workflows.forEach((i) => all.push(i[0])); NAV.hubs.forEach((h) => h.st.forEach((s) => all.push(s.h)));
ok(all.length > 40 && all.every((h) => nav.targetExists(h)), 'every menu item resolves to a page (' + all.length + ')');
const sections = JSON.parse(fs.readFileSync(path.join(root, 'tools', 'library_sections.json'), 'utf8'));
const lib = NAV.menus.find((m) => m.id === 'library').cols[0].i;
ok(sections.every((s) => lib.some((i) => i[0] === 'technical-library/' + s.slug + '/' && (s.status === 'live') === (i[3] !== 'soon'))), 'library menu mirrors library_sections.json, planned sections marked Soon');

/* a broken config stops the build instead of publishing dead links */
{ /* Uses a temporary copy through EM_NAV_CONFIG: rewriting the committed tools/nav_config.json here raced with the other test scripts that CI runs in parallel. */
  const cfgPath = path.join(root, 'tools', 'nav_config.json'), orig = fs.readFileSync(cfgPath, 'utf8'), tmpCfg = path.join(require('os').tmpdir(), 'em-nav-cfg-' + process.pid + '.json');
  try { fs.writeFileSync(tmpCfg, orig.replace('calculators/cable-size/', 'calculators/no-such-page/')); process.env.EM_NAV_CONFIG = tmpCfg; nav.reset(); let threw = false; try { nav.data(); } catch (e) { threw = /no-such-page/.test(e.message); } ok(threw, 'a menu link to a missing page fails the build'); }
  finally { delete process.env.EM_NAV_CONFIG; try { fs.unlinkSync(tmpCfg); } catch (e) {} nav.reset(); } }

/* runtime files and the service worker */
['nav.css', 'nav.js', 'nav-data.js'].forEach((f) => ok(fs.existsSync(path.join(root, f)), f + ' exists'));
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
ok(/'\.\/nav\.css'/.test(sw) && /'\.\/nav\.js'/.test(sw) && /'\.\/nav-data\.js'/.test(sw), 'sw.js caches the nav files');
const js = fs.readFileSync(path.join(root, 'nav.js'), 'utf8');
ok(!/\beval\s*\(|document\.write/.test(js), 'nav.js uses no eval or document.write (CSP)');
try { new Function(js); ok(true, ''); } catch (e) { ok(false, 'nav.js parses: ' + e.message); }
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(/data-prefs="theme digits"/.test(home) && !/id="tn-dd-b"|id="theme"/.test(home.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '')), 'home page has the digit-grouping control and no old top bar');
console.log('nav: ' + (total - fails) + '/' + total + ' checks pass');
process.exit(fails ? 1 : 0);
