"""Builds calculators/bulk-age-calculator/index.html (Age Calculator, Mode 06: Bulk Age).
Shell from calculators/date-calculator/index.html; inlines tools/age_engine.js and tools/age_bulk_ui.js; examples come from the engine.
Run from the repo root:  python3 tools/build_bulk_age_page.py"""
import html, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/date-calculator/index.html').read_text(encoding='utf8')
ENGINE = (ROOT / 'tools/age_engine.js').read_text(encoding='utf8'); UI = (ROOT / 'tools/age_bulk_ui.js').read_text(encoding='utf8')
TITLE = 'Bulk Age Calculator | Ages for Many Dates of Birth from a CSV'
DESC = 'Calculate age in years, months and days for many dates of birth at once: paste rows or load a CSV, add an optional eligibility check, and download the results. Private: nothing is uploaded.'
EX = [('Anil Kumar', '2000-06-15', '2026-01-01'), ('Beena Rao', '1999-02-01', '2026-01-01'), ('Chitra Rao', '2000-02-29', '2026-01-01'), ('Dev Singh', '1990-12-31', '2026-12-02'), ('Esha Nair', '2008-10-10', '2026-01-01')]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([n,d,a])=>{const r=A.age({dob:A.parseDate(d,'ymd'),asOf:A.parseDate(a,'ymd'),feb29:'feb28'});return {y:r.years,m:r.months,d:r.days,td:r.totalDays,nb:A.format(r.nextBirthdayDate,'ymd'),ok:r.checksOk}})))""" % (ROOT.as_posix(), json.dumps(EX))
res = json.loads(subprocess.check_output(['node', '-e', js])); assert all(r['ok'] for r in res)
def dm(x): y, m, d = x.split('-'); return '%s/%s/%s' % (d, m, y)
rows = ''.join('<tr><td>%s</td><td>%s</td><td>%s</td><td class="r">%d y, %d m, %d d</td><td class="r">%s</td><td>%s</td></tr>' % (html.escape(n), dm(d), dm(a), r['y'], r['m'], r['d'], f"{r['td']:,}", dm(r['nb'])) for (n, d, a), r in zip(EX, res))
FAQ = [
 ('How do I calculate the age of many people at once?', 'Paste one person per line, or choose a CSV file. Each row needs a date of birth; a name and an “age as on” date are optional. The calculator gives every row its age in years, months and days, the total days, and the next birthday, and you can search, filter and sort the results and download them as a CSV or an Excel (.xlsx) file.'),
 ('Which columns does the file need?', 'With a header row, name the columns “Name” (or ID), “Date of birth” (or DOB) and, if you want a different date for a row, “Age as on”. Without a header, one column is the date of birth; two columns are name and date of birth; three columns are name, date of birth and age as on. Commas, semicolons, tabs and pipes are all recognised.'),
 ('Can each row have its own “age as on” date?', 'Yes. If a row has an “age as on” date, that date is used. Rows without one use the date in the box above, which is today by default.'),
 ('What happens to rows with a mistake?', 'Every row is checked separately. A missing, impossible or future date of birth, or a bad age-as-on date, is reported in the Note column of that row, and the other rows are still calculated. Use “Show only rows with a problem” to review them.'),
 ('Can I check eligibility for all rows?', 'Yes. Tick the eligibility option and enter a minimum age, a maximum age, the wording of the maximum and any relaxation in years. Each row is then marked eligible or not on its own age-as-on date. This applies only the limits you type; confirm them against the official notice.'),
 ('Is my file uploaded?', 'No. The file is read in your browser and the calculation runs on your device. Nothing is uploaded, stored or added to analytics events, and the data is gone when you close or refresh the page.'),
 ('How many rows can I use?', 'Up to 20,000 rows and 5 MB. The page shows the first 300 rows on screen, and the downloaded CSV and Excel files contain all of them.'),
 ('Which date formats are read?', 'DD/MM/YYYY, MM/DD/YYYY or YYYY-MM-DD with a 4-digit year; choose the format that matches your data. A year-first date such as 2000-06-15 is always read as year-month-day. Excel files (.xlsx) cannot be read directly: copy the name and date columns and paste them into the box, or save the sheet as CSV first. The results can be downloaded as CSV or as an Excel (.xlsx) file.'),
 ('Why do some names start with an apostrophe in the downloaded CSV?', 'A spreadsheet can run text that starts with =, +, - or @ as a formula. To keep the file safe to open, the calculator puts an apostrophe in front of such names. Everything else in the name is unchanged.'),
 ('Are the results the same as the single-person calculators?', 'Yes. Every row is calculated with the same engine as the Exact Age calculator, including the 28 February or 1 March choice for 29 February births, so the numbers always agree.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)
MAIN = f"""<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Bulk Age Calculator</span></li></ol></nav><h1>Bulk Age Calculator</h1>
<p class="lede">Calculate the age of many people at once. Paste one person per line or load a CSV file, and get every age in years, months and days, the total days and the next birthday, with an optional eligibility check against limits you enter. Download the results as a CSV. The file is read in your browser and nothing is uploaded.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span><a class="chip" href="../age-calculator/">Mode 01 · Exact Age</a><a class="chip" href="../age-on-date-calculator/">Mode 02 · Age on Any Date</a><a class="chip" href="../next-birthday-calculator/">Mode 03 · Next Birthday</a><a class="chip" href="../age-difference-calculator/">Mode 04 · Age Difference</a><a class="chip" href="../age-eligibility-calculator/">Mode 05 · Age Eligibility</a><a class="chip on" href="../bulk-age-calculator/" aria-current="page">Mode 06 · Bulk Age</a><a class="chip" href="../age-in-days-calculator/">Also · Age in Days</a></nav>
<section class="card inp" id="calc" aria-label="Bulk age inputs">
<div class="grid">
<div><label for="k-fmt" class="ns-l">Date format of the data</label><select id="k-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="k-asof" class="ns-l">Age as on (for rows without their own date)</label><div class="dwrap"><input id="k-asof" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="k-msg"><button type="button" class="btn2" data-today="k-asof">Today</button></div></div>
<div><label for="k-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="k-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select></div>
</div>
<label for="k-text" class="ns-l">Paste the rows here (name, date of birth, age as on: only the date of birth is required)</label>
<textarea id="k-text" class="in" rows="9" spellcheck="false" style="font-family:var(--mono);white-space:pre" aria-describedby="k-msg"></textarea>
<div class="dwrap" style="margin-top:8px"><label for="k-file" class="ns-l" style="margin:0 8px 0 0">Or choose a CSV or text file</label><input type="file" id="k-file" accept=".csv,.tsv,.txt,text/csv,text/plain"></div>
<p class="note" style="margin:6px 0 0">Using an Excel sheet? Copy the name and date columns in Excel and paste them into the box above (tab-separated data is read as it is), or save the sheet as CSV and choose that file.</p>
<details class="hol"><summary>Also check eligibility for every row (optional)</summary>
<label class="ns-l"><input type="checkbox" id="k-elig"> Add an eligibility column using the limits below</label>
<div id="k-eligbox"><div class="grid">
<div><label for="k-min" class="ns-l">Minimum age (completed years)</label><input id="k-min" class="in" inputmode="numeric" maxlength="3" value="18" autocomplete="off"></div>
<div><label for="k-max" class="ns-l">Maximum age (years)</label><input id="k-max" class="in" inputmode="numeric" maxlength="3" value="27" autocomplete="off"></div>
<div><label for="k-rel" class="ns-l">Relaxation (years)</label><input id="k-rel" class="in" inputmode="numeric" maxlength="2" value="0" autocomplete="off"></div></div>
<label for="k-rule" class="ns-l">How the maximum age is worded</label><select id="k-rule" class="sel"><option value="under" selected>Must not have completed the maximum age</option><option value="upto">May be up to the maximum age (any months and days)</option></select>
<p class="note">Each row is judged on its own age-as-on date. This applies only the limits you enter; check the official notice.</p></div></details>
<p class="msg" id="k-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="run">Calculate</button><button type="button" class="btn2" data-act="sample">Load sample</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>
<div id="k-out" aria-live="polite"></div>
<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Age in each row</td><td>Completed birthdays on or before the age-as-on date, then whole calendar months and days since the last birthday, exactly as in the Exact Age calculator.</td></tr>
<tr><td>Age-as-on date</td><td>A row’s own date if it has one; otherwise the date in the box above (today by default).</td></tr>
<tr><td>Columns</td><td>Found from the header names (name or ID, date of birth or DOB, age as on). Without a header: 1 column = date of birth; 2 = name and date of birth (or date of birth and age as on); 3 or more = name, date of birth, age as on.</td></tr>
<tr><td>Problem rows</td><td>A missing, impossible or future date of birth, or a bad age-as-on date, is reported in that row’s Note and does not stop the other rows.</td></tr>
<tr><td>Eligibility (optional)</td><td>Same rules as the Age Eligibility calculator: at least the minimum completed years and below the maximum under the wording you choose, with relaxation in years. Only the limits you enter are used.</td></tr>
<tr><td>29 February birth</td><td>You choose 28 February (default) or 1 March for common years; leap years use 29 February.</td></tr>
<tr><td>Limits and files</td><td>Up to 20,000 rows and 5 MB; UTF-8 text. The CSV download uses ISO dates (YYYY-MM-DD), and names that start with = + - or @ get an apostrophe so a spreadsheet cannot run them as formulas. The Excel file stores every name as plain text, and its dates as real Excel dates (dates before March 1900 as text), with a Notes sheet that repeats the conventions.</td></tr>
<tr><td>Dates and privacy</td><td>Gregorian dates from 0001-01-01 to 9999-12-31, no time of day or time zone. The file is read in your browser; nothing is uploaded, stored or added to analytics events.</td></tr>
</tbody></table></div></section>
<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Name</th><th>Date of birth</th><th>Age as on</th><th>Age</th><th>Total days</th><th>Next birthday</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">These rows use the 28 February rule for the 29 February birth. Every row is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of cases. Use “Load sample” above to try them.</p></section>
<section id="how"><h2>How to calculate ages in bulk</h2>
<p>Put one person on each line. The easiest layout is three columns: name, date of birth and, if needed, the date the age should be counted on. Paste the lines or choose a CSV file saved from your spreadsheet. The calculator finds the columns, works out every row and lists problems next to the rows that cause them, so you can fix the source data and run again.</p>
<h3>Preparing a file</h3>
<p>Save the sheet as CSV (UTF-8). Keep the dates in one format and write the year with 4 digits. A header row makes the columns unambiguous. Names may contain commas if they are in quotes, as a spreadsheet writes them.</p>
<h3>Using the results</h3>
<p>Download the CSV or the Excel (.xlsx) file to open the results in a spreadsheet. On the page you can search the results, show only the rows with a problem (or only the eligible or not eligible rows), and sort by name, age or next birthday. The dates in the download are in YYYY-MM-DD form so that every spreadsheet reads them the same way. “Copy table” puts the results on the clipboard to paste straight into a sheet.</p></section>
<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 06 of the Elecmetric Age &amp; Date of Birth Calculator, built on the same engine as the other modes.<a class="chip" href="../age-calculator/">Age Calculator (Exact Age)</a><a class="chip" href="../age-on-date-calculator/">Age on a Specific Date</a><a class="chip" href="../age-eligibility-calculator/">Age Eligibility Calculator</a><a class="chip" href="../age-difference-calculator/">Age Difference Calculator</a><a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a></p></section>
</main>"""
EXTRA_CSS = '<style>.trio{display:grid;gap:12px;grid-template-columns:repeat(3,1fr);margin:6px 0 4px;max-width:520px}.trio .box{text-align:center}.trio .box b{display:block;font:700 30px/1.2 var(--mono);color:var(--num)}.flagok{color:var(--ok)}.ck li.no::before{content:"\\2717\\00a0";color:var(--err)}@media(max-width:600px){.trio{gap:8px}.trio .box b{font-size:24px}}</style>'
page = SHELL
ot = 'Date Calculator | Days Between Dates, Business Days &amp; Duration'; od = 'Free date calculator: days between two dates, years, months and days, weeks, weekdays and business days, with custom weekends and holidays. Elapsed or inclusive.'
assert ot in page and od in page
page = page.replace(ot, TITLE).replace(od, DESC).replace('</head>', EXTRA_CSS + '</head>', 1)
a = page.index('<main class="w">'); b = page.index('</main>') + 7; page = page[:a] + MAIN + page[b:]
def swap(page, mark, new):
    i = page.index(mark); j = page.index('</script>', i); k = page.index('>', page.rfind('<script', 0, i)) + 1
    return page[:k] + new + page[j:]
page = swap(page, '/* Elecmetric Date Engine', ENGINE); page = swap(page, 'var D=window.ElecDate', UI); assert 'ElecDate' not in page
out = ROOT / 'calculators/bulk-age-calculator/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf8'); print('wrote', out, len(page))
