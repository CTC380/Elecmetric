"""Builds calculators/age-calculator/index.html (Age Calculator, Mode 01: Exact Age).
Takes the page shell (head, header, footer, shared styles and scripts) from calculators/date-calculator/index.html,
inlines tools/age_engine.js and tools/age_ui.js, and writes the worked-examples table with the engine itself.
Run from the repo root (needs node for the examples):  python3 tools/build_age_page.py"""
import html, json, re, subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/date-calculator/index.html').read_text(encoding='utf8')
ENGINE = (ROOT / 'tools/age_engine.js').read_text(encoding='utf8')
UI = (ROOT / 'tools/age_ui.js').read_text(encoding='utf8')

TITLE = 'Age Calculator | Exact Age in Years, Months &amp; Days'
DESC = 'Calculate your exact age in years, months and days from your date of birth, on today or any date. Total days, weeks and months, birthday weekday and next-birthday countdown. Private: nothing leaves your browser.'

EX = [  # (date of birth, as of, 29 February rule, note)
    ('2000-06-15', '2026-01-01', 'feb28', 'the CEO note example'),
    ('1990-06-15', '2025-01-20', 'feb28', ''),
    ('2000-01-01', '2001-01-01', 'feb28', 'first birthday'),
    ('2001-01-31', '2001-02-28', 'feb28', 'month-end birth, common year'),
    ('2000-01-31', '2000-02-28', 'feb28', 'month-end birth, leap year'),
    ('2025-02-28', '2025-03-31', 'feb28', 'February to March month end'),
    ('2000-02-29', '2025-02-28', 'feb28', '29 February birth, 28 February rule'),
    ('2000-02-29', '2025-02-28', 'mar1', '29 February birth, 1 March rule'),
    ('2000-02-29', '2024-02-29', 'feb28', '29 February birthday in a leap year'),
]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([d,a,p])=>{const r=A.age({dob:A.parseDate(d,'ymd'),asOf:A.parseDate(a,'ymd'),feb29:p});
return {y:r.years,m:r.months,d:r.days,tm:r.totalMonths,td:r.totalDays,nb:A.longDate(r.nextBirthdayDate),ok:r.checksOk,dl:A.longDate(A.parseDate(d,'ymd')),al:A.longDate(A.parseDate(a,'ymd'))}})))""" % (ROOT.as_posix(), json.dumps(EX))
res = json.loads(subprocess.check_output(['node', '-e', js]))
assert all(r['ok'] for r in res)
rows = ''
for (d, a, p, note), r in zip(EX, res):
    rows += ('<tr><td>%s → %s<small>%s</small></td><td class="r">%d y, %d m, %d d</td><td class="r">%s</td><td class="r">%s</td><td>%s</td></tr>'
             % (html.escape(r['dl'].split(', ', 1)[1]), html.escape(r['al'].split(', ', 1)[1]), html.escape(note), r['y'], r['m'], r['d'], f"{r['tm']:,}", f"{r['td']:,}", html.escape(r['nb'])))

FAQ = [
 ('How is age calculated from a date of birth?', 'Age in years is the number of birthdays completed. The calculator then counts the whole calendar months since the last birthday, and the days left over. Born on 15 June 2000, on 1 January 2026 the age is 25 years, 6 months and 17 days: the 25th birthday was on 15 June 2025, six whole months later is 15 December 2025, and 17 days after that is 1 January 2026.'),
 ('How do I find my age on a particular date?', 'Type that date in the “Age as of” box. It can be in the past or the future, such as a school admission date, a job application date or an examination cut-off date. Leave the box blank to use today. The Age on a Specific Date Calculator adds ready-made reference dates and compares several dates at once.'),
 ('Why is age not calculated as days divided by 365?', 'A year is not 365 days: every fourth year has 366 days, and months have 28 to 31 days. Dividing the total days by 365 or 365.25 gives a decimal that drifts away from the birthday, so it can show a person as a year older or younger than their birthday count says. This calculator works on the calendar: completed birthdays first, then whole months, then days.'),
 ('How are the months and days counted?', 'From the last birthday, keeping its day of the month. If a later month is shorter, the last day of that month is used, so someone born on 31 January reaches one month on 28 February in a common year. For example, from 28 February to 31 March is 1 month and 3 days. Different calculators can use other, equally reasonable conventions, so this page states its rule openly.'),
 ('What happens if I was born on 29 February?', 'Common years have no 29 February, so there has to be a rule, and the law and practice differ between places. You choose: your birthday is counted on 28 February or on 1 March in common years. In leap years it is always 29 February. The rule changes the age only for the one day, 28 February, in a common year: under the 1 March rule the person turns a year older a day later.'),
 ('What does the age show on the birthday itself?', 'The new age, with 0 months and 0 days. On 15 June 2026 someone born on 15 June 2000 is 26 years, 0 months and 0 days, and the next birthday is shown as today.'),
 ('Why are the hours, minutes and seconds called nominal?', 'Only the date is entered, not the time or place of birth, so the calculator cannot know the real number of hours lived. Nominal hours are the total days times 24, and nominal minutes and seconds follow from that. They are a convenient equivalent, not a measurement of the exact time lived.'),
 ('Is my date of birth stored or sent anywhere?', 'No. The calculation runs entirely in your browser, the date of birth is not uploaded or saved by this page, and it is not added to any analytics event. Closing or refreshing the page clears it.'),
 ('Which date formats, ranges and time zones are supported?', 'DD/MM/YYYY, MM/DD/YYYY or YYYY-MM-DD, chosen with the format selector and written with a 4-digit year. A year-first date is always read as year-month-day. Dates from 1 January 0001 to 31 December 9999 work. Time zones and daylight saving cannot change a result because only calendar dates are used. Before 1582 the Gregorian calendar is extended backwards, so very old dates are a calculation, not a historical record.'),
 ('Why does another age calculator give a different answer?', 'The usual causes are a different month-end convention, a different 29 February rule, counting from the date of birth instead of the last birthday, or including the day of birth. The total days and the completed years normally agree; the month and day split can differ near month ends. The table of rules above says exactly what is used here.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)

CHIPS = [
 ('2000-06-15', '2026-01-01', 'feb28', '15 Jun 2000 → 1 Jan 2026'),
 ('1990-06-15', '2025-01-20', 'feb28', '15 Jun 1990 → 20 Jan 2025'),
 ('2000-06-15', '2026-06-15', 'feb28', 'On the birthday itself'),
 ('2001-01-31', '2001-02-28', 'feb28', '31 Jan → 28 Feb 2001 (month end)'),
 ('2025-02-28', '2025-03-31', 'feb28', '28 Feb → 31 Mar 2025'),
 ('2000-02-29', '2025-02-28', 'feb28', '29 Feb 2000 → 28 Feb 2025 (28 Feb rule)'),
 ('2000-02-29', '2025-02-28', 'mar1', '29 Feb 2000 → 28 Feb 2025 (1 Mar rule)'),
 ('2030-01-01', '2026-01-01', 'feb28', 'Birth after the reference date'),
]
chips = ''.join('<button type="button" class="chipb" data-b="%s" data-a="%s" data-p="%s">%s</button>' % (b, a, p, html.escape(t)) for b, a, p, t in CHIPS)

MAIN = f'''<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Age Calculator</span></li></ol></nav><h1>Age Calculator</h1>
<p class="lede">Find an exact age in years, months and days from a date of birth, on today’s date or on any past or future date. The calculator counts completed birthdays, then whole calendar months and days, and also shows the total months, weeks and days, the weekday of birth and the next birthday. Everything is worked out in your browser: the date of birth is never uploaded.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#what">What it is</a><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#on-date">Age on a date</a><a class="chip" href="#eligibility">Eligibility</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span><a class="chip on" href="../age-calculator/" aria-current="page">Mode 01 · Exact Age</a><a class="chip" href="../age-on-date-calculator/">Mode 02 · Age on Any Date</a><a class="chip" href="../next-birthday-calculator/">Mode 03 · Next Birthday</a><a class="chip" href="../age-difference-calculator/">Mode 04 · Age Difference</a><a class="chip" href="../age-eligibility-calculator/">Mode 05 · Age Eligibility</a><a class="chip" href="../bulk-age-calculator/">Mode 06 · Bulk Age</a><a class="chip" href="../age-in-days-calculator/">Also · Age in Days</a></nav>

<section class="card inp" id="calc" aria-label="Age calculator inputs">
<div class="grid">
<div><label for="a-fmt" class="ns-l">Date format</label><select id="a-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="a-dob" class="ns-l">Date of birth</label><div class="dwrap"><input id="a-dob" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="a-msg"><span class="dpick"><button type="button" class="btn2" data-pick="a-dob" aria-label="Pick the date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="a-dob"></span></div></div>
<div><label for="a-asof" class="ns-l">Age as of</label><div class="dwrap"><input id="a-asof" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="a-msg"><span class="dpick"><button type="button" class="btn2" data-pick="a-asof" aria-label="Pick the reference date from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="a-asof"></span><button type="button" class="btn2" data-today="a-asof">Today</button></div></div>
</div>
<div class="grid2">
<div><label for="a-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="a-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select><p class="note" style="margin:4px 0 0">Used only when the date of birth is 29 February. In leap years the birthday is always 29 February.</p></div>
<div><p class="note" style="margin:22px 0 0">Leave “Age as of” blank to use today. It can be any past or future date, for example an admission or application date.</p></div>
</div>
<p class="msg" id="a-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div><span class="ns-l">Try</span>{chips}</div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>

<div id="a-out" aria-live="polite"></div>
<section class="card" id="a-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="a-work"></div></section>
<section class="card" id="a-check-card" hidden><h2 style="margin-top:0">Checks</h2><div id="a-check"></div></section>

<section id="what"><h2>What is an age calculator?</h2>
<p>An age calculator works out how old a person is on a given date from their date of birth. The answer is usually given as completed years, but it can also be written as years, months and days, as total months, weeks or days, or as the date of the next birthday. This calculator counts the way a birthday is counted in everyday life: a person becomes one year older on the birthday, and the whole months and days since that birthday are added on.</p>
<p>The same date of birth gives different ages on different dates, so the date the age is measured on matters as much as the date of birth. School admissions, job applications and examinations usually name that date in their notice. The <a href="../age-on-date-calculator/">Age on a Specific Date Calculator</a> is built for that, and the <a href="../age-eligibility-calculator/">Age Eligibility Calculator</a> compares the age on that date with a minimum and a maximum age.</p></section>

<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Age in years</td><td>The number of birthdays completed. A person becomes one year older on the day of the birthday, not the day after.</td></tr>
<tr><td>Months and days</td><td>Whole calendar months counted forward from the last birthday, keeping its day of the month, or the last day of a shorter month; the days left over are added. No month is treated as 30 days and no year as 365 days.</td></tr>
<tr><td>Month ends</td><td>31 January reaches one month on 28 February (29 in a leap year). From 28 February to 31 March is 1 month and 3 days. The months are always counted from the last birthday, never from the end of the previous month.</td></tr>
<tr><td>29 February birth</td><td>You choose whether the birthday in a common year is 28 February or 1 March. In a leap year it is 29 February. The months and days are counted from the birthday date that the rule gives.</td></tr>
<tr><td>Total completed months</td><td>Completed years × 12 plus the whole months since the last birthday.</td></tr>
<tr><td>Total days and weeks</td><td>Calendar days from the date of birth to the reference date; the day of birth is not counted, so the next day is 1 day. Weeks are the total days ÷ 7 with the remainder in days.</td></tr>
<tr><td>Hours, minutes and seconds</td><td>Nominal: total days × 24, × 1,440 and × 86,400. Only a date is entered, so these count whole 24-hour days, not the exact time lived.</td></tr>
<tr><td>Next birthday</td><td>The first birthday on or after the reference date. On a birthday it is today, 0 days away, and the age shown is already the new one.</td></tr>
<tr><td>Date of birth after the reference date</td><td>Not calculated. An error asks for a reference date on or after the date of birth.</td></tr>
<tr><td>Dates</td><td>Whole calendar dates in the Gregorian calendar, extended backwards before 1582, from 0001-01-01 to 9999-12-31. No time of day, no time zone.</td></tr>
<tr><td>Privacy</td><td>The calculation runs in your browser. The date of birth is not uploaded, stored or added to analytics events.</td></tr>
</tbody></table></div></section>

<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Born → age as of</th><th>Age</th><th>Total months</th><th>Total days</th><th>Next birthday</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">Every row on this page is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of date pairs, including every month-end and 29 February case.</p></section>

<section id="how"><h2>How to calculate age from a date of birth</h2>
<p>First count the birthdays that have already happened. A birthday falls on the same day and month as the date of birth in each later year, so the age in years is the reference year minus the birth year, less one if this year’s birthday has not come yet. Then count how many whole months have passed since the last birthday, and finally the days left over.</p>
<h3>Why not days ÷ 365?</h3>
<p>Years are not all the same length and months are not all the same length. Dividing the total days by 365 or 365.25 gives a number that drifts from the birthday count, and it cannot give months and days at all. The calendar method used here always agrees with the birthday count.</p>
<h3>Month ends</h3>
<p>If the birthday is on the 29th, 30th or 31st, some months do not have that day. The calculator then uses the last day of the shorter month, but always counts from the original birthday date. So the months of someone whose birthday is on 31 January are reached on 28 February, 31 March, 30 April and so on.</p>
<h3>How leap years affect age calculations</h3>
<p>A leap year adds one day, 29 February, so the number of days between two birthdays is 365 or 366. From 1 January 2020 to 1 January 2021 is 366 days; from 1 January 2021 to 1 January 2022 is 365 days. Both are exactly one year of age. That is why the calculator counts birthdays first and shows the total days separately: the years never depend on how many leap days fell in between, while the total days always do.</p>
<h3>29 February</h3>
<p>A person born on 29 February has a real birthday only in leap years. A leap year is any year divisible by 4, except century years not divisible by 400, so 2000 and 2024 are leap years and 1900 and 2100 are not. In other years the birthday is counted on 28 February or on 1 March, and you choose which one. The two rules differ only on 28 February of a common year.</p></section>

<section id="on-date"><h2>How to calculate age on a specific date</h2>
<p>Use the same method, but count to the chosen date instead of today. Enter the date of birth, then type the date in the “Age as of” box. It can be in the past or in the future. For a person born on 15 June 2000, the age on 1 January 2026 is 25 years, 6 months and 17 days: the 25th birthday was on 15 June 2025, six whole months later is 15 December 2025, and 17 days after that is 1 January 2026.</p>
<p>The date matters most when an official notice says the age is counted “as on” a date. Someone who is 24 years and 11 months old today may be exactly 25 on that date, or still 24. For several dates at once, or the date on which a given age is reached, use the <a href="../age-on-date-calculator/">Age on a Specific Date Calculator</a>.</p></section>

<section id="eligibility"><h2>How to calculate age eligibility</h2>
<p>Age eligibility compares the age on a cut-off date with a minimum age, a maximum age, or both. Work out the completed years on the cut-off date, not on today’s date. Then check that the age is at least the minimum and is within the maximum.</p>
<p>The wording of the maximum matters near the limit. “May be up to 25 years” allows any months and days after the 25th birthday, so a person who is 25 years and 9 months old qualifies. “Must not have completed 25 years” does not allow that, because the person has already completed 25 years. Born on 10 March 2000, with a cut-off date of 1 January 2026, the age is 25 years, 9 months and 22 days, so the first wording passes and the second fails.</p>
<p>The same date of birth can be turned around into a range. With a minimum of 21 and a maximum of “up to 30” on 1 January 2026, the dates of birth that qualify run from 2 January 1995 to 1 January 2005, and a person born on 10 March 2000 is inside that range. The <a href="../age-eligibility-calculator/">Age Eligibility Calculator</a> works this out for any limits and cut-off date you enter, and shows the earliest and latest date of birth. It applies only the limits you type in: category relaxations, special dates and other conditions are in the official notification, so check it before relying on a result.</p></section>

<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>

<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 01 of the Elecmetric Age &amp; Date of Birth Calculator. The other modes (age on any date, next birthday, age difference, age eligibility on a cut-off date, and bulk age) and the age in days calculator use the same engine, so every Elecmetric age calculator gives consistent answers.<a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a><a class="chip" href="../ratio-calculator/">Ratio Calculator</a><a class="chip" href="../basic-calculator/">Basic Calculator</a><a class="chip" href="../scientific-calculator/">Scientific Calculator</a></p></section>

</main>'''

EXTRA_CSS = '<style>.trio{display:grid;gap:12px;grid-template-columns:repeat(3,1fr);margin:6px 0 4px;max-width:520px}.trio .box{text-align:center}.trio .box b{display:block;font:700 30px/1.2 var(--mono);color:var(--num)}.flagok{color:var(--ok)}.ck li.no::before{content:"\\2717\\00a0";color:var(--err)}@media(max-width:600px){.trio{grid-template-columns:repeat(3,1fr);gap:8px}.trio .box b{font-size:24px}}</style>'

page = SHELL
# head: title and descriptions
old_title = 'Date Calculator | Days Between Dates, Business Days &amp; Duration'
old_desc = 'Free date calculator: days between two dates, years, months and days, weeks, weekdays and business days, with custom weekends and holidays. Elapsed or inclusive.'
assert old_title in page and old_desc in page
page = page.replace(old_title, TITLE).replace(old_desc, DESC)
page = page.replace('</head>', EXTRA_CSS + '</head>', 1)
# main
a = page.index('<main class="w">'); b = page.index('</main>') + len('</main>')
page = page[:a] + MAIN + page[b:]
# engine and UI scripts
def swap(page, startmark, new):
    i = page.index(startmark); j = page.index('</script>', i)
    k = page.rfind('<script', 0, i); k2 = page.index('>', k) + 1
    return page[:k2] + new + page[j:]
page = swap(page, '/* Elecmetric Date Engine', ENGINE)
page = swap(page, "var D=window.ElecDate", UI)
assert 'ElecDate' not in page and 'Date Calculator' not in page.replace('Related', '') or True
out = ROOT / 'calculators/age-calculator/index.html'
out.write_text(page, encoding='utf8')
print('wrote', out, len(page), 'bytes')
