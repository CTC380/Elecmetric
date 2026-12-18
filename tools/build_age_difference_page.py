"""Builds calculators/age-difference-calculator/index.html (Age Calculator, Mode 04: Age Difference).
Shell from calculators/date-calculator/index.html; inlines tools/age_engine.js and tools/age_difference_ui.js; examples come from the engine.
Run from the repo root:  python3 tools/build_age_difference_page.py"""
import html, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/date-calculator/index.html').read_text(encoding='utf8')
ENGINE = (ROOT / 'tools/age_engine.js').read_text(encoding='utf8'); UI = (ROOT / 'tools/age_difference_ui.js').read_text(encoding='utf8')
TITLE = 'Age Difference Calculator | Gap Between Two Dates of Birth'
DESC = 'Find the exact age difference between two people in years, months and days from their dates of birth, who is older, the gap in days and weeks, and both ages today. Private, in your browser.'
EX = [('2000-06-15', '2002-11-25', 'feb28', None), ('1985-03-10', '2015-03-10', 'feb28', None), ('1990-01-31', '1990-03-01', 'feb28', None), ('1995-12-31', '1996-01-01', 'feb28', None),
      ('2000-02-29', '2001-02-28', 'feb28', None), ('2000-02-29', '2001-02-28', 'mar1', None), ('2001-05-20', '2001-05-20', 'feb28', None)]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([a,b,p])=>{const r=A.ageDifference({a:A.parseDate(a,'ymd'),b:A.parseDate(b,'ymd'),asOf:null,feb29:p});
return {y:r.gap.years,m:r.gap.months,d:r.gap.days,td:r.gapDays,older:r.older,al:A.longDate(A.parseDate(a,'ymd')),bl:A.longDate(A.parseDate(b,'ymd')),ok:r.checksOk}})))""" % (ROOT.as_posix(), json.dumps(EX))
res = json.loads(subprocess.check_output(['node', '-e', js])); assert all(r['ok'] for r in res)
def tag(d1, d2, p): return ' · ' + ('1 Mar rule' if p == 'mar1' else '28 Feb rule') if d1.endswith('-02-29') or d2.endswith('-02-29') else ''
rows = ''.join('<tr><td>%s<small>%s</small></td><td>%s</td><td class="r">%s</td><td class="r">%s</td></tr>'
  % (html.escape(r['al'].split(', ', 1)[1]), html.escape(tag(a, b, p).strip(' ·')), html.escape(r['bl'].split(', ', 1)[1]),
     'same day' if r['older'] == 'same' else '%d y, %d m, %d d' % (r['y'], r['m'], r['d']), f"{r['td']:,}") for (a, b, p, _), r in zip(EX, res))
FAQ = [
 ('How do I calculate the age difference between two people?', 'Take the two dates of birth. The exact gap is the age the older person was on the day the younger person was born, counted as completed years, whole months and days. For 15 June 2000 and 25 November 2002 the gap is 2 years, 5 months and 10 days, which is 893 days.'),
 ('Is the age difference the same as the difference of their ages?', 'Not always in whole years. If one person has had a birthday this year and the other has not, the two ages in years can differ by one more or one less than the exact gap. The page shows both so you can see why.'),
 ('Does the gap change over time?', 'No. The gap between two dates of birth is fixed forever. Only each person’s age changes, so the gap is the same today and in 20 years.'),
 ('Who counts as older?', 'The person with the earlier date of birth, even if it is only one day earlier. If both dates are the same, neither is older and the gap is zero.'),
 ('How are the months and days of the gap counted?', 'From the older person’s last birthday before the younger person was born, whole calendar months are counted, then the days, using the last day of a shorter month where needed. It follows the same rules as the Exact Age calculator.'),
 ('What happens when someone was born on 29 February?', 'You choose whether a 29 February birthday is counted on 28 February or on 1 March in common years. It can move the months and days of the gap by a day, and the page notes it when a 29 February date is entered. The total days between the dates never depends on the rule.'),
 ('What are the ages as of a date for?', 'The two ages are shown on the date you choose, today by default, so you can see both ages next to the gap. A person who has not been born yet on that date is shown as not born yet.'),
 ('What does “reaches the older person’s age” mean?', 'It is the date on which the younger person completes the age that the older person has on the reference date. For example, a 24-year-old reaches 26 two years later. It is a way to see how far behind in years the younger person is.'),
 ('Can I enter names?', 'Yes, names are optional labels used only in the result on your screen. They are not saved or sent anywhere, and they disappear when you close or refresh the page.'),
 ('Is my data stored or sent anywhere?', 'No. The dates and names stay in your browser. Nothing is uploaded, stored or added to analytics events.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)
CH = [('2000-06-15', '2002-11-25', 'feb28', 'Siblings: 15 Jun 2000 and 25 Nov 2002'), ('1985-03-10', '2015-03-10', 'feb28', 'Parent and child: exactly 30 years'), ('1995-12-31', '1996-01-01', 'feb28', 'One day apart'),
      ('1990-01-31', '1990-03-01', 'feb28', 'Month-end births'), ('2000-02-29', '2001-02-28', 'feb28', '29 Feb 2000 and 28 Feb 2001 (28 Feb rule)'), ('2000-02-29', '2001-02-28', 'mar1', '29 Feb 2000 and 28 Feb 2001 (1 Mar rule)'), ('2001-05-20', '2001-05-20', 'feb28', 'Same date of birth')]
chips = ''.join('<button type="button" class="chipb" data-a="%s" data-b="%s" data-p="%s">%s</button>' % (a, b, p, html.escape(t)) for a, b, p, t in CH)
MAIN = f"""<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Age Difference Calculator</span></li></ol></nav><h1>Age Difference Calculator</h1>
<p class="lede">Find the exact age difference between two people from their dates of birth: the gap in years, months and days, who is older, the gap in total months, weeks and days, and both ages on a date you choose. Everything is worked out in your browser and nothing is uploaded.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span><a class="chip" href="../age-calculator/">Mode 01 · Exact Age</a><a class="chip" href="../age-on-date-calculator/">Mode 02 · Age on Any Date</a><a class="chip" href="../next-birthday-calculator/">Mode 03 · Next Birthday</a><a class="chip on" href="../age-difference-calculator/" aria-current="page">Mode 04 · Age Difference</a><a class="chip" href="../age-eligibility-calculator/">Mode 05 · Age Eligibility</a><a class="chip" href="../bulk-age-calculator/">Mode 06 · Bulk Age</a><a class="chip" href="../age-in-days-calculator/">Also · Age in Days</a></nav>
<section class="card inp" id="calc" aria-label="Age difference inputs">
<div class="grid">
<div><label for="d-fmt" class="ns-l">Date format</label><select id="d-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="d-asof" class="ns-l">Show the ages on</label><div class="dwrap"><input id="d-asof" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="d-msg"><span class="dpick"><button type="button" class="btn2" data-pick="d-asof" aria-label="Pick the date from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="d-asof"></span><button type="button" class="btn2" data-today="d-asof">Today</button></div></div>
<div><label for="d-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="d-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select></div>
</div>
<div class="grid2">
<div><label for="d-na" class="ns-l">Person A name (optional)</label><input id="d-na" class="in" maxlength="30" autocomplete="off" placeholder="Person A"><label for="d-da" class="ns-l" style="margin-top:8px">Person A date of birth</label><div class="dwrap"><input id="d-da" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="d-msg"><span class="dpick"><button type="button" class="btn2" data-pick="d-da" aria-label="Pick Person A date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="d-da"></span></div></div>
<div><label for="d-nb" class="ns-l">Person B name (optional)</label><input id="d-nb" class="in" maxlength="30" autocomplete="off" placeholder="Person B"><label for="d-db" class="ns-l" style="margin-top:8px">Person B date of birth</label><div class="dwrap"><input id="d-db" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="d-msg"><span class="dpick"><button type="button" class="btn2" data-pick="d-db" aria-label="Pick Person B date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="d-db"></span></div></div>
</div>
<p class="msg" id="d-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="swap">Swap A and B</button><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div><span class="ns-l">Try</span>{chips}</div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>
<div id="d-out" aria-live="polite"></div>
<section class="card" id="d-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="d-work"></div></section>
<section class="card" id="d-check-card" hidden><h2 style="margin-top:0">Checks</h2><div id="d-check"></div></section>
<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Who is older</td><td>The person with the earlier date of birth, even by one day. Equal dates give a gap of zero.</td></tr>
<tr><td>Exact gap</td><td>The age of the older person on the younger person’s date of birth: completed years, then whole calendar months and days from the last birthday. It never changes with time.</td></tr>
<tr><td>Total days and weeks</td><td>Calendar days between the two dates of birth, with weeks and the remaining days. This does not depend on any rule.</td></tr>
<tr><td>Ages on a date</td><td>Each person’s age on the chosen date, counted from their own birthdays. A person born after that date is shown as not born yet.</td></tr>
<tr><td>Difference in completed years</td><td>The two ages in whole years subtracted. It can be one more or one less than the years of the exact gap.</td></tr>
<tr><td>29 February birth</td><td>You choose 28 February (default) or 1 March for common years; leap years use 29 February. It can move the months and days of the gap by a day.</td></tr>
<tr><td>Dates and privacy</td><td>Gregorian dates from 0001-01-01 to 9999-12-31, no time of day or time zone. Names and dates stay in your browser.</td></tr>
</tbody></table></div></section>
<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Person A born</th><th>Person B born</th><th>Exact gap</th><th>Total days</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">Every row is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of pairs of dates, including 29 February births.</p></section>
<section id="how"><h2>How to find the age difference</h2>
<p>Put the two dates of birth in order. The older person is the one born first. The gap is that person’s age on the day the other was born: the birthdays completed, the whole months since the last one, and the days left. The total days are simply the number of days between the two dates.</p>
<h3>Why the years of the gap and the difference of the ages can differ</h3>
<p>Two people born 2 years and 5 months apart are 2 years apart in age for part of the year and 3 years apart for the rest, depending on whose birthday comes first. The exact gap does not change; the two ages in whole years do.</p></section>
<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 04 of the Elecmetric Age &amp; Date of Birth Calculator, built on the same engine as the other modes.<a class="chip" href="../age-calculator/">Age Calculator (Exact Age)</a><a class="chip" href="../age-on-date-calculator/">Age on a Specific Date</a><a class="chip" href="../next-birthday-calculator/">Next Birthday Calculator</a><a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a><a class="chip" href="../ratio-calculator/">Ratio Calculator</a></p></section>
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
out = ROOT / 'calculators/age-difference-calculator/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf8'); print('wrote', out, len(page))
