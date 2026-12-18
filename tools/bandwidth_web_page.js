#!/usr/bin/env node
/* Builds calculators/website-bandwidth-calculator/index.html (Bandwidth platform, Mode 03). Run from the project root: node tools/bandwidth_web_page.js [shellPage] */
'use strict';
const E = require('./bandwidth_engine.js'), lib = require('./bandwidth_page_lib.js'), esc = lib.esc, fs = require('fs'), path = require('path');
const SLUG = 'website-bandwidth-calculator', NAME = 'Website Bandwidth Calculator';
const TITLE = 'Website Bandwidth Calculator | Monthly Data Transfer Estimate';
const DESC = 'Estimate monthly website bandwidth from page views and average page size, with bot traffic, caching, CDN hit ratio, growth and a safety factor. Exact, with working and checks.';
const CSS = fs.readFileSync(path.join(__dirname, 'bandwidth_unit_page.js'), 'utf8').match(/const CSS = `([\s\S]*?)`;\n/)[1].replace('</style>', `
#bw .wg{display:grid;gap:12px 14px;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;margin:0 0 12px}#bw .wg .pair{display:grid;grid-template-columns:1fr 1.1fr;gap:8px}
#bw .ns-in{font-size:16px}#bw h2.opt{font-size:15px;margin:14px 0 8px}#bw .res .big{font:600 22px/1.4 var(--mono)}#bw .res .big b{color:var(--num)}#bw .ns-t td{vertical-align:top}#bw .ns-t td.r{word-break:normal}
@media(max-width:900px){#bw .wg{grid-template-columns:1fr 1fr}}@media(max-width:560px){#bw .wg{grid-template-columns:1fr}}</style>`);
const F = (id, label, val, hint, extra) => `<div${extra || ''}><label class="ns-l" for="bw-${id}">${label}</label><input id="bw-${id}" class="ns-in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${val}"${hint ? ` aria-describedby="${hint}"` : ''}></div>`;
const U = (id, label) => `<div><label class="ns-l" for="bw-${id}">${label}</label><select id="bw-${id}" class="ns-sel"></select></div>`;
const chip = (l, o) => `<button type="button" class="chipb" data-ex='${JSON.stringify(o)}'>${esc(l)}</button>`;
const chips = [
  chip('100,000 views x 2 MB', { pv: '100000', size: '2', fac: '1.2' }),
  chip('Small blog, 500 visitors/day', { basis: 'vis', vis: '500', ppv: '2.5', size: '1.8', fac: '1.2' }),
  chip('Busy site with CDN', { pv: '1000000', size: '2', cache: '30', bots: '15', grow: '20', hit: '85', fac: '1.2', peak: '4' }),
  chip('Video-heavy pages', { pv: '50000', size: '3', media: '25', fac: '1.2' }),
  chip('Check a 500 GB plan', { pv: '200000', size: '1.5', fac: '1.2', plan: '500', planu: 'GB', hit: '0' })].join('');
const rowsEx = [
  ['100000', '2', 0, 0, 0, 0, '1.2', 'The standard case: 100,000 page views at 2 MB with a 20% safety factor.'],
  ['100000', '2', 50, 0, 0, 0, '1', 'Browser caching that avoids half of each page: half the data.'],
  ['100000', '2', 0, 20, 10, 0, '1', 'Bots add 20%, then 10% growth is allowed for.'],
  ['100000', '2', 0, 0, 0, 90, '1', 'A 90% CDN hit ratio: 90% of the traffic never reaches the origin.']];
const R = v => E.parseDecimal(String(v)).q, pc = v => E.div(R(v), E.fromInt(100));
const exOut = rowsEx.map(([pv, sz, ca, bo, gr, hi, fa, note]) => { const T = E.websiteTraffic({ pv: R(pv), sizeBits: E.toBits(R(sz), E.unit('MB')), cache: pc(ca), mediaBits: E.fromInt(0), bots: pc(bo), growth: pc(gr), factor: R(fa), hit: pc(hi), days: R(30) });
  const g = x => E.formatQ(E.div(x, E.fromInt(8000000000)), 10).shown + ' GB';
  return `<tr><td><b>${Number(pv).toLocaleString('en-US')}</b> views, <b>${sz} MB</b>${ca ? ', ' + ca + '% cache' : ''}${bo ? ', ' + bo + '% bots' : ''}${gr ? ', ' + gr + '% growth' : ''}${hi ? ', ' + hi + '% CDN' : ''}, factor ${fa}</td><td class="n">${g(T.total)}${hi ? ' (origin ' + g(T.origin) + ')' : ''}</td><td>${esc(note)}</td></tr>`; }).join('');
