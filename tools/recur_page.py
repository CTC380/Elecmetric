#!/usr/bin/env python3
"""Builds calculators/fibonacci-calculator/index.html (Number Sequence Calculator, Mode 04).
The page shell (head, header, breadcrumb, feedback box, footer, layout script) is taken from the Mode 01 page so both look the same;
the engine (tools/recur_engine.js) and the page script (tools/recur_client.js) are inlined unchanged.
Run from the repository root:  python3 tools/recur_page.py"""
import re, os
SRC = 'calculators/number-sequence-pattern-finder/index.html'
OUT = 'calculators/fibonacci-calculator/index.html'
s = open(SRC, encoding='utf-8').read()
eng = open('tools/recur_engine.js', encoding='utf-8').read().strip()
cli = open('tools/recur_client.js', encoding='utf-8').read().strip()

TITLE = 'Fibonacci Calculator | nth Term, Custom Recurrence &amp; Sum'
DESC = 'Free Fibonacci calculator and second-order recurrence solver. Generate terms, find the nth term and sum, or find p and q from a list of terms.'
H1 = 'Fibonacci and Recurrence Calculator: nth Term, Sequence and Sum'
LEDE = ('Generate the Fibonacci sequence, Lucas, Pell and other Fibonacci-type sequences, or solve your own second-order recurrence aₙ = p·aₙ₋₁ + q·aₙ₋₂ from two starting values. '
        'Get any term and the sum exactly (even thousands of digits), the characteristic roots, the closed form and the golden-ratio limit, or find p and q from a list of terms. '
        'Discover. Calculate. Visualise.')
JUMP = ('<nav class="jump" aria-label="On this page"><a class="chip" href="#examples">Examples</a><a class="chip" href="#method">How it works</a>'
        '<a class="chip" href="#known">What you know</a><a class="chip" href="#formulas">The formulas</a><a class="chip" href="#rules">Rules and limits</a>'
        '<a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>')

i = s.index('<div id="nsq">')
head = s[:i]
head = head.replace('#nsq', '#rcq')
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head, count=1, flags=re.S)
head = re.sub(r'(<meta name="description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:title" content=")[^"]*(")', r'\g<1>' + TITLE + r'\g<2>', head, count=1)
head = head.replace('data-pin-u="calculators/number-sequence-pattern-finder/"', 'data-pin-u="calculators/fibonacci-calculator/"')
head = head.replace('data-pin-n="Number Sequence Pattern Finder"', 'data-pin-n="Fibonacci and Recurrence Calculator"')
head = re.sub(r'(<span aria-current="page">)[^<]*(</span>)', r'\g<1>Fibonacci Calculator\g<2>', head, count=1)
head = re.sub(r'<h1>.*?</h1>', '<h1>' + H1 + '</h1>', head, count=1, flags=re.S)
head = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">' + LEDE + '</p>', head, count=1, flags=re.S)
head = re.sub(r'<nav class="jump".*?</nav>', JUMP, head, count=1, flags=re.S)
extra = ('#rcq .as-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'
         '#rcq .as-tab{font:600 14px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:8px 16px;min-height:40px;cursor:pointer}'
         '#rcq .as-tab:hover{background:var(--field)}#rcq .as-tab[aria-pressed="true"]{border-color:var(--gold);background:var(--gold-fill)}'
         '#rcq .as-tab:focus-visible{outline:2px solid var(--gold);outline-offset:2px}'
         '#rcq .ns-grid5{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(168px,1fr))}'
         '#rcq .ns-grid{grid-template-columns:1fr 1fr 1fr}'
         '#rcq tr.me th,#rcq tr.me td{background:var(--gold-fill)}#rcq .dt tr.nx td{color:var(--muted)}'
         '#rcq .fmodes{margin:0 0 12px}#rcq .fmodes .ns-l{margin-bottom:6px}'
         '#rcq .hintp{margin:6px 0 0;font-size:13px;color:var(--muted)}#rcq th{text-transform:none;letter-spacing:normal;font-size:13px}#rcq .kind{text-transform:none;letter-spacing:.02em}'
         '#rcq table.kn th{white-space:normal}#rcq table.kn td{font:500 14px var(--mono)}'
         '#rcq .digits{font:500 12px var(--mono);word-break:break-all;max-height:220px;overflow:auto;margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--field)}#rcq details summary{cursor:pointer;color:var(--link,inherit);font-size:13px;margin-top:6px}'
         '@media(max-width:700px){#rcq .ns-grid{grid-template-columns:1fr 1fr}}')
