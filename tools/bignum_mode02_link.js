/* One-off, safe to repeat: points the finished Mode 01 page calculators/big-number-calculator/index.html at the new Mode 02 page.
   Turns the "Mode 02 (coming)" chip into a link and updates the three places that said the decimal mode was still to come. Run: node tools/bignum_mode02_link.js
   (tools/bignum_modes.js, tools/bignum_engine.js and tools/bignum_page.js carry the same changes for the next rebuild.) */
const fs = require('fs'), path = require('path'), f = path.join(__dirname, '..', 'calculators/big-number-calculator/index.html');
let h = fs.readFileSync(f, 'utf8'), n = 0;
const R = (a, b) => { if (h.indexOf(a) >= 0) { h = h.split(a).join(b); n++; } };
R('<span class="chip soon" aria-disabled="true">Mode 02 \u00b7 Big Decimal (coming)</span>', '<a class="chip" href="../big-decimal-calculator/">Mode 02 \u00b7 Big Decimal</a>');
R('A decimal expansion to a chosen number of places is planned for the Big Decimal mode (Mode 02).', 'For a decimal expansion to a chosen number of places, with exact or rounded marked, use the <a href="../big-decimal-calculator/">Big Decimal Calculator (Mode 02)</a>.');
R('Not yet. This mode gives the quotient, the remainder and the exact fraction. Decimal division with a chosen precision is planned for the Big Decimal mode (Mode 02).', 'Yes, in Mode 02, the Big Decimal Calculator. This mode gives the quotient, the remainder and the exact fraction. Mode 02 divides to a number of decimal places you choose and marks the result exact or rounded.');
R('pointer to the decimal mode (Mode 02), which is not built yet.', 'pointer to the Big Decimal Calculator (Mode 02).');
R('Decimal numbers are for the Big Decimal mode (Mode 02, coming).', 'Decimal numbers are for the Big Decimal Calculator (Mode 02).');
R('a decimal expansion is for the Big Decimal mode (Mode 02)', 'a decimal expansion is in the Big Decimal Calculator (Mode 02)');
fs.writeFileSync(f, h); console.log('Mode 01 page patched: ' + n + ' replacements');
