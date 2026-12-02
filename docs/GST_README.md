# Elecmetric GST Calculator, all eight modes (one package)

Built on the page shell of Elecmetric v1.99.x (header, jump chips, mode strip, Working and History cards, FAQ, Related, feedback, footer). Every page is a built, self-contained HTML file: the engine and rate list are inlined, so a page works on its own.

## Pages (copy the gst/ folder into the project root)
| Mode | Page | What it does |
|---|---|---|
| 01 | gst/gst-calculator-india/ | Universal GST Calculator: add GST at 0, 0.25, 1.5, 3, 5, 18, 40% or a custom rate |
| 02 | gst/gst-inclusive-exclusive-calculator/ | Add GST to an exclusive amount, or remove it from an inclusive one |
| 03 | gst/cgst-sgst-calculator/ | Split GST into CGST + SGST, CGST + UTGST, or IGST (add or remove) |
| 04 | gst/reverse-gst-calculator/ | Five ways to work backwards: price before GST, or the GST rate from two amounts |
| 05 | gst/gst-invoice-calculator/ | Multi-item invoice: per-line quantity, price, discount, rate; rate-wise summary; round-off; CSV |
| 06 | gst/gst-discount-calculator/ | One supply with a discount (deducted before GST or not) and additional charges |
| 07 | gst/hsn-sac-code-finder/ | HSN/SAC rate reference by code or description and date, with notification links |
| 08 | (on Modes 01 to 06) | Calculation report card: print or save as PDF, copy, .txt, .csv |

## The engine and data (copy tools/, data/ and tests/ into the project root)
- tools/gst_engine.js: the shared arithmetic engine. Exact integer (BigInt) arithmetic, no floating point. Functions: calcAdd (01), calcInc (02), calcSplit (03), calcReverse (04), calcInvoice (05), calcCharges (06), and a calc() dispatcher. It knows nothing about rates.
- tools/gst_rates.js: the rate list only (presets, reference date, source). Edit this file when notifications change; the engine is untouched.
- tools/gst_hsn_engine.js, tools/gst_hsn_import.js, tools/gst_hsn_data.js (generated), data/gst_hsn_seed.csv: the Mode 07 finder, its CSV importer and its data.
- tools/gst_report.js, tools/gst_report_install.js: the Mode 08 report card and its installer.
- tools/gst_head_install.js: adds canonical, og:url and JSON-LD (WebApplication) to each page, base https://elecmetric.com/gst/. Idempotent; every page generator now calls it after the report installer. To refresh the built pages without a rebuild: `node tools/gst_head_install.js`. If your deploy step already adds these tags, delete the call from the generators and the block between `<!--hd:start-->` and `<!--hd:end-->` from the pages, or the tags will be duplicated.
- tools/gst_modes.js: the mode strip shown on every page. tools/gst_*_client.js: each page's script. tools/gst_*_page.js: each page's generator.

Rules shared by all modes: GST is rounded once per amount to the nearest paisa, halves up. Removing GST rounds the taxable value and takes GST as the difference, so the parts add back to the amount. Tax heads: CGST = floor(GST / 2) in paise, SGST or UTGST takes the rest (an odd paisa goes to the state or UT head), IGST = GST; invoices form heads per rate group. Amounts up to 13 digits before the decimal point.

## Tests (70,000+ checks)
`node tests/run_gst_tests.js` runs nine test files. Engine tests compare against independent Python vectors (tests/gen_*.py, JSON files alongside); no install needed. The report and page tests need jsdom (`npm install jsdom`) and are skipped with a message without it.

## Rebuilding pages
`node tools/gst_page.js` (and gst_incl_page, gst_split_page, gst_reverse_page, gst_invoice_page, gst_charges_page, gst_hsn_page) rebuild each page. The generators take the shell from calculators/bcd-converter/index.html, so they run inside the Elecmetric project. The built pages in gst/ need nothing else. After editing tools/gst_rates.js, the engine, or data/gst_hsn_seed.csv (then `node tools/gst_hsn_import.js`), rebuild every generator.

## Read before publishing
1. Rates: tools/gst_rates.js was checked against published notification texts on 27 November 2026 (09/2025-CT(Rate) of 17 September 2025, effective 22 September 2025; 15/2025 for services; amendments from 1 November 2026). CORRECTION (30 November 2026): the product note's statement that the 28% schedule was removed effective 1 February 2026 IS supported. Notification 19/2025-Central Tax (Rate) and 19/2025-Integrated Tax (Rate), both dated 31 December 2025, omitted Schedule VII (28%) from 1 February 2026 after moving biris to 18% and pan masala, unmanufactured tobacco and similar items to 40%. The calculator pages do not mention 28%, so no page needs changing, but the earlier note here that the statement was unsupported was wrong. Re-check before relying on any rate.
2. Mode 07 holds 61 checked records (goods only), not the full HSN/SAC lists. Chosen for electrical, lighting, cable, solar, steel, plastics, bitumen and other construction goods. 47 were added on 30 November 2026, each read in the text of notification 9/2025 (Integrated Tax (Rate) or Central Tax (Rate); the rate shown is the total GST) and carrying its schedule and serial number. Not covered: Schedule II serial numbers from 271 onward other than 507 to 510 and 515 (so, for example, heading 7308 structures, 8501 motors, 8507 batteries, 8539 lamps and 9405 luminaires other than the existing record are not in the set), Schedule III, Schedules IV to VI, the exemption notification, and all services beyond the three existing ones. Six older records are still from published reports and marked "confirm in the notification". Load a full dataset through the CSV importer (tools/gst_hsn_import.js).
3. Mode 06 describes Section 15 valuation in general terms, including the change from 1 November 2026 (post-supply discounts via a credit note under Section 34, no prior agreement needed). Mode 06 and 07 wording should be approved by your tax adviser.
4. Rounding choices (per amount, odd paisa to the state head, per-line then add on invoices) are stated on the pages; billing software that rounds differently can differ by a paisa or two.
5. Not done: sitemap.xml, sw.js, search-index.js, All Tools / master register, tests/run_tests.js (add tests/gst_*.js), tools/check_deploy.js, a link from the Finance hub. The pages were tested in jsdom, not in a real browser or printer; open each once.
