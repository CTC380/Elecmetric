#!/usr/bin/env python3
"""Builds calculators/sequence-generator/index.html (Number Sequence Calculator, Mode 06).
The page shell (head, header, breadcrumb, feedback box, footer, layout script) is taken from the Mode 01 page so both look the same;
the engine (tools/seqgen_engine.js) and the page script (tools/seqgen_client.js) are inlined unchanged.
Run from the repository root:  python3 tools/seqgen_page.py"""
import re, os
SRC = 'calculators/number-sequence-pattern-finder/index.html'
OUT = 'calculators/sequence-generator/index.html'
s = open(SRC, encoding='utf-8').read()
eng = open('tools/seqgen_engine.js', encoding='utf-8').read().strip()
cli = open('tools/seqgen_client.js', encoding='utf-8').read().strip()

TITLE = 'Sequence Generator | Table, Graph, CSV &amp; Excel Export'
DESC = 'Free sequence generator. Create arithmetic, geometric, Fibonacci or polynomial sequences with a table, running sums, graph and CSV or Excel export.'
H1 = 'Number Sequence Generator and Visualiser'
LEDE = ('Generate an arithmetic, geometric, Fibonacci-type or polynomial sequence from its parameters and get the full table with running sums and first differences, the formula, any term, '
        'and a graph of the discrete points. Choose the decimal precision, then copy the table or download it as CSV or Excel. Your recent sequences are kept in your browser only. '
        'Discover. Calculate. Visualise.')
JUMP = ('<nav class="jump" aria-label="On this page"><a class="chip" href="#examples">Examples</a><a class="chip" href="#method">How it works</a>'
        '<a class="chip" href="#known">What you know</a><a class="chip" href="#formulas">The formulas</a><a class="chip" href="#rules">Rules and limits</a>'
        '<a class="chip" href="#faq">FAQ</a><a class="chip" href="#related">Related</a></nav>')

i = s.index('<div id="nsq">')
head = s[:i]
head = head.replace('#nsq', '#gnq')
head = re.sub(r'<title>.*?</title>', '<title>' + TITLE + '</title>', head, count=1, flags=re.S)
head = re.sub(r'(<meta name="description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:description" content=")[^"]*(")', r'\g<1>' + DESC + r'\g<2>', head, count=1)
head = re.sub(r'(<meta property="og:title" content=")[^"]*(")', r'\g<1>' + TITLE + r'\g<2>', head, count=1)
head = head.replace('data-pin-u="calculators/number-sequence-pattern-finder/"', 'data-pin-u="calculators/sequence-generator/"')
head = head.replace('data-pin-n="Number Sequence Pattern Finder"', 'data-pin-n="Number Sequence Generator"')
head = re.sub(r'(<span aria-current="page">)[^<]*(</span>)', r'\g<1>Number Sequence Generator\g<2>', head, count=1)
head = re.sub(r'<h1>.*?</h1>', '<h1>' + H1 + '</h1>', head, count=1, flags=re.S)
head = re.sub(r'<p class="lede">.*?</p>', '<p class="lede">' + LEDE + '</p>', head, count=1, flags=re.S)
head = re.sub(r'<nav class="jump".*?</nav>', JUMP, head, count=1, flags=re.S)
extra = ('#gnq .as-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}'
         '#gnq .as-tab{font:600 14px var(--body);color:var(--ink);background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:8px 16px;min-height:40px;cursor:pointer}'
         '#gnq .as-tab:hover{background:var(--field)}#gnq .as-tab[aria-pressed="true"]{border-color:var(--gold);background:var(--gold-fill)}'
         '#gnq .as-tab:focus-visible{outline:2px solid var(--gold);outline-offset:2px}'
         '#gnq .ns-grid5{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(168px,1fr))}'
         '#gnq .ns-grid{grid-template-columns:1fr 1fr 1fr}'
         '#gnq tr.me th,#gnq tr.me td{background:var(--gold-fill)}#gnq .dt tr.nx td{color:var(--muted)}'
         '#gnq .fmodes{margin:0 0 12px}#gnq .fmodes .ns-l{margin-bottom:6px}'
         '#gnq .hintp{margin:6px 0 0;font-size:13px;color:var(--muted)}#gnq th{text-transform:none;letter-spacing:normal;font-size:13px}#gnq .kind{text-transform:none;letter-spacing:.02em}'
         '#gnq table.kn th{white-space:normal}#gnq table.kn td{font:500 14px var(--mono)}'
         '#gnq [hidden]{display:none!important}#gnq .gn-tw{max-height:420px;overflow:auto}#gnq .gn-hl{list-style:none;padding:0;margin:0}#gnq .gn-hl li{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}#gnq .chipb.on{border-color:var(--gold);background:var(--gold-fill)}#gnq .gn-act{margin:0 0 12px}#gnq .gn-act .note{margin:0 0 0 8px}'
         '#gnq .digits{font:500 12px var(--mono);word-break:break-all;max-height:220px;overflow:auto;margin-top:8px;padding:8px;border:1px solid var(--line);border-radius:8px;background:var(--field)}#gnq details summary{cursor:pointer;color:var(--link,inherit);font-size:13px;margin-top:6px}'
         '@media(max-width:700px){#gnq .ns-grid{grid-template-columns:1fr 1fr}}')
