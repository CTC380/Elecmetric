#!/usr/bin/env node
/* Builds calculators/video-streaming-bandwidth-calculator/index.html (Bandwidth platform, Mode 07). Run from the project root: node tools/bandwidth_video_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'video-streaming-bandwidth-calculator', NAME = 'Video Streaming Bandwidth Calculator';
const TITLE = 'Video Streaming Bandwidth Calculator | Streams, CCTV and Conferencing';
const DESC = 'Calculate the network bandwidth for video streams, live broadcasts, video conferencing, IP CCTV and on-demand media from stream count and bitrate, with overhead, safety margin and recording storage.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .wg .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 20px/1.5 var(--mono)}#bw .res .big b{color:var(--num)}#bw .tile{display:inline-block;margin:2px 18px 2px 0}#bw .ns-t td.r{word-break:normal}#bw .ns-t td small{font-weight:400}
#bw .grow{display:grid;grid-template-columns:1.5fr .8fr 1fr 1fr 1.1fr auto;gap:8px;margin:0 0 8px;align-items:center}#bw .grow.gh{font:600 12px var(--body);color:var(--muted);margin-bottom:2px}#bw .grow .ns-in,#bw .grow .ns-sel{min-width:0}#bw .frm{min-width:44px}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}#bw .grow{grid-template-columns:1fr 1fr}#bw .grow.gh{display:none}#bw .grow .gl{grid-column:1/-1}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [
  chip('20 streams at 5 Mbps', {}),
  chip('Mixed CCTV with 7-day recording', { uc: 'cctv', groups: [{ l: 'Fixed cameras', n: '12', v: '4', a: '0', u: 'Mbit/s' }, { l: 'PTZ cameras', n: '4', v: '8', a: '0', u: 'Mbit/s' }], over: '10', marg: '20', link: '1', linku: 'Gbit/s', rh: '24', rd: '7' }),
  chip('Video call: 8 streams', { uc: 'conf', groups: [{ l: 'Participant video + audio', n: '8', v: '2.5', a: '0.064', u: 'Mbit/s' }], over: '10', marg: '20' }),
  chip('Live event, 500 viewers', { uc: 'live', groups: [{ l: 'HD live stream', n: '500', v: '4.5', a: '0.128', u: 'Mbit/s' }], over: '10', marg: '20', link: '10', linku: 'Gbit/s' }),
  chip('On-demand, two quality levels', { uc: 'vod', groups: [{ l: 'Standard', n: '150', v: '3', a: '0.128', u: 'Mbit/s' }, { l: 'High', n: '50', v: '6', a: '0.192', u: 'Mbit/s' }] })].join('');
const R = v => E.parseDecimal(String(v)).q, M = v => E.toBits(R(v), E.unit('Mbit/s')), Z = E.fromInt(0), mbs = q => E.formatQ(E.div(q, E.fromInt(1000000)), 10).shown + ' Mbit/s';
const g = (n, v, a) => ({ n, videoBps: M(v), audioBps: M(a || 0) });
const exr = [['20 streams at 5 Mbit/s', mbs(E.streamBudget([g(20, 5)], Z, Z).payload), 'The reference case: 20 \u00d7 5 Mbit/s, before any overhead or margin.'],
  ['20 streams at 4.5 Mbit/s video + 0.5 Mbit/s audio', mbs(E.streamBudget([g(20, 4.5, 0.5)], Z, Z).payload), 'Video and audio bitrates are added per stream.'],
  ['The same with 10% overhead and a 20% margin', mbs(E.streamBudget([g(20, 5)], R('0.1'), R('0.2')).required), 'Overhead and margin multiply: 100 \u00d7 1.1 \u00d7 1.2. Both are your own allowances.'],
  ['10 cameras at 4 Mbit/s + 4 cameras at 8 Mbit/s', mbs(E.streamBudget([g(10, 4), g(4, 8)], Z, Z).payload), 'Mixed bitrates are summed by group, not forced to one value.'],
  ['One 4 Mbit/s camera recorded for 24 hours', E.formatQ(E.div(E.mul(M(4), E.fromInt(86400)), E.fromInt(8000000000)), 8).shown + ' GB', 'Recorded data = bitrate \u00d7 time \u00f7 8, stream bitrate only.']
].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="n">${b}</td><td>${esc(c)}</td></tr>`).join('');
const faqs = [
  ['How do I calculate bandwidth for video streaming?', 'Multiply the number of simultaneous streams by the bitrate of each stream (video plus audio). 20 streams at 5 Mbit/s need 100 Mbit/s of aggregate stream bitrate before any protocol overhead or headroom. Then add the overhead allowance and a safety margin you choose.'],
  ['What bitrate does 1080p or 4K need?', 'There is no single answer, so this calculator does not assume one. The bitrate depends on the codec, frame rate, encoder settings, content and whether the stream is constant or variable bitrate. Use the bitrate you configured, or the value published by the camera maker or streaming service.'],
  ['What protocol overhead should I add?', 'It depends on the transport and packet sizes, so no value is assumed. Enter an allowance of your own, and see the Protocol Overhead calculator (Mode 10) to estimate header overhead for a given packet size.'],
  ['What is the safety margin for?', 'It leaves spare capacity for bitrate peaks in variable-bitrate streams, other traffic on the link and growth. It is a planning choice, not a rule, and it multiplies the total after the overhead.'],
  ['How is video conferencing different?', 'Streams flow in both directions and the number a participant receives depends on the conferencing system. Count the streams that cross the link in the direction you are sizing. This calculator does not model conferencing server topology.'],
  ['How do I size an IP CCTV network?', 'Add up the configured bitrate of every camera, in groups if cameras differ, then add overhead and margin for the camera network, and compare with the link to the recorder. Use the recording fields to estimate storage per day and for the retention period.'],
  ['How is recording storage calculated?', 'Stored data = stream bitrate \u00d7 recording time \u00f7 8. The estimate uses the stream bitrate only and leaves out container, index and file-system overhead, and it assumes the bitrate you entered is what the camera sends on average.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Video Streaming Bandwidth Calculator</span></li></ol></nav>
<h1>Video Streaming Bandwidth Calculator</h1>
<p class="lede">Work out the network capacity needed for video streams, live broadcasts, video conferencing, IP CCTV and on-demand media. Enter groups of streams with the bitrates you actually use, then add a protocol overhead allowance and a safety margin of your own. Recording storage for CCTV is optional.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#formula">The formula</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Video streaming bandwidth"><div class="wg"><div><label class="ns-l" for="bw-uc">Use case</label><select id="bw-uc" class="ns-sel"><option value="stream">Video streaming</option><option value="conf">Video conferencing</option><option value="live">Live broadcast</option><option value="cctv">IP CCTV</option><option value="vod">On-demand media</option></select></div></div>
<span class="ns-l" id="bw-gl">Stream groups (streams with the same bitrate)</span>
<div class="grow gh" aria-hidden="true"><span>Label (optional)</span><span id="bw-cnt-h">Concurrent viewers</span><span>Video bitrate</span><span>Audio bitrate</span><span>Unit</span><span></span></div>
<div id="bw-groups" role="group" aria-labelledby="bw-gl"></div><button type="button" class="btn2" id="bw-addgroup">Add another group</button>
<p class="note" id="bw-ucnote"></p>
<h2 class="opt">Allowances and optional checks (the allowances start at zero)</h2><div class="wg">${F('over', 'Protocol overhead allowance (%)', '0')}${F('marg', 'Safety margin (%)', '0')}<div class="pair">${F('link', 'Link capacity (optional)', '')}<div><label class="ns-l" for="bw-linku">Unit</label><select id="bw-linku" class="ns-sel"></select></div></div>
${F('rh', 'Recording hours per day (optional)', '')}${F('rd', 'Retention days (optional)', '')}</div>
<p class="note">Overhead and margin are your own planning allowances. Example values in the buttons below are illustrations, not recommendations.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="formula"><h2>The formula</h2><pre>aggregate stream bitrate = \u03a3 streams \u00d7 (video bitrate + audio bitrate)
required capacity        = aggregate \u00d7 (1 + overhead) \u00d7 (1 + safety margin)
recorded data            = stream bitrate \u00d7 recording time \u00f7 8</pre>
<p>For N identical streams of bitrate R the aggregate is N \u00d7 R, so 20 streams of 5 Mbit/s need 100 Mbit/s before overhead and headroom. When streams differ, they are entered as groups and summed, so a single average bitrate is never forced on a mixed system. Bitrates are always the ones you enter: a resolution name does not fix a bitrate.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Case</th><th>Result</th><th>Note</th></tr></thead><tbody>${exr}</tbody></table></div><p class="note">Select an example above to see the full working, the group table and the checks.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>Bitrates come from you or the manufacturer. No bitrate is assumed from a resolution, codec or use case.</li>
<li>Streams with different bitrates are entered as separate groups and summed exactly.</li>
<li>Protocol overhead and the safety margin start at zero and apply only as you enter them. Overhead is applied first, then the margin.</li>
<li>Conferencing counts the streams crossing the link in the direction being sized, and conferencing topology is not modelled.</li>
<li>Recording storage uses the stream bitrate only and excludes container and file-system overhead.</li>
<li>Stream counts must be whole numbers. Zero, negative and malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../bandwidth-utilization-calculator/">Bandwidth Utilization (Mode 06)</a><a class="chip" href="../network-capacity-planner/">Network Capacity Planner (Mode 08)</a><a class="chip" href="../protocol-overhead-calculator/">Protocol Overhead (Mode 10)</a><a class="chip" href="../monthly-bandwidth-calculator/">Monthly Hosting Bandwidth (Mode 04)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_video_client.js'], rp: {
  plain: 'Exact arithmetic: aggregate = sum of streams x (video + audio bitrate); required capacity = aggregate x (1 + overhead) x (1 + safety margin). Bitrates are those entered by the user.',
  limits: 'The aggregate is the sum of the stated streams multiplied by the stated bitrates, calculated exactly. The bitrates, the protocol overhead allowance and the safety margin are values entered by the user or taken from manufacturer data, and none is assumed by this tool. Other traffic on the link, variable-bitrate peaks, conferencing server topology and recording container overhead are not modelled, so this sheet is a planning estimate and not a network design approval.' } });
