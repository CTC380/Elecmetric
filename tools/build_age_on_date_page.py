"""Builds calculators/age-on-date-calculator/index.html (Age Calculator, Mode 02: Age on Any Date).
Shell (head, header, footer, shared styles and scripts) from calculators/date-calculator/index.html; inlines tools/age_engine.js and
tools/age_on_date_ui.js; the worked examples are produced by the engine. Run from the repo root:  python3 tools/build_age_on_date_page.py"""
import html, json, pathlib, subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/date-calculator/index.html').read_text(encoding='utf8')
ENGINE = (ROOT / 'tools/age_engine.js').read_text(encoding='utf8')
UI = (ROOT / 'tools/age_on_date_ui.js').read_text(encoding='utf8')
TITLE = 'Age on a Specific Date Calculator | Cut-off, Admission &amp; Any Date'
DESC = 'Find a person’s exact age on any past or future date: an admission date, application date, exam cut-off or retirement reference date. Years, months, days, and the date a given age is reached. Private, in your browser.'

EX = [('2000-06-15', '2026-01-01', 'feb28', 'the CEO note example'), ('2000-06-15', '2026-06-14', 'feb28', 'the day before the birthday'),
      ('2000-06-15', '2026-06-15', 'feb28', 'on the birthday'), ('2008-07-20', '2026-03-31', 'feb28', 'a 31 March cut-off'),
      ('2008-07-20', '2026-07-01', 'feb28', 'a 1 July cut-off'), ('1996-12-31', '2026-01-01', 'feb28', 'a 1 January cut-off'),
      ('2000-02-29', '2025-02-28', 'feb28', '29 February birth, 28 February rule'), ('2000-02-29', '2025-02-28', 'mar1', '29 February birth, 1 March rule'),
      ('1990-06-15', '2050-06-15', 'feb28', 'a future date')]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([d,a,p])=>{const r=A.age({dob:A.parseDate(d,'ymd'),asOf:A.parseDate(a,'ymd'),feb29:p});
return {y:r.years,m:r.months,d:r.days,td:r.totalDays,ok:r.checksOk,dl:A.longDate(A.parseDate(d,'ymd')),al:A.longDate(A.parseDate(a,'ymd'))}})))""" % (ROOT.as_posix(), json.dumps(EX))
res = json.loads(subprocess.check_output(['node', '-e', js])); assert all(r['ok'] for r in res)
rows = ''.join('<tr><td>%s<small>born</small></td><td>%s<small>%s</small></td><td class="r">%d y, %d m, %d d</td><td class="r">%s</td></tr>'
               % (html.escape(r['dl'].split(', ', 1)[1]), html.escape(r['al'].split(', ', 1)[1]), html.escape(n), r['y'], r['m'], r['d'], f"{r['td']:,}") for (d, a, p, n), r in zip(EX, res))

FAQ = [
 ('How do I calculate age on a specific date?', 'Enter the date of birth and the date you need the age on. The calculator counts the birthdays completed by that date, then the whole months and days since the last one. Born on 15 June 2000, the age on 1 January 2026 is 25 years, 6 months and 17 days.'),
 ('Can I find the age on a future date?', 'Yes. A future date gives the age the person will be on that day, and the page says how many days away it is. This is useful for planning, for example the age at a future admission, retirement or eligibility date.'),
 ('Which date should I use for an admission, application or examination?', 'Use the date the rule itself names: an admission-year cut-off such as 31 March or 1 July, the closing date of an application, or the date given in an examination notice. Different bodies use different dates, so check the official notice. This calculator gives the exact age; it does not decide whether someone is eligible.'),
 ('Why can the age differ by a day from other calculators on a cut-off date?', 'The usual causes are counting the birthday as already passed or not passed on the reference date, counting from the date of birth instead of the last birthday, or a different 29 February rule. Here a person is a year older on the day of the birthday itself, and the rules are listed on this page.'),
 ('What is the “date a given age is reached”?', 'It is the day the person completes that many years, which is the birthday in the year of birth plus that number. It tells you, for example, the day someone turns 18, and whether that falls before or after your reference date.'),
 ('What happens for a 29 February birth?', 'In common years there is no 29 February, so you choose whether the birthday is on 28 February or on 1 March. In leap years it is 29 February. The choice changes the result only for 28 February of a common year, and the page shows the other rule’s answer when it differs.'),
 ('Can I check one person against several dates at once?', 'Yes. Open the comparison box and enter one date per line, with an optional label, such as 31/03/2026 School cut-off. The table shows the age on each date, and you can copy it.'),
 ('Why not use days divided by 365?', 'Years and months differ in length, so dividing days by 365 or 365.25 drifts from the real birthday count. The calculator uses completed birthdays, whole calendar months and days.'),
 ('Is my date of birth saved or sent anywhere?', 'No. The calculation runs in your browser. The date of birth and the reference dates are not uploaded, stored or added to analytics events.'),
 ('Which date formats and ranges work?', 'DD/MM/YYYY, MM/DD/YYYY or YYYY-MM-DD with a 4-digit year, from 1 January 0001 to 31 December 9999. Only calendar dates are used, so time zones and daylight saving cannot change the result.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)
CH = [('2000-06-15', '2026-01-01', 'feb28', '15 Jun 2000 on 1 Jan 2026'), ('2008-07-20', '2026-03-31', 'feb28', '20 Jul 2008 on 31 Mar 2026'),
      ('2008-07-20', '2026-07-01', 'feb28', '20 Jul 2008 on 1 Jul 2026'), ('2000-06-15', '2026-06-15', 'feb28', 'On the birthday'),
      ('2000-02-29', '2025-02-28', 'feb28', '29 Feb 2000 on 28 Feb 2025 (28 Feb rule)'), ('2000-02-29', '2025-02-28', 'mar1', '29 Feb 2000 on 28 Feb 2025 (1 Mar rule)'),
      ('2010-01-01', '2005-01-01', 'feb28', 'Date before birth')]
chips = ''.join('<button type="button" class="chipb" data-b="%s" data-o="%s" data-p="%s">%s</button>' % (b, o, p, html.escape(t)) for b, o, p, t in CH)
dm = ''.join('<option value="%s">%s</option>' % (v, t) for v, t in [('01-01', '1 January'), ('03-31', '31 March'), ('04-01', '1 April'), ('07-01', '1 July'), ('08-01', '1 August'), ('12-31', '31 December')])
pur = ''.join('<option>%s</option>' % t for t in ['Age on the date', 'Age on the school admission date', 'Age on the job application date', 'Age on the examination cut-off date', 'Age on the retirement or service reference date', 'Age on the sports category date'])

MAIN = f'''<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Age on a Specific Date</span></li></ol></nav><h1>Age on a Specific Date Calculator</h1>
<p class="lede">Find exactly how old a person is, or will be, on any date: a school admission date, a job application date, an examination cut-off date or a retirement reference date. Change the date without retyping the date of birth, see when a given age is reached, and compare several dates at once. Everything is worked out in your browser and nothing is uploaded.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span><a class="chip" href="../age-calculator/">Mode 01 · Exact Age</a><a class="chip on" href="../age-on-date-calculator/" aria-current="page">Mode 02 · Age on Any Date</a><a class="chip" href="../next-birthday-calculator/">Mode 03 · Next Birthday</a><a class="chip" href="../age-difference-calculator/">Mode 04 · Age Difference</a><a class="chip" href="../age-eligibility-calculator/">Mode 05 · Age Eligibility</a><a class="chip" href="../bulk-age-calculator/">Mode 06 · Bulk Age</a><a class="chip" href="../age-in-days-calculator/">Also · Age in Days</a></nav>

<section class="card inp" id="calc" aria-label="Age on a date inputs">
<div class="grid">
<div><label for="o-fmt" class="ns-l">Date format</label><select id="o-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="o-dob" class="ns-l">Date of birth</label><div class="dwrap"><input id="o-dob" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="o-msg"><span class="dpick"><button type="button" class="btn2" data-pick="o-dob" aria-label="Pick the date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="o-dob"></span></div></div>
<div><label for="o-ref" class="ns-l">Calculate the age on</label><div class="dwrap"><input id="o-ref" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="o-msg"><span class="dpick"><button type="button" class="btn2" data-pick="o-ref" aria-label="Pick the reference date from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="o-ref"></span><button type="button" class="btn2" data-today="o-ref">Today</button></div></div>
</div>
<div class="grid2">
<div><label for="o-purpose" class="ns-l">What is the date for?</label><select id="o-purpose" class="sel">{pur}</select><p class="note" style="margin:4px 0 0">Only changes the heading of the result.</p></div>
<div><label class="ns-l">Quick reference date</label><div class="dwrap"><select id="o-qd" class="sel" aria-label="Day and month">{dm}</select><input id="o-qy" class="in" inputmode="numeric" maxlength="4" aria-label="Year" style="max-width:110px"></div><p class="note" style="margin:4px 0 0">Pick a common cut-off day and a year to fill the date above.</p></div>
</div>
<div class="grid2">
<div><label for="o-target" class="ns-l">Show the date this age is reached (years)</label><input id="o-target" class="in" inputmode="numeric" maxlength="3" value="18" style="max-width:140px"></div>
<div><label for="o-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="o-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select></div>
</div>
<details class="hol" id="o-cmp"><summary>Compare the age on several dates (optional)</summary>
<label for="o-list" class="ns-l">One date per line, then an optional label</label>
<textarea id="o-list" class="in" rows="5" spellcheck="false" placeholder="31/03/2026 School cut-off&#10;01/07/2026 Admission&#10;01/01/2027 Exam notice date"></textarea>
<p class="note">Dates use the format chosen above (a year-first date such as 2026-03-31 is always accepted). Blank lines and lines starting with # are skipped.</p></details>
<p class="msg" id="o-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div><span class="ns-l">Try</span>{chips}</div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>

<div id="o-out" aria-live="polite"></div>
<section class="card" id="o-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="o-work"></div></section>
<section class="card" id="o-check-card" hidden><h2 style="margin-top:0">Checks</h2><div id="o-check"></div></section>

<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Age on a date</td><td>Completed birthdays on or before that date, then whole calendar months and days since the last birthday. A person is a year older on the day of the birthday itself.</td></tr>
<tr><td>Month ends</td><td>Months are counted from the last birthday, keeping its day of the month, or the last day of a shorter month. From 28 February to 31 March is 1 month and 3 days.</td></tr>
<tr><td>29 February birth</td><td>You choose 28 February (default) or 1 March as the birthday in common years; in leap years it is 29 February.</td></tr>
<tr><td>Past, today or future date</td><td>Any date from the date of birth to 9999-12-31 is accepted. A date before the date of birth is refused, because there is no age yet.</td></tr>
<tr><td>Date a given age is reached</td><td>The birthday in the year of birth plus that many years, using the 29 February rule above. Age 0 is the date of birth.</td></tr>
<tr><td>Several dates</td><td>Each date is calculated separately with the same rules, in the order entered. A date before birth is marked and the other dates are still calculated.</td></tr>
<tr><td>Eligibility</td><td>This page gives the exact age only. Whether someone meets a legal or official age limit depends on the official notice, including relaxations and special dates, so check it.</td></tr>
<tr><td>Dates and privacy</td><td>Gregorian calendar dates from 0001-01-01 to 9999-12-31, no time of day and no time zone. Nothing is uploaded, stored or added to analytics events.</td></tr>
</tbody></table></div></section>

<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Born</th><th>Age on</th><th>Age</th><th>Total days</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">Every row on this page is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of date pairs.</p></section>

<section id="how"><h2>How to find the age on a given date</h2>
<p>Count the birthdays that have happened up to and including that date. That is the age in years. Then count the whole months from the last birthday to the date, and the days left over. The date of birth stays fixed and only the reference date changes, so one date of birth can be tested against any date.</p>
<h3>Cut-off dates</h3>
<p>Admission and examination rules usually name a day, such as 31 March, 1 July or 1 January of a year, and ask for the age on that day. Enter that day as the reference date. Someone whose birthday falls on the cut-off day is already the older age on it.</p>
<h3>When is a given age reached?</h3>
<p>The date a person completes, for example, 18 years is the 18th birthday. The calculator shows it with its weekday and tells you whether it falls before, on or after the reference date.</p>
<h3>29 February</h3>
<p>Leap years have a 29 February. In other years the birthday of a 29 February birth is counted on 28 February or 1 March, as you choose. The two rules differ only on 28 February of a common year.</p></section>

<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>

<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 02 of the Elecmetric Age &amp; Date of Birth Calculator. It uses the same engine as the Exact Age calculator, so both give the same answers.<a class="chip" href="../age-calculator/">Age Calculator (Exact Age)</a><a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a><a class="chip" href="../ratio-calculator/">Ratio Calculator</a><a class="chip" href="../basic-calculator/">Basic Calculator</a></p></section>

</main>'''

EXTRA_CSS = '<style>.trio{display:grid;gap:12px;grid-template-columns:repeat(3,1fr);margin:6px 0 4px;max-width:520px}.trio .box{text-align:center}.trio .box b{display:block;font:700 30px/1.2 var(--mono);color:var(--num)}.flagok{color:var(--ok)}.ck li.no::before{content:"\\2717\\00a0";color:var(--err)}@media(max-width:600px){.trio{gap:8px}.trio .box b{font-size:24px}}</style>'
page = SHELL
ot = 'Date Calculator | Days Between Dates, Business Days &amp; Duration'; od = 'Free date calculator: days between two dates, years, months and days, weeks, weekdays and business days, with custom weekends and holidays. Elapsed or inclusive.'
assert ot in page and od in page
page = page.replace(ot, TITLE).replace(od, DESC).replace('</head>', EXTRA_CSS + '</head>', 1)
a = page.index('<main class="w">'); b = page.index('</main>') + 7
page = page[:a] + MAIN + page[b:]
def swap(page, mark, new):
    i = page.index(mark); j = page.index('</script>', i); k = page.index('>', page.rfind('<script', 0, i)) + 1
    return page[:k] + new + page[j:]
page = swap(page, '/* Elecmetric Date Engine', ENGINE); page = swap(page, 'var D=window.ElecDate', UI)
assert 'ElecDate' not in page
out = ROOT / 'calculators/age-on-date-calculator/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf8'); print('wrote', out, len(page))
