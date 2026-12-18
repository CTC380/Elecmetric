#!/usr/bin/env node
/* Heading hygiene (H1/H2/H3 SEO audit, v1.99.152). Structural clean-up that is not about wording, so it lives apart from heading_standard.js
   but is applied by it (standardise() calls fix() last), which means every page the build produces goes through it and a rebuild reproduces it.
   Rules, all idempotent:
   1. A form-group label that is an <h3> between the H1 and the first H2 is not a subsection. It becomes a <p class="hx"> (same look, no heading).
      The few that are real sections (PROMOTE) become <h2 class="hx2"> instead, with the old H3 look.
   2. An empty heading that script fills at run time gets the default text the script would show first, so the static outline has no blank heading.
   3. Two "Related Calculators and Tools" H2s: the loose one earlier on the page is renamed "Quick Links to Related Calculators"; the <section id="related"> keeps the standard heading.
   4. A calculator H2 (id calc-h) that repeats the H1 word for word is reworded.
   Run alone over files: node tools/heading_hygiene.js file.html ... */
'use strict';
const fs = require('fs');
const strip = (h) => h.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const CSS = '<style id="hx-css">.hx{font:700 16px/1.3 var(--body);margin:16px 0 6px}h2.hx2{font:600 17px/1.3 var(--body);text-transform:none;letter-spacing:0;margin:18px 0 6px}</style>';
const PROMOTE = new Set(['Reference test vectors', 'Limits of this calculator', 'Latitude and longitude to UTM (WGS84)', 'UTM to latitude and longitude', 'UTM grid distance versus geodesic distance', 'Length unit converter']);
const EMPTY_DEFAULT = {
  'e-rowlabel': 'Items',
  'a-title': 'Ladder positioning',
  'ttitle': 'Mean-to-z area (area from zero), P(0 \u2264 Z \u2264 |z|), positive z (z = row + column)'
};
const addClass = (attrs, cls) => /\bclass="/.test(attrs) ? attrs.replace(/\bclass="([^"]*)"/, (m, c) => (' ' + c + ' ').indexOf(' ' + cls + ' ') >= 0 ? m : 'class="' + c + ' ' + cls + '"') : attrs + ' class="' + cls + '"';

function fix(rel, s) {
  let out = s, used = false;
  /* 1. H3 labels before the first H2 */
  const h1 = out.search(/<h1[\s>]/);
  if (h1 >= 0) {
    const rest = out.slice(h1), h2 = rest.search(/<h2[\s>]/), end = h2 < 0 ? rest.length : h2;
    const seg = rest.slice(0, end).replace(/<h3((?:\s[^>]*)?)>([\s\S]*?)<\/h3>/g, (all, attrs, inner) => {
      used = true;
      if (PROMOTE.has(strip(inner))) return '<h2' + addClass(attrs, 'hx2') + '>' + inner + '</h2>';
      return '<p' + addClass(attrs, 'hx') + '>' + inner + '</p>';
    });
    out = out.slice(0, h1) + seg + rest.slice(end);
  }
  /* 2. Empty headings that script fills */
  out = out.replace(/<h([2-6])((?:\s[^>]*)?)>\s*<\/h\1>/g, (all, lv, attrs) => {
    const id = (attrs.match(/\bid="([^"]*)"/) || [])[1];
    return id && Object.prototype.hasOwnProperty.call(EMPTY_DEFAULT, id) ? '<h' + lv + attrs + '>' + EMPTY_DEFAULT[id] + '</h' + lv + '>' : all;
  });
  /* 3. Duplicate Related H2: the closing <section id="related"> keeps the standard heading (its link count is capped by the link-graph test),
     the loose quick-links block earlier on the page gets its own. Merging the two would double that section's links. */
  if (/<section id="related"><h2>Related Calculators and Tools<\/h2>/.test(out) && (out.match(/<h2>Related Calculators and Tools<\/h2>/g) || []).length > 1) out = out.replace('<h2>Related Calculators and Tools</h2>', '<h2>Quick Links to Related Calculators</h2>');
  /* 4. H2 that repeats the H1 */
  const m1 = out.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  if (m1) out = out.replace(/(<h2 id="calc-h">)([^<]*)(<\/h2>)/, (all, a, t, c) => strip(t) === strip(m1[1]) ? a + 'Enter your values' + c : all);
  if (used && out.indexOf('id="hx-css"') < 0) out = out.replace('</head>', CSS + '</head>');
  return out;
}
if (require.main === module) {
  let n = 0;
  process.argv.slice(2).forEach((p) => { const s = fs.readFileSync(p, 'utf8'), o = fix(p, s); if (o !== s) { fs.writeFileSync(p, o); n++; } });
  console.log('heading hygiene: ' + n + ' file(s) changed');
}
module.exports = { fix, PROMOTE, EMPTY_DEFAULT };
