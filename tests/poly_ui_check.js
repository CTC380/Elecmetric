/* Browser check for Mode 02: node tests/poly_ui_check.js [shotsDir] */
const { chromium } = require('playwright'); const path = require('path');
const url = 'file://' + path.join(__dirname, '../calculators/polyhedral-dice-roller/index.html'), shots = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1200, height: 900 } }), pg = await ctx.newPage(); const errs = [], reqs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.message));
  pg.on('request', r => { if (!/^(file|data):|^https:\/\/www\.googletagmanager\.com\//.test(r.url())) reqs.push(r.url()); });
  await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const txt = async (s) => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  let th = await txt('#theory'); ok(/Dice in the tray 3/.test(th) && /Minimum total 3/.test(th) && /Maximum total 32/.test(th) && /Expected total 17\.5/.test(th), 'default tray (2 D6 + D20) theory: ' + th.slice(0, 160));
  ok(await pg.locator('#theory svg.dchart').count() === 1, 'chart');
  await pg.uncheck('#anim'); await pg.click('#roll');
  const say = await txt('#say'); const nums = say.match(/D6: (\d+), (\d+) \(subtotal (\d+)\); 1 D20: (\d+) \(subtotal/); ok(!!nums, 'announcement format: ' + say);
  const [, a, b, s6, d20] = nums.map(Number); ok(a >= 1 && a <= 6 && b >= 1 && b <= 6 && s6 === a + b && d20 >= 1 && d20 <= 20, 'faces in range'); ok(Number(await txt('#out .big .v')) === s6 + d20, 'total = subtotals'); ok(await pg.locator('#out .die').count() === 3, 'three tiles');
  ok(/Chance of exactly/.test(await txt('#theory')), 'theory shows chance'); ok(await pg.locator('#hist li').count() === 1, 'history');
  // full set + percentile
  await pg.click('#full'); await pg.waitForTimeout(400); ok((await pg.inputValue('#c100')) === '1' && (await pg.inputValue('#c4')) === '1', 'full set fills tray'); th = await txt('#theory'); ok(/Expected total 83\.5/.test(th) && /Minimum total 7/.test(th) && /Maximum total 160/.test(th), 'full set theory: ' + th.slice(0, 200));
  await pg.fill('#md', '3'); await pg.click('#roll'); ok(/Percentile reading/.test(await txt('#out')), 'percentile line'); const tot = Number(await txt('#out .big .v')); const sb = (await pg.locator('#out tbody tr td.n').allInnerTexts()); ok(tot >= 10 && tot <= 163, 'total in range ' + tot);
  ok(await pg.locator('#out .grp').count() === 7, 'seven groups');
  // validation
  await pg.fill('#md', '0'); const bad = [['#c6', '-1', '#c6-e', /negative/i], ['#c6', '101', '#c6-e', /At most 100/], ['#c6', '2.5', '#c6-e', /whole/i], ['#c6', 'x', '#c6-e', /digits/i]];
  for (const [f, v, e, re] of bad) { const c0 = await txt('#cnt'); await pg.fill(f, v); await pg.click('#roll'); ok(re.test(await txt(e)), 'error ' + f + '=' + v + ': ' + await txt(e)); ok((await txt('#cnt')) === c0, 'no roll on invalid'); await pg.fill(f, '1'); }
  await pg.click('#clear'); await pg.click('#roll'); await pg.waitForTimeout(400); ok(/at least one die/i.test(await txt('#tray-e')), 'empty tray message'); ok(await pg.locator('#theory').innerText().then(t => /Fix the highlighted/.test(t)), 'theory prompts to fix');
  // big tray still ok: 100 of each
  for (const s of [4, 6, 8, 10, 12, 20, 100]) await pg.fill('#c' + s, '100'); await pg.click('#roll'); ok(/\+ 40 more dice/.test(await txt('#out')), 'tile cap per group'); ok(/Exact distributions|too many possible totals|Total ordered/.test(await txt('#theory')), 'large tray handled'); ok(Number(await txt('#cnt')) >= 3, 'rolled');
  // animation order
  await pg.click('#reset'); await pg.check('#anim'); await pg.click('#roll'); const sn = await txt('#say'); ok(/Total \d+/.test(sn), 'announced at once'); ok(/Rolling/.test(await txt('#out')), 'rolling'); await pg.waitForTimeout(900); const t = sn.match(/Total (\d+)\./)[1]; ok((await txt('#out .big .v')) === t, 'final equals pre-generated total');
  // keyboard + persistence
  await pg.uncheck('#anim'); await pg.fill('#c8', '2'); await pg.reload(); ok((await pg.inputValue('#c8')) === '2', 'settings persist'); const c1 = Number(await txt('#cnt')); await pg.locator('h1').click(); await pg.keyboard.press('r'); ok(Number(await txt('#cnt')) === c1 + 1, 'R rolls');
  await pg.click('#copy'); await pg.waitForTimeout(300); ok(/Total/.test(await txt('#cn')) || /copied|blocked/i.test(await txt('#cn')), 'copy feedback');
  ok(errs.length === 0, 'no console errors ' + errs.join('|')); ok(reqs.length === 0, 'no network ' + reqs.join('|'));
  const c2 = await br.newContext({ reducedMotion: 'reduce' }), p2 = await c2.newPage(); await p2.goto(url); ok(await p2.isDisabled('#anim'), 'reduced motion disables animation'); await p2.click('#roll'); ok(!/Rolling/.test(await p2.locator('#out').innerText()), 'instant result'); await c2.close();
  if (shots) { await pg.click('#full'); await pg.click('#roll'); await pg.screenshot({ path: shots + '/poly-light.png', fullPage: true });
    const d = await br.newContext({ colorScheme: 'dark', viewport: { width: 1200, height: 900 } }), dp = await d.newPage(); await dp.goto(url); await dp.uncheck('#anim'); await dp.click('#full'); await dp.click('#roll'); await dp.screenshot({ path: shots + '/poly-dark.png' }); await d.close();
    const m = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }), mp = await m.newPage(); await mp.goto(url); ok(await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no horizontal scroll at 390px: ' + await mp.evaluate(() => document.documentElement.scrollWidth)); await m.close(); }
  await br.close(); console.log(pass + ' browser checks, ' + (fail ? fail + ' FAILED' : 'all passing')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
