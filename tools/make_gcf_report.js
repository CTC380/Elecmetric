/* One-off generator: derives tools/gcf_report.js and tools/gcf_report_install.js from the Fraction report module (same card, CSS and print path). */
const fs = require('fs');
let js = fs.readFileSync('fraction_report.js', 'utf8');
const must = (a, b) => { if (js.indexOf(a) < 0) throw new Error('missing: ' + a.slice(0, 60)); js = js.split(a).join(b); };
must('Elecmetric Fraction Calculator, Phase 3: professional calculation report.\n   Shared by Modes 01 to 06.', 'Elecmetric GCF Calculator: professional calculation report.\n   Shared by the five GCF modes.');
must("'Fraction Calculator'", "'GCF Calculator'");
must("'FR-'", "'GC-'");
must('elecmetric.fraction.report.meta', 'elecmetric.gcf.report.meta');
must('Elecmetric Fraction Calculator \\u00b7 ', 'Elecmetric GCF Calculator \\u00b7 ');
must('window.__fractionReport', 'window.__gcfReport');
must('All fraction arithmetic is exact: numerators and denominators are whole numbers of any length and no floating point is used, so a result is exact unless it is marked rounded or approximate. A decimal that is rounded for display is flagged and the exact value is listed. This sheet records a number; it does not establish engineering accuracy. A real dimension, ratio or rating also needs its units, tolerances and measurement precision, and a result used in design or documentation should be checked by a competent person.',
  'The GCF is the largest whole number that divides every input, found exactly with whole-number arithmetic of any length (modulo-based Euclidean algorithm; prime factorisation is shown for explanation). Signs are ignored, GCF(0, n) = |n| and GCF(0, 0) is undefined. Reducing an integer ratio to lowest terms is a mathematical simplification only: it does not replace the actual rated voltage, current, polarity, burden, accuracy class or performance of equipment, and a result used in design or documentation should be checked by a competent person.');
must('Exact fraction arithmetic (whole numbers of any length, no floating point).', 'Exact whole-number arithmetic (Euclidean algorithm, any length).');
// tables and working steps: GCF pages keep them in the Working and Checks cards, not in the result area
must("    var st = $(pre + '-steps'); if (st) Array.prototype.forEach.call(st.querySelectorAll('li'), function (li) { steps.push(txt(li)); });",
`    var st = $(pre + '-steps');
    if (st) {
      Array.prototype.forEach.call(st.querySelectorAll('table'), function (t) {
        var w = t.closest('.tw') || t, h = w.previousElementSibling, title = h && (/^H[2-4]$/.test(h.tagName) || (h.tagName === 'P' && /\\beh\\b/.test(h.className))) ? txt(h) : '';
        tables.push({ title: title || 'Working table', head: Array.prototype.map.call(t.querySelectorAll('thead th'), txt), rows: Array.prototype.map.call(t.querySelectorAll('tbody tr'), function (tr) { return Array.prototype.map.call(tr.children, txt); }) });
      });
      Array.prototype.forEach.call(st.querySelectorAll('li'), function (li) { steps.push(txt(li)); });
      Array.prototype.forEach.call(st.querySelectorAll('p.note'), function (p) { steps.push(txt(p)); });
    }
    var vr = $(pre + '-verify'); if (vr) Array.prototype.forEach.call(vr.querySelectorAll('li'), function (li) { steps.push('Check: ' + txt(li)); });`);
must("result: res ? txt(res) : ''", "result: res ? txt(res.querySelector('.rbig') || res) : ''");
fs.writeFileSync('gcf_report.js', js);
let ins = fs.readFileSync('fraction_report_install.js', 'utf8');
ins = ins.split('fraction_report.js').join('gcf_report.js').split('Fraction Calculator page').join('GCF Calculator page').split('every fraction page builder').join('every GCF page builder');
fs.writeFileSync('gcf_report_install.js', ins);
console.log('ok');
