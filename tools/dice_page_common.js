/* Helpers shared by every dice mode page builder. Pages are built from the newest master shell
   (calculators/z-score-calculator/index.html, master v1.99.104 layout: header, feedback/share box, site footer, back-to-top, CSP).
   Override the shell location with DICE_SHELL=/path/to/index.html when building elsewhere. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tbl = (head, rows, numCols) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(head.join(', ')) + '"><table><thead><tr>' + head.map((h, i) => '<th' + (numCols && numCols.includes(i) ? ' class="n"' : '') + '>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c, i) => '<td' + (numCols && numCols.includes(i) ? ' class="n"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqHtml = (a) => '<section class="card" id="faq"><h2>Frequently asked questions</h2>' + a.map((q) => '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>').join('') + '</section>';
function shellPath() { return process.env.DICE_SHELL || path.join(root, 'calculators/z-score-calculator/index.html'); }

/* page = {dir, title, desc, ldName, ldDesc, faq:[[q,a]], main, css, scripts:[strings]} -> writes calculators/<dir>/index.html */
function build(page) {
  let out = fs.readFileSync(shellPath(), 'utf8');
  const need = (re, what) => { if (!re.test(out)) throw new Error('shell is missing ' + what); };
  need(/<title>[\s\S]*?<\/title>/, 'title'); need(/<meta name="description" content="[^"]*">/, 'description'); need(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, 'ld+json'); need(/<main class="w">[\s\S]*?<\/main>/, 'main');
  out = out.replace(/<title>[\s\S]*?<\/title>/, () => '<title>' + esc(page.title) + '</title>');
  out = out.replace(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(page.desc) + '">');
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'FAQPage', mainEntity: page.faq.map((q) => ({ '@type': 'Question', name: q[0], acceptedAnswer: { '@type': 'Answer', text: q[1] } })) },
    { '@type': 'WebApplication', name: page.ldName, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: page.ldDesc || page.desc }] };
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify(ld) + '</script>');
  out = out.replace('</head>', () => '<style>' + page.css + '</style></head>');
  out = out.replace(/<main class="w">[\s\S]*?<\/main>/, () => '<main class="w">' + page.main + '</main>');
  const s0 = out.lastIndexOf('<script>'), s1 = out.indexOf('</script>', s0);
  if (s0 < 0 || !/Normal Distribution Engine/.test(out.slice(s0, s0 + 200))) throw new Error('shell page script not found where expected');
  out = out.slice(0, s0) + '<script>' + page.scripts.join('\n') + '</script>' + out.slice(s1 + 9);
  if (/z-score|Z-Score|zscore/i.test(out.replace(/Elecmetric[^<]*Z-Score[^<]*/g, ''))) {
    const m = out.match(/.{60}z-score.{60}/i); if (m && !/footer|href="\.\.\/\.\.\//.test(m[0])) console.warn('warning: leftover z-score text: ' + m[0]);
  }
  const dir = path.join(root, 'calculators', page.dir); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + page.dir + '/index.html (' + out.length + ' bytes); title ' + page.title.length + ', description ' + page.desc.length + ' characters');
}
/* CSS shared by every dice page (tiles, chart, history list, tables). Uses only the master tokens, so it follows light and dark themes. */
const baseCss = '.chk{display:flex;align-items:center;gap:8px;font-weight:600;cursor:pointer;margin:0}.chk input{width:20px;height:20px;accent-color:var(--navy);margin:0}.dice{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 14px}.die{display:inline-block;width:56px;height:56px;line-height:0}.die svg{display:block}.die .dp{fill:var(--surface);stroke:var(--cyan);stroke-width:2.5;stroke-linejoin:round}.die .dt{fill:var(--num)}.die .dn{fill:var(--num);font-family:var(--mono);font-weight:700}.die.rolling{animation:tumble .6s ease-in-out infinite}@keyframes tumble{0%{transform:rotate(0) scale(.92)}50%{transform:rotate(180deg) scale(1.08)}100%{transform:rotate(360deg) scale(.92)}}@media(prefers-reduced-motion:reduce){.die.rolling{animation:none}}.more{align-self:center;color:var(--muted);font-size:13px;line-height:1.4}.dchart{width:100%;height:auto;display:block;margin:6px 0 10px}.dchart .bb{fill:var(--cyan);opacity:.6}.dchart .bh{fill:var(--orange)}.dchart .ax{font:11px var(--mono);fill:var(--muted)}.dchart .axl{stroke:var(--line)}tr.hit td{background:var(--gold-fill);font-weight:700}ol.hl{list-style:none;margin:0 0 8px;padding:0}ol.hl li{padding:6px 0;border-bottom:1px solid var(--line);font-family:var(--mono);font-size:14px;overflow-wrap:anywhere}ol.hl time{color:var(--muted);float:right;margin-left:8px}.all{font:13px var(--mono);overflow-wrap:anywhere;max-height:9em;overflow:auto}th[scope=row]{text-transform:none;letter-spacing:0;font:600 14px var(--body);color:var(--ink);width:52%}td.n,th.n{text-align:right}.f{font:600 17px var(--mono);color:var(--num);overflow-wrap:anywhere;margin:8px 0}.tw table{min-width:0}.chips button.on{background:var(--gold-fill);border-color:var(--gold)}.note{color:var(--muted);font-size:14px;margin:8px 0}.big .v{word-break:break-all}@media print{.fmodes,.btns,.chips,#faq,.fb,.totop{display:none!important}}';
module.exports = { root, esc, tbl, faqHtml, build, baseCss };
