#!/usr/bin/env node
/* Elecmetric site navigation: top header and footer, generated for every page.

   Source of truth
     tools/nav_config.json      menus, link groups, footer layout (hand edited)
     tools/category_hubs.js     the calculator hubs (name, description, "start here" calculators)
     tools/library_sections.json  Technical Library sections and whether each is live or planned
     categories/<subject>/      the 20 subject areas, read from the pages themselves
     lessons/<slug>/            lesson pages, read from the pages themselves
   Nothing about a hub, subject, library section or lesson is typed into a page by hand: add one, run this tool, and the
   menus, the footer and the search shortcuts all pick it up.

   Output
     nav-data.js   window.EM_NAV: the data the menus and the drawer are drawn from (loaded once, cached for the whole site)
     every page    a small baked header (brand, four menu links, search, display, All tools) and the full footer, so the site
                   is crawlable and usable without JavaScript. nav.js adds the mega menus, the phone drawer, search and display settings.
   Runtime files (hand written, not generated): nav.css, nav.js.

   Usage
     node tools/build_nav.js            rewrite nav-data.js and the header and footer of every page (idempotent)
     node tools/build_nav.js --check    change nothing; exit 1 if any page or nav-data.js is out of date
   As a module: inject(html, {base}) returns the page with the new header and footer (used by layout_standard.js and the tests). */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const CFG = () => JSON.parse(fs.readFileSync(process.env.EM_NAV_CONFIG || path.join(__dirname, 'nav_config.json'), 'utf8')); /* EM_NAV_CONFIG: tests point this at a temporary copy, never at the committed file */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unesc = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const SKIP_DIRS = new Set(['tests', 'docs', 'node_modules', '.git', '.github', 'data', 'data-templates']);

/* ---------- reading the site ---------- */
function targetExists(href) {
  const h = href.replace(/[#?].*$/, '');
  if (h === '') return fs.existsSync(path.join(ROOT, 'index.html'));
  const p = path.join(ROOT, h);
  if (!fs.existsSync(p)) return false;
  return fs.statSync(p).isFile() || fs.existsSync(path.join(p, 'index.html'));
}
const textOf = (html) => unesc(html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
function pageTitle(rel) {
  const p = path.join(ROOT, rel);
  const f = fs.existsSync(p) && fs.statSync(p).isDirectory() ? path.join(p, 'index.html') : p;
  if (!fs.existsSync(f)) return null;
  const s = fs.readFileSync(f, 'utf8'), m = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(s);
  return m ? textOf(m[1]) : null;
}

let CACHE = null;
function reset() { CACHE = null; }

let CALC_TITLES = null;
function CALCS() { if (!CALC_TITLES) { CALC_TITLES = {}; try { require('../engine.js').CALCS.forEach((c) => { CALC_TITLES[c.id] = c.title; }); } catch (e) {} } return CALC_TITLES; }
function hubData() {
  const hubs = require('./category_hubs.js'), slugs = new Set(hubs.map((h) => h.slug));
  return hubs.map((h) => {
    const f = path.join(ROOT, 'calculators', h.slug, 'index.html'), html = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    const links = new Set();
    (html.match(/href="\.\.\/([a-z0-9-]+)\/"/g) || []).forEach((x) => { const s = /\/([a-z0-9-]+)\/"/.exec(x)[1]; if (!slugs.has(s) && s !== 'all-tools') links.add(s); });
    const label = (slug) => { const c = CALCS()[slug]; if (c) return c; const m = new RegExp('<a href="\\.\\./' + slug + '/">([^<]+)</a>').exec(html); return m ? unesc(m[1]) : null; };
    const start = (h.start || []).map(([slug, d]) => ({ h: 'calculators/' + slug + '/', n: label(slug) || slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase()), d })).filter((x) => targetExists(x.h)).slice(0, 4);
    const first = String(h.desc || '').split(/(?<=\.)\s/)[0];
    return { s: h.slug, n: h.name, c: links.size, d: first, st: start };
  });
}
function subjectData() {
  const dir = path.join(ROOT, 'categories');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'index.html'))).sort().map((slug) => {
    const s = fs.readFileSync(path.join(dir, slug, 'index.html'), 'utf8');
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(s), desc = /name="description" content="([^"]*)"/.exec(s);
    const name = h1 ? textOf(h1[1]).replace(/\s+(Calculators|Tools).*$/i, '').replace(/\s+and\s*$/i, '') : slug.replace(/-/g, ' ');
    const live = /name="robots" content="[^"]*noindex/i.test(s) ? 0 : 1;
    const nm = desc && /(\d+)\s+(?:calculators\s+)?(?:you can use now|live)/i.exec(unesc(desc[1])), pm = desc && /(\d+)\s+planned/i.exec(unesc(desc[1])), um = desc && /(\d+)\s+upcoming/i.exec(unesc(desc[1]));
    return { s: slug, n: name, l: live, t: nm ? +nm[1] : 0, p: pm ? +pm[1] : um ? +um[1] : 0 };
  });
}
function librarySections() {
  const f = path.join(__dirname, 'library_sections.json');
  if (!fs.existsSync(f)) return [];
  return JSON.parse(fs.readFileSync(f, 'utf8')).sort((a, b) => (a.order || 99) - (b.order || 99))
    .map((s) => ['technical-library/' + s.slug + '/', s.name, s.short || '', s.status === 'live' ? '' : 'soon']).filter((x) => targetExists(x[0]));
}
function lessonLinks(max) {
  const dir = path.join(ROOT, 'lessons');
  if (!fs.existsSync(dir)) return [];
  const out = fs.readdirSync(dir).filter((d) => fs.existsSync(path.join(dir, d, 'index.html'))).sort().map((d) => ['lessons/' + d + '/', pageTitle('lessons/' + d) || d.replace(/-/g, ' ')]);
  return max ? out.slice(0, max) : out;
}
const sourceItems = (name, hubs) => name === 'librarySections' ? librarySections() : name === 'lessons' ? lessonLinks(6) : name === 'hubs' ? hubs.map((h) => ['calculators/' + h.s + '/', h.n]) : [];