const faqs = [
  ['How do I calculate website bandwidth?', 'Multiply page views by the data transferred per page view, then add allowances for bot traffic, growth and a safety margin. For 100,000 page views at 2 MB each with a 1.2 factor: 100,000 \u00d7 2 MB \u00d7 1.2 = 240,000 MB = 240 GB per month.'],
  ['What is the average page size I should use?', 'Use the bytes actually transferred for a typical page view, not the size of the page on disk. Your browser\u2019s network panel shows the transferred size for a page load. Pages differ a lot, so use a weighted average across the pages visitors really view.'],
  ['Does caching reduce bandwidth?', 'Yes, in two places. Browser caching means a returning visitor does not download unchanged files again, which you can enter as a saving on each page view. A CDN serves content from its own servers, so only the misses reach your origin. This calculator treats them separately because hosting plans usually count origin traffic.'],
  ['Why include bot and crawler traffic?', 'Search engines, monitoring tools and automated scrapers request pages and files too, and that traffic counts against your bandwidth. The percentage is your own assumption. Check your server logs for a real figure.'],
  ['What is the allowance factor for?', 'It is a safety margin on top of the estimate for spikes and error in your inputs. The default of 1.2 adds 20%. It is an assumption, not a rule, so set it to match how uncertain your inputs are.'],
  ['Is average bandwidth the same as the speed I need?', 'No. Average bandwidth is the monthly total spread evenly over the period. Real traffic arrives in bursts, so busy periods need far more than the average. Enter a peak-to-average multiplier to estimate it, and see the Monthly Hosting Bandwidth calculator (Mode 04).'],
  ['GB or GiB for my hosting plan?', 'Most hosts quote decimal GB (1,000,000,000 bytes), but some use binary units. The results table shows both so you can compare with whichever your plan uses.'],
  ['Are my numbers sent anywhere?', 'No. The calculation runs in your browser with exact arithmetic and calculator inputs are not submitted to Elecmetric.']];
