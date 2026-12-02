/* Shared page builder for the Ratio Calculator modes written after Mode 03 (Modes 04 and 05).
   Takes the built shell page calculators/bcd-converter/index.html, swaps in the title, description, main content and the engine and client scripts, and writes
   calculators/<dir>/index.html, exactly as tools/ratio_page.js does for Mode 01. build({ dir, name, title, desc, h1, lede, body, scripts, css }) */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const rm = require('./ratio_modes.js');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const BASE_CSS = '#ns [hidden]{display:none!important}' + rm.css + '#ns .pq{font:600 20px/1.3 var(--mono);margin:0 0 10px;color:var(--num);overflow-wrap:anywhere;min-height:1.4em}#ns .rgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin:0 0 6px}#ns ul.fh,#ns ul.vl{list-style:none;margin:0 0 10px;padding:0}#ns ul.fh{display:flex;flex-wrap:wrap;gap:4px}#ns ul.vl li{font:14px/1.5 var(--mono);padding:3px 0;overflow-wrap:anywhere}#ns .res .big{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font:700 30px var(--mono);color:var(--num);word-break:break-word}#ns .res .sub{font:500 14px var(--mono);color:var(--muted);margin:6px 0 10px;overflow-wrap:anywhere}#ns ol.steps li{overflow-wrap:anywhere}#ns .ns-t{width:100%}#ns .ns-t td.r{word-break:normal;overflow-wrap:anywhere}#ns h3.rh{font-size:16px;margin:16px 0 6px}#ns .rbar{display:flex;gap:2px;height:30px;margin:4px 0 8px;border-radius:8px;overflow:hidden}#ns .rseg{display:flex;align-items:center;justify-content:center;min-width:14px;color:#fff;font:700 13px var(--mono)}#ns .rseg.c0{background:#043B79}#ns .rseg.c1{background:#B34A00}#ns .rseg.c2{background:#0062DE}#ns .rseg.c3{background:#2E7D32}#ns .rseg.c4{background:#7B3FA0}#ns .rseg.c5{background:#5D6B82}#ns .tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 12px}#ns .eqline{font:600 15px/1.4 var(--mono);color:var(--num);margin:4px 0 8px;overflow-wrap:anywhere;min-height:1.4em}@media(max-width:700px){#ns .res .big{font-size:24px}}@media print{#ns .ns-try,#ns .ns-act,#ns .tabs,#ns .rgrid select{display:none}}';
function build(p) {
  const shell = fs.readFileSync(path.join(root, 'calculators/bcd-converter/index.html'), 'utf8');
  let style = shell.match(/<style>#ns[\s\S]*?<\/style>/)[0]; style = style.replace('</style>', BASE_CSS + (p.css || '') + '</style>');
  let out = shell; const h0 = out.indexOf('<style>'); out = out.slice(0, h0) + style + out.slice(out.indexOf('</style>', h0) + 8);
  out = out.replace(/<title>.*?<\/title>/, '<title>' + esc(p.title) + '</title>');
  ['name="description"', 'property="og:title"', 'property="og:description"', 'name="twitter:title"', 'name="twitter:description"'].forEach((k) => { const v = /title/.test(k) ? p.title : p.desc; out = out.replace(new RegExp('(<meta ' + k + ' content=")[^"]*'), '$1' + esc(v)); });
  out = out.replace(/<main class="w">[\s\S]*?<\/main>/, () => '<main class="w"><h1>' + p.h1 + '</h1><p class="lede">' + p.lede + '</p>' + p.body + '</main>');
  out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: p.name, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: p.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }) + '</script>');
  const s0 = out.indexOf('<script>/* Elecmetric Universal Number System Converter: engine for Mode 06'); if (s0 < 0) throw new Error('Mode 06 script not found');
  out = out.slice(0, s0) + '<script>' + p.scripts + '</script>' + out.slice(out.indexOf('</script>', s0) + 9);
  out = out.split('bcd-converter/index.html').join(p.dir + '/index.html').split('bcd-converter/').join(p.dir + '/');
  const dir = path.join(root, 'calculators', p.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
  console.log('wrote calculators/' + p.dir + '/index.html (' + out.length + ' bytes); title ' + p.title.length + ', description ' + p.desc.length + ' characters');
  return out;
}
module.exports = { build, esc };
