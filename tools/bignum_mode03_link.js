/* One-off, safe to repeat: points the finished Mode 01 and Mode 02 pages at the new Mode 03 page.
   Turns the "Mode 03 (coming)" chip into a link and updates the FAQ lines that said powers, roots and factorials were still to come. Run: node tools/bignum_mode03_link.js
   (tools/bignum_modes.js carries the same change for the next rebuild.) */
const fs = require('fs'), path = require('path');
let total = 0;
for (const d of ['big-number-calculator', 'big-decimal-calculator']) {
  const f = path.join(__dirname, '..', 'calculators', d, 'index.html'); let h = fs.readFileSync(f, 'utf8'), n = 0;
  const R = (a, b) => { if (h.indexOf(a) >= 0) { h = h.split(a).join(b); n++; } };
  R('<span class="chip soon" aria-disabled="true">Mode 03 \u00b7 Power, Root &amp; Factorial (coming)</span>', '<a class="chip" href="../big-power-factorial-calculator/">Mode 03 \u00b7 Power, Root &amp; Factorial</a>');
  R('Powers, roots and factorials, number theory and numerical analysis are later modes.', 'Powers, roots and factorials are in Mode 03, the Power, Root &amp; Factorial Calculator. Number theory and numerical analysis are later modes.');
  R('Power, root and factorial, number theory and numerical analysis are later modes.', 'Power, root and factorial are in Mode 03, the Power, Root &amp; Factorial Calculator. Number theory and numerical analysis are later modes.');
  fs.writeFileSync(f, h); total += n; console.log(d + ': ' + n + ' replacements');
}
