#!/usr/bin/env node
/* Builds calculators/data-unit-converter/index.html (Bandwidth platform, Mode 01: Data Unit Converter).
   Uses an existing calculator page as the layout shell (head, header, footer, report card, layout-standard script), swaps in this page's
   title, styles, content and scripts, and inlines tools/bandwidth_engine.js + tools/bandwidth_unit_client.js. Run from the project root:
   node tools/bandwidth_unit_page.js [shellPage]   (default shell: calculators/gcf-lcm-ratio-analysis/index.html) */
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const E = require('./bandwidth_engine.js');
const SLUG = 'data-unit-converter';
const TITLE = 'Data Unit Converter | Bits, Bytes, MB, MiB, Mbps and MB/s';
const H1 = 'Data Unit Converter: Bits, Bytes and Data Rates';
const DESC = 'Convert bits, bytes, SI (kB, MB, GB) and binary (KiB, MiB, GiB) data units and data rates (Mbit/s, MB/s, GiB/s) exactly, with every unit shown at once, working and checks.';

const MODES = [
  ['data-unit-converter', '01 Data Unit Converter'], ['download-upload-time-calculator', '02 Download & Upload Time'], ['website-bandwidth-calculator', '03 Website Bandwidth'],
  ['monthly-bandwidth-calculator', '04 Monthly Hosting Bandwidth'], ['throughput-calculator', '05 Network Throughput'], ['bandwidth-utilization-calculator', '06 Bandwidth Utilization'],
  ['video-streaming-bandwidth-calculator', '07 Video Streaming'], ['network-capacity-planner', '08 Network Capacity Planner'], ['bandwidth-delay-product-calculator', '09 Bandwidth-Delay Product'],
  ['protocol-overhead-calculator', '10 Protocol Overhead'], ['industrial-network-bandwidth-planner', '11 Industrial Network Planner']
];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const conv = (v, a, b, sig) => { const r = E.convert(v, a, b); if (!r.ok) throw new Error(r.error); return E.formatQ(r.out, sig || 12); };

/* ---------- page-specific CSS (site variables only) ---------- */
const CSS = `<style id="bw-css">#bw .ns-card{padding:16px 16px 18px}#bw .bw-grid{display:grid;gap:12px;grid-template-columns:1.1fr 1.7fr auto 1.7fr 1fr;align-items:end}
#bw .ns-l,#bw label.ns-l{display:block;font-weight:600;font-size:13px;margin:0 0 4px}
#bw .ns-in,#bw .ns-sel{display:block;width:100%;box-sizing:border-box;font:500 18px/1.3 var(--mono);padding:10px 12px;min-height:48px;border-radius:8px;border:1px solid var(--line);background:var(--field);color:var(--ink)}
#bw .ns-sel{font:500 14px var(--body)}#bw .ns-in:focus,#bw .ns-sel:focus{outline:2px solid var(--gold);outline-offset:1px}#bw .ns-in.bad{border-color:var(--err)}
#bw .ns-msg{min-height:1.4em;margin:8px 0 4px;color:var(--err)}#bw .ns-act{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 10px}
#bw .btn2,#bw .chipb{font:600 13px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:8px 12px;min-height:38px;cursor:pointer}
#bw .btn2:hover,#bw .chipb:hover{background:var(--field)}#bw .chipb{border-radius:999px;padding:5px 12px;min-height:32px;font-weight:500;margin:3px 4px 3px 0}
#bw .btn2:focus-visible,#bw .chipb:focus-visible{outline:2px solid var(--gold);outline-offset:2px}#bw .swap{min-width:44px;min-height:48px;font-size:18px}
#bw .ns-try{margin:6px 0 0}#bw .res .big{font:700 26px/1.35 var(--mono);color:var(--num);word-break:break-word}#bw .res .big .btn2{vertical-align:middle;font-size:12px;padding:3px 10px;min-height:30px}
#bw .res .sub{color:var(--muted);margin:2px 0 10px}#bw .res .sub b{font-family:var(--mono);color:var(--num);word-break:break-all}#bw .bwn{margin:6px 0;max-width:80ch;line-height:1.5}
#bw .ns-t td.r{font:600 15px var(--mono);color:var(--num);word-break:break-all}#bw .ns-t td.r small{font:500 12px var(--mono);color:var(--muted);font-weight:500}#bw .ns-t td small{color:var(--muted)}
#bw tr.cu td{background:var(--gold-fill)}#bw .ns-flag{font:600 11px var(--body);border-radius:999px;padding:1px 8px;margin-left:6px;border:1px solid var(--line);color:var(--muted);vertical-align:middle}#bw .ns-flag.r{color:var(--gold);border-color:var(--gold)}
#bw ol.steps{font:14px/1.6 var(--mono);padding-left:26px}#bw .vlist{list-style:none;margin:0;padding:0;line-height:1.6}#bw h3{margin:14px 0 4px}
.sr-only{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}code{font-family:var(--mono)}[hidden]{display:none!important}
.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}
.refgrid td.n,.refgrid td{font-family:var(--mono)}
@media(max-width:820px){#bw .bw-grid{grid-template-columns:1fr}#bw .bw-f.s{justify-self:start}}@media(max-width:700px){.fmodes{flex-wrap:nowrap;overflow-x:auto;padding-bottom:6px}.fmodes .chip,.fmodes .ns-l{flex:none;white-space:nowrap}}</style>`;

