/* Shared mode strip for the Elecmetric Permutation & Combination Calculator (Modes 01 to 08).
   cm('perm') returns the HTML with that mode marked current. Only built modes are links; modes still to build are plain text, so no dead link can fail the deploy guard.
   When you add a mode, set its last flag to true and put its folder name in the second column. */
const LIST = [['perm', 'permutation-calculator', '01', 'Permutation (nPr)', true], ['comb', 'combination-calculator', '02', 'Combination (nCr)', true], ['rep', 'permutation-combination-with-repetition', '03', 'With Repetition', true], ['fact', 'factorial-calculator', '04', 'Factorial', true], ['circ', 'circular-permutation-calculator', '05', 'Circular', true], ['multi', 'repeated-letter-permutation-calculator', '06', 'Repeated-Letter & Multiset', true], ['binom', 'binomial-coefficient-pascals-triangle', '07', 'Binomial & Pascal’s Triangle', true], ['prob', 'combinatorial-probability-calculator', '08', 'Combinatorial Probability', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Permutation and Combination Calculator modes"><span class="ns-l">Permutation &amp; Combination</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' · ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' · ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
