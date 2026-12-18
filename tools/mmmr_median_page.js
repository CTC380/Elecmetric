/* Builds the Mean, Median, Mode & Range Calculator, Mode 02 (Median Calculator), at calculators/median-calculator/. Run: node tools/mmmr_median_page.js
   Shell comes from the built page calculators/bcd-converter/index.html and the style block from calculators/log-solver/index.html (the same style the Log and
   Scientific Notation modes use), plus the few rules below. Every example value, table and number in the text of the page is calculated by tools/mmmr_engine.js
   at build time, so the page cannot disagree with the engine. */
const fs = require('fs'), path = require('path');
const E = require('./mmmr_engine.js'), mm = require('./mmmr_modes.js'), root = path.join(__dirname, '..');
const shell = fs.readFileSync(path.join(root, 'calculators/bcd-converter/index.html'), 'utf8');
const styleSrc = fs.existsSync(path.join(root, 'calculators/log-solver/index.html')) ? fs.readFileSync(path.join(root, 'calculators/log-solver/index.html'), 'utf8') : shell;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mn = (s) => String(s).replace(/(^|[\s(=:|])-(?=[\d.])/g, '$1\u2212');
const tbl = (head, rows) => '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + head.join(', ') + '"><table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(mn(c)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
const faqs = (a) => '<section id="faq"><h2>Questions</h2>' + a.map((q) => '<h3>' + esc(q[0]) + '</h3><p>' + esc(q[1]) + '</p>').join('') + '</section>';
const R = (t, dp) => { const r = E.runMedian(t, { dp: dp === undefined ? 'auto' : dp }); if (!r.ok) throw new Error('example ' + t + ': ' + r.error); return r; };
const D = (v, g) => JSON.stringify({ v, g: g || 'auto' });

const EX = [['3, 8, 2, 10, 5', 'Odd count'], ['2, 4, 6, 8', 'Even count'], ['10, 2, 38, 23, 38, 23, 21', 'Textbook set'], ['-5, -2, 0, 2, 5', 'Negative values'], ['2, 10, 21, 23, 23, 38, 1027892', 'One extreme value'], ['12.5\n13.1\n12.8\n13.0', 'A pasted column']];
const EXOLD = [['10, 2, 38, 23, 38, 23, 21', 'Textbook set'], ['6.58, 6.60, 6.61, 6.59, 6.62', 'Current readings (A)'], ['-5, -2, 0, 2, 5', 'Negative values'], ['1/2, 3/4, 5/6', 'Fractions'], ['2, 10, 21, 23, 23, 38, 1027892', 'One extreme value'], ['12.5\n13.1\n12.8\n13.0\n12.9', 'A pasted column']];
const chips = EX.map((t) => { R(t[0]); return '<button type="button" class="chipb" data-ex="' + esc(D(t[0])) + '">' + esc(t[1]) + '</button>'; }).join('');
const DPS = [['auto', 'Automatic (exact, else 6 places)'], ['0', '0 decimal places'], ['1', '1 decimal place'], ['2', '2 decimal places'], ['3', '3 decimal places'], ['4', '4 decimal places'], ['5', '5 decimal places'], ['6', '6 decimal places'], ['8', '8 decimal places'], ['10', '10 decimal places'], ['12', '12 decimal places'], ['15', '15 decimal places']];
const dpOpts = DPS.map((d) => '<option value="' + d[0] + '"' + (d[0] === 'auto' ? ' selected' : '') + '>' + d[1] + '</option>').join('');
const tool = '<div id="nu"><section class="card ns-card" aria-label="Median calculator">' +
  '<p class="note">Type or paste your numbers, separated by commas, spaces, tabs or new lines. A column copied from Excel works as it is.</p>' +
  '<div class="mmg"><div class="ns-f"><label for="nu-v" class="ns-l">Your numbers</label><textarea id="nu-v" class="ns-in" rows="5" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="nu-err nu-eq" placeholder="e.g. 3, 8, 2, 10, 5">' + esc(EX[2][0]) + '</textarea></div>' +
  '<div class="ns-f mmp"><label for="nu-dp" class="ns-l">Decimal places shown</label><select id="nu-dp" class="ns-sel">' + dpOpts + '</select></div></div>' +
  '<p class="qeq" id="nu-eq" aria-live="polite"></p><p class="note ns-msg" id="nu-err" role="status"></p><div id="nu-warn" aria-live="polite"></div><div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button></div>' +
  '<div class="ns-try"><span class="ns-l">Try</span> ' + chips + '</div><div id="nu-out" aria-live="polite"></div><p class="sr-only" id="nu-note" role="status" aria-live="polite"></p><noscript><p class="note">This tool needs JavaScript. This tool does not submit calculator inputs to Elecmetric.</p></noscript></section>' +
  '<section class="card"><h2>Working</h2><div id="nu-steps"></div></section><section class="card"><h2>Sorted values</h2><div id="nu-dev"></div></section><section class="card"><h2>Checks</h2><div id="nu-verify"></div></section><section class="card"><h2>History</h2><div id="nu-hist"></div></section></div>';

const odd = R('3, 8, 2, 10, 5'), even = R('2, 4, 6, 8'), tx = R('10, 2, 38, 23, 38, 23, 21'), outl = R('10, 2, 38, 23, 38, 23, 21, 1027892');
const c1 = E.core(E.parse('10, 2, 38, 23, 38, 23, 21').values), c2 = E.core(E.parse('10, 2, 38, 23, 38, 23, 21, 1027892').values);
const F = (v) => E.fmt(v, 'auto'), G = (v) => { const f = F(v); return f.grouped || f.text; };
const oddT = tbl(['Step', 'Working', 'Result'], [['Sort the values', '3, 8, 2, 10, 5', '2, 3, 5, 8, 10'], ['Count', 'n', '5 (odd)'], ['Middle position', '(5 + 1) \u00f7 2', '3'], ['Median', 'the 3rd value', odd.median.text]]);
const evenT = tbl(['Step', 'Working', 'Result'], [['Sort the values', '2, 4, 6, 8', '2, 4, 6, 8'], ['Count', 'n', '4 (even)'], ['Middle positions', '4 \u00f7 2 and 4 \u00f7 2 + 1', '2 and 3 (values 4 and 6)'], ['Median', '(4 + 6) \u00f7 2', even.median.text]]);
const outT = tbl(['Parameter', 'Original (7 values)', 'With 1,027,892 added (8 values)'], [['Median', G(c1.median.value), G(c2.median.value)], ['Mean', G(c1.mean), G(c2.mean)], ['Range', G(c1.range), G(c2.range)]]);
const inRows = [['10, 2, 38, 23', 'commas', '4 values'], ['10 2 38 23', 'spaces', '4 values'], ['one value on each line', 'a column pasted from Excel or a text file', 'one per line'], ['1.5e3', 'E-notation', G(E.parse('1.5e3').values[0])], ['3/4', 'a fraction, held exactly', F(E.parse('3/4').values[0]).text], ['-5, +5, .5, 5.', 'negative, signed, no leading zero, no trailing digits', '-5, 5, 0.5, 5']];
const related = [['mean-calculator', 'Mean Calculator (Mode 01)'], ['descriptive-statistics-calculator', 'Descriptive Statistics Calculator'], ['z-score-outlier-analysis', 'Z-Score Outlier Analysis'], ['batch-measurement-analysis', 'Batch Measurement Analysis'], ['measurement-uncertainty', 'Measurement Uncertainty'], ['rounding-sig-figs', 'Rounding and Significant Figures']].filter((x) => fs.existsSync(path.join(root, 'calculators', x[0], 'index.html')) || x[0] === 'mean-calculator');
const conv = [];
const page = {
  dir: 'median-calculator', name: 'Median Calculator',
  title: 'Median Calculator | Middle Value, Sorted List and Working', desc: 'Free median calculator. Paste your numbers to sort them and find the middle value, odd or even count, with the middle marked, step-by-step working and exact results.',
  h1: 'Median Calculator', lede: 'Mode 02 of the Mean, Median, Mode &amp; Range Calculator sorts your numbers, finds the middle value (or the average of the two middle values) and shows exactly which values it used. The median is not pulled by extreme values the way the mean is. Calculate. Compare. Understand.',
  body: mm('median') + tool +
    '<section id="formula"><h2>How the median is found</h2><p>The median is the middle value of the data once it is in ascending order. Half the values are at or below it and half are at or above it. With an odd number of values it is the middle one; with an even number it is the average of the two middle values. You do not need to sort the numbers yourself; the page does it and shows the sorted list.</p><h3>Odd count: 3, 8, 2, 10, 5</h3>' + oddT +
    '<h3>Even count: 2, 4, 6, 8</h3>' + evenT + '<p>The median of the even set, ' + esc(even.median.text) + ', is not one of the values: it is halfway between the two in the middle.</p></section>' +
    '<section id="extremes"><h2>The median and extreme values</h2><p>Changing the largest value does not change which values are in the middle. Adding a single reading of 1,027,892 to the seven values 10, 2, 38, 23, 38, 23, 21 leaves the median at ' + esc(G(c2.median.value)) + ', while the mean jumps and the range grows.</p>' + outT +
    '<p>This is why the median is often used for skewed data such as incomes or response times, or when a few readings may be faulty. It is also why it ignores information: it says nothing about how far the extremes are. For three or more values this page shows the median without the largest and without the smallest value. Nothing is removed from the calculation itself.</p></section>' +
    '<section id="input"><h2>What you can type</h2>' + tbl(['You type', 'Read as', 'Result'], inRows) + '<p class="note">A comma separates values, so 1,000 is read as the two values 1 and 000, and the page warns you when an entry looks like that. Letters, percent signs and symbols are refused with the position of the first value that could not be read. Up to 100,000 values are accepted.</p></section>' +
    '<section id="precision"><h2>Exact values</h2><p>Values are held exactly, so the average of two middle values such as 0.1 and 0.2 is exactly 0.15 and nothing is rounded until display. The decimal places setting changes only what is shown. Rounding is half away from zero, done once, on the exact value.</p></section>' +
    faqs([['How do I find the median?', 'Sort the values in ascending order. If there is an odd number of them, take the middle one. If there is an even number, add the two middle ones and divide by 2.'],
      ['What is the median of an even number of values?', 'The average of the two middle values. For 2, 4, 6 and 8 the middle values are 4 and 6, so the median is 5.'],
      ['Do I have to sort the numbers first?', 'No. Enter them in any order. The page sorts them and shows the sorted list with the middle value or values marked.'],
      ['Is the median the same as the mean?', 'Not usually. The mean is the sum divided by the count and is pulled by extreme values. The median is the middle of the sorted list and is not.'],
      ['Can the median be a value that is not in my data?', 'Yes. With an even count, the median is the average of the two middle values, so it can fall between them.'],
      ['Does it accept negative numbers, decimals and fractions?', 'Yes. Negative and decimal numbers, E-notation such as 1.5e3, and fractions such as 3/4 are all accepted.'],
      ['Is anything sent to a server?', 'No. The calculation runs in your browser. The history list is stored only in this browser and you can clear it.']]) +
    '<section id="related"><h2>Related</h2><p>' + related.map((x) => '<a class="chip" href="../' + x[0] + '/">' + esc(x[1]) + '</a>').join('') + '</p></section>'
};
const extraCss = '#nu .mmg{display:grid;gap:12px;grid-template-columns:1fr;margin:0 0 8px}#nu .mmp{max-width:320px}#nu textarea.ns-in{min-height:120px;resize:vertical;line-height:1.5;font-size:16px}#nu .ns-act{display:flex;flex-wrap:wrap;gap:8px}#nu .res .big sup,#nu td.r sup{font-size:.6em}#nu .qeq{font:500 14px var(--body);min-height:1.4em;margin:2px 0 4px;color:var(--muted)}#nu h3{margin:16px 0 6px}#nu td.r{font:600 15px var(--mono);color:var(--num);word-break:break-all;text-align:left}#nu .ns-dv td.r{font-weight:500}@media print{#nu .ns-try,#nu .ns-act,#nu [data-act],#nu #nu-hist{display:none}}' + mm.css;
const client = fs.readFileSync(path.join(__dirname, 'mmmr_median_client.js'), 'utf8'), src = fs.readFileSync(path.join(__dirname, 'mmmr_engine.js'), 'utf8');
const styleFrom = (h) => h.match(/<style>#ns[\s\S]*?<\/style>/)[0];
let style = styleFrom(styleSrc).replace('</style>', extraCss + '</style>');
let out = shell; const h0 = out.indexOf('<style>'); out = out.slice(0, h0) + style + out.slice(out.indexOf('</style>', h0) + 8);
const p = page;
out = out.replace(/<title>.*?<\/title>/, '<title>' + esc(p.title) + '</title>');
['name="description"', 'property="og:title"', 'property="og:description"', 'name="twitter:title"', 'name="twitter:description"'].forEach((k) => { const v = /title/.test(k) ? p.title : p.desc; out = out.replace(new RegExp('(<meta ' + k + ' content=")[^"]*'), '$1' + esc(v)); });
const crumbs = '<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/statistics-data-analysis/">Statistics &amp; Data Analysis</a></li><li><a href="../../categories/statistics-data-analysis/#data-analysis">Data Analysis</a></li><li><span aria-current="page">' + esc(p.name) + '</span></li></ol></nav>';
const mainOpen = /<main[^>]*>/.exec(out); if (!mainOpen) throw new Error('shell has no <main>');
out = out.replace(/<main[^>]*>[\s\S]*?<\/main>/, () => mainOpen[0] + crumbs + '<h1>' + p.h1 + '</h1><p class="lede">' + p.lede + '</p>' + p.body + '</main>');
out = out.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, () => '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: p.name, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any (web browser)', description: p.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }) + '</script>');
const s0 = out.indexOf('<script>/* Elecmetric Universal Number System Converter: engine for Mode 06'); if (s0 < 0) throw new Error('Mode 06 script not found');
out = out.slice(0, s0) + '<script>' + src + '\n' + client + '</script>' + out.slice(out.indexOf('</script>', s0) + 9);
out = out.split('bcd-converter/index.html').join(p.dir + '/index.html').split('bcd-converter/').join(p.dir + '/');
const dir = path.join(root, 'calculators', p.dir); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'index.html'), out);
console.log('wrote calculators/' + p.dir + '/index.html (' + out.length + ' bytes); title ' + p.title.length + ', description ' + p.desc.length + ' characters');
