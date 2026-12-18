/* One-off, safe to repeat: points the finished Mode 01, 02 and 03 pages at the new Mode 04 page.
   Turns the "Mode 04 (coming)" chip into a link and updates the FAQ lines that said number theory was still to come. Run: node tools/bignum_mode04_link.js
   (tools/bignum_modes.js carries the same change for the next rebuild.) */
const fs = require('fs'), path = require('path');
for (const d of ['big-number-calculator', 'big-decimal-calculator', 'big-power-factorial-calculator']) {
  const f = path.join(__dirname, '..', 'calculators', d, 'index.html'); if (!fs.existsSync(f)) continue; let h = fs.readFileSync(f, 'utf8'), n = 0;
  const R = (a, b) => { if (h.indexOf(a) >= 0) { h = h.split(a).join(b); n++; } };
  R('<span class="chip soon" aria-disabled="true">Mode 04 \u00b7 Number Theory (coming)</span>', '<a class="chip" href="../big-number-theory-calculator/">Mode 04 \u00b7 Number Theory</a>');
  R('Number theory and numerical analysis are later modes.', 'GCD, LCM, modulo, primes and factorisation are in Mode 04, the Big Number Theory Calculator. Numerical analysis is a later mode.');
  fs.writeFileSync(f, h); console.log(d + ': ' + n + ' replacements');
}
