/* Shared page assembly for the Bandwidth platform modes (calculators/<slug>/index.html).
   assemble({slug, name, title, desc, css, main, clients:[file], rp:{limits, plain}}) swaps a mode's content into the site shell
   (default: calculators/gcf-lcm-ratio-analysis/index.html) and inlines tools/bandwidth_engine.js plus the mode's client scripts. */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const MODES = [
  ['data-unit-converter', '01 Data Unit Converter'], ['download-upload-time-calculator', '02 Download & Upload Time'], ['website-bandwidth-calculator', '03 Website Bandwidth'],
  ['monthly-bandwidth-calculator', '04 Monthly Hosting Bandwidth'], ['throughput-calculator', '05 Network Throughput'], ['bandwidth-utilization-calculator', '06 Bandwidth Utilization'],
  ['video-streaming-bandwidth-calculator', '07 Video Streaming'], ['network-capacity-planner', '08 Network Capacity Planner'], ['bandwidth-delay-product-calculator', '09 Bandwidth-Delay Product'],
  ['protocol-overhead-calculator', '10 Protocol Overhead'], ['industrial-network-bandwidth-planner', '11 Industrial Network Planner']
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const modeNav = slug => MODES.map(([s, l]) => s === slug ? `<a class="chip on" aria-current="page" href="./">Mode ${esc(l)}</a>` : `<a class="chip" href="../${s}/">Mode ${esc(l)}</a>`).join('');

function assemble(o) {
  const shellPath = process.argv[2] || path.join(root, 'calculators/gcf-lcm-ratio-analysis/index.html');
  let s = fs.readFileSync(shellPath, 'utf8');
  const cut = (src, a0, b0, repl) => { const a = src.indexOf(a0); if (a < 0) throw new Error('marker not found: ' + a0); const b = src.indexOf(b0, a); if (b < 0) throw new Error('end marker not found: ' + b0); return src.slice(0, a) + repl + src.slice(b); };
  const T = esc(o.title), D = esc(o.desc);
  s = s.replace(/<title>[^<]*<\/title>/, '<title>' + T + '</title>').replace(/(<meta name="description" content=")[^"]*"/, '$1' + D + '"')
    .replace(/(<meta property="og:title" content=")[^"]*"/, '$1' + T + '"').replace(/(<meta property="og:description" content=")[^"]*"/, '$1' + D + '"')
    .replace(/(<meta name="twitter:title" content=")[^"]*"/, '$1' + T + '"').replace(/(<meta name="twitter:description" content=")[^"]*"/, '$1' + D + '"');
  { const a = s.indexOf('<style>#ns .ns-card'); if (a < 0) throw new Error('shell calculator style not found'); const b = s.indexOf('</style>', a) + 8; s = s.slice(0, a) + s.slice(b); }
  s = s.replace(/data-pin-u="[^"]*"/, 'data-pin-u="calculators/' + o.slug + '/"').replace(/data-pin-n="[^"]*"/, 'data-pin-n="' + esc(o.name) + '"');
  s = cut(s, '<main id="main" class="w">', '<!--rp:start-->', o.main);
  const strip = (src, sw) => { const a = src.indexOf('<script' + sw); if (a < 0) return src; return src.slice(0, a) + src.slice(src.indexOf('</script>', a) + 9); };
  s = strip(s, '>/* Elecmetric GCF Calculator: exact engine'); s = strip(s, ' id="em-ux1-js">');
  s = s.replace("document.getElementById('ns') || document.getElementById('nu')", "document.getElementById('bw')")
    .replace("KEY = 'elecmetric.gcf.report.meta'", "KEY = 'elecmetric.bandwidth.report.meta'").replace("'GC-'", "'BW-'")
    .replace("Elecmetric GCF Calculator: professional calculation report.", "Elecmetric Bandwidth platform: professional calculation report.").replace("Shared by the five GCF modes.", "Shared by the bandwidth modes.")
    .replace("{ textContent: 'GCF Calculator' }", "{ textContent: '" + o.name + "' }")
    .replace(/Elecmetric GCF Calculator \\u00b7 /, 'Elecmetric ' + o.name + ' \\u00b7 ')
    .replace(/'Exact whole-number arithmetic \(Euclidean algorithm, any length\)\.[^']*'/, "'" + o.rp.plain + "'");
  { const k = s.indexOf('Method and limits</h3>'); if (k < 0) throw new Error('rp method text not found'); const e = s.indexOf("</p>'", k) + 5;
    s = s.slice(0, k) + 'Method and limits</h3><p class="rp-lim">' + o.rp.limits + '</p>' + s.slice(e - 1); }
  const safe = t => t.replace(/<\/script/gi, '<\\/script');
  const sc = '<script id="bw-engine">' + safe(fs.readFileSync(path.join(__dirname, 'bandwidth_engine.js'), 'utf8')) + '</script>' +
    o.clients.map((f, i) => '<script id="bw-client' + (i ? i : '') + '">' + safe(fs.readFileSync(path.join(__dirname, f), 'utf8')) + '</script>').join('');
  s = s.replace('</head>', o.css + '</head>');
  const r = s.indexOf('<script id="rp-js">'); if (r < 0) throw new Error('rp-js not found');
  s = s.slice(0, r) + sc + s.slice(r);
  const dir = path.join(root, 'calculators', o.slug); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), s);
  console.log('wrote calculators/' + o.slug + '/index.html (' + s.length + ' bytes)');
}
module.exports = { assemble, MODES, esc, modeNav };
