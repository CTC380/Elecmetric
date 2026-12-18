#!/usr/bin/env python3
"""Builds calculators/geometric-sequence-calculator/index.html (Number Sequence Calculator, Mode 03).
The page shell (head, header, breadcrumb, feedback box, footer, layout script) is taken from the Mode 01 page so both look the same;
the engine (tools/geoseq_engine.js) and the page script (tools/geoseq_client.js) are inlined unchanged.
Run from the repository root:  python3 tools/geoseq_page.py"""
import re, os
SRC = 'calculators/number-sequence-pattern-finder/index.html'
OUT = 'calculators/geometric-sequence-calculator/index.html'
s = open(SRC, encoding='utf-8').read()
eng = open('tools/geoseq_engine.js', encoding='utf-8').read().strip()
cli = open('tools/geoseq_client.js', encoding='utf-8').read().strip()

TITLE = 'Geometric Sequence Calculator | nth Term, Common Ratio &amp; Sum'
DESC = 'Free geometric sequence calculator. Find the common ratio, nth term, number of terms, finite and infinite sums from a list or any three values.'
H1 = 'Geometric Sequence Calculator: nth Term, Common Ratio and Sum'
LEDE = ('Check whether a list of numbers is a geometric sequence and get the common ratio, the nth-term formula, any term, the finite series sum and the infinite sum when it converges, '
        'or enter any three of a₁, r, n, aₙ and Sₙ and solve for the rest. Integers, decimals, fractions and negative ratios are exact, with the working shown. '
        'Discover. Calculate. Visualise.')
JUMP = ('<nav class="jump" aria-label="On this page"><a class="chip" href="#examples">Examples</a><a class="chip" href="#method">How it works</a>'
        '<a class="chip" href="#known">What you know</a><a class="chip" href="#formulas">The formulas</a><a class="chip" href="#rules">Rules and limits</a>'
        '<a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>')

i = s.index('<div id="nsq">')
head = s[:i]
head = head.replace('#nsq', '#gsq')
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head, count=1, flags=re.S)
head = re.sub(r'(<meta name="description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:title" content=")[^"]*(")', r'\g<1>' + TITLE + r'\g<2>', head, count=1)
head = head.replace('data-pin-u="calculators/number-sequence-pattern-finder/"', 'data-pin-u="calculators/geometric-sequence-calculator/"')
head = head.replace('data-pin-n="Number Sequence Pattern Finder"', 'data-pin-n="Geometric Sequence Calculator"')
head = re.sub(r'(<span aria-current="page">)[^<]*(</span>)', r'\g<1>Geometric Sequence Calculator\g<2>', head, count=1)
head = re.sub(r'<h1>.*?</h1>', '<h1>' + H1 + '</h1>', head, count=1, flags=re.S)
head = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">' + LEDE + '</p>', head, count=1, flags=re.S)
head = re.sub(r'<nav class="jump".*?</nav>', JUMP, head, count=1, flags=re.S)
extra = ('#gsq .as-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'
         '#gsq .as-tab{font:600 14px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:8px 16px;min-height:40px;cursor:pointer}'
         '#gsq .as-tab:hover{background:var(--field)}#gsq .as-tab[aria-pressed="true"]{border-color:var(--gold);background:var(--gold-fill)}'
         '#gsq .as-tab:focus-visible{outline:2px solid var(--gold);outline-offset:2px}'
         '#gsq .ns-grid5{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(168px,1fr))}'
         '#gsq .ns-grid{grid-template-columns:1fr 1fr 1fr}'
         '#gsq tr.me th,#gsq tr.me td{background:var(--gold-fill)}#gsq .dt tr.nx td{color:var(--muted)}'
         '#gsq .fmodes{margin:0 0 12px}#gsq .fmodes .ns-l{margin-bottom:6px}'
         '#gsq .hintp{margin:6px 0 0;font-size:13px;color:var(--muted)}#gsq th{text-transform:none;letter-spacing:normal;font-size:13px}#gsq .kind{text-transform:none;letter-spacing:.02em}'
         '#gsq table.kn th{white-space:normal}#gsq table.kn td{font:500 14px var(--mono)}'
         '@media(max-width:700px){#gsq .ns-grid{grid-template-columns:1fr 1fr}}')
marker = '@media print{.jump,.ns-act,.ns-try,header nav{display:none}}</style>'
assert marker in head, 'style marker not found in Mode 01 shell'
head = head.replace(marker, '@media print{.jump,.ns-act,.ns-try,.as-tabs,header nav{display:none}}' + extra + '</style>', 1)

