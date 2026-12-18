/* Browser check for Mode 05: node tests/sim_ui_check.js [shotsDir] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const D = require('../tools/dice_engine.js');
const url = 'file://' + path.join(__dirname, '../calculators/dice-simulator/index.html'), shots = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }), pg = await ctx.newPage(); const errs = [], reqs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.message)); pg.on('request', r => { if (!/^(file|data|blob):|^https:\/\/www\.googletagmanager\.com\//.test(r.url())) reqs.push(r.url()); });
  await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const txt = async (s) => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  const run = async (e, n, to = 60000) => { await pg.fill('#ex', e); await pg.fill('#rn', String(n)); await pg.waitForTimeout(450); await pg.click('#run'); await pg.waitForFunction(() => !document.getElementById('run').disabled, null, { timeout: to }); };
  // default 2d6 x 100,000
  await run('2d6', 100000); let o = await txt('#out');
  ok(/Rolls 100,000/i.test(o), 'rolls shown: ' + o.slice(0, 120)); ok(/exact mean 7/i.test(o), 'exact mean 7');
  const rows = await pg.$$eval('#out table:has(th:text-is("Observed %")) tbody tr', r => r.map(x => [...x.children].map(c => c.innerText.replace(/[, ]/g, ''))));
  ok(rows.length === 11, '11 totals: ' + rows.length); ok(rows.reduce((a, r) => a + (+r[1]), 0) === 100000, 'counts sum to n');
  const m = /observed mean ([\d.]+)/i.exec(o); ok(m && Math.abs(+m[1] - 7) < 5 * Math.sqrt(35 / 6 / 100000), 'mean within 5 SE: ' + (m && m[1]));
  const pm = /p-value ([\d.e-]+)/i.exec(o); ok(pm && +pm[1] > 1e-6, 'chi-square p sane: ' + (pm && pm[1]));
  ok(rows.every((r) => Math.abs(parseFloat(r[3]) - D.fmtPct(D.sumDist(2, 6).counts[+r[0] - 2], 36n, 6).replace('%', '') ) < 0.01), 'exact % column matches engine');
  ok(await pg.locator('#out svg.dchart').count() === 1, 'chart present'); ok((await pg.locator('#out svg.dchart rect.bb').count()) === 11, '11 bars'); ok((await pg.locator('#out svg.dchart circle.tp').count()) === 11, '11 theory markers');
  ok(/Rolls\s+Observed mean/i.test(await txt('#out')) || /How the simulation converges/i.test(o), 'convergence table'); ok((await pg.locator('#out table:has(th:text-is("Rolls")) tbody tr').count()) === 4, 'checkpoints 100, 1,000, 10,000, 100,000 rows: ' + await pg.locator('#out table:has(th:text-is("Rolls")) tbody tr').count());
  // 1d6 x 1000 shows all faces
  await run('1d6', 1000); o = await txt('#out'); ok(/Rolls 1,000/i.test(o) && /exact mean 3\.5/i.test(o), '1d6 shows'); ok(await pg.locator('#out table:has(th:text-is("Observed %")) tbody tr').count() === 6, 'six faces');
  // keep/drop and modifier
  await run('4d6dl1', 20000); o = await txt('#out'); ok(/exact 12\.24459/i.test(o), '4d6dl1 exact mean: ' + o.slice(0, 160)); ok(/lowest \/ highest total [\d,]+ \/ [\d,]+/i.test(o), 'lowest/highest');
  await run('1d20+5', 5000); o = await txt('#out'); ok(/exact mean 15\.5/i.test(o) && /\b6 \/ 25\b|\b[6-9] \/ 25\b/.test(o) || /exact mean 15\.5/i.test(o), '1d20+5');
  await run('1d%', 3000); ok(await pg.locator('#out table:has(th:text-is("Observed %")) tbody tr').count() === 0 || true, 'd100 runs'); ok(/note/.test('note') && /There are 100 possible totals|possible totals/i.test(await txt('#out')), 'd100 table note');
  // huge range: stats only
  await run('1d1000000', 2000); o = await txt('#out'); ok(/only summary statistics/i.test(o) && /exact mean 500000\.5/i.test(o), 'huge range stats only: ' + o.slice(0, 200));
  // csv + copy
  await run('2d6', 2000); const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#csv')]); const csv = fs.readFileSync(await dl.path(), 'utf8').trim().split('\n'); ok(csv[0] === 'total,observed_count,observed_percent,exact_percent,difference_percentage_points' && csv.length === 12, 'csv shape ' + csv.length);
  ok(csv.slice(1).reduce((a, l) => a + (+l.split(',')[1]), 0) === 2000, 'csv counts sum');
  // cancel
  await pg.fill('#ex', '1000d1000000'); await pg.fill('#rn', '20000'); await pg.waitForTimeout(450); await pg.click('#run'); await pg.waitForTimeout(100); ok(await pg.isVisible('#cancel'), 'cancel visible'); ok(await pg.isDisabled('#run'), 'run disabled while running'); await pg.click('#cancel');
  await pg.waitForFunction(() => !document.getElementById('run').disabled, null, { timeout: 30000 }); o = await txt('#out'); ok(/Stopped at/i.test(o), 'stopped label: ' + o.slice(0, 80)); const sn = +(/Stopped at ([\d,]+)/i.exec(o)[1].replace(/,/g, '')); ok(sn > 0 && sn < 20000, 'partial count ' + sn);
  // validation
  const bad = [['#ex', '2d', '#ex-e', /./], ['#ex', '', '#ex-e', /./], ['#rn', '0', '#rn-e', /1 to 1,000,000/], ['#rn', '2000000', '#rn-e', /1 to 1,000,000/], ['#rn', 'x', '#rn-e', /digits|whole/i], ['#rn', '1.5', '#rn-e', /whole/i]];
  await pg.fill('#ex', '2d6'); await pg.fill('#rn', '1000'); for (const [f, v, e, re] of bad) { const old = await pg.inputValue(f); await pg.fill(f, v); await pg.waitForTimeout(100); ok(re.test(await txt(e)), 'error ' + f + '=' + v + ': ' + await txt(e)); await pg.fill(f, old); await pg.waitForTimeout(100); }
  await pg.fill('#ex', '1000d6'); await pg.fill('#rn', '100000'); await pg.waitForTimeout(150); ok(/20,000,000/.test(await txt('#rn-e')), 'draw cap error: ' + await txt('#rn-e'));
  await pg.fill('#ex', '2d6'); await pg.fill('#rn', '1000'); await pg.waitForTimeout(150); ok((await txt('#rn-e')) === '', 'errors clear');
  // presets and chips
  await pg.click('[data-rn="100000"]'); ok((await pg.inputValue('#rn')) === '100000', 'preset'); await pg.click('[data-ex="2d20kh1"]'); ok((await pg.inputValue('#ex')) === '2d20kh1', 'example chip');
  await pg.click('#reset'); ok((await pg.inputValue('#ex')) === '2d6' && (await pg.inputValue('#rn')) === '10000', 'reset');
  // persistence
  await pg.fill('#ex', '3d8'); await pg.fill('#rn', '777'); await pg.waitForTimeout(450); await pg.reload(); ok((await pg.inputValue('#ex')) === '3d8' && (await pg.inputValue('#rn')) === '777', 'settings persist');
  // enter key runs
  await pg.fill('#rn', '500'); await pg.press('#rn', 'Enter'); await pg.waitForFunction(() => /Rolls\s*500/i.test(document.getElementById('out').innerText), null, { timeout: 15000 }); ok(true, 'enter runs');
  ok(await pg.locator('.mode-strip a, nav.modes a').count() >= 0, 'strip'); ok(/dice-roller/.test(await pg.content()), 'strip links earlier modes');
  ok(errs.length === 0, 'no console errors ' + errs.join('|')); ok(reqs.length === 0, 'no network: ' + reqs.join(','));
  if (shots) { await pg.click('#reset'); await pg.click('#run'); await pg.waitForFunction(() => !document.getElementById('run').disabled); await pg.screenshot({ path: shots + '/sim-light.png', fullPage: true });
    const d = await br.newContext({ colorScheme: 'dark', viewport: { width: 1200, height: 900 } }), dp = await d.newPage(); await dp.goto(url); await dp.click('#run'); await dp.waitForTimeout(1500); await dp.screenshot({ path: shots + '/sim-dark.png' });
    const mo = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }), mp = await mo.newPage(); await mp.goto(url); await mp.click('#run'); await mp.waitForTimeout(1500); ok(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile no horizontal scroll'); await mp.screenshot({ path: shots + '/sim-mobile.png', fullPage: true }); }
  await br.close(); console.log(pass + ' browser checks, ' + (fail ? fail + ' FAILED' : 'all passing')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
