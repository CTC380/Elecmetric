/* Builds probability-between-two-values.html (Z-Score Calculator, Mode 04) from tools/zbetween_mode04_template.html, inlining normal_engine.js, zscore_engine.js, zprob_engine.js and zbetween_engine.js.
   FAQ HTML and FAQPage JSON-LD come from one list. Run: node tools/build_zbetween_mode04.js */
const fs = require('fs'), path = require('path');
const FAQ = [
  ['How do I find the probability between two z-scores?', 'Subtract the cumulative probabilities: P(z\u2081 < Z < z\u2082) = \u03a6(z\u2082) \u2212 \u03a6(z\u2081). For \u22121 and 1 this is 0.841345 \u2212 0.158655 = 0.682689, or 68.2689%.'],
  ['How do I find the probability between two raw scores?', 'Standardise each boundary with z = (x \u2212 \u03bc) / \u03c3, then subtract the two cumulative probabilities. Choose Raw scores above and enter the mean and standard deviation; the calculator does both steps.'],
  ['How do I calculate \u201cless than\u201d or \u201cgreater than\u201d?', 'Use an open boundary. Enter \u2212inf as the left boundary for P(Z < z\u2082), or +inf as the right boundary for P(Z > z\u2081). The buttons beside the boundary boxes fill these in.'],
  ['What is the probability outside the interval?', 'It is the lower tail plus the upper tail, which equals 1 minus the probability between. It is the combined area left of the left boundary and right of the right boundary.'],
  ['Does it matter whether the boundaries are included?', 'Not for a continuous distribution such as the normal: a single point has probability 0, so P(z\u2081 < Z < z\u2082) equals P(z\u2081 \u2264 Z \u2264 z\u2082).']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Probability Between Two Values Calculator', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Normal probability between two z-scores or two raw scores, with outside and tail areas.' }] };
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
let t = fs.readFileSync(path.join(__dirname, 'zbetween_mode04_template.html'), 'utf8');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%ZP%%', () => inl('zprob_engine.js')).replace('%%ZB%%', () => inl('zbetween_engine.js'))
  .replace('%%FAQHTML%%', () => FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(__dirname, '..', 'probability-between-two-values.html'), t); console.log('probability-between-two-values.html', t.length, 'bytes');