marker = '@media print{.jump,.ns-act,.ns-try,header nav{display:none}}</style>'
assert marker in head, 'style marker not found in Mode 01 shell'
head = head.replace(marker, '@media print{.jump,.ns-act,.ns-try,.as-tabs,header nav{display:none}}' + extra + '</style>', 1)

main = r'''<div id="gnq">
<nav class="fmodes" aria-label="Number Sequence Calculator modes"><span class="ns-l">Number Sequence Calculator</span>
<a class="chip" href="../number-sequence-pattern-finder/">Mode 01 · Automatic Pattern Finder</a><a class="chip" href="../arithmetic-sequence-calculator/">Mode 02 · Arithmetic Sequence &amp; Series</a><a class="chip" href="../geometric-sequence-calculator/">Mode 03 · Geometric Sequence &amp; Series</a><a class="chip" href="../fibonacci-calculator/">Mode 04 · Fibonacci &amp; Recurrence</a><a class="chip" href="../polynomial-sequence-calculator/">Mode 05 · Polynomial &amp; Finite Differences</a><a class="chip on" href="../sequence-generator/" aria-current="page">Mode 06 · Generator &amp; Visualiser</a></nav>

<section class="card" aria-label="Sequence generator and visualiser">
<div class="ns-f" style="margin-bottom:12px"><label class="ns-l" for="gn-type">Sequence type</label><select id="gn-type" class="ns-sel"><option value="arith">Arithmetic (add the same number each time)</option><option value="geo">Geometric (multiply by the same number each time)</option><option value="rec">Fibonacci / second-order recurrence</option><option value="poly">Polynomial (a formula in n)</option></select></div>
<div id="gn-pg" class="ns-grid5">
<div class="ns-f"><label class="ns-l" for="gn-a0">Initial term 1</label><input id="gn-a0" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-a1">First term a₁</label><input id="gn-a1" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-d">Common difference d</label><input id="gn-d" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-r">Common ratio r</label><input id="gn-r" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-p">Coefficient p</label><input id="gn-p" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-q">Coefficient q</label><input id="gn-q" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-c4">n⁴ coefficient</label><input id="gn-c4" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-c3">n³ coefficient</label><input id="gn-c3" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-c2">n² coefficient</label><input id="gn-c2" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-c1">n coefficient</label><input id="gn-c1" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-c0">Constant</label><input id="gn-c0" class="ns-in" type="text" inputmode="decimal" autocomplete="off" aria-describedby="gn-err"></div></div>
<div class="ns-grid5" style="margin-top:12px">
<div class="ns-f"><label class="ns-l" for="gn-n0">Starting index</label><input id="gn-n0" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="1" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-count">Number of terms (2 to 500)</label><input id="gn-count" class="ns-in" type="text" inputmode="numeric" autocomplete="off" value="20" aria-describedby="gn-err"></div>
<div class="ns-f"><label class="ns-l" for="gn-prec">Decimal precision</label><select id="gn-prec" class="ns-sel"><option value="exact">Exact</option><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4" selected>4</option><option value="6">6</option><option value="8">8</option><option value="10">10</option><option value="12">12</option></select></div>
<div class="ns-f"><label class="ns-l" for="gn-n">Find term number n (blank = last)</label><input id="gn-n" class="ns-in" type="text" inputmode="numeric" autocomplete="off" aria-describedby="gn-err"></div></div>
<div class="ns-act"><button type="button" class="btn2" id="gn-go">Generate</button><button type="button" class="btn2" id="gn-clr">Clear values</button></div>
<div class="ns-try" id="examples"><span class="ns-l">Load an example</span><span id="gn-ex"></span></div>
<p class="note ns-msg" id="gn-err" role="status"></p>
</section>

<div id="gnq-out" aria-live="polite"></div>
</div>

<section id="method"><h2>How the generator works</h2>
<p>Choose a sequence type, enter its parameters, and set the starting index, the number of terms and the decimal precision. The page shows the formula, the full table of terms with running sums and first differences, any single term you ask for, and a graph, and it lets you copy or download the table.</p>
<ul><li><b>Exact first, rounded for display.</b> Every term and sum is computed exactly as a fraction. The precision setting only changes how the values are written; the running sum adds the exact terms, not the rounded ones, so rounding never builds up.</li>
<li><b>Four families.</b> Arithmetic, geometric, Fibonacci-type (second-order recurrence) and polynomial sequences cover most textbook and engineering needs. For analysing a list of numbers, use the other modes.</li></ul></section>

<section id="known"><h2>Sequence types and parameters</h2>
<div class="tw"><table class="kn"><thead><tr><th scope="col">Type</th><th scope="col">You enter</th><th scope="col">Rule</th><th scope="col">Example</th></tr></thead><tbody>
<tr><td>Arithmetic</td><td>first term, common difference d</td><td>aₙ = a₁ + (n − 1)d</td><td>2, 5, 8, 11, 14, …</td></tr>
<tr><td>Geometric</td><td>first term, common ratio r</td><td>aₙ = a₁rⁿ⁻¹</td><td>3, 6, 12, 24, 48, …</td></tr>
<tr><td>Fibonacci / recurrence</td><td>two initial terms, p, q</td><td>aₙ = p·aₙ₋₁ + q·aₙ₋₂</td><td>0, 1, 1, 2, 3, 5, 8, …</td></tr>
<tr><td>Polynomial</td><td>coefficients up to n⁴</td><td>aₙ = c₄n⁴ + c₃n³ + c₂n² + c₁n + c₀</td><td>n² gives 1, 4, 9, 16, 25, …</td></tr></tbody></table></div></section>

<section id="formulas"><h2>Copying and exporting</h2>
<ul><li><b>Copy table.</b> Copies the table as tab-separated text, which pastes into separate cells in Excel, Google Sheets and Numbers.</li>
<li><b>Copy sequence.</b> Copies only the terms, separated by commas.</li>
<li><b>Download CSV.</b> A UTF-8 file with a byte order mark, so Excel opens it with the symbols in the headings shown correctly.</li>
<li><b>Download Excel (.xlsx).</b> A real workbook with two sheets, Sequence and Details (type, parameters, formula, index, number of terms and precision). Numbers are stored as numbers.</li>
<li><b>Precision in exports.</b> Exports use the precision you selected. In Exact mode, values that are not finite decimals (such as 1/3) are exported with 12 decimals.</li>
<li><b>Very long numbers.</b> Excel keeps only 15 significant digits in a number cell, so values with more digits are written to the .xlsx as text to keep every digit. In a CSV, Excel may still show them in scientific notation, so use the .xlsx for those.</li></ul></section>

<section id="rules"><h2>Rules and limits</h2><ul>
<li><b>Indexing.</b> The starting index can be 0, 1 or any whole number from −1000 to 1000. For the Fibonacci type, 0 gives the usual F₀ = 0; for the polynomial type, n takes the values of the index.</li>
<li><b>Size.</b> 2 to 500 terms per table. The term number you look up can be up to 1,000,000,000 above the starting index for arithmetic and polynomial sequences; geometric and Fibonacci-type terms are shown exactly while they stay under a few thousand digits (geometric) or 25,000 digits (Fibonacci-type), and the page says when a term is too large.</li>
<li><b>Rounding.</b> Values are rounded half away from zero (0.5 becomes 1, −0.5 becomes −1). A value that rounds to zero is shown as 0, never −0.</li>
<li><b>Large values.</b> Numbers with more than 40 digits before the decimal point are shown in scientific notation on screen. The graph is not drawn if values exceed 10¹⁵.</li>
<li><b>Graph.</b> A sequence has values only at whole term numbers, so the graph shows separate points, optionally with stems down to zero. It does not join them with a line.</li>
<li><b>History.</b> The last 20 sequences you generate are kept in this browser only (local storage), and you can restore any of them or clear the list. Nothing is sent to a server. If the browser blocks storage, history is simply not kept.</li>
<li><b>Privacy.</b> The calculation, the table and the exports are all made in your browser.</li></ul></section>

<section id="faq"><h2>Questions</h2>
<h3>How do I generate a sequence from a first term and a common difference?</h3><p>Choose Arithmetic, enter the first term and d, and press Generate. For first term 2 and d = 3 with 20 terms you get 2, 5, 8, …, 59, a formula of aₙ = 3n − 1 and a total of 610.</p>
<h3>Can I open the result in Excel?</h3><p>Yes. Use Download Excel (.xlsx) for a workbook, Download CSV for a plain file, or Copy table and paste into a sheet.</p>
<h3>What does the decimal precision do?</h3><p>It sets how many decimals are shown. For a geometric sequence starting 1 with ratio 1/3 and precision 4 the terms read 1.0000, 0.3333, 0.1111, and so on, while the sums are still worked out from the exact fractions. Choose Exact to see exact integers and finite decimals.</p>
<h3>What is the first-difference column?</h3><p>Δaₙ = aₙ − aₙ₋₁. It is constant for an arithmetic sequence (the common difference) and tells you the degree of a polynomial sequence when you take differences repeatedly.</p>
<h3>Why are the points not joined by a line?</h3><p>Because the sequence is only defined at whole term numbers. Joining the points would suggest values between terms that do not exist.</p>
<h3>How do I generate triangular numbers?</h3><p>Choose Polynomial with n² coefficient 1/2 and n coefficient 1/2, or load the example: 1, 3, 6, 10, 15, 21, …</p>
<h3>How do I generate the Fibonacci sequence?</h3><p>Choose Fibonacci / second-order recurrence with initial terms 0 and 1, p = 1, q = 1 and starting index 0, or load the example. Changing the initial terms gives Lucas numbers (2, 1) and other Fibonacci-type sequences.</p>
<h3>Is my data saved?</h3><p>Only in your own browser, as a short history you can clear at any time. Nothing is uploaded.</p>
<h3>What if I want to analyse numbers I already have?</h3><p>Use the <a href="../number-sequence-pattern-finder/">Automatic Pattern Finder</a>, which detects the rule from a list of terms.</p></section>

<section id="related"><h2>Related Calculators and Tools</h2><p><a class="chip" href="../number-sequence-pattern-finder/">Number Sequence Pattern Finder (Mode 01)</a><a class="chip" href="../arithmetic-sequence-calculator/">Arithmetic Sequence Calculator (Mode 02)</a><a class="chip" href="../geometric-sequence-calculator/">Geometric Sequence Calculator (Mode 03)</a><a class="chip" href="../fibonacci-calculator/">Fibonacci Calculator (Mode 04)</a><a class="chip" href="../polynomial-sequence-calculator/">Polynomial Sequence Calculator (Mode 05)</a><a class="chip" href="../engineering-mathematics/">Engineering Mathematics</a><a class="chip" href="../../converters/index.html">Conversion Centre</a></p></section>

'''
j = s.index('</main>'); k = s.index('<script>\n/* Elecmetric Number Sequence Calculator, Mode 01')
post = s[j:k]
t = s.index('<script id="layout-standard-js">')
tail = s[t:]
out = head + main + post + '<script>\n' + eng + '\n</script>\n<script>\n' + cli + '\n</script>\n' + tail
os.makedirs(os.path.dirname(OUT), exist_ok=True)
open(OUT, 'w', encoding='utf-8').write(out)
print('wrote', OUT, len(out), 'bytes')
