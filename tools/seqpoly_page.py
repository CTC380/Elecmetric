#!/usr/bin/env python3
"""Builds calculators/polynomial-sequence-calculator/index.html (Number Sequence Calculator, Mode 05).
The page shell (head, header, breadcrumb, feedback box, footer, layout script) is taken from the Mode 01 page so both look the same;
the engine (tools/seqpoly_engine.js) and the page script (tools/seqpoly_client.js) are inlined unchanged.
Run from the repository root:  python3 tools/seqpoly_page.py"""
import re, os
SRC = 'calculators/number-sequence-pattern-finder/index.html'
OUT = 'calculators/polynomial-sequence-calculator/index.html'
s = open(SRC, encoding='utf-8').read()
eng = open('tools/seqpoly_engine.js', encoding='utf-8').read().strip()
cli = open('tools/seqpoly_client.js', encoding='utf-8').read().strip()

TITLE = 'Polynomial Sequence Calculator | Finite Differences &amp; nth Term'
DESC = 'Free polynomial sequence calculator. Build the difference table, find the degree, exact coefficients, nth-term formula and next terms from a list of terms.'
H1 = 'Polynomial Sequence and Finite Difference Calculator'
LEDE = ('Enter the terms of a sequence and the calculator builds the difference table, finds the degree of the polynomial, gives its exact coefficients, the nth-term formula and the next terms, '
        'or fills in a missing term. You can also type a polynomial such as 3n + 2 or n³ and get its terms and differences. The degree it assumes and how many terms confirm it are always shown. '
        'Discover. Calculate. Visualise.')
JUMP = ('<nav class="jump" aria-label="On this page"><a class="chip" href="#examples">Examples</a><a class="chip" href="#method">How it works</a>'
        '<a class="chip" href="#known">What you know</a><a class="chip" href="#formulas">The formulas</a><a class="chip" href="#rules">Rules and limits</a>'
        '<a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>')

i = s.index('<div id="nsq">')
head = s[:i]
head = head.replace('#nsq', '#plq')
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head, count=1, flags=re.S)
head = re.sub(r'(<meta name="description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:title" content=")[^"]*(")', r'\g<1>' + TITLE + r'\g<2>', head, count=1)
head = head.replace('data-pin-u="calculators/number-sequence-pattern-finder/"', 'data-pin-u="calculators/polynomial-sequence-calculator/"')
head = head.replace('data-pin-n="Number Sequence Pattern Finder"', 'data-pin-n="Polynomial Sequence Calculator"')
head = re.sub(r'(<span aria-current="page">)[^<]*(</span>)', r'\g<1>Polynomial Sequence Calculator\g<2>', head, count=1)
head = re.sub(r'<h1>.*?</h1>', '<h1>' + H1 + '</h1>', head, count=1, flags=re.S)
head = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">' + LEDE + '</p>', head, count=1, flags=re.S)
head = re.sub(r'<nav class="jump".*?</nav>', JUMP, head, count=1, flags=re.S)
extra = ('#plq .as-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'
         '#plq .as-tab{font:600 14px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:8px 16px;min-height:40px;cursor:pointer}'
         '#plq .as-tab:hover{background:var(--field)}#plq .as-tab[aria-pressed="true"]{border-color:var(--gold);background:var(--gold-fill)}'
         '#plq .as-tab:focus-visible{outline:2px solid var(--gold);outline-offset:2px}'
         '#plq .ns-grid5{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(168px,1fr))}'
         '#plq .ns-grid{grid-template-columns:1fr 1fr 1fr}'
         '#plq tr.me th,#plq tr.me td{background:var(--gold-fill)}#plq .dt tr.nx td{color:var(--muted)}'
         '#plq .fmodes{margin:0 0 12px}#plq .fmodes .ns-l{margin-bottom:6px}'
         '#plq .hintp{margin:6px 0 0;font-size:13px;color:var(--muted)}#plq th{text-transform:none;letter-spacing:normal;font-size:13px}#plq .kind{text-transform:none;letter-spacing:.02em}'
         '#plq table.kn th{white-space:normal}#plq table.kn td{font:500 14px var(--mono)}'
         '#plq .dft td,#plq .dft th{text-align:center}#plq .dft tr.me td,#plq .dft tr.me th{background:var(--gold-fill)}#plq .dft td{font-weight:600}'
         '#plq .digits{font:500 12px var(--mono);word-break:break-all;max-height:220px;overflow:auto;margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--field)}#plq details summary{cursor:pointer;color:var(--link,inherit);font-size:13px;margin-top:6px}'
         '@media(max-width:700px){#plq .ns-grid{grid-template-columns:1fr 1fr}}')
