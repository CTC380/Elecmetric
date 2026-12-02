/* Builds z-score-outlier-analysis.html (Z-Score Calculator, Mode 07) from tools/zdata_mode07_template.html, inlining normal_engine.js, zscore_engine.js and zdata_engine.js.
   FAQ HTML and FAQPage JSON-LD come from one list. Run: node tools/build_zdata_mode07.js */
const fs = require('fs'), path = require('path');
const FAQ = [
  ['How do I find outliers with z-scores?', 'Standardise every value with z = (x \u2212 mean) / sd and flag the values whose |z| is greater than a threshold. Common thresholds are 2, 2.5 and 3. This page calculates the mean, the standard deviation and every z-score, and flags values beyond the threshold you set.'],
  ['Should I use the population or the sample standard deviation?', 'Use the population version (divide by n) when your data are the whole group you care about, and the sample version (divide by n \u2212 1) when the data are a sample from a larger group. The z-scores differ slightly; the difference matters most for small datasets.'],
  ['Why did a value that looks extreme not get flagged?', 'A large outlier inflates the mean and the standard deviation, which shrinks its own z-score (masking). With n values the largest possible population z-score is \u221a(n \u2212 1), so a threshold of 3 cannot flag anything in fewer than 11 values. Compare the Tukey-fence and modified z-score columns, which are not distorted in the same way.'],
  ['What are the Tukey fences and the modified z-score?', 'Tukey fences flag values below Q1 \u2212 1.5 \u00d7 IQR or above Q3 + 1.5 \u00d7 IQR. The modified z-score is 0.6745 (x \u2212 median) / MAD and is flagged above 3.5. Both use the middle of the data instead of the mean, so one extreme value does not distort them much.'],
  ['Is a flagged value an error that I should delete?', 'Not automatically. A flag means the value is unusual compared with the rest. Check the measurement, the units and the source first. A real extreme value can be the most important observation in the data. The z-score rule also assumes roughly normal data, so look at the histogram.']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Z-Score Outlier Analysis', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Dataset z-scores, outlier flags, robust cross-checks, histogram and export.' }] };
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
let t = fs.readFileSync(path.join(__dirname, 'zdata_mode07_template.html'), 'utf8');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%ZD%%', () => inl('zdata_engine.js'))
  .replace('%%FAQHTML%%', () => FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(__dirname, '..', 'z-score-outlier-analysis.html'), t); console.log('z-score-outlier-analysis.html', t.length, 'bytes');
