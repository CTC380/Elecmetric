/* Shared mode strip for the Elecmetric Scientific Notation Calculator (Modes 01 to 05).
   sm('converter') returns the HTML with that mode marked current. Only built modes are links (a link to a page that does not exist fails the deploy guard);
   modes still to build are plain text. When a mode is built, set its fifth field to true and give it its folder. */
const LIST = [['converter', 'scientific-notation-calculator', '01', 'Scientific Notation Converter', true], ['arithmetic', 'scientific-notation-arithmetic', '02', 'Scientific Arithmetic', true], ['engineering', 'engineering-notation-converter', '03', 'Engineering Notation', true], ['sigfigs', 'significant-figures-calculator', '04', 'Significant Figures', true], ['analysis', 'engineering-numerical-analysis', '05', 'Engineering Numerical Analysis', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Scientific Notation Calculator modes"><span class="ns-l">Scientific Notation Calculator</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
module.exports.LIST = LIST;
