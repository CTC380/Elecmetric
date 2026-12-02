/* Builds probability-to-z-score.html (Z-Score Calculator, Mode 03) from tools/zinv_mode03_template.html, inlining tools/normal_engine.js, tools/zscore_engine.js and tools/zinv_engine.js.
   FAQ HTML and FAQPage JSON-LD come from one list. Run: node tools/build_zinv_mode03.js */
const fs = require('fs'), path = require('path');
const FAQ = [
  ['How do I find a z-score from a probability?', 'Apply the inverse of the standard normal CDF, \u03a6\u207b\u00b9. For a left-tail probability p the z-score is \u03a6\u207b\u00b9(p). For a right-tail probability p it is \u03a6\u207b\u00b9(1 \u2212 p). For a central probability c the cut-offs are \u00b1\u03a6\u207b\u00b9((1 + c) / 2), and for a two-tailed probability \u03b1 they are \u00b1\u03a6\u207b\u00b9(1 \u2212 \u03b1 / 2).'],
  ['Why is the 95% critical value sometimes 1.645 and sometimes 1.96?', 'A 95% one-sided value puts all 5% in one tail and is about 1.6449. A 95% two-sided (central) value splits the 5% between two tails, 2.5% each, and is about \u00b11.9600. Use the one that matches your hypothesis or interval.'],
  ['What is the z-score for the 97.5th percentile?', 'The 97.5th percentile has a left-tail probability of 0.975, so z = \u03a6\u207b\u00b9(0.975) = 1.959964.'],
  ['Why can I not enter 0% or 100%?', 'The normal distribution never reaches probability 0 or 1, so the matching z-score would be \u2212\u221e or +\u221e. Enter a value strictly between 0 and 1 (0% and 100%).'],
  ['Can I use this z-value for a confidence interval for a mean?', 'Only when the population standard deviation is known and the sampling assumptions hold. When the standard deviation is estimated from the sample, a t critical value is normally used instead, and the interval also needs the standard error.']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Probability to Z-Score Calculator', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Z-score and critical values from a probability, percentile or confidence level.' }] };
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
let t = fs.readFileSync(path.join(__dirname, 'zinv_mode03_template.html'), 'utf8');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%ZI%%', () => inl('zinv_engine.js'))
  .replace('%%FAQHTML%%', () => FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(__dirname, '..', 'probability-to-z-score.html'), t); console.log('probability-to-z-score.html', t.length, 'bytes');
