#!/usr/bin/env node
/* Builds the data behind "Browse by division" on the home page.
 *
 *   node tools/build_division_data.js          write division-data.js and division-data/*.js
 *   node tools/build_division_data.js --check  exit 1 if the committed files differ from what would be written
 *
 * Sources (nothing is typed twice):
 *   tools/master_register.json   divisions (categories), subcategories, tool types and the engine calculators
 *   tools/site_pages.json        every standalone calculator page, with its division, subcategory and type
 *   tools/division_meta.json     short description and colour per division (optional per division)
 *
 * To add a tool: add it to site_pages.json (or master_register.json for an engine calculator) and run this script.
 * To add a division or subcategory: add it to master_register.json, then run this script. Empty subcategories are
 * shown as "planned", so the taxonomy can run ahead of the tools. Output is deterministic (no dates). */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

function build() {
  const reg = read('tools/master_register.json'), sp = read('tools/site_pages.json');
  let meta = {}; try { meta = read('tools/division_meta.json'); } catch (e) { /* optional */ }
  const problems = [];

  const typeIdx = {}; reg.toolTypes.forEach((t, i) => { typeIdx[t.id] = i; });
  const catIdx = {}; reg.categories.forEach((c, i) => { catIdx[c.id] = i; });
  const subIdx = {}; reg.subcategories.forEach((s) => { subIdx[s.id] = s; });

  /* One list of tools from both sources, one entry per URL. */
  const seen = new Map(); const tools = [];
  const clean = (u) => String(u || '').replace(/^\//, '');
  const add = (t, src) => {
    const url = clean(t.url);
    if (!url) { problems.push(src + ': ' + t.name + ' has no url'); return; }
    if (seen.has(url)) { problems.push('duplicate url ' + url + ' (' + src + ' and ' + seen.get(url) + ')'); return; }
    if (!(t.category in catIdx)) { problems.push(src + ': ' + url + ' has unknown division ' + t.category); return; }
    if (!(t.subcategory in subIdx) || subIdx[t.subcategory].category !== t.category) { problems.push(src + ': ' + url + ' has subcategory ' + t.subcategory + ' that is not in division ' + t.category); return; }
    if (!(t.toolType in typeIdx)) { problems.push(src + ': ' + url + ' has unknown tool type ' + t.toolType); return; }
    seen.set(url, src); tools.push({ name: t.name, url, cat: t.category, sub: t.subcategory, type: t.toolType, words: t.words || [], hi: t.hi ? 1 : 0 });
  };
  reg.tools.forEach((t) => add({ name: t.name, url: t.url, category: t.category, subcategory: t.subcategory, toolType: t.toolType,
    words: [].concat(t.keywords || [], t.inputs || [], t.outputs || []), hi: false }, 'master_register'));
  sp.pages.forEach((p) => add({ name: p.name, url: p.url, category: p.category, subcategory: p.subcategory, toolType: p.toolType,
    words: [].concat(p.keywords || [], (p.secondaryCategories || [])), hi: p.priority === 'high' || p.homepageFeatured }, 'site_pages'));

  /* Search text: lower case, unique words that the name does not already carry, kept short. */
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9\u00b0\u00b5\u03a9+.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
  tools.forEach((t) => {
    const have = new Set(norm(t.name).split(' '));
    const w = []; norm(t.words.join(' ')).split(' ').forEach((x) => { if (x && !have.has(x) && w.indexOf(x) < 0) w.push(x); });
    t.search = w.join(' ').slice(0, 140);
  });

  /* Per-division files, tools sorted: priority first, then name. */
  const byCat = {}; reg.categories.forEach((c) => { byCat[c.id] = []; });
  tools.forEach((t) => byCat[t.cat].push(t));
  const subOrder = {}; reg.subcategories.forEach((s, i) => { subOrder[s.id] = i; });
  const cmp = (a, b) => (b.hi - a.hi) || a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' });

  const SHORT = { TT1: 'Calculator', TT2: 'Design', TT3: 'Solver', TT4: 'Simulator', TT5: 'Converter', TT6: 'Estimator', TT7: 'Checker', TT8: 'Reference' };
  const files = {};
  const cats = reg.categories.map((c, ci) => {
    const list = byCat[c.id].sort(cmp);
    const subs = reg.subcategories.filter((s) => s.category === c.id);
    const subPos = {}; subs.forEach((s, i) => { subPos[s.id] = i; });
    const nT = reg.toolTypes.length;
    const cnt = (filter) => { const a = new Array(nT).fill(0); list.filter(filter).forEach((t) => { a[typeIdx[t.type]]++; }); return a; };
    const m = meta[c.id] || {};
    const words = c.name.replace(/&/g, ' ').split(/[\s,\/()-]+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(and|of|the|for)$/i.test(w));
    const entry = {
      id: c.id, slug: c.slug, name: c.name, app: c.application.split(',').map((x) => x.trim()),
      desc: m.d || '', hue: typeof m.hue === 'number' ? m.hue : (ci * 47 + 20) % 360,
      ini: (m.ini || words.slice(0, 2).map((w) => w[0]).join('')).toUpperCase(),
      n: cnt(() => true),
      subs: subs.map((s) => [s.id, s.name, cnt((t) => t.sub === s.id)])
    };
    files['division-data/' + c.id.toLowerCase() + '.js'] =
      '/* Generated by tools/build_division_data.js. Do not edit. */\n(window.EM_DIV_T=window.EM_DIV_T||{})[' + JSON.stringify(c.id) + ']=' +
      JSON.stringify(list.map((t) => [t.name, t.url, subPos[t.sub], typeIdx[t.type], t.search, t.hi])) + ';\n';
    return entry;
  });

  const apps = []; cats.forEach((c) => c.app.forEach((a) => { if (apps.indexOf(a) < 0) apps.push(a); }));
  apps.sort((a, b) => (a === 'General' ? -1 : b === 'General' ? 1 : a.localeCompare(b)));
  const index = {
    v: 1, total: tools.length, types: reg.toolTypes.map((t) => [t.id, t.name, t.definition || '', SHORT[t.id] || t.name.split(/[\s&,]+/)[0]]), apps, cats
  };
  files['division-data.js'] = '/* Generated by tools/build_division_data.js. Do not edit. */\nwindow.EM_DIV=' + JSON.stringify(index) + ';\n';
  return { files, tools, problems, cats, index };
}

/* Every live calculator page must be listed somewhere: otherwise it can never be found by browsing. */
function uncovered(tools) {
  /* Listing pages are not tools: the category hubs (tools/category_hubs.js) and the all-tools catalogue. */
  const hubs = require('./category_hubs.js').map((k) => k.slug).concat(['all-tools']);
  const have = new Set(tools.map((t) => t.url)); const out = [];
  const dir = path.join(root, 'calculators');
  fs.readdirSync(dir, { withFileTypes: true }).forEach((d) => {
    if (!d.isDirectory()) return;
    const f = path.join(dir, d.name, 'index.html'); if (!fs.existsSync(f)) return;
    const h = fs.readFileSync(f, 'utf8');
    if (/name="robots"[^>]*noindex/i.test(h) || /http-equiv="refresh"/i.test(h) || /data-redirect="/.test(h)) return; /* redirect stubs and coming-soon hubs */
    const url = 'calculators/' + d.name + '/';
    if (!have.has(url) && hubs.indexOf(d.name) < 0) out.push(url);
  });
  return out;
}

module.exports = { build, uncovered };

if (require.main === module) {
  const check = process.argv.indexOf('--check') > -1;
  const r = build();
  if (r.problems.length) { console.error('Problems:\n  ' + r.problems.join('\n  ')); process.exit(1); }
  const names = Object.keys(r.files).sort();
  if (check) {
    let bad = 0;
    names.forEach((n) => { const p = path.join(root, n); if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== r.files[n]) { console.error('out of date: ' + n); bad++; } });
    const dd = path.join(root, 'division-data'); if (fs.existsSync(dd)) fs.readdirSync(dd).forEach((f) => { if (!r.files['division-data/' + f]) { console.error('stale file: division-data/' + f); bad++; } });
    if (bad) { console.error('Run: node tools/build_division_data.js'); process.exit(1); }
    console.log('division data is up to date (' + r.tools.length + ' tools, ' + r.cats.length + ' divisions)'); process.exit(0);
  }
  fs.mkdirSync(path.join(root, 'division-data'), { recursive: true });
  const dd = path.join(root, 'division-data'); fs.readdirSync(dd).forEach((f) => { if (!r.files['division-data/' + f]) fs.unlinkSync(path.join(dd, f)); });
  names.forEach((n) => fs.writeFileSync(path.join(root, n), r.files[n]));
  const miss = uncovered(r.tools);
  console.log('wrote ' + names.length + ' files: ' + r.tools.length + ' tools in ' + r.cats.length + ' divisions');
  if (miss.length) console.log('Live calculator pages not in any division (' + miss.length + '):\n  ' + miss.join('\n  '));
}