/* ---------- content generated from the engine ---------- */
const prefixes = [['k', 'Ki', 1], ['M', 'Mi', 2], ['G', 'Gi', 3], ['T', 'Ti', 4], ['P', 'Pi', 5], ['E', 'Ei', 6]];
const siIec = prefixes.map(([s, i, n]) => {
  const sb = E.unit((s) + 'B'), ib = E.unit(i + 'B');
  const sv = E.formatQ(E.div(E.fromInt(sb.factor), E.fromInt(8)), 30).shown, iv = E.formatQ(E.div(E.fromInt(ib.factor), E.fromInt(8)), 30).shown;
  const ex = E.formatQ(E.binaryExcessPercent(sb.id, ib.id), 5).shown;
  return `<tr><td><b>${s}B</b> (${E.unit(s + 'B').name})</td><td class="n">${sv}</td><td><b>${i}B</b> (${E.unit(i + 'B').name})</td><td class="n">${iv}</td><td class="n">${ex}%</td></tr>`;
}).join('');

const EX = [ // [value, from, to, sig, comment]
  ['1', 'B', 'bit', 15, 'One byte is eight bits.'],
  ['1', 'MB', 'Mbit', 15, 'A decimal megabyte is eight megabits.'],
  ['1', 'MiB', 'Mbit', 15, 'A binary mebibyte is a little more than eight megabits.'],
  ['8', 'Mbit/s', 'MB/s', 15, 'Eight megabits per second is one megabyte per second.'],
  ['100', 'Mbit/s', 'MB/s', 15, 'A 100 Mbps link is 12.5 MB/s at most, before any overhead.'],
  ['1', 'Gbit/s', 'MiB/s', 10, 'Gigabit Ethernet is about 119.2 MiB/s of raw line rate.'],
  ['500', 'GB', 'GiB', 10, 'A drive sold as 500 GB holds about 465.66 GiB.'],
  ['1', 'TB', 'TiB', 10, 'A 1 TB drive is about 0.9095 TiB.'],
  ['1', 'GiB', 'GB', 10, 'A binary gibibyte is 1.073741824 decimal gigabytes.']
];
const exRows = EX.map(([v, a, b, sg, c]) => { const r = conv(v, a, b, sg); return `<tr><td><b>${v} ${a}</b></td><td class="n">${r.exact ? '' : '\u2248 '}${r.shown} ${b}</td><td>${c}</td></tr>`; }).join('');
const chips = [
  ['1', 'B', 'bit', '1 B to bit'], ['1', 'MB', 'Mbit', '1 MB to Mbit'], ['1', 'MiB', 'Mbit', '1 MiB to Mbit'], ['500', 'GB', 'GiB', '500 GB to GiB'], ['1', 'TB', 'TiB', '1 TB to TiB'],
  ['8', 'Mbit/s', 'MB/s', '8 Mbps to MB/s'], ['100', 'Mbit/s', 'MB/s', '100 Mbps to MB/s'], ['1', 'Gbit/s', 'MiB/s', '1 Gbps to MiB/s']
].map(([v, f, t, l]) => `<button type="button" class="chipb" data-ex='${JSON.stringify({ v, f, t })}'>${esc(l)}</button>`).join('');

