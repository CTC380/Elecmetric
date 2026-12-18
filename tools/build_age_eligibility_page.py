"""Builds calculators/age-eligibility-calculator/index.html (Age Calculator, Mode 05: Age Eligibility and Cut-off).
Shell from calculators/date-calculator/index.html; inlines tools/age_engine.js and tools/age_eligibility_ui.js; examples come from the engine.
Run from the repo root:  python3 tools/build_age_eligibility_page.py"""
import html, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
SHELL = (ROOT / 'calculators/date-calculator/index.html').read_text(encoding='utf8')
ENGINE = (ROOT / 'tools/age_engine.js').read_text(encoding='utf8'); UI = (ROOT / 'tools/age_eligibility_ui.js').read_text(encoding='utf8')
TITLE = 'Age Eligibility Calculator | Age Limit &amp; Cut-off Date Check'
DESC = 'Check age eligibility on a cut-off date for any minimum and maximum age you enter, with relaxation. See the age on the date and the date-of-birth range that qualifies. Private, in your browser.'
EX = [  # (min, max, rule, relax, cut-off, label)
    (18, 27, 'under', 0, '2026-01-01', 'not completed 27'), (18, 27, 'upto', 0, '2026-01-01', 'up to 27 years'), (18, 27, 'under', 5, '2026-01-01', 'not completed 27, +5 relaxation'),
    (21, 30, 'under', 0, '2026-03-31', 'not completed 30'), (18, 25, 'upto', 0, '2026-07-01', 'up to 25 years'), (18, None, 'under', 0, '2026-01-01', 'minimum only'), (None, 35, 'under', 0, '2026-01-01', 'maximum only')]
js = """const A=require('%s/tools/age_engine.js');const ex=%s;
console.log(JSON.stringify(ex.map(([mn,mx,ru,rl,c])=>{const r=A.eligibility({dob:A.parseDate('2000-01-01','ymd'),cutoff:A.parseDate(c,'ymd'),min:mn,max:mx,rule:ru,relax:rl});
return {from:r.openFrom?null:A.longDate(A.fromDays(r.dobFrom)),to:r.dobTo===null?null:A.longDate(A.fromDays(r.dobTo)),cut:A.longDate(A.parseDate(c,'ymd')),ok:r.checksOk}})))""" % (ROOT.as_posix(), json.dumps(EX))
res = json.loads(subprocess.check_output(['node', '-e', js])); assert all(r['ok'] for r in res)
def short(x): return html.escape(x.split(', ', 1)[1]) if x else 'no limit'
def lim(mn, mx, ru, rl):
    p = []
    if mn is not None: p.append('at least %d' % mn)
    if mx is not None: p.append(('up to %d' if ru == 'upto' else 'not completed %d') % mx)
    return ', '.join(p) + (' (+%d years relaxation)' % rl if rl else '')
