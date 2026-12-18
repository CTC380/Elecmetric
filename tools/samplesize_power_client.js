/* Elecmetric Sample Size Calculator client (Mode 04: Statistical Power & Hypothesis Testing). Uses the SS engine (tools/samplesize_engine.js), inlined before this script.
   Nothing is sent anywhere. Calculation history is kept in this browser only (localStorage, optional, wrapped in try/catch). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var E = window.SS, SVGNS = 'http://www.w3.org/2000/svg', HKEY = 'elecmetric.samplesize.power.history.v1';
  var st = { last: null };
  var BLANK = { test: 'two', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '', k: '3', df: '1' };
  var TRY = {
    two: { test: 'two', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '0.5', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '', k: '3', df: '1' },
    raw: { test: 'two', solve: 'n', alpha: '0.05', tails: '2', power: '90', n: '', ratio: '1', effectInput: 'raw', d: '', diff: '2', sd: '4', p0: '', p1: '', direction: 'up', x: '', k: '3', df: '1' },
    one: { test: 'one', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '0.5', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '', k: '3', df: '1' },
    pw: { test: 'two', solve: 'power', alpha: '0.05', tails: '2', power: '80', n: '30', ratio: '1', effectInput: 'd', d: '0.5', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '', k: '3', df: '1' },
    mde: { test: 'two', solve: 'effect', alpha: '0.05', tails: '2', power: '80', n: '25', ratio: '1', effectInput: 'd', d: '', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '', k: '3', df: '1' },
    corr: { test: 'corr', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '0.3', k: '3', df: '1' },
    anova: { test: 'anova', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '0.25', k: '3', df: '1' },
    chisq: { test: 'chisq', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '', diff: '', sd: '', p0: '', p1: '', direction: 'up', x: '0.3', k: '3', df: '3' },
    prop: { test: 'prop2', solve: 'n', alpha: '0.05', tails: '2', power: '80', n: '', ratio: '1', effectInput: 'd', d: '', diff: '', sd: '', p0: '10', p1: '15', direction: 'up', x: '', k: '3', df: '1' }
  };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }
  var IDS = ['test', 'solve', 'tails', 'power', 'n', 'ratio', 'effin', 'd', 'diff', 'sd', 'p0', 'p1', 'dir'];
  function read() { var a = $('ss-alpha').value; return { test: $('ss-test').value, solve: $('ss-solve').value, alpha: a === 'custom' ? $('ss-alpha-custom').value : a, tails: $('ss-tails').value, power: $('ss-power').value, n: $('ss-n').value, ratio: $('ss-ratio').value, x: $('ss-x').value, k: $('ss-k').value, df: $('ss-df').value, effectInput: $('ss-effin').value, d: $('ss-d').value, diff: $('ss-diff').value, sd: $('ss-sd').value, p0: $('ss-p0').value, p1: $('ss-p1').value, direction: $('ss-dir').value }; }
  function write(v) {
    var opts = Array.prototype.map.call($('ss-alpha').options, function (o) { return o.value; }), a = String(v.alpha);
    if (opts.indexOf(a) >= 0 && a !== 'custom') $('ss-alpha').value = a; else { $('ss-alpha').value = 'custom'; $('ss-alpha-custom').value = a; }
    $('ss-test').value = v.test; $('ss-solve').value = v.solve; $('ss-tails').value = v.tails; $('ss-power').value = v.power; $('ss-n').value = v.n; $('ss-ratio').value = v.ratio; $('ss-x').value = v.x || ''; $('ss-k').value = v.k || ''; $('ss-df').value = v.df || ''; $('ss-effin').value = v.effectInput; $('ss-d').value = v.d; $('ss-diff').value = v.diff; $('ss-sd').value = v.sd; $('ss-p0').value = v.p0; $('ss-p1').value = v.p1; $('ss-dir').value = v.direction; sync();
  }
  function sync() {
    var test = $('ss-test').value, solve = $('ss-solve').value, isT = test === 'one' || test === 'two', two = test === 'two' || test === 'prop2';
    $('ss-alpha-custom-wrap').hidden = $('ss-alpha').value !== 'custom'; $('ss-power-wrap').hidden = solve === 'power'; $('ss-n-wrap').hidden = solve === 'n'; $('ss-ratio-wrap').hidden = !two;
    $('ss-t-box').hidden = !isT || solve === 'effect'; $('ss-p-box').hidden = isT; $('ss-p1-wrap').hidden = solve === 'effect'; $('ss-dir-wrap').hidden = isT || solve !== 'effect';
    var raw = $('ss-effin').value === 'raw'; $('ss-d-wrap').hidden = raw; $('ss-raw-wrap').hidden = !raw;
    $('ss-n-label').textContent = two ? 'Sample size in group 1' : 'Sample size';
    $('ss-p0-label').textContent = test === 'prop1' ? 'Null (reference) proportion (%)' : 'Group 1 proportion (%)'; $('ss-p1-label').textContent = test === 'prop1' ? 'Proportion you want to detect (%)' : 'Group 2 proportion (%)';
    $('ss-sd-label').textContent = test === 'one' ? 'Standard deviation of the differences (or of the data)' : 'Common standard deviation';
    var ext = isExt(test);
    $('ss-p-box').hidden = isT || ext; $('ss-x-box').hidden = !ext; $('ss-tails-wrap').hidden = test === 'anova' || test === 'chisq';
    $('ss-x-wrap').hidden = solve === 'effect'; $('ss-k-wrap').hidden = test !== 'anova'; $('ss-df-wrap').hidden = test !== 'chisq';
    if (ext) {
      var X = { corr: ['Correlation r to detect (sign ignored)', 'Small 0.1,Medium 0.3,Large 0.5', '0.3', 'Expected correlation between the two measurements, from earlier data or the smallest correlation that matters.'], anova: ['Effect size Cohen\u2019s f', 'Small 0.1,Medium 0.25,Large 0.4', '0.25', 'f = standard deviation of the group means \u00f7 common within-group standard deviation.'], chisq: ['Effect size Cohen\u2019s w', 'Small 0.1,Medium 0.3,Large 0.5', '0.3', 'w = \u221a\u03a3 (p\u2081 \u2212 p\u2080)\u00b2 / p\u2080 over the cells, using the null and alternative cell proportions.'] }[test];
      $('ss-x-label').textContent = X[0]; $('ss-x').placeholder = X[2]; $('ss-x-hint').textContent = X[3];
      var host = $('ss-x-chips'), key = test; if (host.getAttribute('data-for') !== key) { host.setAttribute('data-for', key); host.textContent = ''; X[1].split(',').forEach(function (c) { var b = document.createElement('button'), v = c.split(' ')[1]; b.type = 'button'; b.className = 'chipb'; b.textContent = c; b.setAttribute('data-x', v); host.appendChild(b); }); }
      $('ss-n-label').textContent = test === 'corr' ? 'Number of pairs of observations' : test === 'anova' ? 'Sample size per group' : 'Total sample size (all observations)';
      $('ss-ratio-wrap').hidden = true;
    }
  }
  function isExt(t) { return t === 'corr' || t === 'anova' || t === 'chisq'; }
  function setActions(on) { ['ss-copy', 'ss-csv', 'ss-save', 'ss-print'].forEach(function (id) { $(id).disabled = !on; }); }
  function flash(t) { var n = $('ss-note'); n.textContent = t; setTimeout(function () { if (n.textContent === t) n.textContent = ''; }, 2500); }
  function hideCards() { $('ss-work-card').hidden = true; $('ss-chart-card').hidden = true; }
  function missing(v) {
    var isT = v.test === 'one' || v.test === 'two', ext = isExt(v.test), need = [];
    if (v.solve !== 'n') need.push(v.n); if (v.solve !== 'power') need.push(v.power);
    if (isT && v.solve !== 'effect') { if (v.effectInput === 'raw') need.push(v.diff, v.sd); else need.push(v.d); }
    if (ext) { if (v.solve !== 'effect') need.push(v.x); if (v.test === 'anova') need.push(v.k); if (v.test === 'chisq') need.push(v.df); }
    if (!isT && !ext) { need.push(v.p0); if (v.solve !== 'effect') need.push(v.p1); }
    return need.some(function (s) { return String(s).trim() === ''; });
  }
  function run() {
    var v = read(), msg = $('ss-msg'), out = $('ss-out'); sync();
    ['ss-alpha-custom', 'ss-power', 'ss-n', 'ss-ratio', 'ss-d', 'ss-diff', 'ss-sd', 'ss-p0', 'ss-p1', 'ss-x', 'ss-k', 'ss-df'].forEach(function (id) { $(id).classList.remove('bad'); });
    if (missing(v)) { msg.className = 'msg hint'; msg.textContent = 'Fill in the design values above to see the result.'; out.textContent = ''; hideCards(); st.last = null; setActions(false); return; }
    var r = E.solvePower(v);
    if (!r.ok) {
      msg.className = 'msg'; msg.textContent = r.error; out.textContent = ''; hideCards(); st.last = null; setActions(false);
      var id = { alpha: $('ss-alpha').value === 'custom' ? 'ss-alpha-custom' : 'ss-alpha', power: 'ss-power', n: 'ss-n', ratio: 'ss-ratio', d: 'ss-d', diff: 'ss-diff', sd: 'ss-sd', p0: 'ss-p0', p1: 'ss-p1', x: 'ss-x', k: 'ss-k', df: 'ss-df' }[r.field]; if (id) $(id).classList.add('bad'); return;
    }
    msg.className = 'msg hint'; msg.textContent = '';
    if (isExt(r.test)) { renderExt(r, v); return; }
    var f = E.fmt, I = E.fmtInt, isT = r.test === 'one' || r.test === 'two', two = r.test === 'two' || r.test === 'prop2', h = '', big, sub;
    if (r.solve === 'power') { big = f(r.power * 100, 1) + '% power'; sub = 'Probability of a significant result if the effect is real'; }
    else if (r.solve === 'n') { big = two ? I(r.n1) + ' + ' + I(r.n2) + ' = ' + I(r.n1 + r.n2) : I(r.n1); sub = two ? 'Observations in group 1 + group 2 = total, for ' + f(r.target * 100, 1) + '% power' : 'Observations needed for ' + f(r.target * 100, 1) + '% power'; }
    else { big = isT ? 'd = ' + f(r.d, 3) : f(r.p1 * 100, 2) + '%'; sub = isT ? 'Smallest effect detectable with ' + f(r.target * 100, 1) + '% power at n = ' + I(r.n1) + (two ? ' per group' : '') : 'Smallest detectable proportion at n = ' + I(r.n1) + (two ? ' per group' : '') + ', ' + f(r.target * 100, 1) + '% power'; }
    h += '<section class="card res" aria-label="Result"><div class="sub">' + (r.solve === 'power' ? 'Statistical power' : r.solve === 'n' ? 'Required sample size' : 'Minimum detectable effect') + '</div><div class="big" id="ss-big">' + esc(big) + '</div><div class="sub">' + esc(sub) + '</div>';
    h += '<div class="pair"><div class="box"><span class="note">Power at this design</span><br><b>' + f(r.power * 100, 2) + '%</b></div><div class="box"><span class="note">Significance level \u03b1</span><br><b>' + f(r.alpha, 4) + ' (' + (r.tails === 2 ? 'two-sided' : 'one-sided') + ')</b></div>' +
      (isT ? '<div class="box"><span class="note">Effect size d</span><br><b>' + f(r.d, 3) + '</b></div><div class="box"><span class="note">Degrees of freedom</span><br><b>' + I(r.df) + '</b></div>' : '<div class="box"><span class="note">Proportions</span><br><b>' + f(r.p0 * 100, 2) + '% vs ' + f(r.p1 * 100, 2) + '%</b></div><div class="box"><span class="note">Cohen\u2019s h</span><br><b>' + f(Math.abs(r.h), 3) + '</b></div>') + '</div>';
    h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: design values"><table><thead><tr><th>Parameter</th><th class="r">Value</th></tr></thead><tbody>';
    var rows = [['Test', { one: 'One-sample or paired t test', two: 'Two-sample t test (pooled variance)', prop1: 'One-proportion z test', prop2: 'Two-proportion z test' }[r.test]], ['Significance level \u03b1', f(r.alpha, 4) + (r.tails === 2 ? ', two-sided' : ', one-sided')], ['Sample size', I(r.n1) + (two ? ' in group 1, ' + I(r.n2) + ' in group 2' : '')],
      [isT ? 'Effect size (Cohen\u2019s d)' : 'Effect', isT ? f(r.d, 4) : f(r.p0 * 100, 2) + '% to ' + f(r.p1 * 100, 2) + '%'], [isT ? 'Critical t' : 'Critical z', f(isT ? r.tCrit : r.zCrit, 4)]];
    if (isT) rows.push(['Non-centrality \u03b4', f(r.delta, 4)]); rows.push(['Power', f(r.power * 100, 2) + '%']);
    rows.forEach(function (x, i) { h += '<tr' + (i === rows.length - 1 ? ' class="hi"' : '') + '><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td></tr>'; });
    h += '</tbody></table></div><p class="note">A planning estimate for a hypothesis test. It does not choose the test, check assumptions or replace the statistical analysis plan for your study.</p></section>';
    out.innerHTML = h;
    $('ss-work').innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('ss-work-card').hidden = false;
    drawChart(r); $('ss-chart-card').hidden = false; st.last = { r: r, v: v }; setActions(true);
  }

  var EXTNAME = { corr: 'Correlation test (Pearson r)', anova: 'One-way ANOVA (F test)', chisq: 'Chi-square test' };
  function renderExt(r, v) {
    var f = E.fmt, I = E.fmtInt, h = '', big, sub, anova = r.test === 'anova', unit = r.test === 'corr' ? 'pairs of observations' : (anova ? 'observations per group' : 'observations in total'), out = $('ss-out');
    if (r.solve === 'power') { big = f(r.power * 100, 1) + '% power'; sub = 'Probability of a significant result if the effect is real'; }
    else if (r.solve === 'n') { big = anova ? I(r.n1) + ' per group = ' + I(r.nTotal) + ' total' : I(r.n1); sub = (anova ? 'Observations per group and in total' : 'Required ' + unit) + ', for ' + f(r.target * 100, 1) + '% power'; }
    else { big = r.xName.replace('correlation ', '') + ' = ' + f(r.x, 3); sub = 'Smallest effect detectable with ' + f(r.target * 100, 1) + '% power at n = ' + I(r.n1) + (anova ? ' per group' : ''); }
    h += '<section class="card res" aria-label="Result"><div class="sub">' + (r.solve === 'power' ? 'Statistical power' : r.solve === 'n' ? 'Required sample size' : 'Minimum detectable effect') + '</div><div class="big" id="ss-big">' + esc(big) + '</div><div class="sub">' + esc(sub) + '</div>';
    h += '<div class="pair"><div class="box"><span class="note">Power at this design</span><br><b>' + f(r.power * 100, 2) + '%</b></div><div class="box"><span class="note">Significance level \u03b1</span><br><b>' + f(r.alpha, 4) + (r.test === 'corr' ? (r.tails === 2 ? ' (two-sided)' : ' (one-sided)') : '') + '</b></div><div class="box"><span class="note">' + esc(r.xName) + '</span><br><b>' + f(r.x, 3) + '</b></div><div class="box"><span class="note">' + (anova ? 'Degrees of freedom' : (r.test === 'chisq' ? 'Degrees of freedom' : 'Fisher z\u2032')) + '</span><br><b>' + (anova ? r.df1 + ' and ' + I(r.df2) : (r.test === 'chisq' ? I(r.df) : f(r.fisherZ, 4))) + '</b></div></div>';
    h += '<ul class="note" style="margin:10px 0 0">' + r.warnings.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    var rows = [['Test', EXTNAME[r.test]], ['Significance level \u03b1', f(r.alpha, 4)], ['Sample size', I(r.n1) + ' ' + unit + (anova ? ' (' + r.k + ' groups, total ' + I(r.nTotal) + ')' : '')], [r.xName, f(r.x, 4)]];
    if (r.test === 'corr') rows.push(['Critical z', f(r.zCrit, 4)]); else if (anova) { rows.push(['Critical F', f(r.fCrit, 4)]); rows.push(['Non-centrality \u03bb', f(r.lambda, 4)]); } else { rows.push(['Critical \u03c7\u00b2', f(r.chiCrit, 4)]); rows.push(['Non-centrality \u03bb', f(r.lambda, 4)]); }
    rows.push(['Power', f(r.power * 100, 2) + '%']);
    h += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: design values"><table><thead><tr><th>Parameter</th><th class="r">Value</th></tr></thead><tbody>';
    rows.forEach(function (x, i) { h += '<tr' + (i === rows.length - 1 ? ' class="hi"' : '') + '><td>' + esc(x[0]) + '</td><td class="r">' + esc(x[1]) + '</td></tr>'; });
    h += '</tbody></table></div><p class="note">A planning estimate for a hypothesis test. It does not choose the test, check assumptions or replace the statistical analysis plan for your study.</p></section>';
    out.innerHTML = h;
    $('ss-work').innerHTML = '<ol class="steps">' + r.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'; $('ss-work-card').hidden = false;
    drawChart(r); $('ss-chart-card').hidden = false; st.last = { r: r, v: v }; setActions(true);
  }
  function extText(r) {
    var f = E.fmt, L = ['Elecmetric Statistical Power Calculator', 'Test: ' + EXTNAME[r.test] + ', alpha = ' + f(r.alpha, 4) + (r.test === 'corr' ? (r.tails === 2 ? ' two-sided' : ' one-sided') : ''), 'Sample size = ' + E.fmtInt(r.n1) + (r.test === 'anova' ? ' per group (' + r.k + ' groups, total ' + E.fmtInt(r.nTotal) + ')' : ''), r.xName + ' = ' + f(r.x, 4), 'Power = ' + f(r.power * 100, 2) + '%', '', 'Working:'];
    r.steps.forEach(function (x, i) { L.push((i + 1) + '. ' + x); }); L.push(''); L.push('Planning estimate. Assumes the stated effect size is correct.'); return L.join('\n');
  }
  function mk(tag, attrs, text) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text !== undefined) e.textContent = text; return e; }
  function drawChart(r) {
    var svg = $('ss-svg'); svg.textContent = ''; var W = 560, H = 270, L = 52, R = 16, T = 14, B = 40, pts = r.curve, i; if (!pts || !pts.length) return;
    var nmin = pts[0].n, nmax = pts[pts.length - 1].n, X = function (n) { return L + (n - nmin) / (nmax - nmin) * (W - L - R); }, Y = function (p) { return T + (1 - p) * (H - T - B); };
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach(function (p) { var y = Y(p); svg.appendChild(mk('line', { x1: L, x2: W - R, y1: y, y2: y, 'class': 'ssg' })); svg.appendChild(mk('text', { x: L - 6, y: y + 4, 'text-anchor': 'end', 'class': 'sst' }, Math.round(p * 100) + '%')); });
    for (i = 0; i <= 4; i++) { var nv = nmin + (nmax - nmin) * i / 4; svg.appendChild(mk('text', { x: X(nv), y: H - B + 16, 'text-anchor': 'middle', 'class': 'sst' }, E.fmtInt(Math.round(nv)))); }
    svg.appendChild(mk('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', 'class': 'sst' }, 'Sample size' + (r.n2 !== null ? ' per group (group 1)' : '')));
    svg.appendChild(mk('line', { x1: L, x2: W - R, y1: Y(0.8), y2: Y(0.8), 'class': 'ssd' }));
    svg.appendChild(mk('path', { d: pts.map(function (p, k) { return (k ? 'L' : 'M') + X(p.n).toFixed(1) + ' ' + Y(p.power).toFixed(1); }).join(' '), 'class': 'ssl' }));
    var cx = X(Math.min(Math.max(r.n1, nmin), nmax)), cy = Y(r.power); svg.appendChild(mk('circle', { cx: cx, cy: cy, r: 5, 'class': 'ssp' })); var right = cx > W * 0.7;
    svg.appendChild(mk('text', { x: right ? cx - 9 : cx + 9, y: cy + (cy < 60 ? 18 : -9), 'text-anchor': right ? 'end' : 'start', 'class': 'sst2' }, 'n = ' + E.fmtInt(r.n1) + ', ' + E.fmt(r.power * 100, 1) + '%'));
    $('ss-chart-note').textContent = 'Power rises with sample size for the effect and significance level above. The dashed line marks 80% power, a common minimum. The dot is your design.';
  }
  function resultText() {
    var s = st.last; if (!s) return ''; if (isExt(s.r.test)) return extText(s.r); var r = s.r, f = E.fmt, isT = r.test === 'one' || r.test === 'two', L = [];
    L.push('Elecmetric Statistical Power Calculator'); L.push('Test: ' + { one: 'one-sample or paired t test', two: 'two-sample t test', prop1: 'one-proportion z test', prop2: 'two-proportion z test' }[r.test] + ', alpha = ' + f(r.alpha, 4) + (r.tails === 2 ? ' two-sided' : ' one-sided'));
    L.push('Sample size = ' + E.fmtInt(r.n1) + (r.n2 !== null ? ' (group 1), ' + E.fmtInt(r.n2) + ' (group 2)' : '')); L.push(isT ? 'Effect size d = ' + f(r.d, 4) : 'Proportions = ' + f(r.p0 * 100, 2) + '% vs ' + f(r.p1 * 100, 2) + '%'); L.push('Power = ' + f(r.power * 100, 2) + '%');
    L.push(''); L.push('Working:'); r.steps.forEach(function (x, i) { L.push((i + 1) + '. ' + x); }); L.push(''); L.push('Planning estimate. Assumes the stated effect size and variability are correct.'); return L.join('\n');
  }
  function csvText() {
    var s = st.last; if (!s) return ''; var r = s.r, isT = r.test === 'one' || r.test === 'two', q = function (x) { x = String(x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    if (isExt(r.test)) { var xr = [['Field', 'Value'], ['Test', r.test], ['Alpha', clean(r.alpha, 8)], ['Sample size', r.n1], ['Groups', r.k === null ? '' : r.k], ['Degrees of freedom', r.test === 'chisq' ? r.df : ''], [r.xName, clean(r.x, 8)], ['Power (%)', clean(r.power * 100, 6)]]; return xr.map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n'; }
    var rows = [['Field', 'Value'], ['Test', r.test], ['Alpha', clean(r.alpha, 8)], ['Tails', r.tails], ['Sample size group 1', r.n1], ['Sample size group 2', r.n2 === null ? '' : r.n2], [isT ? 'Cohen d' : 'Proportion 1 (%)', isT ? clean(r.d, 8) : clean(r.p0 * 100, 8)]];
    if (!isT) rows.push(['Proportion 2 (%)', clean(r.p1 * 100, 8)]); rows.push(['Power (%)', clean(r.power * 100, 6)]); return rows.map(function (x) { return x.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  function download(name, text, type) { try { var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 500); flash('Downloaded ' + name); } catch (e) { flash('Download is not available in this browser.'); } }
  var histMem = [];
  function loadHist() { try { var h = JSON.parse(localStorage.getItem(HKEY) || '[]'); return Array.isArray(h) ? h : []; } catch (e) { return histMem; } }
  function saveHist(h) { histMem = h; try { localStorage.setItem(HKEY, JSON.stringify(h)); } catch (e) { /* kept in memory */ } }
  function renderHist() { var h = loadHist(), host = $('ss-hist'); host.textContent = ''; $('ss-hist-card').hidden = !h.length; h.forEach(function (e) { var li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.className = 'chipb'; b.textContent = e.text; b.addEventListener('click', function () { write(e.v); run(); }); li.appendChild(b); host.appendChild(li); }); }
  ['ss-test', 'ss-solve', 'ss-alpha', 'ss-alpha-custom', 'ss-tails', 'ss-power', 'ss-n', 'ss-ratio', 'ss-effin', 'ss-d', 'ss-diff', 'ss-sd', 'ss-p0', 'ss-p1', 'ss-dir'].forEach(function (id) { $(id).addEventListener('input', run); $(id).addEventListener('change', run); });
  ['ss-x', 'ss-k', 'ss-df'].forEach(function (id) { $(id).addEventListener('input', run); });
  $('ss-x-chips').addEventListener('click', function (e) { var b = e.target; if (b && b.getAttribute && b.getAttribute('data-x')) { $('ss-x').value = b.getAttribute('data-x'); run(); } });
  Array.prototype.forEach.call(document.querySelectorAll('[data-d]'), function (b) { b.addEventListener('click', function () { $('ss-effin').value = 'd'; $('ss-d').value = b.getAttribute('data-d'); run(); }); });
  $('ss-reset').addEventListener('click', function () { write(BLANK); run(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-try]'), function (b) { b.addEventListener('click', function () { write(TRY[b.getAttribute('data-try')]); run(); }); });
  $('ss-copy').addEventListener('click', function () { var t = resultText(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { flash('Copied.'); }, function () { flash('Copy was blocked by the browser.'); }); else flash('Copy is not available in this browser.'); });
  $('ss-csv').addEventListener('click', function () { download('statistical-power.csv', csvText(), 'text/csv;charset=utf-8'); });
  $('ss-print').addEventListener('click', function () { window.print(); });
  $('ss-save').addEventListener('click', function () { var s = st.last; if (!s) return; var r = s.r; var h = loadHist(); h.unshift({ v: s.v, text: r.test + ', n ' + E.fmtInt(r.n1) + (r.n2 !== null ? '/' + E.fmtInt(r.n2) : '') + ', \u03b1 ' + clean(r.alpha, 4) + ' \u2192 power ' + clean(r.power * 100, 1) + '%' }); saveHist(h.slice(0, 12)); renderHist(); flash('Saved to history.'); });
  $('ss-hclear').addEventListener('click', function () { saveHist([]); renderHist(); });
  write(BLANK); renderHist(); run();
})();
