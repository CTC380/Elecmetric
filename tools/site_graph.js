#!/usr/bin/env node
/* Site-wide structured data (production build only): Organization, WebSite and WebPage on every indexable page, linked by @id,
   and removes every FAQPage node (Google dropped FAQ rich results on 7 May 2026; the visible FAQs stay on the pages).
   ItemList, BreadcrumbList, WebApplication and per-page FAQPage stay where the page generators write them (they come from the same data as the
   visible lists and FAQs); this pass adds the shared entities around them and joins everything into one graph.

     Organization  #organization   name, logo, contact email (tools/site_info.json) and sameAs = the social profiles in tools/nav_config.json (footer.social)
     WebSite       #website        publisher -> Organization (merged into the home page's WebSite node when one exists)
     WebPage       <url>#webpage   isPartOf -> WebSite, publisher -> Organization, breadcrumb -> the page's BreadcrumbList; AboutPage / ContactPage for those two;
                                   an existing CollectionPage is given the same links instead of a second page node
     FAQPage       none in the production output: stripFaq() removes it from every JSON-LD block

   Needs the canonical link the production build writes (a page without one, such as a redirect stub, is left alone).
   Usage: BASE_URL=https://elecmetric.com node tools/site_graph.js [dir]      (build_pages.js runs it last when BASE_URL is set; idempotent) */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['tests', 'docs', 'node_modules', '.git', '.github', 'data', 'data-templates', 'division-data', '_site']);
const LD_RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
const unent = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&');
const clean = (s) => unent(String(s).replace(/<[^>]*>/g, '')).replace(/\s+/g, ' ').trim();
const ser = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const parse = (body) => JSON.parse(body.replace(/\\u003c/g, '<'));

function entities(base) {
  const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'nav_config.json'), 'utf8')), si = JSON.parse(fs.readFileSync(path.join(__dirname, 'site_info.json'), 'utf8'));
  const org = { '@type': 'Organization', '@id': base + '/#organization', name: 'Elecmetric', url: base + '/', logo: { '@type': 'ImageObject', url: base + '/logo.png', width: 160, height: 40 },
    sameAs: ((cfg.footer && cfg.footer.social) || []).map((s) => s[1]) };
  if (si.contact_email) org.contactPoint = { '@type': 'ContactPoint', contactType: 'customer support', email: si.contact_email, availableLanguage: 'en' };
  return { org, orgRef: { '@id': org['@id'] }, siteId: base + '/#website' };
}

/* The page's own question and answer pairs, or [] when it shows none. */
function faqPairs(h) {
  const i = h.search(/<h2[^>]*>\s*Frequently Asked Questions\s*<\/h2>/i); if (i < 0) return [];
  const rest = h.slice(i).replace(/^<h2[^>]*>[\s\S]*?<\/h2>/i, ''), end = rest.search(/<h2[\s>]/), seg = end < 0 ? rest : rest.slice(0, end);
  return [...seg.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/g)].map((m) => [clean(m[1]), clean(m[2])]).filter((p) => p[0] && p[1]);
}