rows = ''.join('<tr><td>%s</td><td>%s</td><td>%s</td><td>%s</td></tr>' % (lim(mn, mx, ru, rl), short(r['cut']), short(r['from']), short(r['to'])) for (mn, mx, ru, rl, c, _), r in zip(EX, res))
FAQ = [
 ('How do I check age eligibility on a cut-off date?', 'Enter the date of birth, the cut-off date (the “age as on” date) and the minimum and maximum age. The calculator works out the exact age on the cut-off date and compares the completed years with your limits. It also lists the dates of birth that qualify.'),
 ('What does “age as on” a date mean?', 'It is the date on which the age is measured, not today’s date. A person who is 26 years 11 months today may be 27 years old on a later cut-off date, so the answer depends on the date.'),
 ('What is the difference between “not completed 27 years” and “up to 27 years”?', 'Notices word the maximum differently. “Must not have completed 27 years” means the 27th birthday must fall after the cut-off date. “Up to 27 years” is read as allowing any age until the 28th birthday. They differ by a whole year of birth dates, so choose the wording in your notice. The page says when the choice changes the result.'),
 ('How is a relaxation applied?', 'The relaxation in years is added to the maximum age before the check. A maximum of 27 with a 5-year relaxation is checked as 32. Relaxations for categories and service are set by the notice; this page applies only the number of years you enter.'),
 ('Is the minimum age “completed” years?', 'Yes. The person must have completed the minimum number of years on or before the cut-off date. Someone whose 18th birthday is on the cut-off date has completed 18 years and meets an 18-year minimum.'),
 ('What is the eligible date-of-birth range?', 'It is the range of birth dates that meet your limits on the cut-off date, the way notices often state it, for example born on or after 2 January 1999 and on or before 1 January 2008.'),
 ('What are the eligible cut-off dates for this person?', 'They are the dates on which this person would meet your limits: from the day the minimum age is reached to the day before the maximum is passed. It shows how long the person stays inside the limits.'),
 ('Does this page know my exam or job notification?', 'No. It does not contain any exam, recruitment or admission rules. It applies only the limits you type. Always confirm the cut-off date, the wording of the age limit and the relaxations in the official notice.'),
 ('What happens for a 29 February birth?', 'You choose whether the birthday in a common year is on 28 February or on 1 March. It matters only if a limit falls exactly around that birthday.'),
 ('Is my data stored or sent anywhere?', 'No. The calculation runs in your browser. Nothing is uploaded, stored or added to analytics events.'),
]
faq = ''.join('<h3>%s</h3><p>%s</p>\n' % (html.escape(q), html.escape(a)) for q, a in FAQ)
CH = [('2000-06-15', '2026-01-01', 18, 27, 'under', 0, 'feb28', '18–27, not completed 27, as on 1 Jan 2026'), ('1999-01-01', '2026-01-01', 18, 27, 'under', 0, 'feb28', 'Completes 27 on the cut-off date'),
      ('1999-01-01', '2026-01-01', 18, 27, 'upto', 0, 'feb28', 'Same date, “up to 27” wording'), ('2008-01-02', '2026-01-01', 18, 27, 'under', 0, 'feb28', 'One day short of 18'),
      ('1990-05-05', '2026-01-01', 18, 27, 'under', 5, 'feb28', 'Over age, with 5 years relaxation'), ('2008-07-20', '2026-03-31', 21, 30, 'under', 0, 'feb28', 'Too young for a 31 Mar cut-off')]
