/* Builds the Dice Roller platform, Mode 01 (Universal Dice Roller), at calculators/dice-roller/.
   Run: node tools/dice_roller_page.js   (shell: calculators/z-score-calculator/index.html, or DICE_SHELL=...)
   Every example value in the text is calculated by tools/dice_engine.js at build time, so the text cannot disagree with the tool. */
const fs = require('fs'), path = require('path');
const D = require('./dice_engine.js'), dm = require('./dice_modes.js'), C = require('./dice_page_common.js');
const { esc, tbl } = C, L = D.LIMITS, g = (n) => Number(n).toLocaleString('en-US');

/* ---- worked values ---- */
const two = D.sumDist(2, 6), T2 = two.total;
const twoRows = two.counts.map((c, i) => [String(i + 2), String(c), D.fmtPct(c, T2, 5)]);
const seven = []; for (let a = 1; a <= 6; a++) seven.push(a + ' + ' + (7 - a));
const st2 = D.distStats(two), st3 = D.distStats(D.sumDist(3, 6)), d20 = D.sumDist(1, 20);
const lim6 = D.acceptLimit(6), rej6 = 4294967296 - lim6, lim1m = D.acceptLimit(1000000), rej1m = 4294967296 - lim1m;
const DICE = [['D4', 'Tetrahedron', 4], ['D6', 'Cube', 6], ['D8', 'Octahedron', 8], ['D10', 'Pentagonal trapezohedron', 10], ['D12', 'Dodecahedron', 12], ['D20', 'Icosahedron', 20], ['D100', 'Percentile die (two D10, or one 100-sided die)', 100]];
const diceTbl = tbl(['Die', 'Shape', 'Faces', 'Chance of each face', 'Average roll', 'Standard deviation'], DICE.map((x) => { const s = x[2], th = D.theory(1, s, 0); return [x[0], esc(x[1]), String(s), D.fmtPct(1n, BigInt(s), 5), String((s + 1) / 2), (Math.round(th.sd * 1000) / 1000).toString()]; }), [2, 3, 4, 5]);
const ex3 = D.fmtPct(D.countAt(D.sumDist(3, 6), 10), st3.total, 5);

const faq = [
  ['How does this dice roller work?', 'You choose the number of dice, the number of sides and an optional modifier. Each die is generated independently with the browser\'s Web Crypto generator and unbiased rejection sampling, the result is stored first, and only then is the animation shown. The page then displays every die, the sum, the product and the total.'],
  ['Are the dice really random?', 'They are cryptographically strong pseudorandom numbers from your browser\'s Web Crypto generator, mapped to faces without modulo bias. That is not the same as a physical random process, and the roller is not independently certified. For games, teaching and quick random choices it is a good fit.'],
  ['Why is the sum of two dice not equally likely for every total?', 'Each face of each die is equally likely, but totals are made by different numbers of combinations. With two six-sided dice a total of 7 can be made six ways (1+6, 2+5, 3+4, 4+3, 5+2, 6+1) while 2 can be made only one way (1+1), so 7 is six times as likely as 2.'],
  ['Can I roll dice with any number of sides?', 'Yes. Enter any whole number of sides from 2 to ' + g(L.MAX_SIDES) + ', or use the D4, D6, D8, D10, D12, D20 and D100 buttons. A die needs at least 2 sides because a 1-sided die always shows 1 and is not a random event.'],
  ['What does the modifier do?', 'The modifier is a whole number added to (or, if negative, subtracted from) the total. It shifts every possible total by the same amount, so it changes the minimum, maximum and average but not the shape of the probability distribution.'],
  ['What is the difference between the sum and the product?', 'The sum adds the faces and is what most dice games use. The product multiplies them and grows very fast: ' + g(1000) + ' dice with a million faces can give a number with thousands of digits. Elecmetric calculates products with exact whole-number arithmetic, so nothing overflows.'],
  ['Can I use it for gambling or wagering?', 'No. Elecmetric does not present this as a certified gambling or wagering randomization system. It is a general-purpose dice roller for learning, games and everyday random choices.'],
  ['Is anything sent to a server?', 'No. The dice are generated and the probabilities are calculated in your browser. Recent rolls are kept only in this browser\'s local storage, and you can clear them at any time.']
];

