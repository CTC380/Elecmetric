/* Shared page builder for the Elecmetric Hours Calculator modes (tools/<mode>_page.js).
   Shell and style block come from the built page calculators/bcd-converter/index.html (as for the Permutation & Combination modes, tools/combo_*).
   If that file is absent (stand-alone test), HOURS_SHELL=<path> or ../shell_source.html is used. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tbl = (head, rows, cap) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(cap || head.join(', ')) + '"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqs = (a) => '<section id="faq"><h2>Questions</h2>' + a.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';
const related = (items) => !items.length ? '' : '<section id="related"><h2>Related</h2><p>' + items.map((x) => '<a class="chip" href="../' + x[0] + '/">' + esc(x[1]) + '</a>').join('') + '</p></section>';
const sel = (id, label, opts, cur, cls) => '<div class="ns-f"><label class="ns-l" for="' + id + '">' + esc(label) + '</label><select id="' + id + '" class="ns-sel' + (cls ? ' ' + cls : '') + '">' + opts.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select></div>';
const inp = (id, label, val, ph, extra) => '<div class="ns-f"><label class="ns-l" for="' + id + '">' + esc(label) + '</label><input id="' + id + '" class="ns-in" type="text" inputmode="' + ((extra && extra.mode) || 'text') + '" autocomplete="off" spellcheck="false" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '"' + ((extra && extra.attr) || '') + '></div>';
const clock = (id, label, val, ap) => '<div class="ns-f"><label class="ns-l" for="' + id + '">' + esc(label) + '</label><div class="hc-clock"><input id="' + id + '" class="ns-in" type="text" inputmode="text" autocomplete="off" spellcheck="false" value="' + esc(val) + '" placeholder="09:30"><select id="' + id + '-ap" class="ns-sel" aria-label="' + esc(label) + ' AM or PM"><option value="am"' + (ap === 'am' ? ' selected' : '') + '>AM</option><option value="pm"' + (ap === 'pm' ? ' selected' : '') + '>PM</option></select></div></div>';
const PLACES = [[0, '0 places'], [1, '1 place'], [2, '2 places'], [3, '3 places'], [4, '4 places'], [5, '5 places'], [6, '6 places']];
const commonCss = '#ns [hidden]{display:none!important}main p,main li,main td,main .f{overflow-wrap:anywhere}#ns .ns-grid2{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0 0 10px}#ns .ns-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 10px}#ns .pq{font:600 20px/1.3 var(--mono);margin:0 0 12px;color:var(--num);overflow-wrap:anywhere;min-height:1.4em}#ns .hc-clock{display:flex;gap:6px}#ns .hc-clock .ns-in{flex:1;min-width:0}#ns .hc-clock .ns-sel{width:86px;flex:none}#ns .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:12px 0}#ns .st{border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--field)}#ns .st .sk{font:600 12px var(--body);color:var(--muted)}#ns .st .sv{font:600 16px var(--mono);overflow-wrap:anywhere}#ns .res .big{font:700 34px/1.2 var(--mono);color:var(--num);overflow-wrap:anywhere}#ns .res .sub{font:500 14px var(--mono);color:var(--muted);margin:6px 0 10px;overflow-wrap:anywhere}#ns ul.vl{list-style:none;margin:0 0 10px;padding:0}#ns ul.vl li{font:14px/1.5 var(--mono);padding:3px 0;overflow-wrap:anywhere}#ns ul.hnotes{margin:8px 0;padding-left:20px;color:var(--muted);font-size:14px}#ns .ns-msg button{margin-left:8px}#ns h3.rh{font-size:16px;margin:16px 0 6px}#ns .ns-t td.r{font:600 15px var(--mono);color:var(--num)}#ns .hrow{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:0 0 10px}#ns .hrow .ns-f{flex:1 1 180px}.w .f{font-size:18px}@media(max-width:700px){#ns .ns-grid2,#ns .ns-grid3{grid-template-columns:1fr}#ns .res .big{font-size:26px}}@media print{#ns .ns-try,#ns .ns-act{display:none}}';
function loadShell() {
  const cands = [process.env.HOURS_SHELL, path.join(root, 'calculators/bcd-converter/index.html'), path.join(root, 'shell_source.html')].filter(Boolean);
  const f = cands.find((x) => fs.existsSync(x)); if (!f) throw new Error('No shell page found (calculators/bcd-converter/index.html)');
  return fs.readFileSync(f, 'utf8');
}
function build(p) {
  const shell = loadShell(), hm = require('./hours_modes.js');
  const engine = fs.readFileSync(path.join(__dirname, 'hours_engine.js'), 'utf8'), common = fs.readFileSync(path.join(__dirname, 'hours_client_common.js'), 'utf8'), client = fs.readFileSync(path.join(__dirname, p.client), 'utf8');
  let out = shell;
  /* style block that carries the #ns tool styles: drop any earlier mode's extra CSS, add this page's */
  const h0 = out.indexOf('<style>#ns'); if (h0 < 0) throw new Error('shell style block not found');
  const h1 = out.indexOf('</style>', h0); let css = out.slice(h0 + 7, h1); const cut = css.indexOf('#ns ul.ns-facts{list-style:none;padding:0}'); if (cut >= 0) css = css.slice(0, cut);
  out = out.slice(0, h0) + '<style>' + css + commonCss + hm.css + (p.extraCss || '') + '</style>' + out.slice(h1 + 8);
  out = out.replace(/<title>.*?<\/title>/, () => '<title>' + esc(p.title) + '</title>');
  ['name="description"', 'property="og:title"', 'property="og:description"', 'name="twitter:title"', 'name="twitter:description"'].forEach((k) => { const v = /title/.test(k) ? p.title : p.desc; out = out.replace(new RegExp('(<meta ' + k + ' content=")[^"]*'), (m, a) => a + esc(v)); });
  const crumbs = '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/date-time/">Date &amp; Time</a></li><li><a href="../hours-calculator/">Hours Calculator</a></li><li><span aria-current="page">' + esc(p.name) + '</span></li></ol></nav>';
  const crumbsHome = '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/date-time/">Date &amp; Time</a></li><li><span aria-current="page">' + esc(p.name) + '</span></li></ol></nav>';
  out = out.replace(/<main class="w">[\s\S]*?<\/main>/, () => '<main class="w">' + (p.dir === 'hours-calculator' ? crumbsHome : crumbs) + '<h1>' + p.h1 + '</h1><p class="lede">' + p.lede + '</p>' + p.body + '</main>');
  const ld = '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: p.name, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: p.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }) + '</script>';
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '').replace('</head>', () => ld + '</head>');
  /* page script: first large inline script after the footer */
  const f0 = out.indexOf('</footer>'); let s0 = f0, found = -1, s1 = -1;
  while (true) { s0 = out.indexOf('<script>', s0 + 1); if (s0 < 0) break; const e = out.indexOf('</script>', s0); if (e - s0 > 20000) { found = s0; s1 = e; break; } }
  if (found < 0) throw new Error('shell page script not found');
  out = out.slice(0, found) + '<script>' + engine + '\n' + common + '\n' + client + '</script>' + out.slice(s1 + 9);
  out = out.split('bcd-converter/index.html').join(p.dir + '/index.html').split('bcd-converter/').join(p.dir + '/');
  const dir = path.join(root, 'calculators', p.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + p.dir + '/index.html (' + out.length + ' bytes); title ' + p.title.length + ', description ' + p.desc.length + ' characters');
}
module.exports = { esc, tbl, faqs, related, sel, inp, clock, PLACES, build, root };