chips = ''.join('<button type="button" class="chipb" data-s="%s" data-c="%s" data-mn="%d" data-mx="%d" data-r="%s" data-l="%d" data-p="%s">%s</button>' % (d, c, mn, mx, ru, rl, p, html.escape(t)) for d, c, mn, mx, ru, rl, p, t in CH)
MAIN = f"""<main class="w"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="../../">Home</a></li><li><a href="../../categories/everyday-life-home/">Everyday Life &amp; Home</a></li><li><a href="../../categories/everyday-life-home/#date">Date</a></li><li><span aria-current="page">Age Eligibility Calculator</span></li></ol></nav><h1>Age Eligibility Calculator</h1>
<p class="lede">Check whether a person meets a minimum and maximum age on a cut-off date. You enter the limits, the cut-off date and any relaxation in years. The calculator shows the exact age on that date, the verdict, the range of dates of birth that qualify, and the dates on which this person stays within the limits. It applies only the limits you type and knows no notifications. Everything is worked out in your browser.</p>
<nav class="jump" aria-label="On this page"><a class="chip" href="#rules">Rules this calculator follows</a><a class="chip" href="#examples">Worked examples</a><a class="chip" href="#how">How it works</a><a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>
<nav class="fmodes" aria-label="Age Calculator modes"><span class="ns-l">Age &amp; Date of Birth Calculator</span><a class="chip" href="../age-calculator/">Mode 01 · Exact Age</a><a class="chip" href="../age-on-date-calculator/">Mode 02 · Age on Any Date</a><a class="chip" href="../next-birthday-calculator/">Mode 03 · Next Birthday</a><a class="chip" href="../age-difference-calculator/">Mode 04 · Age Difference</a><a class="chip on" href="../age-eligibility-calculator/" aria-current="page">Mode 05 · Age Eligibility</a><a class="chip" href="../bulk-age-calculator/">Mode 06 · Bulk Age</a><a class="chip" href="../age-in-days-calculator/">Also · Age in Days</a></nav>
<section class="card inp" id="calc" aria-label="Age eligibility inputs">
<div class="grid">
<div><label for="e-fmt" class="ns-l">Date format</label><select id="e-fmt" class="sel"><option value="dmy" selected>DD/MM/YYYY</option><option value="mdy">MM/DD/YYYY</option><option value="ymd">YYYY-MM-DD</option></select></div>
<div><label for="e-dob" class="ns-l">Date of birth</label><div class="dwrap"><input id="e-dob" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="e-msg"><span class="dpick"><button type="button" class="btn2" data-pick="e-dob" aria-label="Pick the date of birth from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="e-dob"></span></div></div>
<div><label for="e-cut" class="ns-l">Cut-off date (age as on)</label><div class="dwrap"><input id="e-cut" class="in" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="e-msg"><span class="dpick"><button type="button" class="btn2" data-pick="e-cut" aria-label="Pick the cut-off date from a calendar">&#128197;</button><input type="date" tabindex="-1" aria-hidden="true" data-for="e-cut"></span><button type="button" class="btn2" data-today="e-cut">Today</button></div></div>
</div>
<div class="grid">
<div><label for="e-min" class="ns-l">Minimum age (completed years)</label><input id="e-min" class="in" inputmode="numeric" maxlength="3" value="18" autocomplete="off"></div>
<div><label for="e-max" class="ns-l">Maximum age (years)</label><input id="e-max" class="in" inputmode="numeric" maxlength="3" value="27" autocomplete="off"></div>
<div><label for="e-rel" class="ns-l">Relaxation (years added to the maximum)</label><input id="e-rel" class="in" inputmode="numeric" maxlength="2" value="0" autocomplete="off"><div style="margin-top:6px"><button type="button" class="chipb" data-rel="0">0</button><button type="button" class="chipb" data-rel="3">3</button><button type="button" class="chipb" data-rel="5">5</button><button type="button" class="chipb" data-rel="10">10</button></div></div>
</div>
<div class="grid2">
<div><label for="e-rule" class="ns-l">How the maximum age is worded</label><select id="e-rule" class="sel"><option value="under" selected>Must not have completed the maximum age</option><option value="upto">May be up to the maximum age (any months and days)</option></select><p class="note" style="margin:4px 0 0">Notices word this differently, so choose the wording of yours.</p></div>
<div><label for="e-p29" class="ns-l">Birthday of a 29 February birth, in a common year</label><select id="e-p29" class="sel"><option value="feb28" selected>28 February</option><option value="mar1">1 March</option></select><label for="e-label" class="ns-l" style="margin-top:8px">Label (optional)</label><input id="e-label" class="in" maxlength="60" autocomplete="off" placeholder="for example the post or course"></div>
</div>
<p class="msg" id="e-msg" role="status" aria-live="polite"></p>
<div class="act"><button type="button" class="btn2" data-act="reset">Reset</button><button type="button" class="btn2" data-act="clear">Clear all</button></div>
<div><span class="ns-l">Try</span>{chips}</div>
<noscript><p class="note">This calculator needs JavaScript. Nothing is sent anywhere.</p></noscript>
</section>
<div id="e-out" aria-live="polite"></div>
<section class="card" id="e-work-card" hidden><h2 style="margin-top:0">Working</h2><div id="e-work"></div></section>
<section class="card" id="e-check-card" hidden><h2 style="margin-top:0">Checks</h2><div id="e-check"></div></section>
<section id="rules"><h2>Rules this calculator follows</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Calculation, Convention used"><table><thead><tr><th>Calculation</th><th>Convention used</th></tr></thead><tbody>
<tr><td>Limits come from you</td><td>The page contains no exam, recruitment or admission rules. It checks only the minimum age, maximum age and relaxation you enter, on the cut-off date you enter.</td></tr>
<tr><td>Age on the cut-off date</td><td>Completed birthdays on or before the cut-off date. A person is a year older on the day of the birthday itself.</td></tr>
<tr><td>Minimum age</td><td>Eligible only if the person has completed at least that many years on the cut-off date.</td></tr>
<tr><td>Maximum age, “must not have completed N”</td><td>Eligible only if completed years are less than N. A person who completes N years on the cut-off date is over the limit.</td></tr>
<tr><td>Maximum age, “up to N”</td><td>Eligible while completed years are N or less, so any months and days after the N-th birthday are allowed until the (N+1)-th birthday.</td></tr>
<tr><td>Relaxation</td><td>Whole years added to the maximum age before the check. Month and day relaxations are not applied: add them to the notice’s limit yourself or check the official notice.</td></tr>
<tr><td>Eligible dates of birth</td><td>The earliest and latest birth dates that satisfy the limits on the cut-off date, found with the same rules, so they always agree with the verdict.</td></tr>
<tr><td>29 February birth</td><td>You choose 28 February (default) or 1 March for common years; leap years use 29 February.</td></tr>
<tr><td>Dates and privacy</td><td>Gregorian dates from 0001-01-01 to 9999-12-31, no time of day or time zone. Nothing is uploaded, stored or added to analytics events.</td></tr>
</tbody></table></div></section>
<section id="examples"><h2>Worked examples</h2>
<div class="tw" tabindex="0" role="region" aria-label="Scrollable table of worked examples"><table><thead><tr><th>Limits entered</th><th>Cut-off date</th><th>Born on or after</th><th>Born on or before</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="note">Every row is produced by the same engine as the calculator, and the engine is checked against an independent implementation on thousands of cases. The limits above are only examples and are not taken from any notification.</p></section>
<section id="how"><h2>How to check age eligibility</h2>
<p>Find the age on the cut-off date, not today’s date. Compare the completed years with the limits: at least the minimum, and below the maximum under the wording of your notice. If the person is just outside, look at the date-of-birth range: it shows exactly which birth dates qualify and how close the person is.</p>
<h3>“Not completed 27” and “up to 27”</h3>
<p>The first excludes anyone who completes 27 years on or before the cut-off date. The second allows anyone who has not yet completed 28 years. The same person can pass one and fail the other, so the page tells you when the wording matters.</p>
<h3>Relaxation</h3>
<p>A relaxation of N years moves the maximum age up by N years. It is applied before the check and is reflected in the allowed range of birth dates.</p></section>
<section id="faq"><h2>Frequently Asked Questions</h2>
{faq}</section>
<section id="related"><h2>Related Calculators and Tools</h2><p>This is Mode 05 of the Elecmetric Age &amp; Date of Birth Calculator, built on the same engine as the other modes.<a class="chip" href="../age-calculator/">Age Calculator (Exact Age)</a><a class="chip" href="../age-on-date-calculator/">Age on a Specific Date</a><a class="chip" href="../next-birthday-calculator/">Next Birthday Calculator</a><a class="chip" href="../age-difference-calculator/">Age Difference Calculator</a><a class="chip" href="../date-calculator/">Date Calculator</a><a class="chip" href="../add-subtract-date-calculator/">Add or Subtract Days from a Date Calculator</a></p></section>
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
out = ROOT / 'calculators/age-eligibility-calculator/index.html'; out.parent.mkdir(exist_ok=True); out.write_text(page, encoding='utf8'); print('wrote', out, len(page))
