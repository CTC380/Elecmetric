"""Builds calculators/age-in-days-calculator/index.html (Age in Days Calculator, a companion page to the six Age Calculator modes).
Takes the page shell (head, suite header, footer, shared styles and scripts) from the built Mode 01 page calculators/age-calculator/index.html,
inlines tools/age_engine.js (already in that page) and tools/age_in_days_ui.js, and writes the worked-examples table with the engine itself.
Run from the repo root (needs node for the examples):  python3 tools/build_age_in_days_page.py
Then run the suite's build_nav pass and tools/add_age_seo.py as for the other age pages."""
import html, json, re, subprocess, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/age-calculator/index.html').read_text(encoding='utf8')
UI = (ROOT / 'tools/age_in_days_ui.js').read_text(encoding='utf8')

TITLE = 'Age in Days Calculator | How Many Days Old Am I?'
DESC = 'Find how many days old you are from your date of birth, or the days between a birth date and any date. Also weeks, months, the date of your 10,000th day and days to your next birthday. Private, in your browser.'
OLD_TITLE = 'Age Calculator | Exact Age in Years, Months &amp; Days'
OLD_DESC = 'Calculate your exact age in years, months and days from your date of birth, on today or any date. Total days, weeks and months, birthday weekday and next-birthday countdown. Private: nothing leaves your browser.'

