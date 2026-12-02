/* Builds z-score-calculator.html (Z-Score Calculator, Mode 01) from tools/zscore_mode01_template.html, inlining tools/normal_engine.js and tools/zscore_engine.js
   so the page is one self-contained file. FAQ HTML and FAQPage JSON-LD are generated from the same list, so they cannot drift. Run: node tools/build_zscore_mode01.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const FAQ = [
  ['What is a z-score?', 'A z-score (standard score) is the distance of a value from the mean, measured in standard deviations: z = (x \u2212 \u03bc) / \u03c3. A positive z-score is above the mean, a negative one is below it, and zero means the value equals the mean.'],
  ['Can I calculate a z-score for data that are not normal?', 'Yes. A z-score is only a standardised distance and can be calculated for any data. Turning it into a percentile or a probability, as the table on this page does, requires a normal-distribution model, and a z-score alone does not show that the data are normal.'],
  ['Should I choose population or sample?', 'Choose population when the mean and standard deviation are known parameters of the whole group, and sample when you computed them from a sample. The arithmetic is the same; the choice changes the symbols and how the result is described. A sample-based z-score is a descriptive standardisation, not a z-test statistic.'],
  ['What z-score counts as unusual?', 'Many people treat |z| above 2 as unusual and above 3 as very unusual. These are screening heuristics, not universal rules: whether a value is truly an outlier depends on the distribution, the sample size and the measurement context.'],
  ['Why can the standard deviation not be zero?', 'The standard deviation is the divisor in the formula. If it is zero, every value equals the mean and the z-score would require dividing by zero, so it is undefined. A standard deviation also cannot be negative.']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const faqHtml = FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Z-Score Calculator', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Raw score to z-score with percentile, tail probabilities and step-by-step working.' }
] };
let t = fs.readFileSync(path.join(__dirname, 'zscore_mode01_template.html'), 'utf8');
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%FAQHTML%%', () => faqHtml).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(root, 'z-score-calculator.html'), t);
console.log('z-score-calculator.html', t.length, 'bytes');