function data() {
  if (CACHE) return CACHE;
  const cfg = CFG(), hubs = hubData(), subjects = subjectData();
  const groups = cfg.groups, bad = [];
  Object.keys(groups).forEach((g) => groups[g].forEach((it) => { if (!targetExists(it[0])) bad.push(g + ': ' + it[0]); }));
  cfg.menus.forEach((m) => { if (!targetExists(m.href)) bad.push('menu ' + m.id + ': ' + m.href); (m.columns || []).forEach((c) => c.more && !targetExists(c.more[0]) && bad.push('more: ' + c.more[0])); });
  if (!targetExists(cfg.cta.href)) bad.push('cta: ' + cfg.cta.href);
  (cfg.footer.legalLinks || []).forEach((it) => { if (!targetExists(it[0])) bad.push('legal: ' + it[0]); });
  if (bad.length) throw new Error('nav_config.json points at pages that do not exist:\n  ' + bad.join('\n  '));
  const menus = cfg.menus.map((m) => {
    const o = { id: m.id, l: m.label, h: m.href, k: m.kind, m: m.match };
    if (m.columns) o.cols = m.columns.map((c) => ({ t: c.title, i: c.group ? groups[c.group] : sourceItems(c.source, hubs), more: c.more || null }));
    return o;
  });
  CACHE = { cfg, hubs, subjects, menus, groups };
  return CACHE;
}

/* ---------- nav-data.js ---------- */
function navDataJs() {
  const d = data();
  const payload = { v: 1, hubs: d.hubs, subjects: d.subjects, menus: d.menus, popular: d.groups.popular, workflows: d.groups.workflows, cta: [d.cfg.cta.href, d.cfg.cta.label], all: ['calculators/all-tools/'] };
  return '/* Generated by tools/build_nav.js from tools/nav_config.json, tools/category_hubs.js, categories/ and tools/library_sections.json. Do not edit. */\nwindow.EM_NAV=' + JSON.stringify(payload) + ';\n';
}