const chip = (s) => '<button type="button" data-sides="' + s + '">D' + s + '</button>';
const controls =
  '<div class="field"><label for="nd">Number of dice <span class="hint">(1 to ' + g(L.MAX_DICE) + ')</span></label><input type="text" id="nd" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="nd-e" value="2"><p class="err" id="nd-e" role="alert"></p></div>' +
  '<div class="field"><label for="sd">Sides per die <span class="hint">(2 to ' + g(L.MAX_SIDES) + ')</span></label><input type="text" id="sd" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="sd-e" value="6"><p class="err" id="sd-e" role="alert"></p><div class="chips" role="group" aria-label="Common dice">' + [4, 6, 8, 10, 12, 20, 100].map(chip).join('') + '</div></div>' +
  '<div class="field"><label for="md">Modifier <span class="hint">(optional, added to the total)</span></label><input type="text" id="md" inputmode="numeric" autocomplete="off" spellcheck="false" aria-describedby="md-e" value="0"><p class="err" id="md-e" role="alert"></p></div>' +
  '<div class="field"><span class="lab" id="rm-l">Total is the</span><div class="seg" role="radiogroup" aria-labelledby="rm-l"><input type="radio" name="rmode" id="m-sum" value="sum" checked><label for="m-sum">Sum of the dice</label><input type="radio" name="rmode" id="m-prod" value="prod"><label for="m-prod">Product of the dice</label></div></div>' +
  '<div class="field"><label class="chk" for="anim"><input type="checkbox" id="anim" checked> Animate the dice</label><p class="note" id="anim-n"></p></div>' +
  '<div class="btns"><button type="button" class="primary" id="roll">Roll dice</button><button type="button" id="reset">Reset</button><button type="button" id="copy">Copy result</button></div>' +
  '<p class="note" id="cn" role="status"></p><p class="note">Press <kbd>Enter</kbd> in any field, or <kbd>R</kbd> anywhere else on the page, to roll.</p>';

