/* Shared mode strip for the Elecmetric Time Card Calculator (Modes 01 to 06 of the Time Card CEO decision).
   tm('weekly') returns the HTML with that mode marked current. Only built modes are links; a link to a page that does not exist would fail the deploy guard.
   Modes still to build are shown as plain text, so a visitor sees the plan without a dead link. */
const LIST = [['weekly', 'time-card-calculator', '01', 'Weekly Time Card', true], ['biweekly', 'biweekly-timesheet-calculator', '02', 'Biweekly & Custom Period', true], ['breaks', 'time-card-calculator-with-breaks', '03', 'Break & Shift', true], ['overtime', 'overtime-calculator', '04', 'Overtime', true], ['pay', 'pay-calculator-by-hours', '05', 'Salary & Pay', true], ['report', 'timesheet-report-export', '06', 'Report & Export', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Time Card Calculator modes"><span class="ns-l">Time Card Calculator</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
