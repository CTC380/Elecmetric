/* Adds the seven-mode switcher and the narrow-screen overflow fix to a built Triangle page.
   Usage inside a page builder, just before the page is written:  h = require('./triangle_modes_patch.js')(h, '<slug>'); */
const MODES = [
  ['universal-triangle-solver', '01', 'Triangle Solver'], ['right-triangle-solver', '02', 'Right Triangle'],
  ['triangle-area-perimeter-calculator', '03', 'Area &amp; Perimeter'], ['heights-medians-bisectors-calculator', '04', 'Heights &amp; Medians'],
  ['inradius-circumradius-calculator', '05', 'Incircle &amp; Circumcircle'], ['triangle-classification-calculator', '06', 'Classification'],
  ['geometry-visualizer', '07', 'Visualizer']];
const CSS = '<style>.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 14px}.fmodes .ns-l{font:600 13px var(--body);margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}@media print{.fmodes{display:none}}#tr .tr-grid>*,#tr .tr-two>*,#tr .tr-cols>*,#tr .tr-grp>*{min-width:0}#tr .tw{max-width:100%;overflow-x:auto}#tr .tr-fig svg{max-width:100%}</style>';
module.exports = function (h, slug) {
  h = h.replace(/<nav class="fmodes"[\s\S]*?<\/nav>/, '');
  const chips = MODES.map(([s, n, t]) => s === slug ? '<a class="chip on" href="../' + s + '/" aria-current="page">' + n + ' ' + t + '</a>' : '<a class="chip" href="../' + s + '/">' + n + ' ' + t + '</a>').join('');
  const nav = '<nav class="fmodes noprint" aria-label="Triangle calculator modes"><span class="ns-l">Triangle Calculator</span>' + chips + '</nav>';
  h = h.replace(/(<p class="lede"[^>]*>[\s\S]*?<\/p>)/, (m) => m + nav);
  if (h.indexOf('.fmodes{') < 0) h = h.replace('</head>', CSS + '</head>');
  return h;
};
