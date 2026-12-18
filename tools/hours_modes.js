/* Shared mode strip for the Elecmetric Hours Calculator (Modes 01 to 06).
   hm('times') returns the HTML with that mode marked current. Only built modes are links; modes still to build are plain text, so no dead link can fail the deploy guard.
   When you add a mode, set its last flag to true. */
const LIST = [['times', 'hours-calculator', '01', 'Hours Between Times', true], ['dates', 'hours-between-dates-calculator', '02', 'Hours Between Dates', true], ['night', 'overnight-hours-calculator', '03', 'Overnight Hours', true], ['decimal', 'decimal-hours-calculator', '04', 'Decimal Hours', true], ['convert', 'hours-minutes-seconds-converter', '05', 'Hours, Minutes & Seconds Converter', true], ['multi', 'multiple-duration-calculator', '06', 'Multiple Duration', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Hours Calculator modes"><span class="ns-l">Hours Calculator</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' · ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' · ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