const MAIN = `<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/computer-science-it/">Computer Science &amp; IT</a></li><li><a href="../../categories/computer-science-it/#networking">Networking</a></li><li><span aria-current="page">Website Bandwidth Calculator</span></li></ol></nav>
<h1>Website Bandwidth Calculator</h1>
<p class="lede">Estimate how much data your website transfers each month from page views and the data per page view. Optional assumptions cover browser caching, extra media, bot traffic, growth, a CDN and a safety margin, and the result shows total delivered traffic separately from traffic that reaches your origin server.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#method">How the estimate works</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related Calculators and Tools</a></nav>
<div id="bw"><nav class="fmodes" aria-label="Bandwidth and network performance modes"><span class="ns-l">Bandwidth &amp; Network Performance</span>${lib.modeNav(SLUG)}</nav>
<section class="card ns-card" aria-label="Website bandwidth"><div class="wg">
<div><label class="ns-l" for="bw-basis">Traffic is entered as</label><select id="bw-basis" class="ns-sel"><option value="pv">Page views per month</option><option value="vis">Daily visitors and pages per visit</option></select></div>
${F('pv', 'Page views per month', '100000', '', ' id="bw-pvbox"')}
<div id="bw-visbox" hidden class="pair">${F('vis', 'Daily visitors', '500')}${F('ppv', 'Pages per visit', '2.5')}</div>
<div class="pair">${F('size', 'Average transferred page size', '2')}${U('sizeu', 'Unit')}</div>
${F('fac', 'Traffic allowance factor', '1.2', 'bw-fach')}${F('days', 'Billing period (days)', '30')}</div>
<p class="note" id="bw-fach">The allowance factor is a safety margin you choose. 1.2 adds 20%. Use 1 for none.</p>
<h2 class="opt">Optional assumptions (leave at the defaults to ignore)</h2><div class="wg">
${F('cache', 'Browser cache saving (%)', '0')}<div class="pair">${F('media', 'Extra media per page view', '0')}${U('mediau', 'Unit')}</div>${F('bots', 'Bot and crawler traffic (%)', '0')}
${F('grow', 'Traffic growth allowance (%)', '0')}${F('hit', 'CDN cache-hit ratio (%)', '0')}${F('peak', 'Peak-to-average multiplier', '1')}
<div class="pair">${F('plan', 'Hosting plan allowance (optional)', '')}${U('planu', 'Unit')}</div></div>
<p class="ns-msg" id="bw-msg" role="alert"></p><div class="ns-act"><button type="button" class="btn2" id="bw-copyall">Copy result</button><button type="button" class="btn2" id="bw-reset">Reset</button></div>
<div class="ns-try"><span class="ns-l">Try an example</span><div>${chips}</div></div></section>
<div id="bw-out" aria-live="polite"></div>
<section class="card"><h2>Working</h2><div id="bw-steps"></div></section>
<section class="card"><h2>Checks</h2><div id="bw-verify"></div></section></div>
<section id="method"><h2>How the estimate works</h2><p>Monthly data transfer is the number of page views multiplied by the data each view transfers, then adjusted for the assumptions you choose:</p>
<pre>delivered = page views \u00d7 (size \u00d7 (1 \u2212 cache saving) + media)
            \u00d7 (1 + bot %) \u00d7 (1 + growth %) \u00d7 allowance factor
origin    = delivered \u00d7 (1 \u2212 CDN hit ratio)</pre>
<p>The size is the data <em>transferred</em> for a page view, not the size of the page files. A page that is mostly cached in the visitor\u2019s browser transfers far less than its full size. The CDN hit ratio splits delivered traffic into the part a CDN serves and the part that reaches your origin server. Average bandwidth is the total spread evenly over the billing period, and the peak multiplier scales it for busy periods.</p></section>
<section id="examples"><h2>Worked examples</h2><div class="tw"><table><thead><tr><th>Inputs</th><th>Monthly data</th><th>Note</th></tr></thead><tbody>${exOut}</tbody></table></div><p class="note">All examples use a 30-day period and decimal units. Select an example above to see the full working.</p></section>
<section id="rules"><h2>Rules this calculator follows</h2><ul>
<li>The estimate uses bytes actually transferred per page view. Page views alone are never treated as data.</li>
<li>Delivered traffic and origin traffic are shown separately. A hosting plan is compared with origin traffic.</li>
<li>Browser caching, bots, growth, the CDN hit ratio and the allowance factor are only what you enter. None is assumed for you, and defaults leave them out except the 1.2 allowance factor, which is labelled.</li>
<li>Decimal (GB) and binary (GiB) units are separate and both are shown.</li>
<li>Average bandwidth is not peak capacity. The peak figure applies only the multiplier you enter.</li>
<li>Percentages are checked against sensible limits, and zero, negative or malformed values are rejected with a message.</li></ul></section>
<section id="faq"><h2>Frequently asked questions</h2>${faqs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../data-unit-converter/">Data Unit Converter (Mode 01)</a><a class="chip" href="../download-upload-time-calculator/">Download &amp; Upload Time (Mode 02)</a><a class="chip" href="../monthly-bandwidth-calculator/">Monthly Hosting Bandwidth (Mode 04)</a><a class="chip" href="../video-streaming-bandwidth-calculator/">Video Streaming (Mode 07)</a><a class="chip" href="../network-capacity-planner/">Network Capacity Planner (Mode 08)</a></p></section>`;
lib.assemble({ slug: SLUG, name: NAME, title: TITLE, desc: DESC, css: CSS, main: MAIN, clients: ['bandwidth_web_client.js'], rp: {
  plain: 'Exact arithmetic: delivered = page views x (size x (1 - cache) + media) x (1 + bots) x (1 + growth) x allowance factor; origin = delivered x (1 - CDN hit ratio). A planning estimate from the stated assumptions.',
  limits: 'This is a planning estimate from the stated inputs, calculated exactly. Page size, caching, bot traffic, growth, CDN hit ratio and the allowance factor are assumptions entered by the user and are not measured by this tool. Average bandwidth is not peak capacity. Check actual traffic in server or CDN logs and confirm how the hosting provider measures bandwidth before choosing a plan.' } });