marker = '@media print{.jump,.ns-act,.ns-try,header nav{display:none}}</style>'
assert marker in head, 'style marker not found in Mode 01 shell'
head = head.replace(marker, '@media print{.jump,.ns-act,.ns-try,.as-tabs,header nav{display:none}}' + extra + '</style>', 1)

main = r'''<div id="plq">
<nav class="fmodes" aria-label="Number Sequence Calculator modes"><span class="ns-l">Number Sequence Calculator</span>
<a class="chip" href="../number-sequence-pattern-finder/">Mode 01 · Automatic Pattern Finder</a><a class="chip" href="../arithmetic-sequence-calculator/">Mode 02 · Arithmetic Sequence &amp; Series</a><a class="chip" href="../geometric-sequence-calculator/">Mode 03 · Geometric Sequence &amp; Series</a><a class="chip" href="../fibonacci-calculator/">Mode 04 · Fibonacci &amp; Recurrence</a><a class="chip on" href="../polynomial-sequence-calculator/" aria-current="page">Mode 05 · Polynomial &amp; Finite Differences</a><a class="chip" href="../sequence-generator/">Mode 06 · Generator &amp; Visualiser</a></nav>

<section class="card" aria-label="Polynomial sequence and finite difference calculator">
<div class="as-tabs" role="group" aria-label="How do you want to enter the sequence?"><button type="button" class="as-tab" id="pl-t1" aria-pressed="true">From a list of terms</button><button type="button" class="as-tab" id="pl-t2" aria-pressed="false">From a polynomial formula</button></div>

<div id="pl-p1">
<label class="ns-l" for="pl-in">Terms (integers, decimals or fractions, separated by commas, spaces or new lines; write ? for a missing term)</label>
<textarea id="pl-in" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off" aria-describedby="pl-err" placeholder="2, 6, 12, 20, 30, 42">2, 6, 12, 20, 30, 42</textarea>
<div class="ns-grid" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="pl-n">Find term number n</label><input id="pl-n" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="10" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-n0">Index of the first term</label><input id="pl-n0" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="1" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-nx">Next terms to show</label><select id="pl-nx" class="ns-sel"><option value="0">None</option><option value="3">3</option><option value="5" selected>5</option><option value="10">10</option><option value="20">20</option></select></div></div>
<div class="ns-act"><button type="button" class="btn2" id="pl-go">Analyse</button><button type="button" class="btn2" id="pl-clr">Clear</button></div>
<div class="ns-try" id="examples"><span class="ns-l">Load an example</span><span id="pl-ex1"></span></div>
</div>

<div id="pl-p2" hidden>
<p class="hintp" style="margin:0 0 10px">Type the coefficients of <b>aₙ = c₄n⁴ + c₃n³ + c₂n² + c₁n + c₀</b>. Leave a box empty for 0.</p>
<div class="ns-f" style="margin-bottom:12px"><label class="ns-l" for="pl-pre">Preset</label><select id="pl-pre" class="ns-sel"></select></div>
<div class="ns-grid5">
<div class="ns-f"><label class="ns-l" for="pl-c4">n⁴ coefficient</label><input id="pl-c4" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-c3">n³ coefficient</label><input id="pl-c3" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-c2">n² coefficient</label><input id="pl-c2" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-c1">n coefficient</label><input id="pl-c1" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-c0">Constant</label><input id="pl-c0" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="pl-err"></div></div>
<div class="ns-grid" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="pl-nb">Find term number n</label><input id="pl-nb" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="10" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-n0b">Index of the first term</label><input id="pl-n0b" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="1" aria-describedby="pl-err"></div>
<div class="ns-f"><label class="ns-l" for="pl-cnt">Number of terms to list</label><input id="pl-cnt" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="10" aria-describedby="pl-err"></div></div>
<div class="ns-act"><button type="button" class="btn2" id="pl-go2">Calculate</button><button type="button" class="btn2" id="pl-clr2">Clear</button></div>
</div>
<p class="note ns-msg" id="pl-err" role="status"></p>
</section>

<div id="plq-out" aria-live="polite"></div>
</div>

<section id="method"><h2>How the calculator works</h2>
<p>If a sequence is given by a polynomial in n, repeatedly subtracting neighbouring terms (taking finite differences) eventually gives a row that is constant. The number of the first constant row is the degree. The calculator does this exactly and then reconstructs the formula.</p>
<ul><li><b>From a list of terms.</b> It finds the smallest degree k for which one polynomial passes through every known term, keeping at least one known term as a test. It then shows the difference table, the exact coefficients, the Newton forward-difference form, any term n, the series sum, the next terms and the working. A <code>?</code> marks a missing term, which is filled in from the polynomial through the known terms.</li>
<li><b>From a polynomial formula.</b> Type the coefficients of a polynomial up to degree 4 and get its terms, its difference table, the degree and the same analysis.</li></ul>
<p><b>The assumption is visible.</b> A polynomial of degree k is fixed by k + 1 terms, so a list can only confirm a degree if it has at least one more term than that. Every result shows the degree assumed and how many known terms confirm it. If no polynomial of low enough degree fits, the calculator says so instead of forcing a formula through the numbers.</p></section>

<section id="known"><h2>The polynomial families</h2>
<div class="tw"><table class="kn"><thead><tr><th scope="col">Family</th><th scope="col">Example</th><th scope="col">First terms (n = 1, 2, …)</th><th scope="col">Constant row</th></tr></thead><tbody>
<tr><td>First degree</td><td>aₙ = 3n + 2</td><td>5, 8, 11, 14, 17</td><td>first differences = 3</td></tr>
<tr><td>Second degree</td><td>aₙ = n² + n</td><td>2, 6, 12, 20, 30</td><td>second differences = 2</td></tr>
<tr><td>Third degree</td><td>aₙ = n³</td><td>1, 8, 27, 64, 125</td><td>third differences = 6</td></tr>
<tr><td>Fourth degree</td><td>aₙ = n⁴</td><td>1, 16, 81, 256, 625</td><td>fourth differences = 24</td></tr>
<tr><td>Custom polynomial</td><td>aₙ = c₄n⁴ + c₃n³ + c₂n² + c₁n + c₀</td><td>any</td><td>row k = k! × leading coefficient</td></tr></tbody></table></div></section>

<section id="formulas"><h2>The formulas</h2>
<ul><li>Finite differences: Δa = aₙ₊₁ − aₙ, and each row is the difference of the row above. For degree k the k-th row is constant and equals k! times the leading coefficient.</li>
<li>Newton forward-difference formula, for first index n₀: aₙ = Σ C(n − n₀, j) × Δʲa(n₀), with j from 0 to the degree. With the standard first index 1 this is aₙ = Σ C(n − 1, j) × Δʲa₁.</li>
<li>Series sum of N terms from the first index: Σ Δʲa(n₀) × C(N, j + 1).</li>
<li>Fitting: a polynomial of degree k passes through any k + 1 terms with different positions; extra terms test whether the model continues to fit.</li>
<li>Missing terms: the unknown values are read from the polynomial through the known terms, which must include at least one more term than the degree needs.</li></ul></section>

<section id="rules"><h2>Rules and limits</h2><ul>
<li><b>Degree and confirmation.</b> The degree reported is the smallest that fits every known term. At least three known terms are needed, and a degree-k fit needs k + 2 known terms to be confirmed. With exactly k + 2 the calculator warns that only one term confirms it.</li>
<li><b>Not every sequence is polynomial.</b> Exponential (2, 4, 8, 16), Fibonacci-type and periodic sequences never produce a constant difference row, and are refused with the table shown. Use Modes 03 and 04 for those.</li>
<li><b>Indexing.</b> The index of the first term can be set to 0, 1 or any whole number from −1000 to 1000. The formula is a polynomial in n using that numbering.</li>
<li><b>Exact coefficients.</b> Coefficients are exact fractions (for example n²/2 + n/2), never rounded. Terms may be integers, decimals or fractions.</li>
<li><b>Limits.</b> 3 to 60 known terms. The formula builder takes up to degree 4. The term number n can be up to 1,000,000,000, computed directly from the formula.</li>
<li><b>Prediction, not forecasting.</b> The next terms continue an exact polynomial fitted to your numbers. They are not a statistical forecast of noisy data.</li>
<li><b>Privacy.</b> The calculation runs in your browser; nothing you type is sent anywhere.</li></ul></section>

<section id="faq"><h2>Questions</h2>
<h3>How do I find the degree of a polynomial sequence?</h3><p>Take differences until a row is constant. For 2, 6, 12, 20, 30, 42 the first differences are 4, 6, 8, 10, 12 and the second differences are all 2, so the degree is 2.</p>
<h3>How do I get the nth-term formula?</h3><p>Use Newton’s form: aₙ = 2 + 4·C(n − 1, 1) + 2·C(n − 1, 2) for the sequence above, which expands to aₙ = 2 + 4(n − 1) + (n − 1)(n − 2) = n² + n. The calculator shows both forms.</p>
<h3>How many terms do I need?</h3><p>A degree-k polynomial needs k + 1 terms to be fitted and at least one more to test it. Three terms such as 1, 4, 7 show a straight line, but only one term confirms it, so the calculator says so.</p>
<h3>Can it find a missing term?</h3><p>Yes. In 5, 8, ?, 14, 17 the known terms lie on aₙ = 3n + 2, so the missing third term is 11. It works for higher degrees as long as enough known terms remain to confirm the fit.</p>
<h3>Why does it say no polynomial fits?</h3><p>Because the differences never become constant. For 1, 2, 4, 8, 16, 32 each difference row repeats the sequence itself, which is the signature of exponential growth; use the <a href="../geometric-sequence-calculator/">Geometric Sequence Calculator</a>.</p>
<h3>What does a cubic look like?</h3><p>For 1, 8, 27, 64, 125, 216 the differences are 7, 19, 37, 61, 91, then 12, 18, 24, 30, then 6, 6, 6. The third differences are constant at 6, so the degree is 3 and the leading coefficient is 6/3! = 1, giving aₙ = n³.</p>
<h3>What is the sum of the first 10 cubes?</h3><p>Enter 1, 8, 27, 64, 125, 216 and ask for term 10: the series sum is 1³ + 2³ + … + 10³ = 3025.</p>
<h3>What if my sequence starts at n = 0?</h3><p>Set the index of the first term to 0. For 1, 2, 5, 10, 17, 26 with index 0 the formula is aₙ = n² + 1.</p>
<h3>Is an arithmetic sequence a polynomial?</h3><p>Yes, of degree 1: its first differences are constant. The calculator points this out and links to the <a href="../arithmetic-sequence-calculator/">Arithmetic Sequence Calculator</a>.</p></section>

<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../number-sequence-pattern-finder/">Number Sequence Pattern Finder (Mode 01)</a><a class="chip" href="../arithmetic-sequence-calculator/">Arithmetic Sequence Calculator (Mode 02)</a><a class="chip" href="../geometric-sequence-calculator/">Geometric Sequence Calculator (Mode 03)</a><a class="chip" href="../fibonacci-calculator/">Fibonacci Calculator (Mode 04)</a><a class="chip" href="../fraction-arithmetic/">Fraction Calculator</a><a class="chip" href="../engineering-mathematics/">Engineering Mathematics</a><a class="chip" href="../../converters/index.html">Conversion Centre</a></p></section>

'''
j = s.index('</main>'); k = s.index('<script>\n/* Elecmetric Number Sequence Calculator, Mode 01')
post = s[j:k]
t = s.index('<script id="layout-standard-js">')
tail = s[t:]
out = head + main + post + '<script>\n' + eng + '\n</script>\n<script>\n' + cli + '\n</script>\n' + tail
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(out)
print('wrote', OUT, len(out), 'bytes')
