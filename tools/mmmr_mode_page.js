/* Builds the Mean, Median, Mode & Range Calculator, Mode 03 (Mode Calculator), at calculators/mode-calculator/. Run: node tools/mmmr_mode_page.js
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
const R = (t, dp) => { const r = E.runMode(t, typeof dp === 'object' ? dp : {}); if (!r.ok) throw new Error('example ' + t + ': ' + r.error); return r; };
const D = (v, g) => JSON.stringify({ v, g: g || 'auto' });

const EX = [['2, 3, 3, 4, 5', 'Unimodal', 'num'], ['2, 2, 3, 3, 4, 5', 'Bimodal', 'num'], ['1, 2, 3, 4, 5', 'No repeated mode', 'num'], ['1, 1, 2, 2, 3, 3, 4', 'Three modes', 'num'], ['6.58\n6.60\n6.60\n6.61\n6.6', 'Readings, one per line', 'num'], ['open circuit, short circuit, open circuit, earth fault, short circuit, open circuit', 'Fault types (categories)', 'cat'], ['red, blue, Red, green, blue, red', 'Colours (case ignored)', 'cat']];
const chips = EX.map((t) => { R(t[0], { type: t[2] }); return '<button type="button" class="chipb" data-ex="' + esc(D(t[0], t[2] + '|1|value')) + '">' + esc(t[1]) + '</button>'; }).join('');
const tool = '<div id="nu"><section class="card ns-card" aria-label="Mode calculator">' +
  '<p class="note" id="nu-hint"></p>' +
  '<div class="mmg"><div class="ns-f"><label for="nu-v" class="ns-l">Your data</label><textarea id="nu-v" class="ns-in" rows="5" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="nu-err nu-eq" placeholder="e.g. 2, 3, 3, 4, 5">' + esc(EX[1][0]) + '</textarea></div>' +
  '<div class="mmr"><div class="ns-f mmp"><label for="nu-ty" class="ns-l">Type of data</label><select id="nu-ty" class="ns-sel"><option value="num" selected>Numbers</option><option value="cat">Categories (text)</option></select></div>' +
  '<div class="ns-f mmp"><label for="nu-so" class="ns-l">Frequency table order</label><select id="nu-so" class="ns-sel"><option value="value" selected>By value</option><option value="freq">Most frequent first</option></select></div>' +
  '<div class="ns-f mmp" id="nu-icw" hidden><label class="ns-l"><input type="checkbox" id="nu-ic" checked> Ignore upper and lower case</label></div></div></div>' +
  '<p class="qeq" id="nu-eq" aria-live="polite"></p><p class="note ns-msg" id="nu-err" role="status"></p><div id="nu-warn" aria-live="polite"></div><div class="ns-act"><button type="button" class="btn2" data-act="reset">Reset</button></div>' +
  '<div class="ns-try"><span class="ns-l">Try</span> ' + chips + '</div><div id="nu-out" aria-live="polite"></div><p class="sr-only" id="nu-note" role="status" aria-live="polite"></p><noscript><p class="note">This tool needs JavaScript. This tool does not submit calculator inputs to Elecmetric.</p></noscript></section>' +
  '<section class="card"><h2>Working</h2><div id="nu-steps"></div></section><section class="card"><h2>About this result</h2><div id="nu-dev"></div></section><section class="card"><h2>Checks</h2><div id="nu-verify"></div></section><section class="card"><h2>History</h2><div id="nu-hist"></div></section></div>';
const A = R('2, 3, 3, 4, 5'), B = R('2, 2, 3, 3, 4, 5'), Cn = R('1, 2, 3, 4, 5'), T = R('1, 1, 2, 2, 3, 3, 4'), CAT = R('open circuit, short circuit, open circuit, earth fault, short circuit, open circuit', { type: 'cat' });
const classT = tbl(['Classification', 'Meaning', 'Example', 'Result'], [['Unimodal', 'one most frequent value', '2, 3, 3, 4, 5', A.headline], ['Bimodal', 'two values tie for most frequent', '2, 2, 3, 3, 4, 5', B.headline], ['Multimodal', 'three or more values tie for most frequent', '1, 1, 2, 2, 3, 3, 4', T.headline], ['No repeated mode', 'every value occurs exactly once', '1, 2, 3, 4, 5', Cn.headline]]);
const ftT = tbl(['Fault type', 'Frequency', 'Percent'], CAT.table.map((r) => [r.t + (r.isMode ? ' (mode)' : ''), String(r.count), r.pct + '%']));
const inRows = [['2, 3, 3, 4', 'numbers separated by commas, spaces, tabs or new lines', 'numeric mode'], ['1.10, 1.1, 1.100', 'the same number written three ways', 'one value, frequency 3'], ['1e3, 1000', 'E-notation and the plain form', 'one value, frequency 2'], ['3/4, 0.75', 'a fraction and its decimal', 'one value, frequency 2'], ['open circuit, short circuit', 'categories, separated by commas, semicolons or new lines (spaces stay inside a category)', 'categorical mode']];
const related = [['mean-calculator', 'Mean Calculator (Mode 01)'], ['median-calculator', 'Median Calculator (Mode 02)'], ['descriptive-statistics-calculator', 'Descriptive Statistics Calculator'], ['failure-rate-calculator', 'Failure Rate Calculator'], ['batch-measurement-analysis', 'Batch Measurement Analysis']].filter((x) => fs.existsSync(path.join(root, 'calculators', x[0], 'index.html')) || ['mean-calculator', 'median-calculator'].includes(x[0]));
const page = {
  dir: 'mode-calculator', name: 'Mode Calculator',
  title: 'Mode Calculator | Most Frequent Values and Frequency Table', desc: 'Free mode calculator. Find the most frequent value or values, with bimodal, multimodal and no-mode detection, a frequency table and text categories.',
  h1: 'Mode Calculator', lede: 'Mode 03 of the Mean, Median, Mode &amp; Range Calculator finds the most frequent value, and every value that ties for it, so a data set with two or three modes is never reduced to one. It builds a frequency table and also works on categories such as fault types. Calculate. Compare. Understand.',
  body: mm('mode') + tool +
    '<section id="formula"><h2>How the mode is found</h2><p>The mode is the value that occurs most often. Count how many times each value occurs, find the highest count, and report every value that reaches it. Unlike the mean and the median, the mode does not need the values to be numbers, and a data set can have one mode, several, or none.</p>' + classT +
    '<p>When every value occurs exactly once, no value is more frequent than the others, so the page reports no repeated mode and does not name one. When one value is the only distinct value, as in 5, 5, 5, 5, it is the mode.</p></section>' +
    '<section id="categories"><h2>Categorical data: an engineering example</h2><p>The mode is the only one of the three averages that makes sense for categories. Six fault records are open circuit, short circuit, open circuit, earth fault, short circuit, open circuit:</p>' + ftT +
    '<p>' + esc(CAT.headline) + ', occurring ' + CAT.maxFreq + ' times out of ' + CAT.count + ' (' + esc(CAT.maxPct) + '%). Mean, median and range are not defined for categories, so choose Categories (text) for this kind of data. Upper and lower case can be merged or kept apart with the tick box.</p></section>' +
    '<section id="input"><h2>What you can type</h2>' + tbl(['You type', 'Read as', 'Result'], inRows) + '<p class="note">With numbers, a comma separates values, so 1,000 is read as the two values 1 and 000, and the page warns you. With categories, a comma cannot be part of a category name. Up to 100,000 observations are accepted; categories can be up to 200 characters.</p></section>' +
    '<section id="when"><h2>When to use the mode</h2><p>Use the mode for categories, for the most common reading in a set of discrete values, or to see whether data has more than one peak. For measurements that are continuous, such as 6.5813 A and 6.5817 A, exact repeats are rare and the mode says little; the mean and median describe those better. The mode is also not changed by extreme values: adding 1,027,892 to a data set leaves its most frequent values as they were.</p></section>' +
    faqs([['Can a data set have more than one mode?', 'Yes. If two values tie for the highest frequency the data is bimodal, and if three or more tie it is multimodal. This page reports every tied value.'],
      ['What if every value occurs once?', 'Then there is no repeated mode. The page says so rather than naming a value.'],
      ['Is 5, 5, 5, 5 unimodal?', 'Yes. There is only one distinct value, and it is the mode.'],
      ['Can I find the mode of text, such as fault types?', 'Yes. Choose Categories (text) and separate the categories with commas, semicolons or new lines.'],
      ['Does the mode round my numbers?', 'No. Numbers are compared exactly, so 1.10 and 1.1 count as the same value and 0.1 + 0.2 style rounding never splits a value.'],
      ['Is the mode the same as the average?', 'Not usually. The mode is the most frequent value. The mean and the median are the other two common averages.'],
      ['Is anything sent to a server?', 'No. The calculation runs in your browser. The history list is stored only in this browser and you can clear it.']]) +
    '<section id="related"><h2>Related</h2><p>' + related.map((x) => '<a class="chip" href="../' + x[0] + '/">' + esc(x[1]) + '</a>').join('') + '</p></section>'
};
const extraCss = '#nu .mmr{display:flex;flex-wrap:wrap;gap:12px;align-items:end}#nu .bw{min-width:90px}#nu .bar{display:block;height:10px;border-radius:5px;background:var(--gold,#c9a84c)}#nu td.r{word-break:normal}#nu .mmg{display:grid;gap:12px;grid-template-columns:1fr;margin:0 0 8px}#nu .mmp{max-width:320px}#nu textarea.ns-in{min-height:120px;resize:vertical;line-height:1.5;font-size:16px}#nu .ns-act{display:flex;flex-wrap:wrap;gap:8px}#nu .res .big sup,#nu td.r sup{font-size:.6em}#nu .qeq{font:500 14px var(--body);min-height:1.4em;margin:2px 0 4px;color:var(--muted)}#nu h3{margin:16px 0 6px}#nu td.r{font:600 15px var(--mono);color:var(--num);word-break:break-all;text-align:left}#nu .ns-dv td.r{font-weight:500}@media print{#nu .ns-try,#nu .ns-act,#nu [data-act],#nu #nu-hist{display:none}}' + mm.css;
const client = fs.readFileSync(path.join(__dirname, 'mmmr_mode_client.js'), 'utf8'), src = fs.readFileSync(path.join(__dirname, 'mmmr_engine.js'), 'utf8');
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
