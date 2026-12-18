#!/usr/bin/env python3
"""Builds calculators/arithmetic-sequence-calculator/index.html (Number Sequence Calculator, Mode 02).
The page shell (head, header, breadcrumb, feedback box, footer, layout script) is taken from the Mode 01 page so both look the same;
the engine (tools/arithseq_engine.js) and the page script (tools/arithseq_client.js) are inlined unchanged.
Run from the repository root:  python3 tools/arithseq_page.py"""
import re, os
SRC = 'calculators/number-sequence-pattern-finder/index.html'
OUT = 'calculators/arithmetic-sequence-calculator/index.html'
s = open(SRC, encoding='utf-8').read()
eng = open('tools/arithseq_engine.js', encoding='utf-8').read().strip()
cli = open('tools/arithseq_client.js', encoding='utf-8').read().strip()

TITLE = 'Arithmetic Sequence Calculator | nth Term, Common Difference &amp; Sum'
DESC = 'Free arithmetic sequence calculator. Find the common difference, nth term, number of terms and sum from a list or any three values, with the working shown.'
H1 = 'Arithmetic Sequence Calculator: nth Term, Common Difference and Sum'
LEDE = ('Check whether a list of numbers is an arithmetic sequence and get the common difference, the nth-term formula, any term and the series sum, '
        'or enter any three of a₁, d, n, aₙ and Sₙ and solve for the rest, including the number of terms from a sum. Integers, decimals, fractions and negative '
        'numbers are exact, and the working is shown. Discover. Calculate. Visualise.')
JUMP = ('<nav class="jump" aria-label="On this page"><a class="chip" href="#examples">Examples</a><a class="chip" href="#method">How it works</a>'
        '<a class="chip" href="#known">What you know</a><a class="chip" href="#formulas">The formulas</a><a class="chip" href="#rules">Rules and limits</a>'
        '<a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>')

i = s.index('<div id="nsq">')
head = s[:i]
head = head.replace('#nsq', '#asq')
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head, count=1, flags=re.S)
head = re.sub(r'(<meta name="description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:title" content=")[^"]*(")', r'\g<1>' + TITLE + r'\g<2>', head, count=1)
head = head.replace('data-pin-u="calculators/number-sequence-pattern-finder/"', 'data-pin-u="calculators/arithmetic-sequence-calculator/"')
head = head.replace('data-pin-n="Number Sequence Pattern Finder"', 'data-pin-n="Arithmetic Sequence Calculator"')
head = re.sub(r'(<span aria-current="page">)[^<]*(</span>)', r'\g<1>Arithmetic Sequence Calculator\g<2>', head, count=1)
head = re.sub(r'<h1>.*?</h1>', '<h1>' + H1 + '</h1>', head, count=1, flags=re.S)
head = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">' + LEDE + '</p>', head, count=1, flags=re.S)
head = re.sub(r'<nav class="jump".*?</nav>', JUMP, head, count=1, flags=re.S)
extra = ('#asq .as-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'
         '#asq .as-tab{font:600 14px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:8px 16px;min-height:40px;cursor:pointer}'
         '#asq .as-tab:hover{background:var(--field)}#asq .as-tab[aria-pressed="true"]{border-color:var(--gold);background:var(--gold-fill)}'
         '#asq .as-tab:focus-visible{outline:2px solid var(--gold);outline-offset:2px}'
         '#asq .ns-grid5{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(168px,1fr))}'
         '#asq .ns-grid{grid-template-columns:1fr 1fr 1fr}'
         '#asq tr.me th,#asq tr.me td{background:var(--gold-fill)}#asq .dt tr.nx td{color:var(--muted)}'
         '#asq .fmodes{margin:0 0 12px}#asq .fmodes .ns-l{margin-bottom:6px}'
         '#asq .hintp{margin:6px 0 0;font-size:13px;color:var(--muted)}#asq th{text-transform:none;letter-spacing:normal;font-size:13px}#asq .kind{text-transform:none;letter-spacing:.02em}'
         '#asq table.kn th{white-space:normal}#asq table.kn td{font:500 14px var(--mono)}'
         '@media(max-width:700px){#asq .ns-grid{grid-template-columns:1fr 1fr}}')
