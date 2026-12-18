"""Builds calculators/next-birthday-calculator/index.html (Age Calculator, Mode 03: Next Birthday).
Shell from calculators/date-calculator/index.html; inlines tools/age_engine.js and tools/next_birthday_ui.js; examples come from the engine.
Run from the repo root:  python3 tools/build_next_birthday_page.py"""
import html, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/date-calculator/index.html').read_text(encoding='utf8')
ENGINE = (ROOT / 'tools/age_engine.js').read_text(encoding='utf8'); UI = (ROOT / 'tools/next_birthday_ui.js').read_text(encoding='utf8')
TITLE = 'Next Birthday Calculator | Days Until Your Birthday &amp; Weekday'
DESC = 'Find your next birthday date, the weekday it falls on, the days, weeks, months and days left, the age you turn, and your upcoming birthdays. Handles 29 February. Private, in your browser.'
EX = [('2000-06-15', '2026-12-02', 'feb28'), ('2000-06-15', '2026-06-15', 'feb28'), ('2000-06-15', '2026-06-14', 'feb28'), ('1990-12-31', '2026-12-02', 'feb28'),
      ('2000-02-29', '2026-12-02', 'feb28'), ('2000-02-29', '2026-12-02', 'mar1'), ('2000-02-29', '2027-12-02', 'feb28'), ('2026-12-02', '2026-12-02', 'feb28')]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([d,a,p])=>{const dob=A.parseDate(d,'ymd'),as=A.parseDate(a,'ymd');const nb=A.nextBirthdays(dob.days,as.days,1,p)[0],cd=A.countdown(as.days,nb.day);
return {nb:A.longDate(nb.date),away:nb.away,m:cd.months,d:cd.days,t:nb.turning,dl:A.longDate(dob),al:A.longDate(as)}})))""" % (ROOT.as_posix(), json.dumps(EX))
res = json.loads(subprocess.check_output(['node', '-e', js]))
def tag(d, p):
    return ' · ' + ('1 Mar rule' if p == 'mar1' else '28 Feb rule') if d.endswith('-02-29') else ''
rows = ''.join('<tr><td>%s<small>born%s</small></td><td>%s</td><td>%s<small>%s</small></td><td class="r">%s</td><td class="r">%d m, %d d</td><td class="r">%d</td></tr>'
  % (html.escape(r['dl'].split(', ', 1)[1]), tag(d, p), html.escape(r['al'].split(', ', 1)[1]), html.escape(r['nb'].split(', ', 1)[1]), html.escape(r['nb'].split(', ', 1)[0]), f"{r['away']:,}", r['m'], r['d'], r['t']) for (d, a, p), r in zip(EX, res))
FAQ = [
 ('How do I calculate the days until my next birthday?', 'Find the first date on or after today that has the same day and month as your date of birth, then count the days between today and that date. The calculator also shows the weekday it falls on and the age you will turn.'),
 ('What if my birthday is today?', 'Then the next birthday is today and the countdown shows 0 days. The page says it is the birthday and the age shown is already the new age. The list of upcoming birthdays starts with today and continues with the following years.'),
 ('What if I was born on 29 February?', 'Common years have no 29 February, so you choose whether the birthday is on 28 February or on 1 March in those years. In leap years it is 29 February. The calculator lists the next birthdays under the rule you pick, so you can see how the date changes.'),
 ('How are the months and days to go counted?', 'From the counting date, whole calendar months are added while they still fall on or before the birthday, then the remaining days are counted. If a month is shorter, the last day of that month is used.'),
 ('Which weekday will my birthday fall on?', 'The weekday is worked out from the exact date, so it is correct for every year in the list, including leap years. The table of upcoming birthdays shows the weekday for each one, so you can see which years fall on a weekend.'),
 ('Can I count from a date other than today?', 'Yes. Type any date in the “Counting from” box, for example the first day of a holiday, and the page shows the next birthday after that date. Leave it blank to use today.'),
 ('What are the life-day milestones?', 'They show the dates when you reach day 1,000, 5,000, 10,000, 15,000, 20,000, 25,000 and 30,000 of life. Day 0 is the date of birth, so day 10,000 is the date of birth plus 10,000 days. These are fun round numbers, not official dates.'),
 ('Does the calculator use my birth time or time zone?', 'No. It uses calendar dates only, so time zones and daylight saving cannot move the result by a day.'),
 ('Is my date of birth saved or sent anywhere?', 'No. Everything is calculated in your browser. The date of birth is not uploaded, stored or added to analytics events.'),
 ('How is this different from the exact age calculator?', 'The Exact Age calculator tells you how old someone is. This one looks forward: when the next birthday is, how long to wait, and the birthdays after it. Both use the same date engine and always agree.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)
CH = [('2000-06-15', '2026-12-02', 'feb28', '15 Jun 2000, from 2 Dec 2026'), ('2000-06-15', '2026-06-15', 'feb28', 'Birthday today'), ('2000-06-15', '2026-06-14', 'feb28', 'The day before'),
      ('1990-12-31', '2026-12-02', 'feb28', '31 Dec birthday'), ('2000-02-29', '2026-12-02', 'feb28', '29 Feb 2000 (28 Feb rule)'), ('2000-02-29', '2026-12-02', 'mar1', '29 Feb 2000 (1 Mar rule)'),
      ('2030-01-01', '2026-01-01', 'feb28', 'Born after the counting date')]
chips = ''.join('<button type="button" class="chipb" data-b="%s" data-a="%s" data-p="%s">%s</button>' % (b, a, p, html.escape(t)) for b, a, p, t in CH)
MAIN = f'''<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Next Birthday Calculator</span></li></ol></nav><h1>Next Birthday Calculator</h1>
<p class="lede">Find the date of the next birthday, the weekday it falls on, how many days, weeks, months and days are left, and the age that is reached. See the list of upcoming birthdays with their weekdays, and the dates of round life-day milestones. Everything is worked out in your browser and nothing is uploaded.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span><a class="chip" href="../age-calculator/">Mode 01 · Exact Age</a><a class="chip" href="../age-on-date-calculator/">Mode 02 · Age on Any Date</a><a class="chip on" href="../next-birthday-calculator/" aria-current="page">Mode 03 · Next Birthday</a><a class="chip" href="../age-difference-calculator/">Mode 04 · Age Difference</a><a class="chip" href="../age-eligibility-calculator/">Mode 05 · Age Eligibility</a><a class="chip" href="../bulk-age-calculator/">Mode 06 · Bulk Age</a><a class="chip" href="../age-in-days-calculator/">Also · Age in Days</a></nav>
<section class="card inp" id="calc" aria-label="Next birthday inputs">
<div class="grid">
<div><label for="n-fmt" class="ns-l">Date format</label><select id="n-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="n-dob" class="ns-l">Date of birth</label><div class="dwrap"><input id="n-dob" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="n-msg"><span class="dpick"><button type="button" class="btn2" data-pick="n-dob" aria-label="Pick the date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="n-dob"></span></div></div>
<div><label for="n-asof" class="ns-l">Counting from</label><div class="dwrap"><input id="n-asof" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="n-msg"><span class="dpick"><button type="button" class="btn2" data-pick="n-asof" aria-label="Pick the counting date from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="n-asof"></span><button type="button" class="btn2" data-today="n-asof">Today</button></div></div>
</div>
<div class="grid2">
<div><label for="n-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="n-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select><p class="note" style="margin:4px 0 0">Used only when the date of birth is 29 February.</p></div>
<div><label for="n-count" class="ns-l">Upcoming birthdays to list</label><select id="n-count" class="sel"><option value="5">5</option><option value="10" selected>10</option><option value="20">20</option></select></div>
</div>
<p class="msg" id="n-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div><span class="ns-l">Try</span>{chips}</div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>
<div id="n-out" aria-live="polite"></div>
<section class="card" id="n-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="n-work"></div></section>
<section class="card" id="n-check-card" hidden><h2 style="margin-top:0">Checks</h2><div id="n-check"></div></section>
<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Next birthday</td><td>The first birthday on or after the counting date, always in a year after the year of birth. If the counting date is a birthday, that is the next birthday and the countdown is 0 days.</td></tr>
<tr><td>Days to go</td><td>Calendar days from the counting date to the birthday; the counting date itself is not included.</td></tr>
<tr><td>Months and days to go</td><td>Whole calendar months counted forward from the counting date (the last day of a shorter month is used when needed), then the remaining days.</td></tr>
<tr><td>29 February birth</td><td>You choose 28 February (default) or 1 March for common years; in leap years the birthday is 29 February.</td></tr>
<tr><td>Weekday</td><td>Calculated from the exact date in the Gregorian calendar, so it is correct in leap years.</td></tr>
<tr><td>Life-day milestones</td><td>Date of birth plus 1,000, 5,000, 10,000, 15,000, 20,000, 25,000 or 30,000 days. Day 0 is the date of birth.</td></tr>
<tr><td>Dates and privacy</td><td>Dates from 0001-01-01 to 9999-12-31; no time of day and no time zone. Nothing is uploaded, stored or added to analytics events.</td></tr>
</tbody></table></div></section>
<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Born</th><th>Counting from</th><th>Next birthday</th><th>Days to go</th><th>Months, days</th><th>Turns</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">Every row is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of cases, including every 29 February case.</p></section>
<section id="how"><h2>How to find the next birthday</h2>
<p>Take the day and month of the date of birth and place them in the current year. If that date is before the counting date, use the following year instead. The days to go are the difference between the two dates, and the age reached is the birthday year minus the birth year.</p>
<h3>29 February</h3><p>Only leap years have a 29 February. In other years the birthday is counted on 28 February or 1 March, as you choose, so the list of upcoming birthdays shows exactly where the date lands each year.</p>
<h3>Weekdays</h3><p>A date moves one weekday later each common year and two after a leap day, which is why a birthday does not fall on the same weekday every year. The upcoming-birthdays table shows each weekday.</p></section>
<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 03 of the Elecmetric Age &amp; Date of Birth Calculator, built on the same engine as the other modes.<a class="chip" href="../age-calculator/">Age Calculator (Exact Age)</a><a class="chip" href="../age-on-date-calculator/">Age on a Specific Date</a><a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a><a class="chip" href="../basic-calculator/">Basic Calculator</a></p></section>
</main>'''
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
out = ROOT / 'calculators/next-birthday-calculator/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf8'); print('wrote', out, len(page))