function injectCore(html, base, E) {
  const can = /<link rel="canonical" href="([^"]+)"/.exec(html); if (!can) return html;
  if (/data-redirect=|http-equiv="refresh"/i.test(html)) return html;
  const url = unent(can[1]), rel = url.slice(base.length + 1);
  const blocks = [...html.matchAll(LD_RE)];
  let graph = [], first = null;
  if (blocks.length) {
    first = blocks[0];
    const j = parse(first[1]);
    graph = Array.isArray(j) ? j.slice() : j['@graph'] ? j['@graph'].slice() : [j];
    graph = graph.map((n) => { if (n && n['@context']) { n = Object.assign({}, n); delete n['@context']; } return n; });
  }
  const typeOf = (n) => [].concat(n['@type'] || []);
  const has = (n, t) => typeOf(n).includes(t);
  /* drop an earlier Organization copy, so a second run changes nothing (a page node is updated in place below) */
  graph = graph.filter((n) => !(n['@id'] === E.org['@id'] && has(n, 'Organization')));

  /* BreadcrumbList gets an @id so the page can point at it */
  const bc = graph.find((n) => has(n, 'BreadcrumbList')); if (bc && !bc['@id']) bc['@id'] = url + '#breadcrumb';

  /* WebSite: merge into the home page's node, else add one */
  let site = graph.find((n) => has(n, 'WebSite') && (n['@id'] === E.siteId || !n['@id']));
  if (!site) { site = { '@type': 'WebSite', '@id': E.siteId, url: base + '/', name: 'Elecmetric', inLanguage: 'en' }; graph.unshift(site); }
  site['@id'] = E.siteId; site.publisher = E.orgRef;

  /* WebPage: an existing CollectionPage (or similar page type) takes the links; otherwise a WebPage is added */
  const pageTypes = ['WebPage', 'CollectionPage', 'AboutPage', 'ContactPage'];
  let pg = graph.find((n) => typeOf(n).some((t) => pageTypes.includes(t)));
  const title = (/<title>([\s\S]*?)<\/title>/.exec(html) || [])[1], desc = (/<meta name="description" content="([^"]*)"/.exec(html) || [])[1];
  if (!pg) {
    pg = { '@type': rel === 'about/' || rel === 'about' ? 'AboutPage' : /^contact\/?$/.test(rel) ? 'ContactPage' : 'WebPage', url, name: clean(title || 'Elecmetric'), inLanguage: 'en' };
    if (desc) pg.description = clean(desc);
    graph.push(pg);
  }
  pg['@id'] = url + '#webpage'; if (!pg.url) pg.url = url;
  pg.isPartOf = { '@id': E.siteId }; pg.publisher = E.orgRef; if (bc) pg.breadcrumb = { '@id': bc['@id'] };
  if (rel === '') pg.primaryImageOfPage = { '@type': 'ImageObject', url: base + '/og-image.png' };

  graph.unshift(E.org);
  const out = ser({ '@context': 'https://schema.org', '@graph': graph });
  if (first) return html.slice(0, first.index) + out + html.slice(first.index + first[0].length);
  return html.replace('</head>', () => out + '</head>');
}

/* FAQ rich results were discontinued in Google Search on 7 May 2026 (audit of 8 Dec 2026), so the production build no longer ships FAQPage markup.
   The questions and answers stay on the page for visitors; only the JSON-LD is removed, from every block on the page. Idempotent. */
function stripFaq(html) {
  return html.replace(LD_RE, (whole, body) => {
    let j; try { j = parse(body); } catch (e) { return whole; }
    const isFaq = (n) => n && [].concat(n['@type'] || []).includes('FAQPage');
    const keep = (n) => !isFaq(n);
    if (Array.isArray(j)) { const k = j.filter(keep); return k.length === j.length ? whole : (k.length ? ser(k) : ''); }
    if (j && j['@graph']) { const k = j['@graph'].filter(keep); if (k.length === j['@graph'].length) return whole; return k.length ? ser(Object.assign({}, j, { '@graph': k })) : ''; }
    return isFaq(j) ? '' : whole;
  });
}
function inject(html, base, E) { return stripFaq(injectCore(html, base, E)); }

function walk(dir, out, rel) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    if (e.isDirectory()) { if (!(rel === '' && SKIP.has(e.name)) && e.name !== 'node_modules') walk(path.join(dir, e.name), out, rel + e.name + '/'); }
    else if (e.name.endsWith('.html')) out.push(rel + e.name);
  });
  return out;
}

function run(dir, baseRaw) {
  const base = String(baseRaw || '').replace(/\/$/, ''); if (!base) return { changed: 0, skipped: 0 };
  const E = entities(base); let changed = 0, skipped = 0;
  walk(dir, [], '').forEach((f) => {
    const p = path.join(dir, f), cur = fs.readFileSync(p, 'utf8'), next = inject(cur, base, E);
    if (next === cur) skipped++; else { fs.writeFileSync(p, next); changed++; }
  });
  return { changed, skipped };
}

module.exports = { run, inject, stripFaq, entities, faqPairs };

if (require.main === module) {
  const r = run(process.argv[2] ? path.resolve(process.argv[2]) : ROOT, process.env.BASE_URL);
  console.log('site_graph: ' + r.changed + ' pages updated, ' + r.skipped + ' unchanged or without a canonical');
  if (!process.env.BASE_URL) { console.log('BASE_URL is not set, nothing to do'); }
}
