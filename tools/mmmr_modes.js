/* Shared mode strip for the Elecmetric Mean, Median, Mode & Range Calculator (Modes 01 to 05).
   mm('mean') returns the HTML with that mode marked current. Only built modes are links (a link to a page that does not exist fails the deploy guard);
   modes still to build are plain text. When a mode is built, set its fifth field to true and give it its folder. */
const LIST = [['mean', 'mean-calculator', '01', 'Mean Calculator', true], ['median', 'median-calculator', '02', 'Median Calculator', true], ['mode', 'mode-calculator', '03', 'Mode Calculator', true], ['range', 'range-calculator', '04', 'Range Calculator', true], ['all', 'mean-median-mode-range-calculator', '05', 'Four-Measure Analysis', true]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Mean, Median, Mode and Range Calculator modes"><span class="ns-l">Mean, Median, Mode &amp; Range</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Mode ' + m[2] + ' \u00b7 ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}#nu ol.sorted{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:8px 0;padding:0}#nu .sv{border:1px solid var(--line);border-radius:8px;padding:4px 8px;font:500 14px var(--mono);background:var(--card)}#nu .sv .sp{font:400 11px var(--body);color:var(--muted);margin-right:6px}#nu .sv.gap{border:0;background:none}#nu .sv.mid{background:var(--gold-fill);border-color:var(--gold);font-weight:700}';
module.exports.LIST = LIST;