marker = '@media print{.jump,.ns-act,.ns-try,header nav{display:none}}</style>'
assert marker in head, 'style marker not found in Mode 01 shell'
head = head.replace(marker, '@media print{.jump,.ns-act,.ns-try,.as-tabs,header nav{display:none}}' + extra + '</style>', 1)

main = r'''<div id="rcq">
<nav class="fmodes" aria-label="Number Sequence Calculator modes"><span class="ns-l">Number Sequence Calculator</span>
<a class="chip" href="../number-sequence-pattern-finder/">Mode 01 · Automatic Pattern Finder</a><a class="chip" href="../arithmetic-sequence-calculator/">Mode 02 · Arithmetic Sequence &amp; Series</a><a class="chip" href="../geometric-sequence-calculator/">Mode 03 · Geometric Sequence &amp; Series</a><a class="chip on" href="../fibonacci-calculator/" aria-current="page">Mode 04 · Fibonacci &amp; Recurrence</a><a class="chip" href="../polynomial-sequence-calculator/">Mode 05 · Polynomial &amp; Finite Differences</a><a class="chip" href="../sequence-generator/">Mode 06 · Generator &amp; Visualiser</a></nav>

<section class="card" aria-label="Fibonacci and recurrence calculator">
<div class="as-tabs" role="group" aria-label="How do you want to enter the sequence?"><button type="button" class="as-tab" id="rc-t1" aria-pressed="true">Generate from a recurrence</button><button type="button" class="as-tab" id="rc-t2" aria-pressed="false">Find p and q from terms</button></div>

<div id="rc-p1">
<p class="hintp" style="margin:0 0 10px">Each term is built from the two before it: <b>aₙ = p·aₙ₋₁ + q·aₙ₋₂</b>. Fibonacci is p = 1, q = 1 starting 0, 1.</p>
<div class="ns-f" style="margin-bottom:12px"><label class="ns-l" for="rc-pre">Preset</label><select id="rc-pre" class="ns-sel"></select></div>
<div class="ns-grid5">
<div class="ns-f"><label class="ns-l" for="rc-a0">Initial term 1</label><input id="rc-a0" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-a1">Initial term 2</label><input id="rc-a1" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-p">Coefficient p</label><input id="rc-p" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-q">Coefficient q</label><input id="rc-q" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="rc-err"></div></div>
<div class="ns-grid" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="rc-n0">Index of initial term 1</label><input id="rc-n0" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="0" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-n">Desired term number n</label><input id="rc-n" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="14" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-cnt">Number of terms to show</label><input id="rc-cnt" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="15" aria-describedby="rc-err"></div></div>
<div class="ns-act"><button type="button" class="btn2" id="rc-go">Calculate</button><button type="button" class="btn2" id="rc-clr">Clear</button></div>
</div>

<div id="rc-p2" hidden>
<label class="ns-l" for="rc-in">Terms (at least four, separated by commas, spaces or new lines)</label>
<textarea id="rc-in" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-describedby="rc-err" placeholder="0, 1, 1, 2, 3, 5, 8, 13">0, 1, 1, 2, 3, 5, 8, 13</textarea>
<div class="ns-grid" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="rc-n0b">Index of the first term</label><input id="rc-n0b" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="0" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-nb">Desired term number n</label><input id="rc-nb" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="20" aria-describedby="rc-err"></div>
<div class="ns-f"><label class="ns-l" for="rc-cntb">Number of terms to show</label><input id="rc-cntb" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="15" aria-describedby="rc-err"></div></div>
<div class="ns-act"><button type="button" class="btn2" id="rc-go2">Find the recurrence</button><button type="button" class="btn2" id="rc-clr2">Clear</button></div>
<div class="ns-try" id="examples"><span class="ns-l">Load an example</span><span id="rc-ex2"></span></div>
</div>
<p class="note ns-msg" id="rc-err" role="status"></p>
</section>

<div id="rcq-out" aria-live="polite"></div>
</div>

<section id="method"><h2>How the calculator works</h2>
<p>A second-order linear recurrence builds every term from the two before it: aₙ = p·aₙ₋₁ + q·aₙ₋₂. Two starting values and the coefficients p and q fix the whole sequence. Fibonacci is the case p = 1, q = 1 starting 0, 1; changing the starting values or coefficients gives the Lucas, Pell and Jacobsthal numbers and any custom Fibonacci-type sequence.</p>
<ul><li><b>Generate from a recurrence.</b> Enter the two starting values, p and q, the term number you want and how many terms to list. Fractions and decimals are accepted, and p or q may be 0 or negative.</li>
<li><b>Find p and q from terms.</b> Enter at least four terms. The first four give two equations, which fix p and q exactly; every further term is then checked against them, so a list that is not a second-order recurrence is refused.</li></ul>
<p>The listed terms come from the recurrence itself. A far-off term and the sum are computed with a 3×3 matrix raised to a power by repeated squaring, so the 100,000th Fibonacci number needs only about 17 squarings rather than 100,000 additions. All values are exact integers or fractions with no rounding.</p></section>

<section id="known"><h2>Presets and special cases</h2>
<div class="tw"><table class="kn"><thead><tr><th scope="col">Sequence</th><th scope="col">Start</th><th scope="col">p</th><th scope="col">q</th><th scope="col">First terms</th></tr></thead><tbody>
<tr><td>Fibonacci</td><td>0, 1</td><td>1</td><td>1</td><td>0, 1, 1, 2, 3, 5, 8, 13</td></tr>
<tr><td>Lucas</td><td>2, 1</td><td>1</td><td>1</td><td>2, 1, 3, 4, 7, 11, 18, 29</td></tr>
<tr><td>Pell</td><td>0, 1</td><td>2</td><td>1</td><td>0, 1, 2, 5, 12, 29, 70, 169</td></tr>
<tr><td>Jacobsthal</td><td>0, 1</td><td>1</td><td>2</td><td>0, 1, 1, 3, 5, 11, 21, 43</td></tr>
<tr><td>Custom Fibonacci-type</td><td>2, 3</td><td>1</td><td>1</td><td>2, 3, 5, 8, 13, 21, 34, 55</td></tr>
<tr><td>Arithmetic sequence</td><td>any a₀, a₁</td><td>2</td><td>−1</td><td>1, 3, 5, 7, 9, 11, …</td></tr>
<tr><td>Geometric sequence</td><td>any a₀, a₁ = r·a₀</td><td>r</td><td>0</td><td>1, 3, 9, 27, 81, …</td></tr></tbody></table></div>
<p>The calculator points out when your values reduce to an arithmetic or geometric sequence and names the standard sequences it recognises.</p></section>

<section id="formulas"><h2>The formulas</h2>
<ul><li>Recurrence: aₙ = p·aₙ₋₁ + q·aₙ₋₂, with Fibonacci Fₙ = Fₙ₋₁ + Fₙ₋₂ and F₀ = 0, F₁ = 1.</li>
<li>Characteristic equation: x² = px + q, with roots x = (p ± √(p² + 4q))/2. The discriminant p² + 4q decides the type of solution.</li>
<li>Two different real roots λ₁, λ₂: aₙ = A·λ₁ⁿ + B·λ₂ⁿ, with A and B fixed by the two starting values. For Fibonacci this is Binet’s formula Fₙ = (φⁿ − ψⁿ)/√5 with φ = (1 + √5)/2 ≈ 1.6180339887 and ψ = (1 − √5)/2.</li>
<li>One repeated root λ: aₙ = (A + B·n)λⁿ. Complex roots: the terms oscillate, with size (√−q)ⁿ.</li>
<li>Growth rate: the ratio aₙ₊₁/aₙ tends to the larger root in size, when p &gt; 0 and the starting values are not both 0. For Fibonacci and Lucas it tends to the golden ratio φ.</li>
<li>Running sum: when p + q ≠ 1, Sₘ = a₀ + … + aₘ satisfies Sₘ(1 − p − q) = a₀ + a₁ − p·a₀ − (p + q)aₘ − q·aₘ₋₁. For Fibonacci this gives F₀ + … + Fₘ = Fₘ₊₂ − 1. The calculator computes the sum exactly for every p and q, including p + q = 1.</li></ul></section>

<section id="rules"><h2>Rules and limits</h2><ul>
<li><b>Indexing.</b> The standard Fibonacci sequence starts at F₀ = 0, so the first index is 0 by default. Set it to 1 if your source numbers the first term 1, or to any whole number from −1000 to 1000; the term number you ask for uses the same numbering.</li>
<li><b>Second order only.</b> Each term depends on the previous two. Sequences such as Tribonacci depend on three earlier terms and are refused in the list mode (higher orders are planned as a later extension).</li>
<li><b>Exact large terms.</b> Results are exact up to 25,000 digits, which for Fibonacci means term numbers up to roughly 119,000 (the 100,000th has 20,899 digits). Beyond that the calculator says so instead of approximating. Sequences that stay small, such as periodic ones, can be asked for at term numbers up to 1,000,000 above the first index.</li>
<li><b>Long numbers.</b> A number with more than 60 digits is shown in scientific notation with its digit count, and its full digits can be opened (up to 5,000 digits).</li>
<li><b>Finding p and q.</b> At least four terms, none missing. With exactly four terms nothing is left to check the rule, and the calculator says so. If the first terms form a geometric sequence, p and q are not unique, and the geometric reading q = 0 is used.</li>
<li><b>Limits.</b> 2 to 60 terms are listed. Starting values and coefficients may be integers, decimals or fractions.</li>
<li><b>Privacy.</b> The calculation runs in your browser; nothing you type is sent anywhere.</li></ul></section>

<section id="faq"><h2>Questions</h2>
<h3>How do I calculate the nth Fibonacci number?</h3><p>Start with F₀ = 0 and F₁ = 1 and add the two previous terms: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55. So F₁₀ = 55, and the sum F₀ + … + F₁₀ is 143, which equals F₁₂ − 1 = 144 − 1.</p>
<h3>What is a custom Fibonacci-type sequence?</h3><p>The same rule with different starting values. Starting 2 and 3 gives 2, 3, 5, 8, 13, 21, 34, 55, …</p>
<h3>What are the Lucas numbers?</h3><p>Fibonacci’s rule starting 2, 1: 2, 1, 3, 4, 7, 11, 18, 29, 47, 76, 123. The tenth term after the start, L₁₀, is 123.</p>
<h3>What do p and q mean?</h3><p>They are the weights on the previous two terms: aₙ = p·aₙ₋₁ + q·aₙ₋₂. The Pell numbers use p = 2, q = 1 (0, 1, 2, 5, 12, 29, …) and the Jacobsthal numbers use p = 1, q = 2 (0, 1, 1, 3, 5, 11, …).</p>
<h3>What is the golden ratio doing here?</h3><p>The ratio of neighbouring Fibonacci numbers approaches φ = (1 + √5)/2 ≈ 1.6180339887, for example 89/55 ≈ 1.61818. The table shows the ratio column so you can watch it settle.</p>
<h3>Why do large Fibonacci numbers need so many digits?</h3><p>They grow by about 1.618 times each step, adding roughly one digit every 4.8 terms. The 100,000th term has 20,899 digits; the calculator gives it exactly and lets you open all the digits.</p>
<h3>How do I find p and q from a list?</h3><p>Use the second tab with at least four terms. From 0, 1, 1, 2, 3, 5, 8, 13 it finds p = 1 and q = 1. From 1, 3, 5, 7, 9 it finds p = 2 and q = −1, which tells you the list is an arithmetic sequence.</p>
<h3>Why does it say no recurrence fits?</h3><p>The first four terms fix p and q, and a later term disagreed. A list like 0, 0, 1, 1, 2, 4, 7, 13 depends on the three previous terms, so no second-order rule fits. The <a href="../number-sequence-pattern-finder/">Automatic Pattern Finder</a> tests many other rules.</p></section>

<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../number-sequence-pattern-finder/">Number Sequence Pattern Finder (Mode 01)</a><a class="chip" href="../arithmetic-sequence-calculator/">Arithmetic Sequence Calculator (Mode 02)</a><a class="chip" href="../geometric-sequence-calculator/">Geometric Sequence Calculator (Mode 03)</a><a class="chip" href="../fraction-arithmetic/">Fraction Calculator</a><a class="chip" href="../exponent-laws-calculator/">Exponent Laws</a><a class="chip" href="../engineering-mathematics/">Engineering Mathematics</a><a class="chip" href="../../converters/index.html">Conversion Centre</a></p></section>

'''
j = s.index('</main>'); k = s.index('<script>\n/* Elecmetric Number Sequence Calculator, Mode 01')
post = s[j:k]
t = s.index('<script id="layout-standard-js">')
tail = s[t:]
out = head + main + post + '<script>\n' + eng + '\n</script>\n<script>\n' + cli + '\n</script>\n' + tail
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(out)
print('wrote', OUT, len(out), 'bytes')
