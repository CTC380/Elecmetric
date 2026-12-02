/* Builds reverse-z-score-calculator.html (Z-Score Calculator, Mode 05) from tools/zreverse_mode05_template.html, inlining normal_engine.js, zscore_engine.js and zreverse_engine.js.
   FAQ HTML and FAQPage JSON-LD come from one list. Run: node tools/build_zreverse_mode05.js */
const fs = require('fs'), path = require('path');
const FAQ = [
  ['How do I find the raw score from a z-score?', 'Rearrange z = (x \u2212 \u03bc) / \u03c3 to x = \u03bc + z\u03c3. With \u03bc = 70, \u03c3 = 10 and z = 1.5, x = 70 + 1.5 \u00d7 10 = 85.'],
  ['How do I find the standard deviation from x, the mean and z?', 'Use \u03c3 = (x \u2212 \u03bc) / z. It works only when z is not 0, and the result must be greater than 0, so x above the mean needs a positive z and x below the mean needs a negative z. With x = 85, \u03bc = 70 and z = 1.5, \u03c3 = 10.'],
  ['Why can I not find the standard deviation when z = 0?', 'z = 0 means the value equals the mean. Then x \u2212 \u03bc = 0, and 0 divided by any positive \u03c3 is 0, so every standard deviation fits. The calculator reports that \u03c3 is not determined instead of guessing one. If z = 0 but x differs from the mean, no standard deviation exists.'],
  ['Can I find both the mean and the standard deviation?', 'Yes, if you know two raw scores and their z-scores. Choose the two-point option: \u03c3 = (x\u2082 \u2212 x\u2081) / (z\u2082 \u2212 z\u2081) and \u03bc = x\u2081 \u2212 z\u2081\u03c3. The two z-scores must differ, and the larger raw score must have the larger z-score.'],
  ['Does this need the data to be normal?', 'No. The relation z = (x \u2212 \u03bc) / \u03c3 is a definition of the standard score and holds for any data. Only reading a z-score as a percentile or probability needs a normal-distribution model.']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Reverse Z-Score Calculator', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Solve for the raw score, mean, standard deviation or z-score from the other values.' }] };
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
let t = fs.readFileSync(path.join(__dirname, 'zreverse_mode05_template.html'), 'utf8');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%ZR%%', () => inl('zreverse_engine.js'))
  .replace('%%FAQHTML%%', () => FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(__dirname, '..', 'reverse-z-score-calculator.html'), t); console.log('reverse-z-score-calculator.html', t.length, 'bytes');