/* ---------- icons (inline, 20px, currentColor) ---------- */
const I = {
  search: '<svg class="em-i" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12.6 12.6 17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  chev: '<svg class="em-i" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  disp: '<svg class="em-i" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="6.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10 3.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor"/></svg>',
  burger: '<svg class="em-i em-i-open" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><svg class="em-i em-i-close" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
  up: '<svg class="em-i" viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false"><path d="M10 15V5m-5 5 5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* ---------- My Tools: which pages can be pinned ----------
   A page is pinnable when the All Tools catalogue (search-index.js, written by build_pages.js) lists it. The header of such a page carries
   data-pin-u (address from the site root) and data-pin-n (tool name); nav.js adds the star and the My Tools bar from those. */
let CATALOG = null;
function catalog() {
  if (CATALOG) return CATALOG;
  CATALOG = {};
  try {
    const w = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'search-index.js'), 'utf8'))(w);
    (w.LL_SEARCH || []).forEach((r) => { if (r && r[1] && r[0]) CATALOG[String(r[1]).replace(/^\//, '')] = String(r[0]); });
  } catch (e) { /* no catalogue yet: no page is pinnable */ }
  return CATALOG;
}
const pinKey = (rel) => rel.replace(/index\.html$/, '');
function pinFor(rel) { const c = catalog(), k = pinKey(rel); return rel && c[k] ? { u: k, n: c[k] } : null; }
const pinAttrs = (pin) => pin ? ' data-pin-u="' + esc(pin.u) + '" data-pin-n="' + esc(pin.n) + '"' : '';

/* ---------- header ---------- */
function header(base, o) {
  const d = data(), a = (h) => esc((base + h).replace(/\/\.\/#/g, '/#'));
  const items = d.menus.map((m) =>
    '<li class="em-item" data-menu="' + m.id + '" data-match="' + esc(m.m.join(' ')) + '"><a class="em-link" href="' + a(m.h) + '">' + esc(m.l) + '</a>' +
    '<button type="button" class="em-caret" aria-expanded="false" aria-controls="em-p-' + m.id + '" aria-label="' + esc(m.l) + ' menu">' + I.chev + '</button></li>').join('');
  return '<!--em-hd:start--><div class="em-hd" id="em-hd" role="banner" data-base="' + esc(base) + '" data-prefs="' + (o && o.digits ? 'theme digits' : 'theme') + '"' + pinAttrs(o && o.pin) + '>' +
    '<div class="em-bar"><a class="em-brand" href="' + a('') + '" aria-label="Elecmetric home"><img src="' + a('logo.png') + '" alt="Elecmetric" width="160" height="40" decoding="async"></a>' +
    '<div class="em-nav" role="navigation" aria-label="Main"><ul class="em-menu">' + items + '</ul></div>' +
    '<div class="em-tools"><button type="button" class="em-search" aria-label="Search calculators and pages" aria-keyshortcuts="/ Control+K Meta+K">' + I.search + '<span class="em-search-t">Search calculators</span><kbd class="em-kbd" aria-hidden="true">/</kbd></button>' +
    '<div class="em-disp"><button type="button" class="em-icon em-disp-b" aria-expanded="false" aria-controls="em-disp" aria-label="Display settings">' + I.disp + '</button><div class="em-pop" id="em-disp" role="group" aria-label="Display settings" hidden></div></div>' +
    '<a class="em-cta" href="' + a(d.cfg.cta.href) + '">' + esc(d.cfg.cta.label) + '</a>' +
    '<button type="button" class="em-burger" aria-expanded="false" aria-controls="em-drawer" aria-label="Open menu">' + I.burger + '</button></div></div>' +
    '<div class="em-panels" id="em-panels"></div><div class="em-drawer" id="em-drawer" hidden></div></div><!--em-hd:end-->';
}

/* ---------- footer ---------- */
function footer(base) {
  const d = data(), cfg = d.cfg, f = cfg.footer, a = (h) => esc((base + h).replace(/\/\.\/#/g, '/#'));
  const li = (it) => '<li><a href="' + a(it[0]) + '">' + esc(it[1]) + '</a>' + (it[3] === 'soon' ? ' <small class="em-soon">Soon</small>' : '') + '</li>';
  const cols = f.columns.map((c) => {
    let items = [];
    (c.groups || (c.group ? [c.group] : [])).forEach((g) => { items = items.concat(d.groups[g]); });
    if (c.source) items = items.concat(sourceItems(c.source, d.hubs));
    const seen = new Set(); items = items.filter((it) => !seen.has(it[0]) && seen.add(it[0]));
    let out = '<div class="em-fc"><p class="em-fh">' + esc(c.title) + '</p><ul>' + items.map(li).join('');
    if (c.more) out += '<li class="em-more"><a href="' + a(c.more[0]) + '">' + esc(c.more[1]) + '</a></li>';
    if (c.extra === 'contact') { const si = JSON.parse(fs.readFileSync(path.join(__dirname, 'site_info.json'), 'utf8')); if (si.contact_email) out += '<li><a href="mailto:' + esc(si.contact_email) + '">Contact us</a></li>'; }
    return out + '</ul></div>';
  }).join('');
  const subj = d.subjects.map((s) => s.l ? '<a href="' + a('categories/' + s.s + '/') + '">' + esc(s.n) + '</a>' : '<a class="em-planned" href="' + a('categories/' + s.s + '/') + '">' + esc(s.n) + '</a>').join('');
  const si = JSON.parse(fs.readFileSync(path.join(__dirname, 'site_info.json'), 'utf8'));
  const operator = si.operator_name && si.operator_name.trim().toLowerCase() !== 'elecmetric' ? esc(si.operator_name) + ' (Elecmetric)' : 'Elecmetric';
  const legal = esc(si.credit || 'Developed by Elecmetric') + '.<br>&copy; ' + esc(String(si.legal_updated || '2026').slice(0, 4)) + ' ' + operator +
    (f.legalLinks || []).map((l) => ' &middot; <a href="' + a(l[0]) + '">' + esc(l[1]) + '</a>').join('');
  return '<!--em-ft:start--><footer class="em-ft" id="em-ft" aria-label="Site footer"><div class="em-ft-w">' +
    '<div class="em-ft-top"><a class="em-ft-brand" href="' + a('') + '" aria-label="Elecmetric home"><img src="' + a('logo.png') + '" alt="Elecmetric" width="160" height="40" loading="lazy" decoding="async"></a>' +
    '<p class="em-ft-tag"><b>' + esc(f.tagline) + '</b><span>' + esc(f.blurb) + '</span></p>' +
    '<div class="em-ft-act"><button type="button" class="em-search em-search-ft" aria-label="Search calculators and pages">' + I.search + '<span class="em-search-t">Search calculators</span><kbd class="em-kbd" aria-hidden="true">/</kbd></button><a class="em-cta" href="' + a(cfg.cta.href) + '">' + esc(cfg.cta.label) + '</a></div></div>' +
    '<div class="em-ft-grid" role="navigation" aria-label="Site map">' + cols + '</div>' +
    (f.social && f.social.length ? '<div class="em-ft-sub em-ft-social" role="navigation" aria-label="Elecmetric on social media"><p class="em-fh">Follow Elecmetric</p><div class="em-ft-chips">' + f.social.map((x) => '<a href="' + esc(x[1]) + '" target="_blank" rel="noopener noreferrer me" aria-label="Elecmetric on ' + esc(x[0]) + ' (' + esc(x[2]) + '), opens in a new tab">' + esc(x[0]) + '</a>').join('') + '</div></div>' : '') +
    (subj ? '<div class="em-ft-sub" role="navigation" aria-label="Subject areas"><p class="em-fh">Subject areas</p><div class="em-ft-chips">' + subj + '</div></div>' : '') +
    '<div class="em-ft-legal">' + legal + '</div></div>' +
    '<button type="button" class="em-top" id="em-top" aria-label="Back to top" tabindex="-1">' + I.up + '<span>Top</span></button></footer><!--em-ft:end-->';
}

/* ---------- injecting into a page ---------- */
const RE_HDR_MARK = /<!--em-hd:start-->[\s\S]*?<!--em-hd:end-->/;
const RE_FTR_MARK = /<!--em-ft:start-->[\s\S]*?<!--em-ft:end-->/;
const RE_HDR_OLD = /<header>\s*<div class="w">\s*<a class="brand"[\s\S]*?<\/header>/;
const RE_FTR_OLD = /<footer class="mf">[\s\S]*?<\/footer>/;
const RE_HOME_BAR = /<div class="tn-bar">[\s\S]*?(?=<header><div class="wrap hero">)/;
const EARLY_THEME = '<script data-em>try{var t=localStorage.getItem("elecmetric-theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>';

function inferBase(html) {
  let m = /<div class="em-hd"[^>]*data-base="([^"]*)"/.exec(html);
  if (m) return m[1];
  if (RE_HOME_BAR.test(html)) return '';
  m = /<header>\s*<div class="w">\s*<a class="brand" href="([^"]*)"/.exec(html);
  if (m && /^(\.\.\/)*$|^\.\/$/.test(m[1])) return m[1] === './' ? '' : m[1];
  if (m && /^https?:\/\//.test(m[1])) return '/';
  return null;
}
function inject(html, opts) {
  opts = opts || {};
  if (/data-redirect=|http-equiv="refresh"/i.test(html) && !/<header|<footer|em-hd/.test(html)) return html;
  const base = opts.base != null ? opts.base : inferBase(html);
  if (base === null) return html;
  const hasHdr = RE_HDR_MARK.test(html) || RE_HDR_OLD.test(html) || RE_HOME_BAR.test(html);
  const hasFtr = RE_FTR_MARK.test(html) || RE_FTR_OLD.test(html);
  if (!hasHdr && !hasFtr) return html;
  const digits = opts.digits != null ? opts.digits : (RE_HOME_BAR.test(html) || /<div class="em-hd"[^>]*data-prefs="theme digits"/.test(html));
  let s = html;
  if (hasHdr) {
    /* pin: from the caller (run() knows the file), else kept from the header already in the page */
    let pin = opts.rel != null ? pinFor(opts.rel) : null;
    if (opts.rel == null) { const m = /<div class="em-hd"[^>]*? data-pin-u="([^"]*)" data-pin-n="([^"]*)"/.exec(s); if (m) pin = { u: unesc(m[1]), n: unesc(m[2]) }; }
    const H = header(base, { digits, pin });
    if (RE_HDR_MARK.test(s)) s = s.replace(RE_HDR_MARK, () => H);
    else if (RE_HOME_BAR.test(s)) s = s.replace(RE_HOME_BAR, () => H + '\n');
    else s = s.replace(RE_HDR_OLD, () => H);
    /* skip link: only when the page has a <main> and no skip link of its own; the target gets an id */
    if (!/class="skip"|class="em-skip"/.test(s) && /<main\b/.test(s)) {
      if (!/\bid="main"/.test(s)) s = s.replace(/<main\b/, '<main id="main"');
      s = s.replace(/(<body[^>]*>)/, '$1<a class="em-skip" href="#main">Skip to main content</a>');
    }
  }
  if (hasFtr) {
    const F = footer(base);
    if (RE_FTR_MARK.test(s)) s = s.replace(RE_FTR_MARK, () => F);
    else s = s.replace(RE_FTR_OLD, () => F);
  }
  /* head: stylesheet, data and script (deferred), plus the early theme so a dark-theme reader gets no light flash */
  if (!/<link rel="stylesheet" href="[^"]*nav\.css" data-em>/.test(s)) {
    let add = '<link rel="stylesheet" href="' + base + 'nav.css" data-em><script defer src="' + base + 'nav-data.js" data-em></script><script defer src="' + base + 'nav.js" data-em></script>';
    if (!/elecmetric-theme/.test(s.slice(0, s.indexOf('</head>')))) add = EARLY_THEME + add;
    s = s.replace('</head>', () => add + '</head>');
  } else {
    s = s.replace(/(<link rel="stylesheet" href=")[^"]*(nav\.css" data-em><script defer src=")[^"]*(nav-data\.js" data-em><\/script><script defer src=")[^"]*(nav\.js" data-em>)/, (m, a1, a2, a3, a4) => a1 + base + a2 + base + a3 + base + a4);
  }
  /* i18n.js: language picker and interface translation (runs before nav.js; every page works in English without it) */
  if (/<script defer src="[^"]*i18n\.js" data-em><\/script>/.test(s)) s = s.replace(/(<script defer src=")[^"]*(i18n\.js" data-em>)/, (m, a1, a2) => a1 + base + a2);
  else s = s.replace(/(<script defer src="[^"]*nav\.js" data-em><\/script>)/, (m) => '<script defer src="' + base + 'i18n.js" data-em></script>' + m);
  /* share.js: "Share result" with the entered values in the link (calculator and converter pages; it does nothing on other pages) */
  if (/<script defer src="[^"]*share\.js" data-em><\/script>/.test(s)) s = s.replace(/(<script defer src=")[^"]*(share\.js" data-em>)/, (m, a1, a2) => a1 + base + a2);
  else s = s.replace(/(<script defer src="[^"]*nav\.js" data-em><\/script>)/, (m) => m + '<script defer src="' + base + 'share.js" data-em></script>');
  return s;
}

/* ---------- walking the site ---------- */
function walk(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name) && !e.name.startsWith('.')) walk(path.join(dir, e.name), out); }
    else if (e.name.endsWith('.html')) out.push(path.join(dir, e.name));
  });
  return out;
}
function pages() {
  const all = walk(ROOT, []);
  return all.filter((f) => { const r = path.relative(ROOT, f).split(path.sep).join('/'); return !(r.startsWith('tools/') && !r.startsWith('tools/standalone/') && r !== 'tools/library_article_template.html'); });
}
function run(opts) {
  opts = opts || {};
  reset();
  const want = navDataJs(), dataFile = path.join(ROOT, 'nav-data.js');
  const stale = [];
  if (!fs.existsSync(dataFile) || fs.readFileSync(dataFile, 'utf8') !== want) { stale.push('nav-data.js'); if (!opts.check) fs.writeFileSync(dataFile, want); }
  let n = 0, changed = 0, skipped = 0;
  pages().forEach((f) => {
    const rel = path.relative(ROOT, f).split(path.sep).join('/'), s = fs.readFileSync(f, 'utf8'), base = rel === '404.html' ? '/' : null;
    const out = inject(s, Object.assign({ rel }, base ? { base } : {}));
    if (out === s && inferBase(s) === null && !/em-hd/.test(s)) { skipped++; return; }
    n++;
    if (out !== s) { changed++; stale.push(rel); if (!opts.check) fs.writeFileSync(f, out); }
  });
  console.log('nav: ' + (opts.check ? 'checked ' : 'wrote ') + n + ' pages (' + changed + ' ' + (opts.check ? 'out of date' : 'changed') + ', ' + skipped + ' redirect stubs / non-page files skipped), nav-data.js ' + (stale.indexOf('nav-data.js') >= 0 ? (opts.check ? 'out of date' : 'updated') : 'current'));
  return { pages: n, changed, stale };
}

module.exports = { run, inject, header, footer, navDataJs, data, reset, pages, targetExists, inferBase };
if (require.main === module) {
  const r = run({ check: process.argv.includes('--check') });
  if (process.argv.includes('--check') && r.stale.length) { console.error('Out of date: ' + r.stale.slice(0, 10).join(', ') + (r.stale.length > 10 ? ' and ' + (r.stale.length - 10) + ' more' : '') + '. Run: node tools/build_nav.js'); process.exit(1); }
}
