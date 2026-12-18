#!/usr/bin/env node
/* Builds calculators/download-upload-time-calculator/index.html (Bandwidth platform, Mode 02). Run from the project root: node tools/bandwidth_time_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc;
const SLUG = 'download-upload-time-calculator', NAME = 'Download & Upload Time Calculator';
const TITLE = 'Download & Upload Time Calculator | File Transfer Time by Speed';
const DESC = 'Work out how long a file download or upload takes from file size and connection speed. Shows the theoretical time and a practical time with an efficiency or throughput you choose.';
const CSS = require('fs').readFileSync(require('path').join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .bw-t{display:grid;gap:12px;grid-template-columns:1fr 1.4fr 1fr;align-items:end;margin:12px 0}#bw .bw-t2{display:grid;gap:12px;grid-template-columns:1.4fr 1fr 1fr;align-items:end;margin:12px 0}
#bw .frow{display:grid;grid-template-columns:1fr 1.2fr auto;gap:8px;margin:0 0 8px;max-width:560px}#bw .frm{min-width:44px}#bw .ns-in.fv{min-width:0}
#bw .tile{display:inline-block;margin:2px 18px 2px 0}#bw .tile b{color:var(--num)}#bw .res .big{font:600 20px/1.5 var(--mono)}
#bw .ns-t td.r{word-break:normal}
@media(max-width:820px){#bw .bw-t,#bw .bw-t2{grid-template-columns:1fr}#bw .frow{grid-template-columns:1fr 1fr auto}}</style>`);
const conv = (v, f, r, u, eff) => { const bits = E.toBits(E.parseDecimal(v).q, E.unit(f)), R = E.toBits(E.parseDecimal(r).q, E.unit(u)); const t = E.transferSeconds(bits, R, eff ? E.parseEfficiency(eff).frac : null); return E.formatDuration(t).text + ' (' + E.formatQ(t, 10).plain + ' s)'; };
const EXS = [
  ['1', 'GB', '100', 'Mbit/s', null, '1 GB over a 100 Mbit/s link, full rate, no overhead.'],
  ['500', 'MB', '50', 'Mbit/s', null, 'Half the data on half the speed takes the same time.'],
  ['1', 'GiB', '100', 'Mbit/s', null, 'A binary gibibyte is 7.4% larger than a gigabyte, so it takes longer.'],
  ['1', 'GB', '100', 'Mbit/s', '80', 'The same transfer at an assumed 80% efficiency: 25% longer.'],
  ['1', 'TB', '1', 'Gbit/s', null, 'A terabyte over gigabit Ethernet at full rate.'],
  ['1', 'GB', '12.5', 'MB/s', null, 'Speed given in megabytes per second gives the same 80 s.']];
const exRows = EXS.map(([v, f, r, u, e, c]) => `<tr><td><b>${v} ${f}</b> at <b>${r} ${u}</b>${e ? ' (' + e + '%)' : ''}</td><td class="n">${esc(conv(v, f, r, u, e))}</td><td>${esc(c)}</td></tr>`).join('');
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [
  chip('1 GB at 100 Mbps', { f: [['1', 'GB']], r: ['100', 'Mbit/s'] }), chip('500 MB at 50 Mbps', { f: [['500', 'MB']], r: ['50', 'Mbit/s'] }),
  chip('4 GB film at 25 Mbps, 85%', { f: [['4', 'GB']], r: ['25', 'Mbit/s'], e: '85' }), chip('1 TB at 1 Gbps, 85%', { f: [['1', 'TB']], r: ['1', 'Gbit/s'], e: '85' }),
  chip('Upload 50 GiB at 20 Mbps', { d: 'up', f: [['50', 'GiB']], r: ['20', 'Mbit/s'], e: '90' }),
  chip('3 files at 100 Mbps', { f: [['700', 'MB'], ['1.2', 'GB'], ['350', 'MB']], r: ['100', 'Mbit/s'], e: '90' }),
  chip('1 GB, link 100, measured 80 Mbps', { f: [['1', 'GB']], r: ['100', 'Mbit/s'], thr: ['80', 'Mbit/s'] })].join('');
const faqs = [
  ['How do I calculate download time?', 'Convert the file size to bits (1 byte = 8 bits), convert the speed to bits per second, and divide: time in seconds = size in bits \u00f7 speed in bit/s. A 1 GB file over a 100 Mbit/s link is 8,000,000,000 \u00f7 100,000,000 = 80 seconds.'],
  ['Why is my real download slower than the calculator says?', 'The theoretical time assumes the full link rate for every second with no overhead. In practice packet headers, retransmissions, congestion, Wi-Fi conditions, server limits and disk speed all reduce the usable rate. Use the practical result with an efficiency or a throughput you have measured.'],
  ['What efficiency should I enter?', 'There is no single correct value. It depends on the protocol, the path and the load, so this calculator does not guess one. Start from a measured transfer rate if you have one, or try a few assumed values and compare the practical times.'],
  ['Is a 100 Mbps connection 100 MB per second?', 'No. 100 Mbps is 100 megabits per second, which is 12.5 megabytes per second at the full link rate. Divide megabits by 8 to get megabytes.'],
  ['Does upload take longer than download?', 'It often does because many plans have a lower upload speed than download speed. The arithmetic is the same, so enter the upload rate of your connection when you choose Upload.'],
  ['Is a gigabyte the same as a gibibyte here?', 'No. GB is 1,000,000,000 bytes and GiB is 1,073,741,824 bytes. Choose the unit your file size is really in. The Data Unit Converter (Mode 01) shows the difference.'],
  ['Can I add several files?', 'Yes, add as many as 20. They are summed and sent one after another at the same rate. Sending them in parallel shares the link rather than adding speed.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const unitSel = `<select id="bw-rateu" class="ns-sel" aria-label="Link speed unit"></select>`;
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Download &amp; Upload Time Calculator</span></li></ol></nav>
<h1>Download &amp; Upload Time Calculator</h1>
<p class="lede">Enter one or more file sizes and your connection speed to see how long a download or upload takes. You get two separate answers: the theoretical time at the full link rate, and a practical time from an efficiency or throughput that you choose. A link rate is never presented as guaranteed file-transfer speed.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#formula">The formula</a><a class="chip" href="#theory-practice">Theoretical and practical time</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Download and upload time"><div class="bw-f"><label class="ns-l" for="bw-dir">Direction</label><select id="bw-dir" class="ns-sel" style="max-width:260px"><option value="down">Download</option><option value="up">Upload</option></select></div>
<div class="bw-f" style="margin-top:12px"><span class="ns-l" id="bw-fl">File size</span><div id="bw-files" role="group" aria-labelledby="bw-fl"></div><button type="button" class="btn2" id="bw-addfile">Add another file</button></div>
<div class="bw-t"><div><label class="ns-l" for="bw-rate">Link speed</label><input id="bw-rate" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="100"></div><div><label class="ns-l" for="bw-rateu">Speed unit</label>${unitSel}</div><div></div></div>
<div class="bw-t2"><div><label class="ns-l" for="bw-model">Practical time is based on</label><select id="bw-model" class="ns-sel"><option value="eff">Protocol efficiency (%)</option><option value="thr">Expected throughput</option></select></div>
<div id="bw-effbox"><label class="ns-l" for="bw-eff">Efficiency (% of link speed)</label><input id="bw-eff" class="ns-in" type="text" inputmode="decimal" autocomplete="off" value="100" aria-describedby="bw-effh"></div>
<div id="bw-thrbox" hidden><label class="ns-l" for="bw-thr">Expected throughput</label><input id="bw-thr" class="ns-in" type="text" inputmode="decimal" autocomplete="off" value="80"></div>
<div id="bw-thru-box"><label class="ns-l" for="bw-thru" id="bw-thrul">Throughput unit</label><select id="bw-thru" class="ns-sel"></select></div></div>
<p class="note" id="bw-effh">100% means the full link rate. Lower values represent an assumed or measured effective rate. This is your assumption, not a measurement.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="formula"><h2>The formula</h2><p>Transfer time is the amount of data divided by the rate at which it moves. With the size <b>S</b> in bits and the speed <b>R</b> in bits per second:</p>
<pre>T = S \u00f7 R      with S (bits) = file size (bytes) \u00d7 8</pre>
<p>For a 1 GB file (1,000,000,000 bytes = 8,000,000,000 bits) over a 100 Mbit/s link (100,000,000 bit/s), T = 8,000,000,000 \u00f7 100,000,000 = <b>80 seconds</b>. File sizes are usually in bytes and link speeds in bits per second, so the factor of 8 is where most mistakes happen.</p></section>
<section id="theory-practice"><h2>Theoretical time and practical time</h2>
<p>The <b>theoretical time</b> assumes every second carries data at the full link rate. It is the shortest time the link could possibly take and it is not a forecast. The <b>practical time</b> divides the size by a lower effective rate, either the link speed multiplied by an efficiency you choose, or a throughput you expect or have measured. The two answers are shown separately so that a subscription speed is not mistaken for usable file-transfer speed. Latency, connection set-up, retransmissions and congestion are not modelled.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Transfer</th><th>Time</th><th>Note</th></tr></thead><tbody>${exRows}</tbody></table></div><p class="note">Select an example above to see its working, the per-speed comparison and the checks.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>Time = size in bits \u00f7 rate in bits per second, calculated exactly. Rounding is for display only, to the millisecond.</li>
<li>The theoretical and practical results are separate. The practical result uses only an efficiency or throughput that you enter.</li>
<li>Efficiency must be above 0% and no more than 100%. An expected throughput above the link speed is rejected so a Mbit/s versus MB/s mix-up is caught.</li>
<li>Decimal (GB) and binary (GiB) sizes are different units and are never treated as equal.</li>
<li>Upload and download are labelled separately. Enter the speed that applies to the direction you choose.</li>
<li>Zero, negative and malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../monthly-bandwidth-calculator/">Monthly Hosting Bandwidth (Mode 04)</a><a class="chip" href="../throughput-calculator/">Network Throughput (Mode 05)</a><a class="chip" href="../bandwidth-utilization-calculator/">Bandwidth Utilization (Mode 06)</a><a class="chip" href="../protocol-overhead-calculator/">Protocol Overhead (Mode 10)</a><a class="chip" href="../../converters/digital-storage-converter.html">Digital Storage Converter</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_time_client.js'], rp: {
  plain: 'Exact arithmetic: time = size in bits / rate in bit/s. The theoretical time is a lower bound at the full link rate; the practical time uses the efficiency or throughput entered. Neither models latency or congestion.',
  limits: 'Time is the size in bits divided by the rate in bits per second, calculated exactly. The theoretical time assumes the full link rate and is a lower bound, not a prediction. The practical time uses the efficiency or throughput stated on this sheet, which is an assumption or a separate measurement. Latency, connection set-up, retransmissions, congestion and server or disk limits are not modelled, so this sheet is an estimate and not a network design approval.' } });
