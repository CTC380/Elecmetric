/* Shared mode strip for the Elecmetric Loan Amortization Calculator (Modes 01 to 06).
   amm('universal') returns the HTML with that mode marked current. Only built modes are links: a link to a page that does not exist would fail the deploy guard.
   Modes still to build are shown as plain text. When a mode is built, set its last flag to true and give it its folder name. */
const LIST = [['universal', 'amortization-calculator', '01', 'Universal Loan Amortization', true], ['monthly', 'monthly-amortization-schedule', '02', 'Monthly Schedule', true], ['annual', 'annual-amortization-schedule', '03', 'Annual Summary', true], ['extra', 'extra-payment-calculator', '04', 'Extra Payment Optimizer', true], ['compare', 'loan-scenario-comparison', '05', 'Scenario Comparison', true], ['report', 'amortization-report', '06', 'Reports & Export', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Loan Amortization modes"><span class="ns-l">Loan Amortization</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' · ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' · ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
