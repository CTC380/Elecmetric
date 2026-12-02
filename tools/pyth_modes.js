/* Shared mode strip for the Elecmetric Right Triangle & Engineering Geometry Calculator (Modes 01 to 08, from the CEO decision note).
   pm('solver') returns the HTML with that mode marked current. Only built modes are links: a link to a page that does not exist would fail the deploy guard.
   Modes still to build are shown as plain text, so a visitor can see the plan without a dead link. When a mode is built, set its last field to true and its folder name. */
const LIST = [
  ['solver', 'pythagorean-theorem-calculator', '01', 'Pythagorean Solver', true],
  ['checker', 'right-triangle-checker', '02', 'Right Triangle Checker', true],
  ['analysis', 'right-triangle-calculator', '03', 'Triangle Analysis', true],
  ['diag2d', 'diagonal-calculator', '04', '2D Diagonal', true],
  ['diag3d', '3d-space-diagonal-calculator', '05', '3D Space Diagonal', true],
  ['squareness', '3-4-5-right-angle-calculator', '06', '3-4-5 Squareness Check', true],
  ['triples', 'pythagorean-triples-calculator', '07', 'Pythagorean Triples', true],
  ['engineering', 'engineering-geometry-measurement-calculator', '08', 'Engineering Applications', true]
];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Right Triangle Calculator modes"><span class="ns-l">Right Triangle Calculator</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
