/* Shared mode strip for the Elecmetric Surface Area Calculator (Modes 01 to 08 of the Surface Area CEO decision).
   sm('universal') returns the HTML with that mode marked current. Only built modes are links: a link to a page that does not exist would fail the deploy guard.
   Modes still to build are shown as plain text, so a visitor can see the plan without a dead link. */
const LIST = [['universal', 'surface-area-calculator', '01', 'Universal 3D Surface Area', true], ['tlc', 'total-lateral-curved-surface-area', '02', 'Total, Lateral & Curved Surface Area', true], ['container', 'open-closed-container-surface-area', '03', 'Open & Closed Containers', true], ['hollow', 'hollow-object-surface-area', '04', 'Hollow Objects & Internal Surface', true], ['composite', 'composite-solid-surface-area', '05', 'Composite Solids', true], ['coating', 'surface-coating-material-calculator', '06', 'Coating & Material', true], ['units', 'surface-area-unit-converter', '07', 'Surface Area Unit Converter', true], ['engineering', 'engineering-surface-analysis', '08', 'Engineering Surface Analysis', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Surface Area Calculator modes"><span class="ns-l">Surface Area Calculator</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