main = r'''<div id="gsq">
<nav class="fmodes" aria-label="Number Sequence Calculator modes"><span class="ns-l">Number Sequence Calculator</span>
<a class="chip" href="../number-sequence-pattern-finder/">Mode 01 · Automatic Pattern Finder</a><a class="chip" href="../arithmetic-sequence-calculator/">Mode 02 · Arithmetic Sequence &amp; Series</a><a class="chip on" href="../geometric-sequence-calculator/" aria-current="page">Mode 03 · Geometric Sequence &amp; Series</a><a class="chip" href="../fibonacci-calculator/">Mode 04 · Fibonacci &amp; Recurrence</a><a class="chip" href="../polynomial-sequence-calculator/">Mode 05 · Polynomial &amp; Finite Differences</a><a class="chip" href="../sequence-generator/">Mode 06 · Generator &amp; Visualiser</a></nav>

<section class="card" aria-label="Geometric sequence and series calculator">
<div class="gs-tabs" role="group" aria-label="How do you want to enter the sequence?"><button type="button" class="gs-tab" id="gs-t1" aria-pressed="true">From a list of terms</button><button type="button" class="gs-tab" id="gs-t2" aria-pressed="false">From known values</button></div>

<div id="gs-p1">
<label class="ns-l" for="gs-in">Terms (integers, decimals or fractions, separated by commas, spaces or new lines; write ? for a missing term)</label>
<textarea id="gs-in" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-describedby="gs-err" placeholder="3, 6, 12, 24, 48">3, 6, 12, 24, 48</textarea>
<div class="ns-grid" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="gs-n">Find term number n</label><input id="gs-n" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="10" aria-describedby="gs-err"></div>
<div class="ns-f"><label class="ns-l" for="gs-n0">Index of the first term</label><input id="gs-n0" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="1" aria-describedby="gs-err"></div>
<div class="ns-f"><label class="ns-l" for="gs-cnt">Next terms to show</label><select id="gs-cnt" class="ns-sel"><option value="0">None</option><option value="3">3</option><option value="5" selected>5</option><option value="10">10</option><option value="20">20</option></select></div></div>
<div class="ns-act"><button type="button" class="btn2" id="gs-go">Calculate</button><button type="button" class="btn2" id="gs-clr">Clear</button></div>
<div class="ns-try" id="examples"><span class="ns-l">Load an example</span><span id="gs-ex1"></span></div>
</div>

<div id="gs-p2" hidden>
<p class="hintp" style="margin:0 0 10px">Fill in any three of the five boxes. The other two are worked out. The term number n counts from the first term, so a₁ is term 1.</p>
<div class="ns-grid5">
<div class="ns-f"><label class="ns-l" for="gs-a1">First term a₁</label><input id="gs-a1" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gs-err"></div>
<div class="ns-f"><label class="ns-l" for="gs-r">Common ratio r</label><input id="gs-r" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gs-err"></div>
<div class="ns-f"><label class="ns-l" for="gs-nn">Number of terms n</label><input id="gs-nn" class="ns-in" type="text" inputmode="numeric" autocomplete="off" aria-describedby="gs-err"></div>
<div class="ns-f"><label class="ns-l" for="gs-an">Last term aₙ</label><input id="gs-an" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gs-err"></div>
<div class="ns-f"><label class="ns-l" for="gs-sn">Sum of n terms Sₙ</label><input id="gs-sn" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gs-err"></div></div>
<div class="ns-act"><button type="button" class="btn2" id="gs-solve">Solve</button><button type="button" class="btn2" id="gs-clr2">Clear</button></div>
<div class="ns-try"><span class="ns-l">Load an example</span><span id="gs-ex2"></span></div>
</div>
<p class="note ns-msg" id="gs-err" role="status"></p>
</section>

<div id="gsq-out" aria-live="polite"></div>
</div>

<section id="method"><h2>How the calculator works</h2>
<p>A geometric sequence multiplies by the same number, the common ratio r, to get from each term to the next. The calculator has two ways in.</p>
<ul><li><b>From a list of terms.</b> The first two known terms fix r (a square root or cube root is taken exactly when the known terms are not neighbours), and every other known term you entered is tested against it. If one does not fit, the calculator says so and shows the ratios instead of guessing. A <code>?</code> marks a missing term, for example <code>2, ?, ?, 54</code> gives 2, 6, 18, 54.</li>
<li><b>From known values.</b> Two relations tie the five quantities together: aₙ = a₁rⁿ⁻¹ and Sₙ = a₁(1 − rⁿ)/(1 − r). Any three of a₁, r, n, aₙ and Sₙ fix the rest in nearly every case, so you can start from whichever three you have.</li></ul>
<p>Every number is held as an exact fraction, so a ratio such as 1/3 is never rounded. Only numbers too large to write out (over about 3,000 digits) are shown as approximations, and they are marked ≈.</p></section>

<section id="known"><h2>What you know and what you get</h2>
<div class="tw"><table class="kn"><thead><tr><th scope="col">You know</th><th scope="col">You find</th><th scope="col">How</th></tr></thead><tbody>
<tr><td>a₁, r, n</td><td>aₙ, Sₙ</td><td>aₙ = a₁rⁿ⁻¹, then Sₙ = a₁(1 − rⁿ)/(1 − r)</td></tr>
<tr><td>a₁, r, aₙ</td><td>n, Sₙ</td><td>rⁿ⁻¹ = aₙ/a₁ must be a whole power of r</td></tr>
<tr><td>a₁, r, Sₙ</td><td>n, aₙ</td><td>rⁿ = 1 − (1 − r)Sₙ/a₁ must be a whole power of r</td></tr>
<tr><td>a₁, n, aₙ</td><td>r, Sₙ</td><td>r = (aₙ/a₁)^(1/(n−1)), exact when it is rational (two answers ± when n − 1 is even)</td></tr>
<tr><td>a₁, n, Sₙ</td><td>r, aₙ</td><td>rational roots of 1 + r + … + rⁿ⁻¹ = Sₙ/a₁ (up to 200 terms)</td></tr>
<tr><td>a₁, aₙ, Sₙ</td><td>r, n</td><td>r = (Sₙ − a₁)/(Sₙ − aₙ), then n as above</td></tr>
<tr><td>r, n, aₙ</td><td>a₁, Sₙ</td><td>a₁ = aₙ/rⁿ⁻¹</td></tr>
<tr><td>r, n, Sₙ</td><td>a₁, aₙ</td><td>a₁ = Sₙ(1 − r)/(1 − rⁿ)</td></tr>
<tr><td>r, aₙ, Sₙ</td><td>a₁, n</td><td>a₁ = Sₙ(1 − r) + r·aₙ, then n as above</td></tr>
<tr><td>n, aₙ, Sₙ</td><td>a₁, r</td><td>exact for n = 1 and n = 2 only; for more terms enter a₁ or r as well</td></tr></tbody></table></div>
<p>If you fill in four or five boxes, the extra values must agree with the solution; if they do not, the calculator tells you which one disagrees.</p></section>

<section id="formulas"><h2>The formulas</h2>
<ul><li>nth term: aₙ = a₁rⁿ⁻¹. For 3, 6, 12, 24, 48 this is aₙ = 3 × 2ⁿ⁻¹.</li>
<li>Common ratio: r = aₙ/aₙ₋₁ (any term divided by the one before), or r = (aₙ/a₁)^(1/(n−1)) from two terms.</li>
<li>Sum of n terms: Sₙ = a₁(1 − rⁿ)/(1 − r) = a₁(rⁿ − 1)/(r − 1) when r ≠ 1, and Sₙ = n·a₁ when r = 1.</li>
<li>Infinite sum: S∞ = a₁/(1 − r), only when |r| &lt; 1. If |r| ≥ 1 (and a₁ ≠ 0) the series does not converge.</li>
<li>Each term squared equals the product of its neighbours: aₖ² = aₖ₋₁ × aₖ₊₁.</li>
<li>Behaviour: |r| &gt; 1 grows without limit, 0 &lt; |r| &lt; 1 shrinks towards 0, and a negative r makes the signs alternate.</li></ul></section>

<section id="rules"><h2>Rules and limits</h2><ul>
<li><b>Indexing.</b> In the list mode the index of your first term can be 0, 1 or any whole number from −1000 to 1000, and the formula follows that choice. In the known-values mode the first term is term 1.</li>
<li><b>Sequence versus series.</b> The terms are the sequence; the series sum adds them. The sum row states which indices it covers.</li>
<li><b>r = 1 and r = 0.</b> With r = 1 every term equals a₁ and Sₙ = n·a₁. With r = 0 the terms are a₁, 0, 0, … and every sum equals a₁. Both are handled separately because the usual sum formula does not apply (r = 1) or hides the zeros (r = 0). A ratio of −1 gives a₁, −a₁, a₁, … with sums a₁ and 0 alternately.</li>
<li><b>One answer or two.</b> When the known terms are two or four (an even number of) steps apart, r and −r fit equally well, for example a₁ = 2 and a₃ = 18 give r = 3 or r = −3. The calculator shows both.</li>
<li><b>The number of terms is a whole number.</b> When n comes from a last term or a sum, the answer must be a whole number of 1 or more. If the value you gave is not a whole power of r, the calculator says so instead of rounding.</li>
<li><b>Exact roots.</b> A ratio found from a root is shown only when it is a rational number; if aₙ/a₁ is not a perfect power of a fraction, no rational ratio exists and the calculator says so.</li>
<li><b>Large numbers.</b> Terms and sums are computed directly from the formulas, not by adding term by term, and term numbers up to 1,000,000,000 are accepted. When a power would have more than about 3,000 digits, the value is given as an approximation in scientific notation (marked ≈). For r = 1, 0 or −1 results are always exact.</li>
<li><b>Limits.</b> 2 to 60 terms in the list mode. Finding r from a sum is exact for up to 200 terms.</li>
<li><b>Prediction, not forecasting.</b> This continues an exact geometric rule. It is not statistical forecasting of noisy data, and compound growth in finance needs the actual rate and period conventions.</li>
<li><b>Privacy.</b> The calculation runs in your browser; nothing you type is sent anywhere.</li></ul></section>

<section id="faq"><h2>Questions</h2>
<h3>How do I find the nth term of a geometric sequence?</h3><p>Use aₙ = a₁rⁿ⁻¹. For 3, 6, 12, 24, 48 the ratio is 2, so the 8th term is 3 × 2⁷ = 384.</p>
<h3>How do I find the sum of a geometric series?</h3><p>Use Sₙ = a₁(1 − rⁿ)/(1 − r). For the first 8 terms of 3, 6, 12, … the sum is 3 × (2⁸ − 1)/(2 − 1) = 765.</p>
<h3>When does an infinite geometric series have a sum?</h3><p>Only when |r| &lt; 1, and then S∞ = a₁/(1 − r). For 12, 6, 3, 1.5, … the ratio is 1/2, so the sum is 12/(1/2) = 24.</p>
<h3>How do I find the common ratio?</h3><p>Divide a term by the one before it: 6/3 = 2. From two terms further apart, take a root: if a₁ = 3 and a₈ = 384, then r⁷ = 128, so r = 2.</p>
<h3>How do I find the number of terms?</h3><p>Find how many times r multiplies a₁ to reach aₙ. For 2, 6, 18, …, 1458 the ratio is 3 and 1458/2 = 729 = 3⁶, so n − 1 = 6 and n = 7.</p>
<h3>What does a negative ratio do?</h3><p>The signs alternate. For 2, −4, 8, −16 the ratio is −2, and the 5th term is 2 × (−2)⁴ = 32.</p>
<h3>Why can there be two ratios?</h3><p>Because an even power hides the sign. If a₁ = 2 and a₃ = 18, then r² = 9, so r = 3 (2, 6, 18) or r = −3 (2, −6, 18). The calculator shows both.</p>
<h3>What do r = 1 and r = 0 mean?</h3><p>With r = 1 every term is the same and Sₙ = n·a₁. With r = 0 the sequence is a₁, 0, 0, … and every sum is a₁.</p>
<h3>What does the question mark do?</h3><p>It marks a term you do not know. In 2, ?, ?, 54 the ratio satisfies r³ = 27, so r = 3 and the missing terms are 6 and 18. At least two terms must be known.</p></section>

<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../number-sequence-pattern-finder/">Number Sequence Pattern Finder (Mode 01)</a><a class="chip" href="../arithmetic-sequence-calculator/">Arithmetic Sequence Calculator (Mode 02)</a><a class="chip" href="../fraction-arithmetic/">Fraction Calculator</a><a class="chip" href="../ratio-calculator/">Ratio Calculator</a><a class="chip" href="../exponent-laws-calculator/">Exponent Laws</a><a class="chip" href="../percentage-calculator/">Percentage Calculator</a><a class="chip" href="../engineering-mathematics/">Engineering Mathematics</a><a class="chip" href="../../converters/index.html">Conversion Centre</a></p></section>

'''
j = s.index('</main>'); k = s.index('<script>\n/* Elecmetric Number Sequence Calculator, Mode 01')
post = s[j:k]
t = s.index('<script id="layout-standard-js">')
tail = s[t:]
out = head + main + post + '<script>\n' + eng + '\n</script>\n<script>\n' + cli + '\n</script>\n' + tail
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(out)
print('wrote', OUT, len(out), 'bytes')
