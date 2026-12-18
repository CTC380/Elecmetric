#!/usr/bin/env node
/* Builds calculators/network-capacity-planner/index.html (Bandwidth platform, Mode 08). Run from the project root: node tools/bandwidth_plan_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'network-capacity-planner', NAME = 'Network Capacity Planner';
const TITLE = 'Network Capacity Planner | Aggregate Bandwidth for Offices, CCTV and SCADA';
const DESC = 'Plan network capacity from users, devices, polled messages and constant flows. Set peak-to-average ratios, protocol overhead and spare capacity to get the aggregate bandwidth requirement.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 20px/1.5 var(--mono)}#bw .res .big b{color:var(--num)}#bw .tile{display:inline-block;margin:2px 18px 2px 0}#bw .ns-t td.r{word-break:normal}
#bw .src{border:1px solid var(--line);border-radius:10px;padding:12px;margin:0 0 10px;background:var(--surface)}#bw .srow1{display:grid;grid-template-columns:1.2fr 1.6fr auto;gap:8px;margin:0 0 10px}#bw .sgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 12px;align-items:end}
#bw .sf[hidden]{display:none}#bw .frm{min-width:44px}#bw .sgrid .ns-in,#bw .sgrid .ns-sel,#bw .srow1 .ns-in,#bw .srow1 .ns-sel{min-width:0}
@media(max-width:900px){#bw .wg,#bw .sgrid{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg,#bw .sgrid{grid-template-columns:1fr}#bw .srow1{grid-template-columns:1fr auto}#bw .srow1 .sl{grid-column:1/-1}}</style>`);
const F = (id, label, val, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [
  chip('Office, 200 users', {}),
  chip('CCTV network, 32 cameras', { src: [{ k: 'flow', l: 'IP cameras', n: '32', rate: '4', u: 'Mbit/s', pk: '1' }], over: '10', spare: '20' }),
  chip('SCADA polling, 150 devices', { src: [{ k: 'poll', l: 'RTU polling', n: '150', msgs: '2', size: '200', cyc: '1', cu: 's', ev: '6', evs: '300', pk: '2' }], over: '15', spare: '50' }),
  chip('Mixed site: office, cameras, PLCs', { src: [{ k: 'user', l: 'Office users', n: '80', act: '40', rate: '1.5', u: 'Mbit/s', pk: '3' }, { k: 'flow', l: 'Cameras', n: '16', rate: '4', u: 'Mbit/s', pk: '1' }, { k: 'poll', l: 'PLC polling', n: '60', msgs: '2', size: '120', cyc: '500', cu: 'ms', pk: '2' }], over: '10', spare: '30' }),
  chip('Data centre, 24 servers', { src: [{ k: 'flow', l: 'Server links', n: '24', rate: '2', u: 'Gbit/s', pk: '1' }], over: '5', spare: '25' }),
  chip('Hosting, concurrent visitors', { src: [{ k: 'user', l: 'Web visitors', n: '5000', act: '100', rate: '0.5', u: 'Mbit/s', pk: '1.5' }], over: '10', spare: '30' })].join('');
const R = v => E.parseDecimal(String(v)).q, M = v => E.toBits(R(v), E.unit('Mbit/s')), mbs = q => E.formatQ(E.div(q, E.fromInt(1000000)), 10).shown + ' Mbit/s';
const usr = E.sourceAverage('user', { n: 200, act: R('0.3'), rate: M(2) }), flow = E.sourceAverage('flow', { n: 32, rate: M(4) }), poll = E.sourceAverage('poll', { n: 150, msgs: R(2), sizeBytes: R(200), cycleSec: R(1) });
const pt = E.planTotals([{ avg: usr, peakMult: R(3) }, { avg: flow, peakMult: R(1) }], R('0.1'), R('0.3'));
const exr = [['200 users, 30% active, 2 Mbit/s each', mbs(usr) + ' average', 'Only the active share counts: 200 \u00d7 0.3 \u00d7 2 Mbit/s.'], ['\u2026 with a peak-to-average ratio of 3', mbs(E.mul(usr, R(3))) + ' peak', 'Bursty user traffic peaks above its average.'],
  ['32 cameras at 4 Mbit/s', mbs(flow) + ' constant', 'Constant flows have a peak ratio of 1: they do not burst.'], ['150 devices, 2 messages of 200 bytes every second', mbs(poll) + ' average', 'Polling traffic from message size and rate, not from the device count alone.'],
  ['The two sources above, 10% overhead and 30% spare', mbs(pt.required) + ' required', 'Peaks added (' + mbs(pt.peak) + '), then \u00d7 1.1 overhead (' + mbs(pt.peakOver) + '), then \u00d7 1.3 spare.']
].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="n">${b}</td><td>${esc(c)}</td></tr>`).join('');
const faqs = [
  ['How do I plan network capacity?', 'Estimate the average traffic of each source, apply a peak-to-average ratio to each, add the peaks, add a protocol overhead allowance, then add spare capacity for growth and error. This planner does those steps for users, polled devices and constant flows.'],
  ['Why not just multiply devices by a speed?', 'Devices are rarely all active at once, and different kinds of device generate very different traffic. A camera sends a constant stream, an office user sends bursts, and a SCADA device sends small messages at a set rate. Treating each kind on its own terms is more accurate than one number per device.'],
  ['How is industrial or SCADA traffic calculated?', 'From the number of devices, the messages per cycle, the message size and the cycle period, plus optional event messages per hour. A device polled twice a second with 200-byte messages generates far less than a camera, and far more than the device count alone would suggest to a planner who ignores the polling rate.'],
  ['How does multicast change the calculation?', 'A multicast stream is sent once on each link that carries it, however many receivers there are on that link. Enter it as one flow per stream on the link you are sizing, not one per receiver.'],
  ['What peak-to-average ratio should I use?', 'It depends on the traffic. Constant flows are 1. Bursty traffic is higher, and the right figure comes from your own graphs or logs. No ratio is assumed here.'],
  ['Why does the planner assume all sources peak together?', 'It is the conservative case and keeps the maths exact and transparent. If you know your sources peak at different times, the real combined peak is lower, and you can reduce the peak ratios accordingly.'],
  ['What is spare capacity?', 'Spare capacity is a percentage added on top of the peak for growth, estimation error and traffic you did not list. 30% means the required capacity is 1.3 times the peak with overhead. It is your planning choice.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Network Capacity Planner</span></li></ol></nav>
<h1>Network Capacity Planner</h1>
<p class="lede">Plan the aggregate bandwidth a network needs from the traffic it carries. Describe each traffic source (users or devices, polled industrial messages, or constant flows such as cameras), give each its own peak-to-average ratio, then add a protocol overhead allowance and spare capacity of your own. The planner works for offices, CCTV, industrial and SCADA networks, data centres, hosting and communication links.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#method">How the plan is built</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this planner follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Network capacity planner"><span class="ns-l" id="bw-sl">Traffic sources</span><div id="bw-src" role="group" aria-labelledby="bw-sl"></div><button type="button" class="btn2" id="bw-addsrc">Add another source</button>
<p class="note">For industrial and SCADA traffic, enter the message size as sent on the wire if you know it. If you use the overhead allowance below instead, enter payload sizes so overhead is not counted twice. A multicast stream is one flow per link that carries it, not one per receiver.</p>
<h2 class="opt">Allowances and optional link check (they start at zero)</h2><div class="wg">${F('over', 'Protocol overhead allowance (%)', '0')}${F('spare', 'Spare capacity added on top of the peak (%)', '0')}<div class="pair">${F('link', 'Link capacity (optional)', '')}<div><label class="ns-l" for="bw-linku">Unit</label><select id="bw-linku" class="ns-sel"></select></div></div></div>
<p class="note">Peak ratios, overhead and spare capacity are your own planning inputs. Example values in the buttons are illustrations, not recommendations.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="method"><h2>How the plan is built</h2><pre>user or device source : average = count \u00d7 share active \u00d7 rate per active one
polled message source : average = devices \u00d7 messages per cycle \u00d7 message bytes \u00d7 8 \u00f7 cycle period  (+ events)
constant flow source  : average = flows \u00d7 bitrate

peak     = \u03a3 (source average \u00d7 its peak-to-average ratio)
required = peak \u00d7 (1 + protocol overhead) \u00d7 (1 + spare capacity)</pre>
<p>Each kind of source is described the way its traffic actually behaves. A source with a peak-to-average ratio of 1 never exceeds its average. The peaks of all sources are added, which assumes they occur together and gives a conservative total. The overhead and the spare capacity are percentages you choose, applied in that order.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Case</th><th>Result</th><th>Note</th></tr></thead><tbody>${exr}</tbody></table></div><p class="note">Select an example above to see the full working, the source table and the checks.</p></section>
<section id="rules"><h2>Rules this planner follows</h2><ul>
<li>Every kind of source is calculated the way it behaves: active share for users, message size and rate for polled devices, constant bitrate for flows.</li>
<li>Each source has its own peak-to-average ratio. Constant flows are not given a burst they do not have.</li>
<li>Peaks are added, which assumes sources peak together. This is conservative and is stated in the result.</li>
<li>Overhead and spare capacity start at zero and apply only as you enter them. Overhead is applied first, then the spare capacity.</li>
<li>A multicast stream is counted once per link carrying it.</li>
<li>Counts must be whole numbers. Zero, negative and malformed values are rejected with a message. Latency, loss, queueing and topology are not modelled.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../video-streaming-bandwidth-calculator/">Video Streaming (Mode 07)</a><a class="chip" href="../bandwidth-utilization-calculator/">Bandwidth Utilization (Mode 06)</a><a class="chip" href="../throughput-calculator/">Network Throughput (Mode 05)</a><a class="chip" href="../protocol-overhead-calculator/">Protocol Overhead (Mode 10)</a><a class="chip" href="../industrial-network-bandwidth-planner/">Industrial Network Planner (Mode 11)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_plan_client.js'], rp: {
  plain: 'Exact arithmetic: source averages from counts, active share, message size and rate or bitrate; peak = sum of average x peak ratio; required = peak x (1 + overhead) x (1 + spare capacity). All ratios and allowances are user inputs.',
  limits: 'The plan sums the traffic of the stated sources, each calculated exactly from the stated inputs. Peak-to-average ratios, the protocol overhead allowance and the spare capacity are planning values entered by the user and none is assumed by this tool. Peaks are added, which assumes all sources peak together. Latency, packet loss, queueing, network topology and traffic not listed are not modelled, so this sheet is a planning estimate and not a network design approval.' } });
