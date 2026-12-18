#!/usr/bin/env node
/* Builds calculators/throughput-calculator/index.html (Bandwidth platform, Mode 05). Run from the project root: node tools/bandwidth_thru_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'throughput-calculator', NAME = 'Network Throughput Calculator';
const TITLE = 'Network Throughput Calculator | Throughput, Goodput and Link Capacity';
const DESC = 'Calculate measured network throughput from data and time, separate it from application goodput and link capacity, find the bottleneck link, or predict goodput from capacity and efficiency.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .wg .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 20px/1.5 var(--mono)}#bw .res .big b{color:var(--num)}#bw .tile{display:inline-block;margin:2px 18px 2px 0}#bw .ns-t td.r{word-break:normal}
#bw .frow{display:grid;grid-template-columns:1fr 1.2fr auto;gap:8px;margin:0 0 8px;max-width:560px}#bw .frm{min-width:44px}#bw .ns-in.lv{min-width:0}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const U = (id, label) => `<div><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel"></select></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [
  chip('1 GB in 80 s on 100 Mbps', { calc: 'meas', data: '1', datau: 'GB', time: '80', timeu: 's', links: [['100', 'Mbit/s']] }),
  chip('900 MB payload of 1 GB in 100 s', { calc: 'meas', data: '1', datau: 'GB', pay: '900', payu: 'MB', time: '100', timeu: 's', links: [['100', 'Mbit/s']] }),
  chip('Path with a bottleneck', { calc: 'meas', data: '500', datau: 'MB', time: '50', timeu: 's', links: [['1', 'Gbit/s'], ['100', 'Mbit/s'], ['500', 'Mbit/s']] }),
  chip('Predict goodput at 90%', { calc: 'pred', eff: '90', need: '4', needu: 'GB', links: [['100', 'Mbit/s']] }),
  chip('Throughput above capacity', { calc: 'meas', data: '2', datau: 'GB', time: '80', timeu: 's', links: [['100', 'Mbit/s']] })].join('');
const R = v => E.parseDecimal(String(v)).q, mb = q => E.formatQ(E.div(q, E.fromInt(1000000)), 10).shown + ' Mbit/s';
const th = (v, u, t, tu) => mb(E.throughput(E.toBits(R(v), E.unit(u)), E.toSeconds(R(t), tu)));
const ex = [['1 GB in 80 s', th('1', 'GB', 80, 's'), 'Exactly a 100 Mbit/s link running at full rate.'], ['500 MB in 60 s', th('500', 'MB', 60, 's'), 'Less than the nominal 100 Mbit/s: a third of the link is unused.'],
  ['1 GB in 4 min', th('1', 'GB', 4, 'min'), 'Minutes are converted to seconds exactly.'], ['125 MB in 500 ms', th('125', 'MB', 500, 'ms'), 'Short bursts give high rates: this needs a 2 Gbit/s link or faster.'],
  ['900 MB payload in 100 s', th('900', 'MB', 100, 's'), 'Goodput. If 1 GB was moved in total, 1 GB in 100 s is 80 Mbit/s throughput and 10% of the data was overhead.']
].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="n">${b}</td><td>${esc(c)}</td></tr>`).join('');
const faqs = [
  ['What is the difference between bandwidth, throughput and goodput?', 'Link capacity (bandwidth) is the nominal rate of the link, such as 100 Mbit/s. Throughput is the rate actually achieved: all bits moved divided by time, including headers and retransmitted data. Goodput is the rate of useful application data only. Goodput is never higher than throughput, and throughput is never higher than capacity on an uncompressed link.'],
  ['How do I calculate network throughput?', 'Convert the data moved to bits (1 byte = 8 bits), convert the duration to seconds, and divide: throughput in bit/s = bits \u00f7 seconds. For 1 GB moved in 80 seconds: 8,000,000,000 \u00f7 80 = 100,000,000 bit/s = 100 Mbit/s.'],
  ['Why is my throughput lower than my link speed?', 'Many things sit between nominal capacity and useful data: protocol headers, retransmissions after loss, congestion, a slower hop elsewhere on the path, TCP window and round-trip-time limits, and slow endpoints such as disks or CPUs. This calculator shows how far below capacity a measurement is. It does not say which cause applies.'],
  ['What is the bottleneck link?', 'On a path of several links in series, the smallest capacity limits everything. Enter each link and the calculator uses the smallest as the capacity and names it.'],
  ['What efficiency should I enter to predict goodput?', 'There is no universal value, so none is assumed. It depends on the protocol, packet sizes, loss and load. Use a measured goodput from a similar transfer if you can. The Protocol Overhead calculator (Mode 10) works out header overhead for a given packet size.'],
  ['Can throughput exceed link capacity?', 'Not on one uncompressed link. If your numbers say it did, the most common cause is a unit mix-up (Mbit/s against MB/s), a wrong duration, or a faster path than the capacity you entered. Compression or deduplication can make the data counted by an application larger than the bits on the wire.'],
  ['Does this model TCP window size and latency?', 'No. TCP throughput also depends on the receive window and the round-trip time, and RFC 6349 describes a framework for testing it. See the Bandwidth-Delay Product calculator (Mode 09) for that limit.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Network Throughput Calculator</span></li></ol></nav>
<h1>Network Throughput Calculator</h1>
<p class="lede">Calculate the actual data rate of a network transfer from the data moved and the time it took, and keep three different numbers apart: link capacity, measured throughput and application goodput. Add the links of a path to find the bottleneck, or predict goodput from a capacity and an efficiency you choose.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#three">Capacity, throughput and goodput</a><a class="chip" href="#formula">The formula</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Network throughput"><div class="wg"><div><label class="ns-l" for="bw-calc">Calculate</label><select id="bw-calc" class="ns-sel"><option value="meas">Throughput from measured data and time</option><option value="pred">Expected goodput from capacity and efficiency</option></select></div></div>
<div id="bw-measbox"><div class="wg"><div class="pair">${F('data', 'Total data moved', '1')}${U('datau', 'Unit')}</div><div class="pair">${F('time', 'Duration', '80')}<div><label class="ns-l" for="bw-timeu">Time unit</label><select id="bw-timeu" class="ns-sel"></select></div></div>
<div class="pair">${F('pay', 'Useful payload (optional)', '')}${U('payu', 'Unit')}</div></div>
<p class="note">Total data moved is everything the transfer tool or interface counters reported. Useful payload is only the part the application wanted. Enter it to see goodput and the overhead share.</p></div>
<div id="bw-predbox" hidden><div class="wg">${F('eff', 'Efficiency (% of capacity)', '90')}<div class="pair">${F('need', 'Data to move (optional)', '')}${U('needu', 'Unit')}</div></div>
<p class="note">Efficiency is your assumption for everything between nominal capacity and useful data. It is not measured here.</p></div>
<span class="ns-l" id="bw-ll">Link capacity (optional when measuring, required when predicting)</span><div id="bw-links" role="group" aria-labelledby="bw-ll"></div><button type="button" class="btn2" id="bw-addlink">Add another link in series</button>
<p class="note">With several links in series the smallest capacity is the bottleneck and is used as the path capacity.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="three"><h2>Link capacity, measured throughput and application goodput</h2>
<div class="tw"><table><thead><tr><th>Quantity</th><th>What it is</th><th>How it is found</th></tr></thead><tbody>
<tr><td><b>Link capacity</b></td><td>The nominal rate of a link, such as 100 Mbit/s. A ceiling, not a result.</td><td>Link specification, or the smallest link on the path</td></tr>
<tr><td><b>Measured throughput</b></td><td>All bits actually moved per second, including headers and retransmitted data.</td><td>Bits moved \u00f7 time</td></tr>
<tr><td><b>Application goodput</b></td><td>Useful application data per second, without overhead.</td><td>Payload bits \u00f7 time</td></tr></tbody></table></div>
<p>The order is always goodput \u2264 throughput \u2264 capacity. A link with a nominal capacity of 100 Mbit/s can deliver much lower application goodput because of protocol overhead and network conditions.</p></section>
<section id="formula"><h2>The formula</h2><pre>throughput = data moved (bits) \u00f7 time (seconds)       bits = bytes \u00d7 8
goodput    = useful payload (bits) \u00f7 time (seconds)
utilization = throughput \u00f7 link capacity</pre>
<p>When predicting, expected goodput = path capacity \u00d7 efficiency, where the path capacity is the smallest link on the path. TCP throughput is also limited by the window size and the round-trip time (see Mode 09).</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Measurement</th><th>Rate</th><th>Note</th></tr></thead><tbody>${ex}</tbody></table></div><p class="note">Decimal units. Select an example above to see its working and checks.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>Throughput, goodput and capacity are kept separate and never treated as the same number.</li>
<li>Rate = bits \u00f7 seconds, exactly. Durations in ms, s, min, h and d are converted to seconds exactly.</li>
<li>Useful payload cannot exceed the total data moved. Measured throughput above capacity is flagged, not hidden.</li>
<li>The smallest link of a path is the bottleneck. No efficiency is assumed for you: predicted goodput uses only the efficiency you enter.</li>
<li>TCP window and round-trip-time limits are not modelled here.</li>
<li>Decimal and binary units are separate. Zero, negative and malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../download-upload-time-calculator/">Download &amp; Upload Time (Mode 02)</a><a class="chip" href="../bandwidth-utilization-calculator/">Bandwidth Utilization (Mode 06)</a><a class="chip" href="../bandwidth-delay-product-calculator/">Bandwidth-Delay Product (Mode 09)</a><a class="chip" href="../protocol-overhead-calculator/">Protocol Overhead (Mode 10)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_thru_client.js'], rp: {
  plain: 'Exact arithmetic: throughput = bits moved / seconds; goodput = payload bits / seconds. Capacity, throughput and goodput are reported separately.',
  limits: 'Throughput is the data moved in bits divided by the duration in seconds, and goodput uses only the useful payload, both calculated exactly from the stated inputs. Link capacity is the nominal rate entered by the user, and the smallest link of a path is treated as the bottleneck. A predicted goodput uses only the efficiency entered by the user, which is an assumption. TCP window size, round-trip time, queueing and endpoint limits are not modelled, so this sheet describes a measurement or an estimate and is not a performance guarantee.' } });
