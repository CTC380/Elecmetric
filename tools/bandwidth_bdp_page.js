#!/usr/bin/env node
/* Builds calculators/bandwidth-delay-product-calculator/index.html (Bandwidth platform, Mode 09). Run from the project root: node tools/bandwidth_bdp_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'bandwidth-delay-product-calculator', NAME = 'Bandwidth-Delay Product Calculator';
const TITLE = 'Bandwidth-Delay Product Calculator | BDP and TCP Window Size';
const DESC = 'Calculate the bandwidth-delay product from bandwidth and round-trip time, the data in flight needed to fill a link, and the throughput a TCP window can sustain.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 20px/1.5 var(--mono)}#bw .res .big b{color:var(--num)}#bw .tile{display:inline-block;font-weight:500}#bw .ns-t td.r{word-break:normal}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val) => `<div><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const U = (id, label) => `<div><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel"></select></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [chip('100 Mbps, 50 ms', {}), chip('1 Gbps, 10 ms, 64 KiB window', { bw: '1', bwu: 'Gbit/s', rtt: '10', win: '64', winu: 'KiB' }), chip('10 Gbps, 100 ms', { bw: '10', bwu: 'Gbit/s', rtt: '100' }),
  chip('Window 65,535 B at 50 ms', { win: '65535', winu: 'B', mss: '1460' }), chip('1 MiB window, 100 Mbps, 100 ms', { rtt: '100', win: '1', winu: 'MiB' })].join('');
const R = v => E.parseDecimal(String(v)).q, byt = q => E.formatQ(E.div(q, E.fromInt(8)), 12).shown + ' bytes';
const bd = (v, u, r) => E.bdp(E.toBits(R(v), E.unit(u)), E.toSeconds(R(r), 'ms'));
const wr = (w, wu, r) => E.formatQ(E.div(E.windowRate(E.toBits(R(w), E.unit(wu)), E.toSeconds(R(r), 'ms')), E.fromInt(1000000)), 10).shown + ' Mbit/s';
const exr = [['100 Mbit/s \u00d7 50 ms', byt(bd('100', 'Mbit/s', 50)), 'The reference case: 5,000,000 bits in flight.'], ['1 Gbit/s \u00d7 10 ms', byt(bd('1', 'Gbit/s', 10)), 'A fast, short path still needs over a megabyte in flight.'],
  ['10 Gbit/s \u00d7 100 ms', byt(bd('10', 'Gbit/s', 100)), 'Long fast paths need very large windows.'], ['12.5 MB/s \u00d7 50 ms', byt(bd('100', 'Mbit/s', 50)), 'Bytes per second give the same answer as 100 Mbit/s.'],
  ['65,535-byte window at 50 ms', wr('65535', 'B', 50) + ' at most', 'Without window scaling a TCP connection cannot exceed about 10.5 Mbit/s at this round-trip time, whatever the link speed.'],
  ['64 KiB window at 50 ms', wr('64', 'KiB', 50) + ' at most', 'A binary 64 KiB is 65,536 bytes.'], ['1 MiB window at 100 ms', wr('1', 'MiB', 100) + ' at most', 'A larger window raises the ceiling in proportion.']
].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="n">${b}</td><td>${esc(c)}</td></tr>`).join('');
const faqs = [
  ['What is the bandwidth-delay product?', 'It is the bandwidth of a link multiplied by its round-trip time. The result is the amount of data that can be in flight on the path at one moment. To keep a link full, the sender must be able to have at least that much data sent but not yet acknowledged.'],
  ['How do I calculate the BDP?', 'Convert the bandwidth to bits per second and the round-trip time to seconds, then multiply. 100 Mbit/s \u00d7 0.05 s = 5,000,000 bits = 625,000 bytes. Divide bits by 8 to get bytes.'],
  ['What is the round-trip time?', 'It is the time for a packet to travel to the destination and for the reply to come back. It is not the one-way delay. You can measure it with a tool such as ping. This calculator does not assume any round-trip time.'],
  ['Why does a high BDP limit TCP speed?', 'TCP can only have as much data in flight as the smaller of the sender\u2019s and receiver\u2019s windows. If that window is smaller than the BDP, the sender stops and waits for acknowledgements, and the link sits partly idle. The achievable rate is then at most the window divided by the round-trip time.'],
  ['What is TCP window scaling?', 'The TCP header\u2019s window field is 16 bits, so without scaling the largest window is 65,535 bytes. The window scale option (RFC 7323) multiplies it and allows windows up to 1,073,725,440 bytes. Paths with a BDP above 65,535 bytes need it to be used.'],
  ['Does this tell me my actual TCP throughput?', 'No. The window divided by the round-trip time is a ceiling. Real throughput is also reduced by packet loss and congestion control, and by the application and disks. Use the Network Throughput calculator (Mode 05) for a measured rate. RFC 6349 describes a framework for TCP throughput testing.'],
  ['What bandwidth should I enter?', 'Use the bottleneck bandwidth of the path, which is the smallest link capacity on it. The Network Throughput calculator (Mode 05) shows how to find the bottleneck of several links.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Bandwidth-Delay Product Calculator</span></li></ol></nav>
<h1>Bandwidth-Delay Product Calculator</h1>
<p class="lede">Calculate the bandwidth-delay product (BDP) of a network path: the data that must be in flight to keep the link full. Add a TCP window size to see the highest rate that window can sustain at your round-trip time, and whether the window or the link is the limit.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#formula">The formula</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Bandwidth-delay product"><div class="wg"><div class="pair">${F('bw', 'Bandwidth', '100')}${U('bwu', 'Unit')}</div><div class="pair">${F('rtt', 'Round-trip time', '50')}${U('rttu', 'Time unit')}</div></div>
<h2 class="opt">Optional: TCP window and segment size (leave empty to ignore)</h2><div class="wg"><div class="pair">${F('win', 'Window size', '')}${U('winu', 'Unit')}</div>${F('mss', 'Segment payload size (bytes)', '')}</div>
<p class="note">Use the bottleneck bandwidth of the path and a measured round-trip time (for example from ping). A window of 65,535 bytes is the largest TCP window without window scaling.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="formula"><h2>The formula</h2><pre>BDP (bits)  = bandwidth (bit/s) \u00d7 round-trip time (s)
BDP (bytes) = BDP (bits) \u00f7 8
window-limited rate = window (bits) \u00f7 round-trip time (s)</pre>
<p>For 100 Mbit/s and a 50 ms round-trip time the BDP is 100,000,000 \u00d7 0.05 = 5,000,000 bits = <b>625,000 bytes</b>. A connection whose window is smaller than the BDP cannot fill the link: its rate is limited to the window divided by the round-trip time. The TCP window field is 16 bits, so windows above 65,535 bytes need the window scaling option (RFC 7323).</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Case</th><th>Result</th><th>Note</th></tr></thead><tbody>${exr}</tbody></table></div><p class="note">Decimal units unless marked KiB or MiB. Select an example above to see the working and the comparison tables.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>BDP = bandwidth \u00d7 round-trip time, exactly, with bits converted to bytes by dividing by 8. Rounding is for display only.</li>
<li>The round-trip time and bandwidth are always yours: nothing is assumed. The comparison tables use illustrative values and say so.</li>
<li>The window rate is a ceiling from window and round-trip time only. Loss and congestion control are not modelled.</li>
<li>Windows above 65,535 bytes are flagged as needing window scaling, and a BDP above the largest scaled window is flagged.</li>
<li>Decimal (kB, MB) and binary (KiB, MiB) results are both shown and kept separate.</li>
<li>Zero, negative and malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../download-upload-time-calculator/">Download &amp; Upload Time (Mode 02)</a><a class="chip" href="../throughput-calculator/">Network Throughput (Mode 05)</a><a class="chip" href="../bandwidth-utilization-calculator/">Bandwidth Utilization (Mode 06)</a><a class="chip" href="../protocol-overhead-calculator/">Protocol Overhead (Mode 10)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_bdp_client.js'], rp: {
  plain: 'Exact arithmetic: BDP = bandwidth (bit/s) x round-trip time (s); bytes = bits / 8; window-limited rate = window / round-trip time. Bandwidth and round-trip time are user inputs.',
  limits: 'The bandwidth-delay product is the stated bandwidth multiplied by the stated round-trip time, calculated exactly. The window-limited rate is a ceiling from the window size and the round-trip time only and does not include packet loss, congestion control or application and disk limits. The bandwidth should be the bottleneck of the path and the round-trip time should be measured. This sheet describes a calculation and is not a performance guarantee.' } });
