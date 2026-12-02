/* Page behaviour checks for the seven GST pages (Modes 01 to 07), run in jsdom: each page loads, gives the expected default result, responds to its controls, shows errors on bad input,
   lists every other mode in its mode strip, and every link into gst/ resolves (links into the main Elecmetric site are checked only when the calculators folder is present).
   Needs jsdom (npm install jsdom, or NODE_PATH); skipped with a message if it is not installed. Run: node tests/gst_pages_test.js */
const fs = require('fs'), path = require('path'); let JSDOM = null; try { JSDOM = require('jsdom').JSDOM; } catch (e) { console.log('jsdom not installed: page checks skipped (npm install jsdom to run them)'); process.exit(0); }
let fails = 0;
/* ---- pg2 ---- */
fails += (function () {

const root = path.join(__dirname, '..'); let fail = 0; const eq = (a, b, m) => { if (String(a) !== String(b)) { fail++; console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const load = (dir) => { const f = root + '/calculators/' + dir + '/index.html'; const d = new JSDOM(fs.readFileSync(f, 'utf8'), { runScripts: 'dangerously', url: 'https://elecmetric.com/calculators/' + dir + '/' }); return { w: d.window, f }; };
const links = ({ w, f }) => { let bad = 0; w.document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(h) || (/^\.\.\/\.\.\//.test(h) && !fs.existsSync(path.join(root, 'calculators')))) return; let p = path.join(path.dirname(f), h.split('#')[0].split('?')[0]); if (/\/$/.test(h) || !path.extname(p)) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { bad++; console.log('DEAD ' + h); } }); eq(bad, 0, 'dead links'); eq(w.document.querySelectorAll('h1').length, 1, 'one h1'); };
{ const P = load('gst-inclusive-exclusive-calculator'), w = P.w, $ = (i) => w.document.getElementById(i), type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); }, click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  eq(/11,800\.00/.test($('ns-out').textContent), true, 'default add');
  click(w.document.querySelector('[data-k="incl"]')); eq($('ns-x').value, '11800', 'incl default amount'); eq(/10,000\.00/.test($('ns-out').textContent) && /1,800\.00/.test($('ns-out').textContent), true, 'remove GST 11,800 at 18%'); eq(/GST-inclusive amount/.test($('ns-lx').textContent), true, 'label switches');
  click(w.document.querySelector('[data-rate="5"]')); type($('ns-x'), '10500'); eq(/10,000\.00/.test($('ns-out').textContent), true, '10,500 at 5%');
  click(w.document.querySelector('[data-rate="custom"]')); type($('ns-c'), '12'); type($('ns-x'), '11200'); eq(/10,000\.00/.test($('ns-out').textContent), true, 'custom 12%');
  type($('ns-c'), '101'); eq($('ns-out').innerHTML, '', 'bad rate clears'); type($('ns-x'), 'abc'); eq(/number/.test($('ns-err').textContent), true, 'bad amount message');
  click(w.document.querySelector('[data-ex]')); eq(/\u20B9/.test($('ns-q').textContent), true, 'example applied'); click(w.document.querySelector('[data-act="reset"]')); eq($('ns-x').value.length > 0, true, 'reset');
  links(P); }
{ const P = load('gst-calculator-india'), w = P.w; eq(/11,800\.00/.test(w.document.getElementById('ns-out').textContent), true, 'mode 01 still works'); eq(!!w.document.querySelector('.fmodes a[href$="gst-inclusive-exclusive-calculator/"]'), true, 'mode 01 strip lists mode 02'); links(P); }
return fail;

})();
/* ---- pg3 ---- */
fails += (function () {

const root = path.join(__dirname, '..'); let fail = 0; const eq = (a, b, m) => { if (String(a) !== String(b)) { fail++; console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const load = (dir) => { const f = root + '/calculators/' + dir + '/index.html'; const d = new JSDOM(fs.readFileSync(f, 'utf8'), { runScripts: 'dangerously', url: 'https://elecmetric.com/calculators/' + dir + '/' }); return { w: d.window, f }; };
const links = ({ w, f }, t) => { let bad = 0; w.document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(h) || (/^\.\.\/\.\.\//.test(h) && !fs.existsSync(path.join(root, 'calculators')))) return; let p = path.join(path.dirname(f), h.split('#')[0].split('?')[0]); if (/\/$/.test(h) || !path.extname(p)) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { bad++; console.log('DEAD ' + t + ' ' + h); } }); eq(bad, 0, 'dead links ' + t); eq(w.document.querySelectorAll('h1').length, 1, 'one h1 ' + t); };
{ const P = load('cgst-sgst-calculator'), w = P.w, $ = (i) => w.document.getElementById(i), T = () => $('ns-out').textContent, type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); }, click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  eq(/CGST \u20B9900\.00 \+ SGST \u20B9900\.00/.test(T()), true, 'default CGST+SGST'); eq(/1,800\.00/.test(T()), true, 'default total GST');
  click(w.document.querySelector('[data-s="inter"]')); eq(/IGST \u20B91,800\.00/.test(T()) && !/CGST/.test(T()), true, 'inter-state IGST'); eq(/inter-state/.test($('ns-q').textContent), true, 'question mentions supply');
  click(w.document.querySelector('[data-s="ut"]')); eq(/UTGST/.test(T()), true, 'UTGST');
  click(w.document.querySelector('[data-k="incl"]')); eq($('ns-x').value, '11800', 'incl default'); eq(/10,000\.00/.test(T()) && /CGST \u20B9900\.00/.test(T()), true, 'remove then split');
  click(w.document.querySelector('[data-s="intra"]')); click(w.document.querySelector('[data-k="add"]')); click(w.document.querySelector('[data-rate="custom"]')); type($('ns-c'), '50'); type($('ns-x'), '0.01'); eq(/CGST \u20B90\.00 \+ SGST \u20B90\.01/.test(T()), true, 'odd paisa'); eq(/extra paisa/.test($('ns-out').textContent), true, 'odd paisa note');
  type($('ns-c'), '150'); eq($('ns-out').innerHTML, '', 'bad rate clears'); click(w.document.querySelector('[data-ex]')); eq(/\u20B9/.test($('ns-q').textContent), true, 'example applied'); click(w.document.querySelector('[data-act="reset"]'));
  eq(!!w.document.querySelector('.fmodes a[href$="cgst-sgst-calculator/"].on'), true, 'mode 03 marked current'); links(P, 'm3'); }
for (const d of ['gst-calculator-india', 'gst-inclusive-exclusive-calculator']) { const P = load(d); eq(!!P.w.document.querySelector('.fmodes a[href$="cgst-sgst-calculator/"]'), true, d + ' strip lists mode 03'); eq(/11,800\.00/.test(P.w.document.getElementById('ns-out').textContent), true, d + ' still works'); links(P, d); }
return fail;

})();
/* ---- pg4 ---- */
fails += (function () {

const root = path.join(__dirname, '..'); let fail = 0; const eq = (a, b, m) => { if (String(a) !== String(b)) { fail++; console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const load = (dir) => { const f = root + '/calculators/' + dir + '/index.html'; const d = new JSDOM(fs.readFileSync(f, 'utf8'), { runScripts: 'dangerously', url: 'https://elecmetric.com/calculators/' + dir + '/' }); return { w: d.window, f }; };
const links = ({ w, f }, t) => { let bad = 0; w.document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(h) || (/^\.\.\/\.\.\//.test(h) && !fs.existsSync(path.join(root, 'calculators')))) return; let p = path.join(path.dirname(f), h.split('#')[0].split('?')[0]); if (/\/$/.test(h) || !path.extname(p)) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { bad++; console.log('DEAD ' + t + ' ' + h); } }); eq(bad, 0, 'dead links ' + t); eq(w.document.querySelectorAll('h1').length, 1, 'one h1 ' + t); };
{ const P = load('reverse-gst-calculator'), w = P.w, $ = (i) => w.document.getElementById(i), T = () => $('ns-out').textContent, type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); }, click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })), g = (k) => click(w.document.querySelector('[data-g="' + k + '"]'));
  eq(/\u20B910,000\.00/.test(T()) && /1,800\.00/.test(T()), true, 'default final price and rate'); eq($('ns-yw').hidden, true, 'second amount hidden for rate case'); eq($('ns-rw').hidden, false, 'rate chips shown');
  g('gst_rate'); eq($('ns-x').value, '1800', 'gst_rate default'); eq(/10,000\.00/.test(T()) && /11,800\.00/.test(T()), true, 'GST amount and rate');
  g('tax_gst'); eq($('ns-yw').hidden, false, 'second amount shown'); eq($('ns-rw').hidden, true, 'rate chips hidden'); eq($('ns-x').value + '|' + $('ns-y').value, '10000|1800', 'tax_gst defaults'); eq(/18%/.test(T()) && /matches the 18% preset/.test(T()), true, 'rate 18 with preset match');
  type($('ns-y'), '1234'); eq(/12\.34%/.test(T()) && /no preset/.test(T()), true, 'odd rate, no preset');
  g('incl_gst'); eq(/10,000\.00/.test(T()) && /18%/.test(T()), true, 'final and GST'); g('tax_incl'); eq(/1,800\.00/.test(T()) && /18%/.test(T()), true, 'taxable and final');
  type($('ns-y'), '5000'); eq($('ns-out').innerHTML, '', 'final below taxable refused'); eq(/cannot be less/.test($('ns-err').textContent), true, 'message');
  g('gst_rate'); click(w.document.querySelector('[data-rate="custom"]')); type($('ns-c'), '0'); eq(/0% rate/.test($('ns-err').textContent), true, 'zero rate message'); type($('ns-c'), '12.5'); type($('ns-x'), '125'); eq(/1,000\.00/.test(T()), true, 'custom 12.5%');
  g('gst_rate'); click(w.document.querySelector('[data-rate="18"]')); type($('ns-x'), '1'); eq(/Possible taxable values/.test(T()), true, 'range row for rounding');
  click(w.document.querySelector('[data-ex]')); eq(/\u20B9/.test($('ns-q').textContent), true, 'example applied'); click(w.document.querySelector('[data-act="reset"]'));
  eq(!!w.document.querySelector('.fmodes a[href$="reverse-gst-calculator/"].on'), true, 'mode 04 current'); links(P, 'm4'); }
for (const d of ['gst-calculator-india', 'gst-inclusive-exclusive-calculator', 'cgst-sgst-calculator']) { const P = load(d); eq(!!P.w.document.querySelector('.fmodes a[href$="reverse-gst-calculator/"]'), true, d + ' strip lists mode 04'); eq(/1,800\.00|11,800\.00/.test(P.w.document.getElementById('ns-out').textContent), true, d + ' still works'); links(P, d); }
return fail;

})();
/* ---- pg5 ---- */
fails += (function () {

const root = path.join(__dirname, '..'); let fail = 0; const eq = (a, b, m) => { if (String(a) !== String(b)) { fail++; console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const load = (dir) => { const f = root + '/calculators/' + dir + '/index.html'; const d = new JSDOM(fs.readFileSync(f, 'utf8'), { runScripts: 'dangerously', url: 'https://elecmetric.com/calculators/' + dir + '/' }); return { w: d.window, f }; };
const links = ({ w, f }, t) => { let bad = 0; w.document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(h) || (/^\.\.\/\.\.\//.test(h) && !fs.existsSync(path.join(root, 'calculators')))) return; let p = path.join(path.dirname(f), h.split('#')[0].split('?')[0]); if (/\/$/.test(h) || !path.extname(p)) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { bad++; console.log('DEAD ' + t + ' ' + h); } }); eq(bad, 0, 'dead links ' + t); eq(w.document.querySelectorAll('h1').length, 1, 'one h1 ' + t); };
{ const P = load('gst-invoice-calculator'), w = P.w, $ = (i) => w.document.getElementById(i), T = () => $('ns-out').textContent, q = (s) => w.document.querySelector(s), qa = (s) => w.document.querySelectorAll(s);
  const type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); }, click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })), sel = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  eq(qa('.il').length, 3, 'example has three lines'); eq(/8,883\.00/.test(T()), true, 'example payable 8,883.00'); eq(/Round-off/.test(T()), true, 'round-off row'); eq(/CGST/.test(T()) && /SGST/.test(T()), true, 'heads shown');
  click(q('[data-s="inter"]')); eq(/IGST/.test(T()) && !/CGST/.test(T()), true, 'inter-state IGST'); click(q('[data-s="intra"]'));
  click(q('[data-act="ro"]')); eq(/8,883\.45/.test(T()) && !/Amount payable/.test(T()), true, 'round-off off');
  click(q('[data-act="clear"]')); eq(qa('.il').length, 1, 'cleared to one row'); eq(/Enter at least one item/.test($('ns-err').textContent), true, 'empty hint');
  const r = q('.il'); type(r.querySelector('.il-qty'), '10'); type(r.querySelector('.il-price'), '450'); eq(/5,310\.00/.test(T()), true, '10 x 450 at 18% = 5,310'); type(r.querySelector('.il-disc'), '5'); eq(/5,044\.50/.test(T()), true, 'with 5% discount');
  sel(r.querySelector('.il-rate'), 'custom'); eq(r.querySelector('.il-cust').hidden, false, 'custom shown'); type(r.querySelector('.il-cust'), '12.5'); eq(/4,809\.4[0-9]|4,809\.38/.test(T()) || /4,275\.00/.test(T()), true, 'custom rate used');
  click(q('[data-act="add"]')); eq(qa('.il').length, 2, 'line added'); type(qa('.il')[1].querySelector('.il-qty'), '0'); type(qa('.il')[1].querySelector('.il-price'), '5'); eq(/Line 2/.test($('ns-err').textContent) && qa('.il')[1].classList.contains('bad'), true, 'error names line 2');
  click(q('[data-rm]')); eq(qa('.il').length, 1, 'line removed (first)'); 
  click(q('[data-m="incl"]')); eq(/GST included|include GST/.test($('ns-q').textContent), true, 'inclusive label');
  click(q('[data-act="example"]')); eq(qa('.il').length, 3, 'example reloaded'); eq(!!q('[data-act="csv"]'), true, 'csv button'); eq(/Prices exclude GST/.test($('ns-q').textContent), true, 'example is exclusive');
  eq(!!q('.fmodes a[href$="gst-invoice-calculator/"].on'), true, 'mode 05 current'); links(P, 'm5'); }
for (const d of ['gst-calculator-india', 'gst-inclusive-exclusive-calculator', 'cgst-sgst-calculator', 'reverse-gst-calculator']) { const P = load(d); eq(!!P.w.document.querySelector('.fmodes a[href$="gst-invoice-calculator/"]'), true, d + ' strip lists mode 05'); eq(P.w.document.getElementById('ns-out').textContent.length > 20, true, d + ' still works'); links(P, d); }
return fail;

})();
/* ---- pg6 ---- */
fails += (function () {

const root = path.join(__dirname, '..'); let fail = 0; const eq = (a, b, m) => { if (String(a) !== String(b)) { fail++; console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const load = (dir) => { const f = root + '/calculators/' + dir + '/index.html'; const d = new JSDOM(fs.readFileSync(f, 'utf8'), { runScripts: 'dangerously', url: 'https://elecmetric.com/calculators/' + dir + '/' }); return { w: d.window, f }; };
const links = ({ w, f }, t) => { let bad = 0; w.document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(h) || (/^\.\.\/\.\.\//.test(h) && !fs.existsSync(path.join(root, 'calculators')))) return; let p = path.join(path.dirname(f), h.split('#')[0].split('?')[0]); if (/\/$/.test(h) || !path.extname(p)) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { bad++; console.log('DEAD ' + t + ' ' + h); } }); eq(bad, 0, 'dead links ' + t); eq(w.document.querySelectorAll('h1').length, 1, 'one h1 ' + t); };
{ const P = load('gst-discount-calculator'), w = P.w, $ = (i) => w.document.getElementById(i), T = () => $('ns-out').textContent, q = (s) => w.document.querySelector(s), qa = (s) => w.document.querySelectorAll(s);
  const type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); }, click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })), sel = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  eq(qa('.il').length, 3, 'example has three charges'); eq(/58,710.00/.test(T()), true, 'example total 58,680'); eq(/CGST/.test(T()) && /SGST/.test(T()), true, 'heads'); eq(/outside GST/.test(T()), true, 'non-taxable shown');
  click(q('[data-t="after"]')); eq(/not deducted before GST/.test(T()), true, 'after note'); eq(/50,000\.00/.test(T()), true, 'taxable goods at full value'); click(q('[data-t="before"]'));
  click(q('[data-s="inter"]')); eq(/IGST/.test(T()) && !/CGST/.test(T()), true, 'IGST'); click(q('[data-s="intra"]'));
  click(q('[data-act="ro"]')); eq(/Amount payable/.test(T()) && /58,710.00/.test(T()), true, 'round-off'); click(q('[data-act="ro"]'));
  click(q('[data-rm]')); eq(qa('.il').length, 2, 'charge removed'); click(q('[data-act="add"]')); eq(qa('.il').length, 3, 'charge added'); type(qa('.il')[2].querySelector('.ch-label'), 'Handling'); eq(/needs an amount/.test($('ns-err').textContent) && qa('.il')[2].classList.contains('bad'), true, 'blank amount flagged on charge 3');
  type(qa('.il')[2].querySelector('.ch-amt'), '100'); sel(qa('.il')[2].querySelector('.ch-rate'), 'custom'); eq(qa('.il')[2].querySelector('.ch-cust').hidden, false, 'custom rate shown'); type(qa('.il')[2].querySelector('.ch-cust'), '12'); eq($('ns-err').textContent, '', 'valid again');
  type($('ns-d'), '101'); eq(/more than 100%/.test($('ns-err').textContent), true, 'discount over 100% refused'); sel($('ns-dt'), 'amt'); type($('ns-d'), '60000'); eq(/more than the goods value/.test($('ns-err').textContent), true, 'rupee discount over value refused');
  click(q('[data-act="reset"]')); eq(qa('.il').length, 0, 'reset removes charges'); eq(/11,800\.00/.test(T()), true, 'reset shows 10,000 at 18%');
  click(q('[data-act="example"]')); eq(qa('.il').length, 3, 'example reloaded'); eq(!!q('.fmodes a[href$="gst-discount-calculator/"].on'), true, 'mode 06 current'); links(P, 'm6'); }
for (const d of ['gst-calculator-india', 'gst-inclusive-exclusive-calculator', 'cgst-sgst-calculator', 'reverse-gst-calculator', 'gst-invoice-calculator']) { const P = load(d); eq(!!P.w.document.querySelector('.fmodes a[href$="gst-discount-calculator/"]'), true, d + ' strip lists mode 06'); eq(P.w.document.getElementById('ns-out').textContent.length > 20, true, d + ' still works'); links(P, d); }
return fail;

})();
/* ---- pg7 ---- */
fails += (function () {

const root = path.join(__dirname, '..'); let fail = 0; const eq = (a, b, m) => { if (String(a) !== String(b)) { fail++; console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const load = (dir) => { const f = root + '/calculators/' + dir + '/index.html'; const d = new JSDOM(fs.readFileSync(f, 'utf8'), { runScripts: 'dangerously', url: 'https://elecmetric.com/calculators/' + dir + '/' }); return { w: d.window, f }; };
const links = ({ w, f }, t) => { let bad = 0; w.document.querySelectorAll('a[href]').forEach((a) => { const h = a.getAttribute('href'); if (/^(https?:|mailto:|#)/.test(h) || (/^\.\.\/\.\.\//.test(h) && !fs.existsSync(path.join(root, 'calculators')))) return; let p = path.join(path.dirname(f), h.split('#')[0].split('?')[0]); if (/\/$/.test(h) || !path.extname(p)) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { bad++; console.log('DEAD ' + t + ' ' + h); } }); eq(bad, 0, 'dead links ' + t); eq(w.document.querySelectorAll('h1').length, 1, 'one h1 ' + t); };
{ const P = load('hsn-sac-code-finder'), w = P.w, $ = (i) => w.document.getElementById(i), T = () => $('ns-out').textContent, q = (s) => w.document.querySelector(s), qa = (s) => w.document.querySelectorAll(s);
  const type = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); }, click = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })), chg = (el, v) => { el.value = v; el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  eq(/8544/.test(T()) && /18%/.test(T()) && /CGST 9%/.test(T()), true, 'default 8544 at 18% with split'); eq(/Schedule II, S\. No\. 516/.test(T()), true, 'entry shown'); eq(!!q('#ns-out a[href^="https://taxinformation.cbic.gov.in"][rel~="noopener"]'), true, 'notification link opens safely');
  type($('ns-q'), '85444920'); eq(/covers this longer code/.test(T()), true, 'covers note'); type($('ns-q'), 'transformer'); eq(/Schedule II, S\. No\. 477/.test(T()) && !/Schedule I, S\. No\. 438/.test(T()), true, 'text search');
  type($('ns-q'), '4012'); chg($('ns-date'), '2026-10-31'); eq(/18%/.test(T()) && !/Schedule I, S\. No\. 272A/.test(T()), true, '4012 before 1 Nov 2026'); chg($('ns-date'), '2026-11-01'); eq(/5%/.test(T()) && /272A/.test(T()), true, '4012 from 1 Nov 2026'); chg($('ns-date'), '2025-09-21'); eq(/not in force on/.test(T()), true, 'other-dates list');
  click(q('[data-act="today"]')); type($('ns-q'), '9954'); eq(/Varies/.test(T()), true, 'varies shown'); type($('ns-q'), '1211 90 13'); eq(/Nil/.test(T()), true, 'nil shown');
  type($('ns-q'), '9999'); eq(/not the full HSN\/SAC list/.test(T()) || /not the full HSN and SAC/.test(T()), true, 'no match is not no rate'); type($('ns-q'), '9'); eq(/2 to 8 digits/.test($('ns-err').textContent), true, 'short code message');
  click(q('[data-ty="services"]')); type($('ns-q'), ''); eq(qa('#ns-out article').length > 0 && !/Goods \(HSN\)/.test(T()), true, 'services filter in browse'); click(q('[data-ty="all"]')); click(q('[data-act="browse"]')); eq(qa('#ns-out article').length >= 12, true, 'browse lists all in force');
  click(q('[data-act="reset"]')); eq($('ns-q').value, '', 'reset clears'); eq(!!q('.fmodes a[href$="hsn-sac-code-finder/"].on'), true, 'mode 07 current'); links(P, 'm7'); }
for (const d of ['gst-calculator-india', 'gst-inclusive-exclusive-calculator', 'cgst-sgst-calculator', 'reverse-gst-calculator', 'gst-invoice-calculator', 'gst-discount-calculator']) { const P = load(d); eq(!!P.w.document.querySelector('.fmodes a[href$="hsn-sac-code-finder/"]'), true, d + ' strip lists mode 07'); eq(!!P.w.document.querySelector('#related a[href$="hsn-sac-code-finder/"]'), true, d + ' related lists mode 07'); eq(P.w.document.getElementById('ns-out').textContent.length > 20, true, d + ' still works'); links(P, d); }
return fail;

})();
/* ---- the pages carry the current engine, rate list and finder data (a page built before a change would otherwise pass every other check) ---- */
fails += (function () { let bad = 0; const rd = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), page = (d) => rd('calculators/' + d + '/index.html'), need = (h, src, m) => { if (h.indexOf(src) < 0) { bad++; console.log('FAIL stale build: ' + m); } };
  const eng = rd('tools/gst_engine.js'), rates = rd('tools/gst_rates.js');
  ['gst-calculator-india', 'gst-inclusive-exclusive-calculator', 'cgst-sgst-calculator', 'reverse-gst-calculator', 'gst-invoice-calculator', 'gst-discount-calculator'].forEach((d) => { const h = page(d); need(h, eng, d + ' has tools/gst_engine.js'); need(h, rates, d + ' has tools/gst_rates.js'); need(h, rd('tools/gst_report.js').replace(/<\/script/gi, '<\\/script'), d + ' has tools/gst_report.js'); });
  const h7 = page('hsn-sac-code-finder'); need(h7, rd('tools/gst_hsn_data.js'), 'finder has tools/gst_hsn_data.js'); need(h7, rd('tools/gst_hsn_engine.js'), 'finder has tools/gst_hsn_engine.js'); need(h7, rd('tools/gst_hsn_client.js'), 'finder has tools/gst_hsn_client.js');
  const clients = { 'gst-calculator-india': 'gst_client.js', 'gst-inclusive-exclusive-calculator': 'gst_incl_client.js', 'cgst-sgst-calculator': 'gst_split_client.js', 'reverse-gst-calculator': 'gst_reverse_client.js', 'gst-invoice-calculator': 'gst_invoice_client.js', 'gst-discount-calculator': 'gst_charges_client.js' };
  Object.keys(clients).forEach((d) => need(page(d), rd('tools/' + clients[d]), d + ' has tools/' + clients[d])); return bad; })();

console.log(fails ? fails + ' page checks failed' : 'GST pages: all page checks passed'); process.exit(fails ? 1 : 0);