EX = [  # (date of birth, counted to, 29 February rule, note)
    ('2000-06-15', '2026-01-01', 'feb28', ''),
    ('2000-01-01', '2001-01-01', 'feb28', 'a leap year'),
    ('2001-01-01', '2002-01-01', 'feb28', 'a common year'),
    ('1999-12-31', '2000-01-01', 'feb28', 'the next day'),
    ('2000-02-29', '2026-01-01', 'feb28', '29 February birth: the days do not depend on the rule'),
    ('1990-06-15', '2025-01-20', 'feb28', ''),
]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([d,a,p])=>{const dob=A.parseDate(d,'ymd'),r=A.age({dob,asOf:A.parseDate(a,'ymd'),feb29:p}),m=A.fromDays(A.lifeDay(r.dob,10000));
return {y:r.years,m:r.months,d:r.days,td:r.totalDays,w:r.weeks,wr:r.weekRest,ok:r.checksOk,dl:A.longDate(dob),al:A.longDate(A.parseDate(a,'ymd')),m10:A.longDate(m)}})))""" % (ROOT.as_posix(), json.dumps([[d, a, p] for d, a, p, _ in EX]))
res = json.loads(subprocess.check_output(['node', '-e', js]))
assert all(r['ok'] for r in res)
rows = ''
for (d, a, p, note), r in zip(EX, res):
    rows += ('<tr><td>%s → %s<small>%s</small></td><td class="r">%s</td><td class="r">%d w, %d d</td><td class="r">%d y, %d m, %d d</td><td>%s</td></tr>'
             % (html.escape(r['dl'].split(', ', 1)[1]), html.escape(r['al'].split(', ', 1)[1]), html.escape(note), f"{r['td']:,}", r['w'], r['wr'], r['y'], r['m'], r['d'], html.escape(r['m10'])))

FAQ = [
 ('How many days old am I?', 'Enter your date of birth and leave the “counting to” date blank to use today. The number shown is the count of calendar days from the date of birth to that date, with the day of birth as day 0. Born on 15 June 2000, on 1 January 2026 that is 9,331 days, which is 1,333 weeks and 0 days.'),
 ('Is the day of birth counted?', 'Here the day of birth is day 0, so the number of days equals the difference between the two dates and the next day is day 1. Some people count the day of birth as day 1, which makes every answer one day larger. If you want that count, add 1 to the result.'),
 ('How do I find the date I will be 10,000 days old?', 'Look at the day-count milestones table: day 10,000 of life is the date 10,000 days after the date of birth. The table also shows 1,000, 5,000, 15,000, 20,000, 25,000, 30,000 and 36,500 days. Type any other number of days in the “day count” box to add your own row. For someone born on 15 June 2000 the 10,000th day is 1 November 2027.'),
 ('Why is my age in years not my days divided by 365?', 'A year is 365 or 366 days, so dividing by 365 drifts away from the birthday count. 9,331 days divided by 365 is about 25.6, and 9,331 days divided by 365.25 is about 25.5, while the real age on that date is 25 years, 6 months and 17 days. The calculator counts completed birthdays, then months and days, and shows the total days separately.'),
 ('Do leap days change the number of days?', 'Yes. From 1 January 2000 to 1 January 2001 is 366 days because 2000 was a leap year, and from 1 January 2001 to 1 January 2002 is 365 days. Both are exactly one year of age. The days always include every leap day that fell in between.'),
 ('Are the hours, minutes and seconds exact?', 'No, they are nominal. Only the date is entered, not the time or place of birth, so hours are the number of days times 24, and minutes and seconds follow from that. They are a convenient equivalent, not a measurement of the exact time lived.'),
 ('How is this different from the Date Calculator?', 'The Date Calculator finds the time between any two dates. This page starts from a date of birth and adds what a birth date needs: the age in years, months and days, the days around the next birthday, and the dates of milestone days of life such as the 10,000th day.'),
 ('Is my date of birth stored or sent anywhere?', 'No. The calculation runs entirely in your browser, the date of birth is not uploaded or saved by this page, and it is not added to any analytics event. Closing or refreshing the page clears it. This page also loads Google Tag Manager; data collected by tags depends on its configuration.'),
 ('Which date formats and ranges are supported?', 'DD/MM/YYYY, MM/DD/YYYY or YYYY-MM-DD, chosen with the format selector and written with a 4-digit year. Dates from 1 January 0001 to 31 December 9999 work. Time zones and daylight saving cannot change a result because only calendar dates are used.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)

CHIPS = [
 ('2000-06-15', '2026-01-01', 'feb28', '15 Jun 2000 → 1 Jan 2026'),
 ('1990-06-15', '2025-01-20', 'feb28', '15 Jun 1990 → 20 Jan 2025'),
 ('2000-01-01', '2001-01-01', 'feb28', 'A leap year: 366 days'),
 ('2001-01-01', '2002-01-01', 'feb28', 'A common year: 365 days'),
 ('2000-06-15', '2026-06-15', 'feb28', 'On the 26th birthday'),
 ('2000-02-29', '2026-01-01', 'feb28', '29 Feb 2000 → 1 Jan 2026'),
]
chips = ''.join('<button type="button" class="chipb" data-b="%s" data-a="%s" data-p="%s">%s</button>' % (b, a, p, html.escape(t)) for b, a, p, t in CHIPS)

MODES = [('age-calculator', 'Mode 01 · Exact Age'), ('age-on-date-calculator', 'Mode 02 · Age on Any Date'), ('next-birthday-calculator', 'Mode 03 · Next Birthday'),
         ('age-difference-calculator', 'Mode 04 · Age Difference'), ('age-eligibility-calculator', 'Mode 05 · Age Eligibility'), ('bulk-age-calculator', 'Mode 06 · Bulk Age')]
fm = ''.join('<a class="chip" href="../%s/">%s</a>' % (s, t) for s, t in MODES) + '<a class="chip on" href="../age-in-days-calculator/" aria-current="page">Also · Age in Days</a>'

MAIN = f'''<main id="main" class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Age in Days Calculator</span></li></ol></nav><h1>Age in Days Calculator</h1>
<p class="lede">Find how many days old a person is, from the date of birth to today or to any other date. The result is the exact number of calendar days, with the weeks, completed months and years that go with it, the days since the last birthday and until the next, and the dates of milestone days such as the 10,000th day of life. Everything is worked out in your browser: the date of birth is never uploaded.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span>{fm}</nav>

<section class="card inp" id="calc" aria-label="Age in days inputs">
<div class="grid">
<div><label for="d-fmt" class="ns-l">Date format</label><select id="d-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="d-dob" class="ns-l">Date of birth</label><div class="dwrap"><input id="d-dob" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="d-msg"><span class="dpick"><button type="button" class="btn2" data-pick="d-dob" aria-label="Pick the date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="d-dob"></span></div></div>
<div><label for="d-asof" class="ns-l">Counting to</label><div class="dwrap"><input id="d-asof" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="d-msg"><span class="dpick"><button type="button" class="btn2" data-pick="d-asof" aria-label="Pick the counting date from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="d-asof"></span><button type="button" class="btn2" data-today="d-asof">Today</button></div></div>
</div>
<div class="grid2">
<div><label for="d-n" class="ns-l">Add a day count to the milestones (optional)</label><input id="d-n" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="for example 12345" aria-describedby="d-msg"><p class="note" style="margin:4px 0 0">The table shows the date on which that many days of life are reached.</p></div>
<div><label for="d-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="d-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select><p class="note" style="margin:4px 0 0">Changes only the years, months and days, never the number of days.</p></div>
</div>
<p class="msg" id="d-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div><span class="ns-l">Try</span>{chips}</div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>

<div id="d-out" aria-live="polite"></div>
<section class="card" id="d-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="d-work"></div></section>
<section class="card" id="d-check-card" hidden><h2 style="margin-top:0">Checks</h2><div id="d-check"></div></section>

<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Days old</td><td>The number of calendar days from the date of birth to the counting date. The day of birth is day 0, so the next day is day 1 and the result equals the difference between the two dates. For a count that includes both end dates, add 1.</td></tr>
<tr><td>Leap days</td><td>Every 29 February between the two dates is counted, so a year can be 365 or 366 days. Years are never found by dividing days by 365 or 365.25.</td></tr>
<tr><td>Weeks</td><td>The total days ÷ 7, shown as whole weeks plus the days left over.</td></tr>
<tr><td>Years, months and days</td><td>Completed birthdays first, then whole calendar months and days counted from the last birthday, as in the Exact Age Calculator. 28 February to 31 March is 1 month and 3 days.</td></tr>
<tr><td>29 February birth</td><td>You choose whether the birthday in a common year is 28 February or 1 March. This changes the years, months and days on some dates but never the number of days.</td></tr>
<tr><td>Days since and until a birthday</td><td>Days since the last birthday, and days until the next birthday. On a birthday itself both are 0: the last birthday and the next birthday are today. Before the first birthday the days since are counted from the date of birth.</td></tr>
<tr><td>Day-count milestones</td><td>Day N of life is the date N days after the date of birth. The age shown for that date is the age on that day.</td></tr>
<tr><td>Hours, minutes and seconds</td><td>Nominal: days × 24, × 1,440 and × 86,400. Only a date is entered, so these count whole 24-hour days, not the exact time lived.</td></tr>
<tr><td>Dates</td><td>Whole calendar dates in the Gregorian calendar, extended backwards before 1582, from 0001-01-01 to 9999-12-31. No time of day, no time zone.</td></tr>
<tr><td>Privacy</td><td>The calculation runs in your browser. The date of birth is not uploaded, stored or added to analytics events.</td></tr>
</tbody></table></div></section>

<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Born → counted to</th><th>Days old</th><th>Weeks</th><th>Age</th><th>10,000th day of life</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">Every row on this page is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of date pairs, including every month-end and 29 February case.</p></section>

<section id="how"><h2>How to find how many days old you are</h2>
<p>Subtract the date of birth from the counting date, counting calendar days. Doing it by hand, add up the days left in the birth year, the days in each whole year between, and the days from 1 January to the counting date, remembering that years divisible by 4 have 366 days, except century years not divisible by 400. The calculator does this with exact day numbers, so no month or year length is ever estimated.</p>
<h3>Why the day of birth is day 0</h3>
<p>If the day of birth were day 1, a baby would be one day old at birth and the number of days would not match the difference of the two dates. Counting it as day 0 gives the same number as subtracting the dates, which is how age in days is normally defined. Someone who counts both end dates gets a number one larger.</p>
<h3>Milestone days</h3>
<p>People often like to mark round numbers of days: the 1,000th, 10,000th or 20,000th day of life. Day N is the date N days after the date of birth, so it is found by adding days to the date of birth, not by multiplying years by 365. The 10,000th day falls a little under 27 and a half years after birth, and the 20,000th about 54 and three-quarter years.</p>
<h3>Days, weeks and months</h3>
<p>Weeks are simple: divide the days by 7. Months are not, because they are 28 to 31 days long. That is why the calculator reports completed calendar months from the last birthday rather than dividing the days by 30 or 30.44.</p></section>

<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>

<section id="related"><h2>Related Calculators and Tools</h2><p>This page uses the same engine as the six modes of the Elecmetric Age &amp; Date of Birth Calculator, so the days, years, months and birthdays always agree with them. To check eligibility on a cut-off date use the Age Eligibility mode; to count the days between any two dates use the Date Calculator.<a class="chip" href="../age-calculator/">Age Calculator</a><a class="chip" href="../age-on-date-calculator/">Age on a Specific Date</a><a class="chip" href="../next-birthday-calculator/">Next Birthday Calculator</a><a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a></p></section>

</main>'''

page = SHELL
assert OLD_TITLE in page and OLD_DESC in page
page = page.replace(OLD_TITLE, TITLE).replace(OLD_DESC, DESC)
page = re.sub(r'<!--age-seo:start-->.*?<!--age-seo:end-->', '', page, flags=re.S)   # the SEO pass adds this page's own block
page = page.replace('data-pin-u="calculators/age-calculator/" data-pin-n="Age Calculator (Exact Age, Mode 01)"', 'data-pin-u="calculators/age-in-days-calculator/" data-pin-n="Age in Days Calculator"')
a = page.index('<main id="main" class="w">'); b = page.index('</main>') + len('</main>')
page = page[:a] + MAIN + page[b:]
mark = 'var A=window.ElecAge,$=function(i){return document.getElementById(i)};\nvar FMT=$(\'a-fmt\')'
i = page.index(mark); i = page.rfind('<script>', 0, i) + len('<script>'); j = page.index('</script>', i)
page = page[:i] + UI + page[j:]
assert 'a-fmt' not in page and "'a-dob'" not in page
out = ROOT / 'calculators/age-in-days-calculator/index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(page, encoding='utf8')
print('wrote', out, len(page), 'bytes')
