/* Builds z-score-to-probability.html (Z-Score Calculator, Mode 02) from tools/zprob_mode02_template.html, inlining tools/normal_engine.js, tools/zscore_engine.js and tools/zprob_engine.js.
   FAQ HTML and FAQPage JSON-LD come from one list. Run: node tools/build_zprob_mode02.js */
const fs = require('fs'), path = require('path');
const FAQ = [
  ['How do I convert a z-score to a probability?', 'Evaluate the standard normal cumulative distribution function \u03a6 at z. The left-tail probability is \u03a6(z), the right-tail probability is 1 \u2212 \u03a6(z), the central probability is 2\u03a6(|z|) \u2212 1 and the two-tailed probability is 2[1 \u2212 \u03a6(|z|)].'],
  ['What is the difference between one-tailed and two-tailed probability?', 'A one-tailed probability counts one side beyond z. A two-tailed probability counts both sides beyond \u00b1|z|, so it is twice the one-tailed value. For example, z = 1.96 gives about 0.025 in one tail and about 0.05 in both tails.'],
  ['Why does this differ from my z-table?', 'Tables come in different conventions. Some list the left-tail area, some the area from zero to z, and some the right tail. If your table lists the area from zero, add 0.5 for a positive z (subtract it for a negative z) to get the left-tail probability. This page shows both numbers.'],
  ['Are these probabilities valid for my data?', 'They are exact for the standard normal distribution. They describe your data only if the data are approximately normal; a z-score alone does not show that.'],
  ['How small a probability can it show?', 'Tail areas are computed directly, not as 1 minus a number close to 1, so very small probabilities keep their accuracy. When a tail is smaller than a double-precision number can hold, it is shown as a power of ten.']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Z-Score to Probability Calculator', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Left-tail, right-tail, central and two-tailed probabilities from a z-score.' }] };
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
let t = fs.readFileSync(path.join(__dirname, 'zprob_mode02_template.html'), 'utf8');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%ZP%%', () => inl('zprob_engine.js'))
  .replace('%%FAQHTML%%', () => FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(__dirname, '..', 'z-score-to-probability.html'), t); console.log('z-score-to-probability.html', t.length, 'bytes');