const faqs = [
  ['Why does a 500 GB drive show about 465 GB on my computer?', 'Drive makers use decimal units: 500 GB is 500,000,000,000 bytes. A system that reports binary quantities divides by 1,073,741,824 bytes per GiB and gets about 465.66 GiB. Some operating systems label that number "GB". No space is missing: the same number of bytes is being shown in two different units.'],
  ['What is the difference between MB, Mb, MiB and Mbit?', 'An upper-case B is a byte and a lower-case b is a bit, so MB is a megabyte and Mb is a megabit. MiB is the IEC binary mebibyte, 1,048,576 bytes, while MB is 1,000,000 bytes. Mbit is the unambiguous way to write megabit, and Mb is a common short form.'],
  ['Is Mbps the same as MB/s?', 'No. Mbps means megabits per second and MB/s means megabytes per second. One byte is eight bits, so 8 Mbps is 1 MB/s and 100 Mbps is 12.5 MB/s, before any protocol overhead.'],
  ['Is 1 KB 1000 bytes or 1024 bytes?', 'The SI symbol is kB (lower-case k) and it means 1,000 bytes. The IEC symbol for 1,024 bytes is KiB. The informal "KB" has been used for both, which is why this converter keeps kB and KiB as separate units and never treats them as equal.'],
  ['Why can I not convert MB to Mbps directly?', 'MB is an amount of data and Mbps is a speed. Converting between them needs a time: data divided by time gives a rate. Use the Download & Upload Time calculator (Mode 02) or the Monthly Hosting Bandwidth calculator (Mode 04) when a time is involved.'],
  ['Does converting 100 Mbps tell me my real download speed?', 'No. It tells you the link rate expressed in another unit. Actual throughput is lower because of headers, retransmissions, congestion and server limits. The Network Throughput calculator (Mode 05) separates link capacity, measured throughput and goodput.'],
  ['What does kbps mean, and why a lower-case k?', 'kbps is kilobits per second. In the SI system the prefix for one thousand is a lower-case k, so kbit/s is correct. Upper-case K is used only in the IEC binary prefix Ki (1,024), as in Kibit/s.'],
  ['How accurate is the converter, and are my numbers sent anywhere?', 'Every value is calculated with exact whole numbers and fractions in your browser, so there is no floating-point error, and rounding happens only when the result is shown. Calculator inputs are not submitted to Elecmetric.']
];
const faqHtml = faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('');

const modeNav = MODES.map(([s, l]) => s === SLUG ? `<a class="chip on" aria-current="page" href="./">Mode ${esc(l)}</a>` : `<a class="chip" href="../${s}/">Mode ${esc(l)}</a>`).join('');

