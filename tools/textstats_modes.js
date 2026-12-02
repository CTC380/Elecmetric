/* Shared mode strip for the Elecmetric Text Tools (the eight connected tools of the Word Counter CEO decision).
   tm('word-counter') returns the HTML with that tool marked current. Only built tools are links: a link to a page that does not exist would fail the deploy guard.
   Tools still to build are shown as plain text, so a visitor can see the plan without a dead link. */
const LIST = [['word-counter', 'word-counter', '01', 'Word Counter', true], ['character-counter', 'character-counter', '02', 'Character Counter', true], ['keyword-density', 'keyword-density-checker', '03', 'Keyword Density', false], ['reading-time', 'reading-time-calculator', '04', 'Reading & Speaking Time', false], ['text-statistics', 'text-statistics-calculator', '05', 'Text Statistics', false], ['multilingual', 'multilingual-word-counter', '06', 'Multilingual Analyzer', false], ['document', 'document-text-analyzer', '07', 'Document Analyzer', false], ['seo', 'seo-content-analyzer', '08', 'SEO Content Analysis', false]];
const amp = (t) => t.replace(/&/g, '&amp;');
module.exports = function (cur) {
  return '<nav class="fmodes" aria-label="Text Tools"><span class="ns-l">Text Tools</span>' + LIST.map((m) => m[4]
    ? '<a class="chip' + (m[0] === cur ? ' on' : '') + '" href="../' + m[1] + '/"' + (m[0] === cur ? ' aria-current="page"' : '') + '>Tool ' + m[2] + ' \u00b7 ' + amp(m[3]) + '</a>'
    : '<span class="chip soon" aria-disabled="true">Tool ' + m[2] + ' \u00b7 ' + amp(m[3]) + ' (coming)</span>').join('') + '</nav>';
};
module.exports.LIST = LIST;
module.exports.css = '.fmodes{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin:0 0 12px}.fmodes .ns-l{margin:0 4px 0 0}.fmodes .chip.on{background:var(--gold-fill);border-color:var(--gold);font-weight:700}.fmodes .chip.soon{opacity:.6;cursor:default}';
