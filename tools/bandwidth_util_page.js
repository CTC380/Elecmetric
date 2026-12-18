#!/usr/bin/env node
/* Builds calculators/bandwidth-utilization-calculator/index.html (Bandwidth platform, Mode 06). Run from the project root: node tools/bandwidth_util_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'bandwidth-utilization-calculator', NAME = 'Bandwidth Utilization Calculator';
const TITLE = 'Bandwidth Utilization Calculator | Link Utilization and Headroom';
const DESC = 'Calculate link utilization, remaining bandwidth and headroom from link capacity and consumed bandwidth. Add peak traffic and your own target limit to see growth room.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .wg .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 20px/1.5 var(--mono)}#bw .res .big b{color:var(--num)}#bw .tile{display:inline-block;margin:2px 18px 2px 0}#bw .ns-t td.r{word-break:normal}
#bw .ubar{position:relative;height:22px;border-radius:11px;background:var(--field);border:1px solid var(--line);margin:10px 0 4px;overflow:visible}#bw .ubar .fill{position:absolute;left:0;top:0;bottom:0;border-radius:11px;background:var(--gold)}
#bw .ubar .fill.over{background:var(--err)}#bw .ubar .mk{position:absolute;top:-5px;bottom:-5px;width:3px;margin-left:-1px;background:var(--ink)}#bw .ubar .mk.tg{background:var(--err);border-left:1px dashed var(--field)}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const U = (id, label) => `<div><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel"></select></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [chip('65 of 100 Mbps', {}), chip('2.25 GB in 5 min on 100 Mbps', { basis: 'data', data: '2.25', datau: 'GB', time: '5', timeu: 'min' }),
  chip('Average 40, peak 92, target 70%', { used: '40', peak: '92', target: '70' }), chip('5 MB/s on a 100 Mbps link', { used: '5', usedu: 'MB/s' }), chip('Over capacity: 120 of 100', { used: '120' })].join('');
const R = v => E.parseDecimal(String(v)).q, M = v => E.toBits(R(v), E.unit('Mbit/s')), pc = q => E.formatQ(E.mul(q, E.fromInt(100)), 8).shown + '%';
const exr = [['65 Mbit/s on a 100 Mbit/s link', pc(E.utilization(M(65), M(100))), '35 Mbit/s remaining. Traffic can grow by \u00d7 1.538 before the link is full.'],
  ['5 MB/s on a 100 Mbit/s link', pc(E.utilization(E.toBits(R(5), E.unit('MB/s')), M(100))), '5 MB/s is 40 Mbit/s: bytes per second are converted exactly.'],
  ['2.25 GB in 5 minutes on 100 Mbit/s', pc(E.utilization(E.throughput(E.toBits(R(2.25), E.unit('GB')), E.toSeconds(R(300), 's')), M(100))), 'The data is first turned into an average rate of 60 Mbit/s.'],
  ['40 Mbit/s average, 92 Mbit/s peak, 100 Mbit/s link', pc(E.utilization(M(40), M(100))) + ' average, ' + pc(E.utilization(M(92), M(100))) + ' peak', 'A modest average can hide a nearly full link in busy periods.'],
  ['120 Mbit/s on a 100 Mbit/s link', pc(E.utilization(M(120), M(100))), 'Above 100%: demand exceeds capacity, so traffic is queued or dropped, or the figures are wrong.']
].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="n">${b}</td><td>${esc(c)}</td></tr>`).join('');
const faqs = [
  ['How do I calculate bandwidth utilization?', 'Divide the consumed bandwidth by the link capacity and multiply by 100, with both in the same unit. 65 Mbit/s on a 100 Mbit/s link is 65 \u00f7 100 \u00d7 100 = 65%, leaving 35 Mbit/s.'],
  ['What is a good utilization percentage?', 'There is no universal threshold, so this calculator does not assume one. Acceptable utilization depends on how bursty the traffic is, how much delay it tolerates and how much growth you expect. You can enter a target maximum of your own and see the room before it.'],
  ['Why look at peak as well as average utilization?', 'An average over a day or a month spreads traffic evenly, but links fill during bursts. A link averaging 40% can be nearly full in its busiest minutes. Enter the highest rate you observed as the peak.'],
  ['Can utilization be more than 100%?', 'Not for traffic actually carried: a link cannot move more than its capacity. A figure above 100% means demand is above capacity (traffic queued or dropped), or the capacity, units or measurement are wrong.'],
  ['What is capacity headroom?', 'Headroom is the unused part of the link: capacity minus consumed bandwidth, shown as a rate and as a percentage of the link. The growth factor is capacity \u00f7 consumed: how many times today\u2019s traffic fits before the link is full.'],
  ['How do I handle a full-duplex link?', 'A full-duplex link has its capacity in each direction. Compare the traffic in each direction with the capacity separately, and use the busier direction for planning.'],
  ['Can I enter data transferred instead of a rate?', 'Yes. Choose data over a period and enter the data and the duration. The calculator converts it to an average rate first and then calculates utilization.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Bandwidth Utilization Calculator</span></li></ol></nav>
<h1>Bandwidth Utilization Calculator</h1>
<p class="lede">Find how much of a network link is being used, how much is left and how much traffic can still grow. Enter the link capacity and the consumed bandwidth as a rate, or as data over a period, and optionally add a peak value and a target limit of your own.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#formula">The formula</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Bandwidth utilization"><div class="wg"><div class="pair">${F('cap', 'Link capacity', '100')}${U('capu', 'Unit')}</div>
<div><label class="ns-l" for="bw-basis">Consumed bandwidth is entered as</label><select id="bw-basis" class="ns-sel"><option value="rate">A rate</option><option value="data">Data over a period</option></select></div></div>
<div class="wg" id="bw-ratebox"><div class="pair">${F('used', 'Average consumed bandwidth', '65')}${U('usedu', 'Unit')}</div></div>
<div class="wg" id="bw-databox" hidden><div class="pair">${F('data', 'Data transferred', '')}${U('datau', 'Unit')}</div><div class="pair">${F('time', 'Period', '')}<div><label class="ns-l" for="bw-timeu">Time unit</label><select id="bw-timeu" class="ns-sel"></select></div></div></div>
<h2 class="opt">Optional: peak and your own target (leave empty to ignore)</h2><div class="wg"><div class="pair">${F('peak', 'Peak consumed bandwidth', '')}${U('peaku', 'Unit')}</div>${F('target', 'Target maximum utilization (%)', '')}</div>
<p class="note">The peak is the highest rate you observed and cannot be below the average. The target is a planning limit you choose. No threshold is assumed.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="formula"><h2>The formula</h2><pre>utilization (%) = consumed bandwidth \u00f7 link capacity \u00d7 100
remaining       = capacity \u2212 consumed bandwidth
growth factor   = capacity \u00f7 consumed bandwidth</pre>
<p>Both rates must be in the same unit, which the calculator ensures by converting everything to bits per second. For a 100 Mbit/s link carrying 65 Mbit/s: utilization = 65%, remaining = 35 Mbit/s, and traffic can grow by a factor of 1.538 before the link is full. Peak utilization uses the same formula with the highest observed rate.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Case</th><th>Utilization</th><th>Note</th></tr></thead><tbody>${exr}</tbody></table></div><p class="note">Select an example above to see the bar, the working and the checks.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>Utilization is consumed bandwidth divided by link capacity, calculated exactly. Rounding is for display only.</li>
<li>Average and peak utilization are separate. The peak cannot be below the average.</li>
<li>No healthy or critical threshold is assumed. The target limit is only what you enter.</li>
<li>Utilization above 100% is flagged as demand above capacity or an input error, never presented as normal.</li>
<li>Units are converted exactly, so MB/s and Mbit/s can be mixed safely. Decimal and binary units stay separate.</li>
<li>Zero or negative capacity, negative values and malformed input are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../monthly-bandwidth-calculator/">Monthly Hosting Bandwidth (Mode 04)</a><a class="chip" href="../throughput-calculator/">Network Throughput (Mode 05)</a><a class="chip" href="../video-streaming-bandwidth-calculator/">Video Streaming (Mode 07)</a><a class="chip" href="../network-capacity-planner/">Network Capacity Planner (Mode 08)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_util_client.js'], rp: {
  plain: 'Exact arithmetic: utilization = consumed bandwidth / link capacity x 100, with both rates converted to bit/s. Average and peak are reported separately.',
  limits: 'Utilization is the consumed bandwidth divided by the link capacity, calculated exactly from the stated inputs. An average over a period hides short bursts, so the peak figure is shown separately when entered. The target maximum utilization is a limit chosen by the user and no threshold is assumed. Latency, packet loss, queueing and the capacity of individual directions of a full-duplex link are not modelled, so this sheet supports a capacity assessment and is not a performance guarantee.' } });