const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Data Unit Converter</span></li></ol></nav>
<h1>${esc(H1)}</h1>
<p class="lede">Convert between bits and bytes, between SI units (kB, MB, GB, powers of 1000) and IEC binary units (KiB, MiB, GiB, powers of 1024), and between data rates such as Mbit/s and MB/s. SI and binary units are kept separate and never treated as equal, a data size is never mixed up with a data rate, and every result is exact.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#bits-bytes">Bits and bytes</a><a class="chip" href="#si-iec">SI and binary units</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this converter follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${modeNav}</nav>
<section class="card ns-card" aria-label="Data unit converter"><div class="bw-grid">
<div class="bw-f v"><label class="ns-l" for="bw-v">Value</label><input id="bw-v" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="1" aria-describedby="bw-msg"></div>
<div class="bw-f"><label class="ns-l" for="bw-from">From</label><select id="bw-from" class="ns-sel"></select></div>
<div class="bw-f s"><button type="button" class="btn2 swap" id="bw-swap" aria-label="Swap the two units" title="Swap units">\u21c4</button></div>
<div class="bw-f"><label class="ns-l" for="bw-to">To</label><select id="bw-to" class="ns-sel"></select></div>
<div class="bw-f"><label class="ns-l" for="bw-prec">Precision</label><select id="bw-prec" class="ns-sel"><option value="6">6 significant digits</option><option value="10" selected>10 significant digits</option><option value="15">15 significant digits</option><option value="exact">Exact (up to 30 digits)</option></select></div>
</div><p class="ns-msg" id="bw-msg" role="alert"></p>
<div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy as text</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="bits-bytes"><h2>Bits and bytes: the notation that matters</h2>
<p>A <b>bit</b> is one binary digit. A <b>byte</b> is eight bits. The letter case is part of the unit: a lower-case <code>b</code> is a bit and an upper-case <code>B</code> is a byte. Storage sizes are usually quoted in bytes (MB, GB) and link speeds in bits per second (Mbit/s, Gbit/s), which is why a 100 Mbit/s connection moves at most 12.5 megabytes each second.</p>
<div class="tw"><table><thead><tr><th>Symbol</th><th>Meaning</th><th>Kind</th></tr></thead><tbody>
<tr><td><code>b</code>, <code>bit</code></td><td>bit</td><td>data quantity</td></tr><tr><td><code>B</code></td><td>byte = 8 bits</td><td>data quantity</td></tr>
<tr><td><code>kbit</code>, <code>Mbit</code></td><td>kilobit = 1,000 bit, megabit = 1,000,000 bit</td><td>data quantity</td></tr><tr><td><code>kB</code>, <code>MB</code></td><td>kilobyte = 1,000 B, megabyte = 1,000,000 B</td><td>data quantity</td></tr>
<tr><td><code>Mbit/s</code> (Mbps)</td><td>megabits per second</td><td>data rate</td></tr><tr><td><code>MB/s</code> (MBps)</td><td>megabytes per second</td><td>data rate</td></tr></tbody></table></div>
<p>So <code>8 Mbit/s = 1 MB/s</code> and <code>1 MB = 8 Mbit</code>. A data quantity is a size and a data rate is a speed: they have different units and cannot be converted into each other without a time.</p></section>
<section id="si-iec"><h2>SI units and IEC binary units are different</h2>
<p>SI prefixes (k, M, G, T, P, E) are powers of 1,000. The IEC binary prefixes (Ki, Mi, Gi, Ti, Pi, Ei) are powers of 1,024 and were introduced so that the two meanings would not be confused. The table gives each pair in bytes and shows how much larger the binary unit is. The gap grows with each prefix, from 2.4% at kilo to about 15.3% at exa.</p>
<div class="tw"><table class="refgrid"><thead><tr><th>SI unit</th><th>Bytes</th><th>IEC unit</th><th>Bytes</th><th>Binary is larger by</th></tr></thead><tbody>${siIec}</tbody></table></div>
<p class="note">Source: NIST reference on prefixes for binary multiples and IEC 80000-13. The table is generated from the same exact unit definitions the converter uses.</p></section>
<section id="examples"><h2>Worked examples</h2>
<div class="tw"><table><thead><tr><th>Input</th><th>Result</th><th>Note</th></tr></thead><tbody>${exRows}</tbody></table></div>
<p class="note">Results marked \u2248 are rounded to the digits shown. Select any example above to see its working and the full unit table.</p></section>
<section id="rules"><h2>Rules this converter follows</h2><ul>
<li>Every unit is stored as an exact whole number of bits (or bit/s). Every conversion is multiplication and division of exact fractions, so there is no floating-point error.</li>
<li>SI (powers of 1,000) and IEC (powers of 1,024) units are separate. MB and MiB, or Mbit/s and Mibit/s, are never silently treated as equal.</li>
<li>Symbols are case-sensitive: <code>b</code> is a bit, <code>B</code> is a byte, and the SI kilo prefix is a lower-case <code>k</code>.</li>
<li>A data quantity cannot be converted into a data rate. The converter explains this instead of guessing a time.</li>
<li>Negative values, text and malformed numbers are rejected with a message. Commas are accepted only as thousands separators.</li>
<li>Rounding is for display only. Choose Exact to show up to 30 significant digits.</li>
<li>Converting a link rate does not give actual throughput. See the throughput and protocol overhead calculators for that.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqHtml}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../download-upload-time-calculator/">Download &amp; Upload Time (Mode 02)</a><a class="chip" href="../monthly-bandwidth-calculator/">Monthly Hosting Bandwidth (Mode 04)</a><a class="chip" href="../throughput-calculator/">Network Throughput (Mode 05)</a><a class="chip" href="../protocol-overhead-calculator/">Protocol Overhead (Mode 10)</a><a class="chip" href="../../converters/digital-storage-converter.html">Digital Storage Converter</a><a class="chip" href="../number-system-converter/">Number System Converter</a><a class="chip" href="../bitwise-operations-calculator/">Bitwise Operations Calculator</a></p></section>`;

const lib = require('./bandwidth_page_lib.js');
lib.assemble({ slug: SLUG, name: 'Data Unit Converter', title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_unit_client.js'], rp: {
  plain: 'Exact arithmetic with SI and IEC unit definitions, 1 byte = 8 bits. A conversion is not a throughput measurement.',
  limits: 'Values are converted with exact whole-number arithmetic using the SI (powers of 1000) and IEC binary (powers of 1024) unit definitions, with 1 byte = 8 bits. A data quantity is not a data rate, and a link rate is not measured throughput. This sheet records a conversion and does not establish network performance.' } });
