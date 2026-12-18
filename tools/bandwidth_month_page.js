#!/usr/bin/env node
/* Builds calculators/monthly-bandwidth-calculator/index.html (Bandwidth platform, Mode 04). Run from the project root: node tools/bandwidth_month_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'monthly-bandwidth-calculator', NAME = 'Monthly Hosting Bandwidth Calculator';
const TITLE = 'Monthly Hosting Bandwidth Calculator | Data per Month to Mbps';
const DESC = 'Convert monthly data transfer to average bandwidth in Mbps, or average bandwidth to monthly data. Add a peak multiplier and port speed to see the capacity busy periods need.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .wg .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 22px/1.4 var(--mono)}#bw .res .big b{color:var(--num)}#bw .ns-t td.r{word-break:normal}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"></div>`;
const U = (id, label) => `<div><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel"></select></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [
  chip('1 TB over 30 days', { dir: 'data', data: '1', datau: 'TB', days: '30' }), chip('500 GB over 31 days', { dir: 'data', data: '500', datau: 'GB', days: '31' }),
  chip('240 GB, peak x5, 100 Mbps port', { dir: 'data', data: '240', datau: 'GB', days: '30', peak: '5', port: '100', portu: 'Mbit/s' }),
  chip('10 Mbps sustained for a month', { dir: 'rate', rate: '10', rateu: 'Mbit/s', days: '30' }), chip('1 Gbps sustained for a month', { dir: 'rate', rate: '1', rateu: 'Gbit/s', days: '30' })].join('');
const R = v => E.parseDecimal(String(v)).q;
const avg = (v, u, d) => E.formatQ(E.div(E.averageRate(E.toBits(R(v), E.unit(u)), R(d)), E.fromInt(1000000)), 8).shown + ' Mbit/s';
const dat = (v, u, d, to) => E.formatQ(E.div(E.dataForRate(E.toBits(R(v), E.unit(u)), R(d)), E.fromInt(E.unit(to).factor)), 10).shown + ' ' + to;
const exRows = [['1 TB over 30 days', avg('1', 'TB', 30), 'The reference case: 8 \u00d7 10\u00b9\u00b2 bits over 2,592,000 seconds.'], ['1 TB over 31 days', avg('1', 'TB', 31), 'A longer month lowers the average rate.'], ['1 TB over 28 days', avg('1', 'TB', 28), 'A shorter month raises it.'],
  ['1 TiB over 30 days', avg('1', 'TiB', 30), 'A binary tebibyte is 10.0% larger than a terabyte.'], ['10 Mbit/s for 30 days', dat('10', 'Mbit/s', 30, 'TB'), 'The most a 10 Mbit/s port can carry in 30 days.'], ['100 Mbit/s for 30 days', dat('100', 'Mbit/s', 30, 'TB'), 'The most a 100 Mbit/s port can carry in 30 days.'], ['1 Gbit/s for 30 days', dat('1', 'Gbit/s', 30, 'TB'), 'The most a 1 Gbit/s port can carry in 30 days.']
].map(([a, b, c]) => `<tr><td><b>${a}</b></td><td class="n">${b}</td><td>${esc(c)}</td></tr>`).join('');
const faqs = [
  ['How do I convert monthly data transfer to Mbps?', 'Convert the data to bits (1 byte = 8 bits) and divide by the number of seconds in the period. For 1 TB over 30 days: 8,000,000,000,000 \u00f7 2,592,000 = 3,086,420 bit/s, which is about 3.086 Mbit/s. This is the average, not the speed you need at busy times.'],
  ['Is average bandwidth the same as the bandwidth I need?', 'No. The average spreads the month evenly, but real traffic arrives in bursts. The busy-hour rate can be several times the average. Enter a peak-to-average multiplier to estimate it, and compare it with your port speed. The multiplier is your assumption.'],
  ['What peak-to-average multiplier should I use?', 'It depends on how spiky your traffic is, so this calculator does not pick one for you. Look at your own traffic graphs or logs for the busiest hour compared with the monthly average, and use that ratio.'],
  ['How much data can a 100 Mbps port move in a month?', 'At 100% use for 30 days, 100 Mbit/s moves 32.4 TB (decimal). Real traffic never uses a port at 100% all month, so the usable total is much lower. The port table on this page shows the ceiling for common speeds.'],
  ['Why does the number of days matter?', 'The same monthly total spread over 28 days is a higher average rate than over 31 days, about 10.7% higher. Enter the days in your billing period.'],
  ['Does this match how my host bills bandwidth?', 'Many hosts count total monthly data. Some bill on a percentile of busy-period usage instead, and some count only outbound traffic. Check your provider\u2019s terms. This calculator uses the total you enter and does not model percentile billing.'],
  ['Are GB and GiB treated differently?', 'Yes. GB is 1,000,000,000 bytes and GiB is 1,073,741,824 bytes. Pick the unit your plan or report uses. Both are shown in the results.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Monthly Hosting Bandwidth Calculator</span></li></ol></nav>
<h1>Monthly Hosting Bandwidth Calculator</h1>
<p class="lede">Enter either the monthly data transfer or the average bandwidth and get the other. An optional peak-to-average multiplier and port speed show the capacity that busy periods need, because average bandwidth is not the same as required hosting capacity.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#formula">The formula</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Monthly hosting bandwidth"><div class="wg">
<div><label class="ns-l" for="bw-dir">I know the</label><select id="bw-dir" class="ns-sel"><option value="data">Monthly data transfer</option><option value="rate">Average bandwidth</option></select></div>
<div id="bw-databox" class="pair">${F('data', 'Monthly data', '1')}${U('datau', 'Unit')}</div><div id="bw-ratebox" class="pair" hidden>${F('rate', 'Average bandwidth', '10')}${U('rateu', 'Unit')}</div>
${F('days', 'Billing period (days)', '30')}</div>
<h2 class="opt">Optional: busy periods and port speed (leave at the defaults to ignore)</h2><div class="wg">
${F('peak', 'Peak-to-average multiplier', '1')}<div class="pair">${F('port', 'Port or plan speed', '')}${U('portu', 'Unit')}</div></div>
<p class="note">Use 28 to 31 days for a calendar month. The multiplier is your assumption: it is the busiest period compared with the average.</p>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="formula"><h2>The formula</h2><p>Average bandwidth is the monthly data in bits divided by the seconds in the billing period:</p>
<pre>R = S \u00d7 8 \u00f7 T      S in bytes, T = days \u00d7 24 \u00d7 3,600 seconds</pre>
<p>For 1 TB (1,000,000,000,000 bytes) over 30 days: R = 1,000,000,000,000 \u00d7 8 \u00f7 2,592,000 = <b>3.086 Mbit/s</b>. The reverse is S = R \u00d7 T \u00f7 8. Average bandwidth is not required hosting capacity: traffic is bursty, so the capacity needed in a busy period is the average multiplied by a peak factor, and a port can never move more than its rate multiplied by the time.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Case</th><th>Result</th><th>Note</th></tr></thead><tbody>${exRows}</tbody></table></div><p class="note">Decimal units. Select an example above to see its working.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>Average bandwidth = data in bits \u00f7 seconds in the period, calculated exactly in either direction. Rounding is for display only.</li>
<li>The average is never presented as the capacity you need. The peak figure is only the multiplier you enter.</li>
<li>The billing period is yours to set, so 28-, 30- and 31-day months give different averages.</li>
<li>The port table is a ceiling (rate \u00d7 time), not a prediction of what the port will carry.</li>
<li>Decimal (GB, Mbit/s) and binary (GiB, Mibit/s) units are separate.</li>
<li>Percentile billing and inbound versus outbound counting are not modelled. Zero, negative and malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../download-upload-time-calculator/">Download &amp; Upload Time (Mode 02)</a><a class="chip" href="../website-bandwidth-calculator/">Website Bandwidth (Mode 03)</a><a class="chip" href="../bandwidth-utilization-calculator/">Bandwidth Utilization (Mode 06)</a><a class="chip" href="../network-capacity-planner/">Network Capacity Planner (Mode 08)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_month_client.js'], rp: {
  plain: 'Exact arithmetic: average bandwidth = data in bits / seconds in the period (or the reverse). Average is not peak capacity; any peak figure is only the multiplier entered.',
  limits: 'Average bandwidth is the stated monthly data divided by the stated billing period, calculated exactly. It is not the capacity required in busy periods. Any peak figure applies only the peak-to-average multiplier entered by the user, which is an assumption, and any port comparison is a ceiling of rate multiplied by time. Percentile billing, inbound or outbound counting and provider-specific terms are not modelled. Check real traffic graphs and the provider terms before choosing a plan.' } });
