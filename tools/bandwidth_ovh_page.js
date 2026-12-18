#!/usr/bin/env node
/* Builds calculators/protocol-overhead-calculator/index.html (Bandwidth platform, Mode 10). Run from the project root: node tools/bandwidth_ovh_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'protocol-overhead-calculator', NAME = 'Network Protocol Overhead Calculator';
const TITLE = 'Network Protocol Overhead Calculator | Payload Efficiency of Ethernet, IP, TCP, UDP';
const DESC = 'Calculate payload efficiency and protocol overhead from real Ethernet, VLAN, IPv4, IPv6, TCP and UDP header sizes, for one packet or a bulk transfer, with effective throughput at your link rate.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 20px/1.5 var(--mono)}#bw .res .big b{color:var(--num)}#bw .tile{display:inline-block;margin:2px 18px 2px 0}#bw .ns-t td.r{word-break:normal}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const S = (id, label, opts, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`;
const U = (id, label) => `<div><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel"></select></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [chip('TCP/IPv4/Ethernet, 1,460 B', {}), chip('Small 100-byte payload', { pay: '100' }), chip('Minimum frame, 1-byte UDP payload', { l4: 'udp', pay: '1' }), chip('Modbus TCP request, 12 B', { pay: '12' }),
  chip('1000 B payload + 100 B overhead, no stack', { eth: 'none', l3: 'none', l4: 'none', xh: '100', pay: '1000' }), chip('1 GB transfer over TCP/IPv4', { mode: 'bulk', data: '1', datau: 'GB', cap: '1', capu: 'Gbit/s' }),
  chip('IPv6, VLAN, jumbo frames', { l3: 'v6', vlan: 'yes', mtu: '9000', pay: '8940' })].join('');
const P = n => BigInt(n), pc = q => E.formatQ(E.mul(q, E.fromInt(100)), 6).shown + '%';
const fb = (o) => E.frameBreakdown(Object.assign({ eth: true, vlan: false, preamble: true, l3: 'v4', l4: 'tcp', tcpOpt: 0n, xh: 0n, xt: 0n }, o));
const exr = [['1,460 B payload, TCP/IPv4/Ethernet', fb({ payload: P(1460) }), 'A full-size TCP segment: 1,538 bytes on the wire including preamble and inter-frame gap.'], ['1,000 B payload, same stack', fb({ payload: P(1000) }), 'Smaller payloads carry the same headers, so efficiency falls.'],
  ['100 B payload, same stack', fb({ payload: P(100) }), 'Short messages are dominated by headers.'], ['12 B Modbus TCP request, same stack', fb({ payload: P(12) }), 'Small industrial messages use only a small share of the wire bytes.'],
  ['1 B UDP payload, IPv4, Ethernet', fb({ l4: 'udp', payload: P(1) }), 'Padded to the 64-byte minimum frame: 17 bytes of padding.'], ['1,440 B payload, TCP/IPv6/Ethernet', fb({ l3: 'v6', payload: P(1440) }), 'IPv6 has a larger header, so its full-size payload is 20 bytes smaller.'],
  ['1,000 B payload + 100 B overhead, no stack', fb({ eth: false, l3: 'none', l4: 'none', xh: P(100), payload: P(1000) }), 'The generic case: 1,000 \u00f7 1,100 = 90.91%.']
].map(([a, f, c]) => `<tr><td><b>${a}</b></td><td class="n">${pc(f.efficiency)} (${f.payload} of ${f.wire} bytes)</td><td>${esc(c)}</td></tr>`).join('');
const sizes = [['Ethernet II header', '14 bytes (destination 6, source 6, EtherType 2)'], ['Ethernet frame check sequence (FCS)', '4 bytes'], ['Preamble and start delimiter', '8 bytes (7 + 1)'], ['Inter-frame gap', '12 byte-times minimum'], ['802.1Q VLAN tag', '4 bytes'], ['Minimum Ethernet frame', '64 bytes (destination address through FCS); shorter frames are padded'], ['IPv4 header', '20 bytes without options'], ['IPv6 header', '40 bytes'], ['TCP header', '20 bytes without options (up to 60 with options)'], ['UDP header', '8 bytes']]
  .map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
const faqs = [
  ['What is protocol overhead?', 'It is the part of the bytes on the wire that is not the application\u2019s own data: headers, trailers, padding and the gaps between frames. Payload efficiency is the payload divided by everything sent. With 1,000 bytes of payload and 100 bytes of overhead, the efficiency is 1,000 \u00f7 1,100 = 90.91%.'],
  ['How much overhead does TCP over IPv4 over Ethernet add?', 'For a full-size 1,460-byte TCP segment the headers and framing add 78 bytes: 14 Ethernet header, 20 IPv4, 20 TCP, 4 FCS, plus 8 preamble and 12 inter-frame gap. That is 1,460 \u00f7 1,538 = 94.93% efficiency, or 96.18% if the preamble and gap are not counted.'],
  ['Why is a generic overhead percentage only an estimate?', 'Overhead is a fixed number of bytes per packet, so its percentage depends on the payload size, the protocols used and the packet size limit. A single percentage cannot be right for both a 12-byte control message and a 1,460-byte file segment. This calculator uses the header sizes of the stack you select.'],
  ['Why include the preamble and inter-frame gap?', 'They are not part of the frame, but they take time on the wire, so they reduce the usable line rate. Ethernet link speeds such as 1 Gbit/s count them. Leave them on for line-rate calculations and switch them off to compare frame sizes only.'],
  ['What is the MSS?', 'The maximum segment size is the largest payload a TCP segment can carry at a given MTU. At an MTU of 1,500 it is 1,500 \u2212 20 (IPv4) \u2212 20 (TCP) = 1,460 bytes, or 1,440 bytes with IPv6. The calculator shows the largest payload for the stack you select.'],
  ['Why are small packets padded?', 'An Ethernet frame must be at least 64 bytes from the destination address through the FCS. Frames that would be shorter are padded, and the padding is overhead. The padding is shown in the packet breakdown.'],
  ['What is not included?', 'IPv4 header options, TCP options (unless you enter them), tunnelling such as VXLAN or GRE, encryption such as TLS or IPsec, Wi-Fi and cellular framing, and retransmissions. Enter additional header or trailer bytes of your own to include them.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact integer arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Network Protocol Overhead Calculator</span></li></ol></nav>
<h1>Network Protocol Overhead Calculator</h1>
<p class="lede">Work out how much of the data on the wire is your application\u2019s payload and how much is protocol overhead. Choose the Ethernet, VLAN, IP and TCP or UDP headers that apply, and the calculator uses their real sizes, the 64-byte Ethernet minimum and the preamble and inter-frame gap, for a single packet or a whole bulk transfer.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#sizes">Header sizes used</a><a class="chip" href="#formula">The formula</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Network protocol overhead"><div class="wg">${S('mode', 'Calculate for', [['single', 'Packets with a given payload size'], ['bulk', 'A bulk transfer in full-size packets']])}
<div id="bw-singlebox" class="pair">${F('pay', 'Payload per packet (bytes)', '1460')}${F('cnt', 'Number of packets', '1')}</div><div id="bw-bulkbox" class="pair" hidden>${F('data', 'Data to transfer', '1')}${U('datau', 'Unit')}</div></div>
<h2 class="opt">Protocol stack</h2><div class="wg">${S('eth', 'Link layer', [['eth', 'Ethernet II'], ['none', 'None (generic)']])}${S('l3', 'Network layer', [['v4', 'IPv4 (20-byte header)'], ['v6', 'IPv6 (40-byte header)'], ['none', 'None']])}${S('l4', 'Transport layer', [['tcp', 'TCP (20-byte header)'], ['udp', 'UDP (8-byte header)'], ['none', 'None']])}</div>
<div class="wg" id="bw-ethbox">${S('vlan', '802.1Q VLAN tag', [['no', 'No'], ['yes', 'Yes (+4 bytes)']])}${S('pre', 'Count preamble and inter-frame gap', [['yes', 'Yes (20 byte-times per frame)'], ['no', 'No (frame only)']])}</div>
<div class="wg">${F('topt', 'TCP options (bytes, multiple of 4)', '0', ' id="bw-toptbox"')}${F('xh', 'Extra header bytes (yours)', '0')}${F('xt', 'Extra trailer bytes (yours)', '0')}${F('mtu', 'Maximum packet size, MTU (bytes)', '1500')}</div>
<div class="wg"><div class="pair">${F('cap', 'Link capacity (optional)', '')}${U('capu', 'Unit')}</div></div>
<p class="note">Extra header and trailer bytes cover anything not in the list, such as an application protocol header, encryption or a tunnel. IPv4 header options and tunnelling are not included unless you enter them there.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="sizes"><h2>Header sizes used</h2><div class="tw"><table><thead><tr><th>Part</th><th>Size</th></tr></thead><tbody>${sizes}</tbody></table></div><p class="note">These are the standard sizes. The calculator adds only the parts you select, plus any extra bytes you enter.</p></section>
<section id="formula"><h2>The formula</h2><pre>bytes on the wire = preamble + L2 header + L3 header + L4 header + payload + FCS (+ padding) + inter-frame gap
payload efficiency = payload \u00f7 bytes on the wire
protocol overhead  = 1 \u2212 payload efficiency
effective payload rate = link capacity \u00d7 payload efficiency</pre>
<p>With 1,000 bytes of payload and 100 bytes of overhead the efficiency is 1,000 \u00f7 1,100 = <b>90.91%</b>. For a bulk transfer the data is split into full packets of the largest payload that fits the MTU, plus one smaller last packet, and the totals are added exactly.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Case</th><th>Payload efficiency</th><th>Note</th></tr></thead><tbody>${exr}</tbody></table></div><p class="note">Preamble and inter-frame gap counted for the Ethernet cases. Select an example above to see the packet breakdown.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>Overhead comes from the real header sizes of the stack you select, not from a generic percentage.</li>
<li>Ethernet frames below 64 bytes are padded, and the padding counts as overhead.</li>
<li>The preamble, start delimiter and inter-frame gap are optional and counted as link time when switched on.</li>
<li>A payload larger than one packet can carry at the MTU is rejected with the largest allowed size. Use bulk mode to split data into packets.</li>
<li>Options, tunnels, encryption and Wi-Fi framing are not included unless you enter them as extra bytes.</li>
<li>All byte counts are exact whole numbers. Zero, negative and malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../throughput-calculator/">Network Throughput (Mode 05)</a><a class="chip" href="../bandwidth-delay-product-calculator/">Bandwidth-Delay Product (Mode 09)</a><a class="chip" href="../download-upload-time-calculator/">Download &amp; Upload Time (Mode 02)</a><a class="chip" href="../network-capacity-planner/">Network Capacity Planner (Mode 08)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_ovh_client.js'], rp: {
  plain: 'Exact integer arithmetic: bytes on the wire = sum of the selected standard header sizes + payload + trailer, padded to the 64-byte Ethernet minimum; efficiency = payload / bytes on the wire.',
  limits: 'Overhead is calculated from the standard header sizes of the selected stack (Ethernet II, optional 802.1Q tag, IPv4 or IPv6, TCP or UDP) plus any extra header or trailer bytes entered by the user, with Ethernet padding to 64 bytes and optional preamble and inter-frame gap. IPv4 header options, tunnelling, encryption, Wi-Fi or cellular framing, retransmissions and congestion are not included unless entered as extra bytes. Efficiency depends on the payload size, so this sheet applies only to the stated stack and payload and is not a throughput guarantee.' } });
