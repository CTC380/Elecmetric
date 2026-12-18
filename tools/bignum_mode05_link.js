/* One-off, safe to repeat: points the finished Mode 01 to 04 pages at the new Mode 05 page (the last mode).
   Turns the "Mode 05 (coming)" chip into a link and updates the FAQ lines that said numerical analysis was still to come. Run: node tools/bignum_mode05_link.js
   (tools/bignum_modes.js carries the same change for the next rebuild.) */
const fs = require('fs'), path = require('path');
for (const d of ['big-number-calculator', 'big-decimal-calculator', 'big-power-factorial-calculator', 'big-number-theory-calculator']) {
  const f = path.join(__dirname, '..', 'calculators', d, 'index.html'); if (!fs.existsSync(f)) continue; let h = fs.readFileSync(f, 'utf8'), n = 0;
  const R = (a, b) => { if (h.indexOf(a) >= 0) { h = h.split(a).join(b); n++; } };
  R('<span class="chip soon" aria-disabled="true">Mode 05 \u00b7 Numerical Analysis (coming)</span>', '<a class="chip" href="../big-number-analysis-calculator/">Mode 05 \u00b7 Numerical Analysis</a>');
  R('Numerical analysis is a later mode.', 'Notation, SI prefixes, digit statistics and binary or floating-point representation are in Mode 05, the Big Number Analysis Calculator.');
  fs.writeFileSync(f, h); console.log(d + ': ' + n + ' replacements');
}
