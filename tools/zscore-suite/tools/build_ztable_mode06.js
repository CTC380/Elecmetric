/* Builds z-table-calculator.html (Z-Score Calculator, Mode 06) from tools/ztable_mode06_template.html, inlining normal_engine.js, zscore_engine.js and ztable_engine.js.
   FAQ HTML and FAQPage JSON-LD come from one list. Run: node tools/build_ztable_mode06.js */
const fs = require('fs'), path = require('path');
const FAQ = [
  ['What is a z-table?', 'A z-table lists areas under the standard normal curve for z-scores to two decimals. The row gives z to tenths and the column adds the hundredths. This page computes every cell from the normal distribution instead of copying a printed table.'],
  ['Why do different z-tables show different numbers for the same z?', 'Tables use different conventions: some list the left cumulative area P(Z \u2264 z), some the right tail, some the area from zero to z, some the central area and some the two-tailed area. For z = 1.12 the area from zero is 0.36864, so the left cumulative area is 0.5 + 0.36864 = 0.86864.'],
  ['How do I use a negative z-score?', 'Use symmetry: \u03a6(\u2212z) = 1 \u2212 \u03a6(z). The left area for \u22121.12 is 1 \u2212 0.86864 = 0.13136. This page also prints a separate negative-z table, and the area-from-zero, central and two-tailed tables are the same for z and \u2212z.'],
  ['How do I find a z-score from a probability?', 'Use Search by probability: pick the convention that matches your probability, enter it, and the calculator returns the exact z and the nearest table entry. A printed table cannot hit every probability exactly, so the exact value is more precise.'],
  ['When do I reject the null hypothesis?', 'Reject when the p-value is less than or equal to the significance level \u03b1, or equivalently when the z test statistic falls in the rejection region beyond the critical value. For a two-tailed test at \u03b1 = 0.05 the critical values are \u00b11.9600.']
];
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const ld = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@type': 'WebApplication', name: 'Z-Table & Critical Value Calculator', applicationCategory: 'EducationalApplication', operatingSystem: 'Any', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, description: 'Standard normal tables in five conventions, critical values and p-values.' }] };
const inl = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/<\/script/gi, '<\\/script');
let t = fs.readFileSync(path.join(__dirname, 'ztable_mode06_template.html'), 'utf8');
t = t.replace('%%NORM%%', () => inl('normal_engine.js')).replace('%%ZS%%', () => inl('zscore_engine.js')).replace('%%ZT%%', () => inl('ztable_engine.js'))
  .replace('%%FAQHTML%%', () => FAQ.map(([q, a]) => '<details><summary>' + esc(q) + '</summary><p>' + esc(a) + '</p></details>').join('\n')).replace('%%JSONLD%%', () => JSON.stringify(ld).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(__dirname, '..', 'z-table-calculator.html'), t); console.log('z-table-calculator.html', t.length, 'bytes');