const main = '<div class="wrap"><p class="eyebrow">Mathematics &middot; Dice Roller &amp; Probability <span class="pill">Mode 01 of 08</span></p><h1>Dice Roller</h1>' +
  '<p class="lede">Roll one or many dice, standard or custom-sided, and see every individual result, the sum, the product and the exact odds of your total. Roll &middot; Calculate &middot; Analyse.</p>' +
  dm('roller') +
  '<section class="card" aria-labelledby="calc-h"><h2 id="calc-h">Virtual dice roller</h2><div class="grid"><div>' + controls + '</div><div><div id="out"><p class="empty">Your dice results will appear here.</p></div><p class="sr" id="say" role="status" aria-live="polite"></p></div></div>' +
  '<p class="note">Rolls made this session: <b id="cnt">0</b>. Dice are generated in your browser with Web Crypto and unbiased rejection sampling. This is a general-purpose roller, not a certified gambling or wagering generator.</p></section>' +
  '<section class="card" aria-labelledby="th-h"><h2 id="th-h">Probability of your roll</h2><div id="theory"></div></section>' +
  '<section class="card" aria-labelledby="hs-h"><h2 id="hs-h">Recent rolls</h2><div id="hist"></div></section>' +
  '<section class="card" id="formula"><h2>The formulas</h2>' +
  '<p>For a fair die with <i>S</i> sides every face has the same chance:</p><p class="f">P(specific face) = 1 / S</p>' +
  '<p>For <i>N</i> identical, independent dice with <i>S</i> faces each, and a modifier <i>M</i>:</p>' +
  '<p class="f">T<sub>min</sub> = N + M &nbsp;&nbsp; T<sub>max</sub> = N&times;S + M<br>E(T) = N(S + 1)/2 + M<br>Var(T) = N(S&sup2; &minus; 1)/12 &nbsp;&nbsp; &sigma; = &radic;Var(T)<br>Total ordered outcomes = S<sup>N</sup></p>' +
  '<p>The exact probability of every total comes from discrete convolution. If p<sub>n</sub>(t) is the chance of total t from n dice:</p><p class="f">p<sub>n</sub>(t) = (1/S) &times; &Sigma;<sub>j=1..S</sub> p<sub>n&minus;1</sub>(t &minus; j), &nbsp; p<sub>0</sub>(0) = 1</p>' +
  '<p>The modifier does not change the underlying distribution; it only shifts the outcomes. These are theoretical probabilities. A simulation (Mode 05) gives experimental frequencies, and the two are always shown separately.</p></section>' +
  '<section class="card" id="example"><h2>Worked example: two six-sided dice</h2><p>Two dice give totals from 2 to 12, with an expected total of E(T) = 2 &times; (6 + 1)/2 = <b>' + st2.mean + '</b>. The total 7 can be made in six ways, ' + seven.join(', ') + ', so P(T = 7) = 6/36 = <b>' + D.fmtPct(D.countAt(two, 7), T2, 6) + '</b>.</p>' +
  tbl(['Total', 'Combinations', 'Probability'], twoRows, [0, 1, 2]) +
  '<p class="note">Individual faces are equally likely, but the sum of several dice is not uniformly distributed. Three six-sided dice give a total of 10 with probability ' + ex3 + ', and the average is ' + st3.mean + '. A single 20-sided die gives each face ' + D.fmtPct(d20.counts[0], d20.total, 3) + '.</p></section>' +
  '<section class="card" id="common"><h2>Common dice</h2>' + diceTbl + '<p class="note">Real dice can be unbalanced because of manufacturing and wear. A virtual die has no such defect, but it relies on a pseudorandom generator, explained below.</p></section>' +
  '<section class="card" id="fairness"><details><summary>Fairness and randomness: how every die is generated</summary>' +
  '<ol class="steps"><li><b>Source.</b> The browser\'s <code>crypto.getRandomValues()</code> supplies unsigned 32-bit integers. This is a cryptographically strong pseudorandom generator seeded with enough entropy by the operating system. <code>Math.random()</code> is never used.</li>' +
  '<li><b>Rejection sampling.</b> To pick one of S faces, only values below the largest multiple of S that fits in 32 bits are accepted. For S = 6, 2<sup>32</sup> = 6 &times; ' + g(Math.floor(4294967296 / 6)) + ' + ' + (4294967296 % 6) + ', so the top ' + rej6 + ' values (' + g(lim6) + ' to 4,294,967,295) are rejected and drawn again. That happens about once in ' + g(Math.round(4294967296 / rej6)) + ' draws.</li>' +
  '<li><b>Mapping.</b> An accepted value v gives the face (v mod S) + 1. Because the accepted range is an exact multiple of S, every face has exactly the same number of values.</li>' +
  '<li><b>Independence.</b> Every die uses its own fresh values, so no die depends on another.</li>' +
  '<li><b>Animation is separate.</b> The result is generated, stored and announced before any animation starts. The animation only shows a fixed sequence of numbers and cannot influence the outcome. You can switch it off, and it is off automatically if your device asks for reduced motion.</li></ol>' +
  '<p><b>Why not just use a modulo?</b> Taking a raw 32-bit value modulo S without rejection makes the lower faces slightly more likely whenever S does not divide 2<sup>32</sup> exactly. For a million-sided die, the first ' + g(4294967296 % 1000000) + ' faces would each come up about 0.023% more often (one extra value in ' + g(Math.floor(4294967296 / 1000000)) + '). Rejection sampling removes that bias completely (' + g(rej1m) + ' of the 2<sup>32</sup> values are rejected for that die).</p>' +
  '<p><b>What this does not claim.</b> Pseudorandom is not the same as a physical random process, and Elecmetric has not had the generator independently certified. Do not use this page as a gambling or wagering randomization system.</p>' +
  '<p><b>Testing.</b> The package includes tests that roll each of D2, D3, D6, D7, D12, D20 and D100 hundreds of thousands of times, compare the face counts with the expected equal counts using a chi-square goodness-of-fit test, check the sums of two dice against the exact distribution and check that consecutive rolls are independent. A control test confirms the same method does detect a biased die. Passing statistical tests cannot prove a generator is perfectly fair; it detects gross defects.</p></details></section>' +
  '<section class="card" id="rules"><h2>Rules this roller follows</h2><ul>' +
  '<li><b>Number of dice:</b> a whole number from 1 to ' + g(L.MAX_DICE) + '. Zero, negative and decimal values are rejected with a message.</li>' +
  '<li><b>Sides:</b> a whole number from ' + L.MIN_SIDES + ' to ' + g(L.MAX_SIDES) + '. A die with fewer than 2 sides is rejected because it is not random.</li>' +
  '<li><b>Modifier:</b> a whole number from &minus;' + g(L.MAX_MOD) + ' to ' + g(L.MAX_MOD) + '.</li>' +
  '<li><b>Exact arithmetic:</b> sums are whole-number integers, and products and probability counts use BigInt, so there is no overflow and no rounding until the final display.</li>' +
  '<li><b>Exact probabilities</b> are shown for up to ' + L.MAX_EXACT_DICE + ' dice with at most ' + g(L.MAX_EXACT_RANGE) + ' possible totals (dice &times; sides). Beyond that the closed-form statistics are still exact.</li>' +
  '<li><b>History:</b> the last ten rolls are listed here and up to ' + L.MAX_HISTORY + ' are kept in this browser for the other dice modes. Nothing is uploaded.</li></ul></section>' +
  '<section class="card" id="mistakes"><h2>Common mistakes</h2><ul>' +
  '<li><b>Expecting every total to be equally likely.</b> Only single faces are. For two six-sided dice, 7 is six times as likely as 2 or 12.</li>' +
  '<li><b>Thinking a number is &quot;due&quot;.</b> Dice have no memory. After five sixes in a row the chance of another six is still 1/6.</li>' +
  '<li><b>Mixing up sum and product.</b> Two dice showing 3 and 4 give a sum of 7 but a product of 12.</li>' +
  '<li><b>Comparing a short run with the theory.</b> A handful of rolls will not match the probability table. Use the simulator (Mode 05) to see the frequencies converge over thousands of rolls.</li></ul></section>' +
  '<section class="card" id="uses"><h2>Where this is useful</h2><p>Dice rolls are a simple way to teach probability, settle a random choice and run tabletop games. For engineering work the same ingredient, an unbiased uniform random integer, is the basis of random sampling for spot checks and of simple Monte Carlo experiments. The result is a calculation from the numbers you enter and the assumption of fair dice. Real sampling plans, acceptance criteria and reliability targets must come from the applicable standard and the project specification.</p></section>' +
  C.faqHtml(faq) +
  '<section class="card" id="related"><h2>Related calculators</h2><p>' +
  [['../combinatorial-probability-calculator/', 'Combinatorial Probability Calculator'], ['../permutation-calculator/', 'Permutation Calculator (nPr)'], ['../combination-calculator/', 'Combination Calculator (nCr)'], ['../binomial-coefficient-pascals-triangle/', 'Binomial & Pascal\'s Triangle'], ['../z-score-calculator/', 'Z-Score Calculator']].map((x) => '<a class="chip" href="' + x[0] + '">' + esc(x[1]) + '</a> ').join('') + '</p></section></div>';

C.build({
  dir: 'dice-roller',
  title: 'Dice Roller | Virtual Dice, D6, D20 & Multiple Dice Generator',
  desc: 'Roll virtual dice online. Choose D4, D6, D8, D10, D12, D20 or custom-sided dice. See individual results, totals and dice probabilities with an interactive dice roller.',
  ldName: 'Dice Roller', ldDesc: 'Virtual dice roller with custom sides, multiple dice, sum, product, modifier and exact probability analysis.',
  faq, main, css: C.baseCss + dm.css,
  scripts: [fs.readFileSync(path.join(__dirname, 'dice_engine.js'), 'utf8'), fs.readFileSync(path.join(__dirname, 'dice_roller_client.js'), 'utf8')]
});
