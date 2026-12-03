/* tools/site_graph.js: Organization, WebSite and WebPage on every canonical page, sameAs from the footer social list, FAQPage only from a visible FAQ, one pass = two passes. */
'use strict';
const fs = require('fs'), path = require('path'), SG = require('../tools/site_graph.js');
const BASE = 'https://elecmetric.com'; let fail = 0, n = 0;
const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL: ' + m); } };
const E = SG.entities(BASE), cfg = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/nav_config.json'), 'utf8'));
ok(E.org.sameAs.length === 5 && E.org.sameAs.join() === cfg.footer.social.map((s) => s[1]).join(), 'sameAs is the footer social list');
ok(E.org.sameAs.every((u) => /^https:\/\//.test(u)), 'sameAs links are https');
const page = (extra, body) => '<!doctype html><html><head><title>Test &amp; page</title><meta name="description" content="A test page.">' +
  '<link rel="canonical" href="' + BASE + '/test/">' + (extra || '') + '</head><body><main>' + (body || '<h1>T</h1>') + '</main></body></html>';
const graphOf = (h) => JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1].replace(/\\u003c/g, '<'))['@graph'];
let h = SG.inject(page(), BASE, E), g = graphOf(h);
['Organization', 'WebSite', 'WebPage'].forEach((t) => ok(g.some((x) => x['@type'] === t), 'adds ' + t));
ok(g.find((x) => x['@type'] === 'WebSite').publisher['@id'] === E.org['@id'], 'WebSite publisher is the Organization');
ok(g.find((x) => x['@type'] === 'WebPage').name === 'Test & page', 'WebPage name comes from the title');
ok(!g.some((x) => x['@type'] === 'FAQPage'), 'no FAQPage without a visible FAQ');
ok(SG.inject(h, BASE, E) === h, 'second pass changes nothing');
const faq = page('', '<h1>T</h1><h2>Frequently Asked Questions</h2><h3>Is it free?</h3><p>Yes.</p><h3>Why?</h3><p>Because.</p><h2>Next</h2><h3>Not a question</h3><p>x</p>');
g = graphOf(SG.inject(faq, BASE, E));
const f = g.find((x) => x['@type'] === 'FAQPage');
ok(f && f.mainEntity.length === 2, 'FAQPage holds exactly the visible questions');
ok(SG.inject(SG.inject(faq, BASE, E), BASE, E) === SG.inject(faq, BASE, E), 'FAQ page is stable on a second pass');
const keep = page('<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"C","url":"' + BASE + '/test/"},{"@type":"ItemList","itemListElement":[]}]}</script>');
g = graphOf(SG.inject(keep, BASE, E));
ok(g.filter((x) => ['WebPage', 'CollectionPage'].includes(x['@type'])).length === 1 && g.some((x) => x['@type'] === 'ItemList'), 'a CollectionPage is linked, not duplicated, and its ItemList stays');
ok(SG.inject('<html><head><title>x</title></head></html>', BASE, E) === '<html><head><title>x</title></head></html>', 'a page without a canonical is left alone');
console.log('site_graph: ' + (n - fail) + '/' + n + ' checks pass'); process.exit(fail ? 1 : 0);