marker = '@media print{.jump,.ns-act,.ns-try,header nav{display:none}}</style>'
assert marker in head, 'style marker not found in Mode 01 shell'
head = head.replace(marker, '@media print{.jump,.ns-act,.ns-try,.as-tabs,header nav{display:none}}' + extra + '</style>', 1)

main = r'''<div id="asq">
<nav class="fmodes" aria-label="Number Sequence Calculator modes"><span class="ns-l">Number Sequence Calculator</span>
<a class="chip" href="../number-sequence-pattern-finder/">Mode 01 · Automatic Pattern Finder</a><a class="chip on" href="../arithmetic-sequence-calculator/" aria-current="page">Mode 02 · Arithmetic Sequence &amp; Series</a><a class="chip" href="../geometric-sequence-calculator/">Mode 03 · Geometric Sequence &amp; Series</a><a class="chip" href="../fibonacci-calculator/">Mode 04 · Fibonacci &amp; Recurrence</a><a class="chip" href="../polynomial-sequence-calculator/">Mode 05 · Polynomial &amp; Finite Differences</a><a class="chip" href="../sequence-generator/">Mode 06 · Generator &amp; Visualiser</a></nav>

<section class="card" aria-label="Arithmetic sequence and series calculator">
<div class="as-tabs" role="group" aria-label="How do you want to enter the sequence?"><button type="button" class="as-tab" id="as-t1" aria-pressed="true">From a list of terms</button><button type="button" class="as-tab" id="as-t2" aria-pressed="false">From known values</button></div>

<div id="as-p1">
<label class="ns-l" for="as-in">Terms (integers, decimals or fractions, separated by commas, spaces or new lines; write ? for a missing term)</label>
<textarea id="as-in" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-describedby="as-err" placeholder="2, 5, 8, 11, 14">2, 5, 8, 11, 14</textarea>
<div class="ns-grid" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="as-n">Find term number n</label><input id="as-n" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="10" aria-describedby="as-err"></div>
<div class="ns-f"><label class="ns-l" for="as-n0">Index of the first term</label><input id="as-n0" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="1" aria-describedby="as-err"></div>
<div class="ns-f"><label class="ns-l" for="as-cnt">Next terms to show</label><select id="as-cnt" class="ns-sel"><option value="0">None</option><option value="3">3</option><option value="5" selected>5</option><option value="10">10</option><option value="20">20</option></select></div></div>
<div class="ns-act"><button type="button" class="btn2" id="as-go">Calculate</button><button type="button" class="btn2" id="as-clr">Clear</button></div>
<div class="ns-try" id="examples"><span class="ns-l">Load an example</span><span id="as-ex1"></span></div>
</div>

<div id="as-p2" hidden>
<p class="hintp" style="margin:0 0 10px">Fill in any three of the five boxes. The other two are worked out. The term number n counts from the first term, so a₁ is term 1.</p>
<div class="ns-grid5">
<div class="ns-f"><label class="ns-l" for="as-a1">First term a₁</label><input id="as-a1" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="as-err"></div>
<div class="ns-f"><label class="ns-l" for="as-d">Common difference d</label><input id="as-d" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="as-err"></div>
<div class="ns-f"><label class="ns-l" for="as-nn">Number of terms n</label><input id="as-nn" class="ns-in" type="text" inputmode="numeric" autocomplete="off" aria-describedby="as-err"></div>
<div class="ns-f"><label class="ns-l" for="as-an">Last term aₙ</label><input id="as-an" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="as-err"></div>
<div class="ns-f"><label class="ns-l" for="as-sn">Sum of n terms Sₙ</label><input id="as-sn" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="as-err"></div></div>
<div class="ns-act"><button type="button" class="btn2" id="as-solve">Solve</button><button type="button" class="btn2" id="as-clr2">Clear</button></div>
<div class="ns-try"><span class="ns-l">Load an example</span><span id="as-ex2"></span></div>
</div>
<p class="note ns-msg" id="as-err" role="status"></p>
</section>

<div id="asq-out" aria-live="polite"></div>
</div>

<section id="method"><h2>How the calculator works</h2>
<p>An arithmetic sequence adds the same number, the common difference d, to get from each term to the next. The calculator has two ways in.</p>
<ul><li><b>From a list of terms.</b> The first two known terms fix d, and every other known term you entered is tested against it. If one does not fit, the calculator says so and shows the differences instead of guessing. A <code>?</code> marks a missing term, which is filled in from the others, for example <code>2, ?, ?, 11</code> gives 2, 5, 8, 11.</li>
<li><b>From known values.</b> Two relations tie the five quantities together: aₙ = a₁ + (n − 1)d and Sₙ = (n/2)(a₁ + aₙ). Any three of a₁, d, n, aₙ and Sₙ fix the other two, so you can start from whichever three you have.</li></ul>
<p>Every number is held as an exact fraction (a decimal such as 0.1 is 1/10, never a rounded binary number), so there is no rounding and no tolerance in any result.</p></section>

<section id="known"><h2>What you know and what you get</h2>
<div class="tw"><table class="kn"><thead><tr><th scope="col">You know</th><th scope="col">You find</th><th scope="col">How</th></tr></thead><tbody>
<tr><td>a₁, d, n</td><td>aₙ, Sₙ</td><td>aₙ = a₁ + (n − 1)d, then Sₙ = (n/2)(a₁ + aₙ)</td></tr>
<tr><td>a₁, d, aₙ</td><td>n, Sₙ</td><td>n = (aₙ − a₁)/d + 1, which must be a whole number</td></tr>
<tr><td>a₁, d, Sₙ</td><td>n, aₙ</td><td>solve (d/2)n² + (a₁ − d/2)n − Sₙ = 0 for a whole n</td></tr>
<tr><td>a₁, n, aₙ</td><td>d, Sₙ</td><td>d = (aₙ − a₁)/(n − 1)</td></tr>
<tr><td>a₁, n, Sₙ</td><td>aₙ, d</td><td>aₙ = 2Sₙ/n − a₁, then d as above</td></tr>
<tr><td>a₁, aₙ, Sₙ</td><td>n, d</td><td>n = 2Sₙ/(a₁ + aₙ), then d as above</td></tr>
<tr><td>d, n, aₙ</td><td>a₁, Sₙ</td><td>a₁ = aₙ − (n − 1)d</td></tr>
<tr><td>d, n, Sₙ</td><td>a₁, aₙ</td><td>a₁ = Sₙ/n − (n − 1)d/2</td></tr>
<tr><td>d, aₙ, Sₙ</td><td>n, a₁</td><td>solve (d/2)n² − (aₙ + d/2)n + Sₙ = 0 for a whole n</td></tr>
<tr><td>n, aₙ, Sₙ</td><td>a₁, d</td><td>a₁ = 2Sₙ/n − aₙ, then d as above</td></tr></tbody></table></div>
<p>If you fill in four or five boxes, the extra values must agree with the solution; if they do not, the calculator tells you which one disagrees.</p></section>

<section id="formulas"><h2>The formulas</h2>
<ul><li>nth term: aₙ = a₁ + (n − 1)d, which is the straight-line form aₙ = dn + (a₁ − d). For 2, 5, 8, 11, 14 this is aₙ = 3n − 1.</li>
<li>Common difference: d = aₙ − aₙ₋₁, or d = (aₙ − a₁)/(n − 1) from any two terms.</li>
<li>Sum of n terms: Sₙ = (n/2)(a₁ + aₙ) = (n/2)[2a₁ + (n − 1)d]. The first form is the average of the first and last term times the number of terms.</li>
<li>Number of terms: n = (aₙ − a₁)/d + 1.</li>
<li>Each term is the average of its neighbours: aₖ = (aₖ₋₁ + aₖ₊₁)/2.</li>
<li>Infinite series: the partial sums grow without limit unless every term is 0, so an arithmetic series does not converge.</li></ul></section>

<section id="rules"><h2>Rules and limits</h2><ul>
<li><b>Indexing.</b> In the list mode the index of your first term can be set to 0, 1 or any whole number from −1000 to 1000, and the formula and the nth term follow that choice. In the known-values mode the first term is term 1.</li>
<li><b>Sequence versus series.</b> The terms are the sequence; the series sum adds them. The sum row states which indices it covers.</li>
<li><b>The number of terms is a whole number.</b> When n comes from a sum or a last term, the answer must be a whole number of 1 or more. If it is not, the value you gave cannot be a term (or a partial sum) of that sequence, and the calculator says so instead of rounding.</li>
<li><b>One answer or two.</b> A sum can be reached at two different term counts when the sequence passes through zero, for example a₁ = 10, d = −2, Sₙ = 30 gives n = 5 and n = 6. Both are shown.</li>
<li><b>Values that do not fix the sequence.</b> A common difference of 0, a single term, or a₁ + aₙ = 0 can leave n or d open. The calculator says which one is open.</li>
<li><b>Limits.</b> 2 to 60 terms in the list mode. The term number n can be up to 1,000,000,000; terms and sums are computed directly from the formulas, not by adding term by term.</li>
<li><b>Prediction, not forecasting.</b> This continues an exact arithmetic rule. It is not statistical forecasting of noisy data.</li>
<li><b>Privacy.</b> The calculation runs in your browser; nothing you type is sent anywhere.</li></ul></section>

<section id="faq"><h2>Questions</h2>
<h3>How do I find the nth term of an arithmetic sequence?</h3><p>Use aₙ = a₁ + (n − 1)d. For 2, 5, 8, 11, 14 the common difference is 3, so the 10th term is 2 + 9 × 3 = 29 and the general formula is aₙ = 3n − 1.</p>
<h3>How do I find the sum of an arithmetic series?</h3><p>Use Sₙ = (n/2)(a₁ + aₙ). For the first 10 terms of 2, 5, 8, … the 10th term is 29, so S₁₀ = (10/2)(2 + 29) = 155.</p>
<h3>How do I find the number of terms?</h3><p>Use n = (aₙ − a₁)/d + 1. For 7, 11, 15, …, 99 the common difference is 4, so n = (99 − 7)/4 + 1 = 24.</p>
<h3>How do I find the common difference?</h3><p>Subtract any term from the next one, or use d = (aₙ − a₁)/(n − 1). If a₁ = 5 and the 8th term is 47, then d = (47 − 5)/7 = 6.</p>
<h3>Is a given number a term of the sequence?</h3><p>It is if n = (value − a₁)/d + 1 is a whole number of 1 or more. For 3, 7, 11, … and the value 100, n = (100 − 3)/4 + 1 = 25.25, so 100 is not a term. For 99, n = 25, so it is.</p>
<h3>What is the sum of the numbers from 1 to 100?</h3><p>This is an arithmetic series with a₁ = 1, d = 1 and n = 100, so S₁₀₀ = (100/2)(1 + 100) = 5050.</p>
<h3>Can the same sum give two values of n?</h3><p>Yes. For a₁ = 10, d = −2 and Sₙ = 30, five terms (10 + 8 + 6 + 4 + 2) and six terms (the same plus 0) both give 30. The calculator shows both answers.</p>
<h3>What does the question mark do?</h3><p>It marks a term you do not know. In 2, ?, ?, 11 the known terms fix d = 3, so the missing terms are 5 and 8. At least two terms must be known, and a third known term lets the calculator test the rule.</p>
<h3>How is an arithmetic sequence different from a geometric one?</h3><p>An arithmetic sequence adds a constant each time; a geometric sequence multiplies by a constant. To find out which rule a list follows, or whether it follows another, use the <a href="../number-sequence-pattern-finder/">Automatic Pattern Finder</a>.</p></section>

<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../number-sequence-pattern-finder/">Number Sequence Pattern Finder (Mode 01)</a><a class="chip" href="../fraction-arithmetic/">Fraction Calculator</a><a class="chip" href="../ratio-calculator/">Ratio Calculator</a><a class="chip" href="../exponent-laws-calculator/">Exponent Laws</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a><a class="chip" href="../gcf-calculator/">GCF Calculator (Multiple Number GCF, Mode 01)</a><a class="chip" href="../engineering-mathematics/">Engineering Mathematics</a><a class="chip" href="../../converters/index.html">Conversion Centre</a></p></section>

'''
j = s.index('</main>'); k = s.index('<script>\n/* Elecmetric Number Sequence Calculator, Mode 01')
post = s[j:k]
t = s.index('<script id="layout-standard-js">')
tail = s[t:]
out = head + main + post + '<script>\n' + eng + '\n</script>\n<script>\n' + cli + '\n</script>\n' + tail
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(out)
print('wrote', OUT, len(out), 'bytes')
