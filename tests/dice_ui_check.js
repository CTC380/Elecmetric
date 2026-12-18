/* Browser check for Mode 01: node tests/dice_ui_check.js [shotsDir]   (needs playwright + chromium) */
const { chromium } = require('playwright'); const path = require('path');
const url = 'file://' + path.join(__dirname, '../calculators/dice-roller/index.html'), shots = process.argv[2];
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage(); const errs = [], reqs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push('pageerror: ' + e.message));
  pg.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('https://www.googletagmanager.com/')) reqs.push(r.url()); });
  await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const txt = async (s) => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  // default theory
  let th = await txt('#theory'); ok(/Minimum total, N\s*2/.test(th) && /Maximum total.*12/.test(th) && /Expected total.*7/.test(th), 'default theory shows 2/12/7: ' + th.slice(0, 200));
  ok(await pg.locator('#theory svg.dchart rect').count() === 11, '2d6 chart has 11 bars');
  await pg.locator('#theory summary').click(); ok((await pg.locator('#theory tbody tr').count()) >= 11, 'probability table rows');
  ok(/16\.6667%/.test(await txt('#theory')), 'table shows 16.6667% for 7');
  // roll without animation
  await pg.uncheck('#anim'); await pg.click('#roll');
  let big = await txt('#out .big .v'); const say = await txt('#say'); const vals = (say.match(/Results: ([\d, ]+)\./) || [])[1].split(',').map(Number);
  ok(vals.length === 2 && vals.every(v => v >= 1 && v <= 6), 'two dice 1..6: ' + say); ok(Number(big) === vals[0] + vals[1], 'total equals sum: ' + big + ' vs ' + vals);
  ok(await pg.locator('#out .die').count() === 2, 'two tiles'); ok(/Chance of exactly/.test(await txt('#theory')), 'theory shows chance of rolled total');
  ok(await pg.locator('#hist li').count() === 1, 'history has one entry'); ok((await txt('#cnt')) === '1', 'roll counter');
  // modifier + d20
  await pg.fill('#nd', '3'); await pg.fill('#sd', '20'); await pg.fill('#md', '-2'); await pg.click('#roll');
  const s2 = await txt('#say'); const v2 = (s2.match(/Results: ([\d, ]+)\./) || [])[1].split(',').map(Number); big = Number(await txt('#out .big .v'));
  ok(v2.length === 3 && v2.every(v => v >= 1 && v <= 20) && big === v2[0] + v2[1] + v2[2] - 2, '3d20-2 consistent: ' + s2 + ' / ' + big);
  th = await txt('#theory'); ok(/Minimum total.*1\b/.test(th) && /Maximum total.*58/.test(th), '3d20-2 range 1..58');
  // validation
  const bad = [['#nd', '0', '#nd-e', /at least 1/i], ['#nd', '-3', '#nd-e', /negative/i], ['#nd', '2.5', '#nd-e', /whole number/i], ['#nd', '1001', '#nd-e', /At most 1,000/], ['#sd', '1', '#sd-e', /at least 2 sides/i], ['#sd', '-6', '#sd-e', /negative/i], ['#sd', '1000001', '#sd-e', /At most 1,000,000/], ['#sd', 'abc', '#sd-e', /digits only/i], ['#md', '2.5', '#md-e', /whole number/i], ['#nd', '', '#nd-e', /Enter a whole number/]];
  await pg.fill('#nd', '2'); await pg.fill('#sd', '6'); await pg.fill('#md', '0');
  for (const [f, v, e, re] of bad) { const before = await txt('#cnt'); await pg.fill(f, v); await pg.click('#roll'); ok(re.test(await txt(e)), 'error for ' + f + '=' + v + ': ' + await txt(e)); ok((await pg.getAttribute(f, 'aria-invalid')) === 'true', 'aria-invalid ' + f); ok((await txt('#cnt')) === before, 'invalid input does not roll'); await pg.fill(f, f === '#nd' ? '2' : f === '#sd' ? '6' : '0'); ok((await txt(e)) === '', 'error clears'); }
  // product mode with 1000 dice of 1,000,000 sides
  await pg.fill('#nd', '1000'); await pg.fill('#sd', '1000000'); await pg.click('label[for=m-prod]'); await pg.click('#roll');
  ok(/digits\)/.test(await txt('#out')), 'giant product is abbreviated with digit count'); ok(await pg.locator('#out .die').count() === 120, 'tile cap 120'); ok(/\+ 880 more dice/.test(await txt('#out')), 'more-dice label');
  ok(/All 1,000 individual results/.test(await txt('#out')), 'full list available'); ok(/Expected product/.test(await txt('#theory')), 'product theory');
  // large exact-range message
  await pg.click('label[for=m-sum]'); await pg.fill('#sd', '6'); await pg.click('#roll'); ok(/Exact distributions are available/.test(await txt('#theory')) || (await pg.locator('#theory svg.dchart').count()) === 1, '1000d6 either charts or explains'); 
  // copy
  await pg.fill('#nd', '2'); await pg.fill('#sd', '6'); await pg.click('#roll'); await ctx.grantPermissions(['clipboard-read', 'clipboard-write']); await pg.click('#copy'); const clip = await pg.evaluate(() => navigator.clipboard.readText()); ok(/Total \(sum \+ modifier\)/.test(clip) && /Individual results/.test(clip), 'copy text');
  // animation: result is stored before the animation ends
  await pg.check('#anim'); await pg.click('#roll'); const sayNow = await txt('#say'); ok(/Total \d+/.test(sayNow), 'announcement available immediately'); ok(/Rolling/.test(await txt('#out')), 'rolling state shown'); ok(await pg.locator('#out .die.rolling').count() === 2, 'tiles are rolling');
  await pg.waitForTimeout(900); const fin = Number(await txt('#out .big .v')); const vv = (sayNow.match(/Results: ([\d, ]+)\./)[1]).split(',').map(Number); ok(fin === vv[0] + vv[1], 'final total matches pre-generated result'); ok(await pg.locator('#out .die.rolling').count() === 0, 'animation finished');
  // keyboard R
  const c0 = Number(await txt('#cnt')); await pg.uncheck('#anim'); await pg.locator('h1').click(); await pg.keyboard.press('r'); ok(Number(await txt('#cnt')) === c0 + 1, 'R key rolls'); await pg.fill('#nd', '2'); await pg.focus('#nd'); await pg.keyboard.press('r'); ok(Number(await txt('#cnt')) === c0 + 1, 'R typed in a field does not roll'); ok(/digits only/.test(await txt('#nd-e')), 'the typed r is treated as text in the field'); await pg.fill('#nd', '2'); await pg.focus('#nd'); await pg.keyboard.press('Enter'); ok(Number(await txt('#cnt')) === c0 + 2, 'Enter in a field rolls');
  // reset, persistence
  await pg.fill('#nd', '5'); await pg.click('#reset'); ok((await pg.inputValue('#nd')) === '2' && (await pg.inputValue('#sd')) === '6', 'reset restores defaults'); await pg.fill('#sd', '12'); await pg.reload(); ok((await pg.inputValue('#sd')) === '12', 'settings persist');
  ok(await pg.locator('#hist li').count() > 0, 'history persists across reload');
  // d6 pips and chips
  await pg.click('[data-sides="20"]'); ok((await pg.inputValue('#sd')) === '20', 'chip sets sides'); await pg.click('[data-sides="6"]'); await pg.uncheck('#anim'); await pg.click('#roll'); ok(await pg.locator('#out .die circle').count() >= 2, 'd6 shows pips');
  // 100 dice d6: exact chart present
  await pg.fill('#nd', '100'); await pg.click('#roll'); ok((await pg.locator('#theory svg.dchart').count()) === 1, '100d6 exact chart');
  ok(errs.length === 0, 'no console errors: ' + errs.join(' | ')); ok(reqs.length === 0, 'no network requests: ' + reqs.join(' | '));
  // reduced motion
  const c2 = await br.newContext({ reducedMotion: 'reduce' }); const p2 = await c2.newPage(); await p2.goto(url); ok(await p2.isDisabled('#anim') && !(await p2.isChecked('#anim')), 'reduced motion disables animation'); await p2.click('#roll'); ok(!/Rolling/.test(await p2.locator('#out').innerText()), 'reduced motion shows result at once'); await c2.close();
  if (shots) {
    await pg.fill('#nd', '4'); await pg.fill('#sd', '6'); await pg.fill('#md', '3'); await pg.click('#roll'); await pg.screenshot({ path: shots + '/dice-light-desktop.png', fullPage: false });
    await pg.fill('#nd', '3'); await pg.fill('#sd', '20'); await pg.fill('#md', '0'); await pg.click('#roll'); await pg.screenshot({ path: shots + '/dice-light-full.png', fullPage: true });
    const d = await br.newContext({ colorScheme: 'dark', viewport: { width: 1200, height: 900 } }); const dp = await d.newPage(); await dp.goto(url); await dp.uncheck('#anim'); await dp.fill('#nd', '8'); await dp.fill('#sd', '10'); await dp.click('#roll'); await dp.screenshot({ path: shots + '/dice-dark-desktop.png' }); await d.close();
    const m = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true }); const mp = await m.newPage(); await mp.goto(url); await mp.uncheck('#anim'); await mp.fill('#nd', '5'); await mp.click('#roll'); await mp.screenshot({ path: shots + '/dice-mobile.png', fullPage: false });
    ok(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no horizontal scroll at 390px: ' + await mp.evaluate(() => document.documentElement.scrollWidth)); await m.close();
  }
  await br.close(); console.log(pass + ' browser checks, ' + (fail ? fail + ' FAILED' : 'all passing')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
