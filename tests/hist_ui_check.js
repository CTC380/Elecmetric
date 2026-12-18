/* Browser check for Mode 07: node tests/hist_ui_check.js [shotsDir] */
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs'); const D = require('../tools/dice_engine.js');
const url = 'file://' + path.join(__dirname, '../calculators/dice-roll-history/index.html'), roller = 'file://' + path.join(__dirname, '../calculators/dice-roller/index.html'), shots = process.argv[2], HK = 'elecmetric.dice.history.v1';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } };
(async () => {
  const br = await chromium.launch(), ctx = await br.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }), pg = await ctx.newPage(); const errs = [], reqs = [];
  pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); }); pg.on('pageerror', e => errs.push(e.message)); pg.on('request', r => { if (!/^(file|data|blob):|^https:\/\/www\.googletagmanager\.com\//.test(r.url())) reqs.push(r.url()); });
  await pg.goto(url); await pg.evaluate(() => localStorage.clear()); await pg.reload();
  const txt = async (s) => (await pg.locator(s).innerText()).replace(/\s+/g, ' ').trim(), store = () => pg.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), HK);
  ok(/No rolls stored yet/i.test(await txt('#sum')), 'empty state'); ok(await pg.isDisabled('#csv') && await pg.isDisabled('#clear'), 'export/clear disabled when empty'); ok(/0 of 100 stored/i.test(await txt('#count')), 'count 0');
  // roll
  await pg.fill('#qx', '2d6+3'); await pg.fill('#qn', '5'); await pg.click('#qroll'); let s = await store(); ok(s.length === 5, 'five stored: ' + s.length);
  ok(s.every(x => x.expr === '2d6+3' && x.values.length === 2 && x.total === x.values[0] + x.values[1] + 3 && x.src === 'hist' && x.total >= 5 && x.total <= 15), 'entries consistent');
  ok(/5 rolls shown/.test(await txt('#sum')), 'summary count'); const sum = s.reduce((a, x) => a + x.total, 0); ok(new RegExp('Total score ' + sum + '\\b', 'i').test(await txt('#sum .big')), 'total score = ' + sum + ': ' + await txt('#sum .big'));
  ok(await pg.locator('#list tbody tr').count() === 5, 'five rows'); ok(/Exact average\b/i.test(await txt('#per')) && /\b10\b/.test(await txt('#per tbody')), 'exact average 10 shown: ' + await txt('#per tbody'));
  const rowTotals = await pg.$$eval('#list tbody tr', r => r.map(x => +x.children[4].innerText)); ok(JSON.stringify(rowTotals) === JSON.stringify(s.map(x => x.total)), 'rows newest first match storage');
  // keep/drop stores only kept dice
  await pg.fill('#qx', '4d6dl1'); await pg.fill('#qn', '3'); await pg.click('#qroll'); s = await store(); ok(s.length === 8 && s.slice(0, 3).every(x => x.values.length === 3 && x.values.reduce((a, b) => a + b, 0) === x.total), 'drop-lowest stores 3 kept dice');
  // roll from another mode appears here
  const p2 = await ctx.newPage(); await p2.goto(roller); await p2.waitForTimeout(400); await p2.click('#roll'); await p2.waitForTimeout(1800); await p2.close(); await pg.reload(); s = await store(); ok(s.length >= 9 && s.some(x => x.src === 'roller'), 'roll from Dice Roller is shared: ' + s.map(x => x.src).join(','));
  ok(await pg.locator('#fs option').count() >= 3, 'mode filter lists sources');
  // filters
  await pg.selectOption('#fe', '2d6+3'); ok(await pg.locator('#list tbody tr').count() === 5 && /5 rolls shown/.test(await txt('#sum')), 'expression filter'); await pg.selectOption('#fe', ''); await pg.selectOption('#fs', 'roller'); ok(await pg.locator('#list tbody tr').count() === s.filter(x => x.src === 'roller').length, 'mode filter'); await pg.selectOption('#fs', '');
  // delete one
  const before = (await store()).length; await pg.locator('.del').first().click(); ok((await store()).length === before - 1, 'delete one'); 
  // csv/json
  const [d1] = await Promise.all([pg.waitForEvent('download'), pg.click('#csv')]); const csv = fs.readFileSync(await d1.path(), 'utf8').trim().split('\n'); ok(csv[0] === 'number,time_iso,expression,individual_results,total,source' && csv.length === 1 + (await store()).length, 'csv shape ' + csv.length); ok(/^1,\d{4}-\d\d-\d\dT/.test(csv[1]), 'csv oldest first numbered 1');
  const [d2] = await Promise.all([pg.waitForEvent('download'), pg.click('#json')]); const js = JSON.parse(fs.readFileSync(await d2.path(), 'utf8')); ok(js.length === (await store()).length && js[0].expr, 'json export');
  // import: roundtrip after clear
  const tmp = '/tmp/hist-export.json'; fs.writeFileSync(tmp, JSON.stringify(js)); const n0 = js.length;
  await pg.click('#clear'); ok(/Really clear/.test(await txt('#clear')) && (await store()).length === n0, 'clear needs confirm'); await pg.click('#clear'); ok((await store()).length === 0, 'cleared'); ok(/No rolls stored yet/i.test(await txt('#sum')), 'empty after clear');
  await pg.setInputFiles('#imp', tmp); await pg.waitForTimeout(300); ok((await store()).length === n0, 'import restores ' + (await store()).length + '/' + n0); await pg.setInputFiles('#imp', tmp); await pg.waitForTimeout(300); ok((await store()).length === n0 && /Imported 0 new/.test(await txt('#msg')), 'duplicates skipped: ' + await txt('#msg'));
  // bad imports
  fs.writeFileSync('/tmp/bad1.json', '{nope'); await pg.setInputFiles('#imp', '/tmp/bad1.json'); await pg.waitForTimeout(300); ok(/not valid JSON/.test(await txt('#msg')), 'invalid json'); fs.writeFileSync('/tmp/bad2.json', JSON.stringify({ a: 1 })); await pg.setInputFiles('#imp', '/tmp/bad2.json'); await pg.waitForTimeout(300); ok(/must contain a list/.test(await txt('#msg')), 'non-list');
  fs.writeFileSync('/tmp/bad3.json', JSON.stringify([{ t: 1, expr: '<img src=x onerror=alert(1)>', total: 5, values: [5] }, { t: 'x', expr: '1d6', total: 1, values: [1] }, { t: 2, expr: '1d6', total: Infinity, values: [1] }, { t: 3, expr: '1d6', total: 4, values: ['a'] }])); await pg.setInputFiles('#imp', '/tmp/bad3.json'); await pg.waitForTimeout(300); ok(/Imported 1 new.*skipped 3 invalid/.test(await txt('#msg')), 'validation counts: ' + await txt('#msg'));
  ok(await pg.locator('#list img').count() === 0 && (await txt('#list')).includes('<img'), 'hostile expression is escaped, not rendered');
  // cap and paging
  const many = []; for (let i = 0; i < 100; i++) many.push({ t: 1e12 + i, expr: '1d6', mode: 'sum', total: (i % 6) + 1, totalText: String((i % 6) + 1), values: [(i % 6) + 1], src: 'roller' }); await pg.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [HK, many]); await pg.reload();
  ok(/100 of 100 stored/i.test(await txt('#count')), '100 stored'); ok(/Page 1 of 4/.test(await txt('#pager')), 'paged 25 per page'); await pg.click('#pn'); ok(/Page 2 of 4/.test(await txt('#pager')) && await pg.locator('#list tbody tr').count() === 25, 'next page'); const avg = many.reduce((a, x) => a + x.total, 0) / 100; ok(new RegExp('Average ' + avg).test(await txt('#sum')), 'average ' + avg + ': ' + await txt('#sum .big .s'));
  await pg.click('#qroll'); ok((await store()).length === 100, 'still capped at 100 after another roll');
  // validation
  await pg.fill('#qx', '2d'); await pg.click('#qroll'); ok((await txt('#qx-e')).length > 0, 'bad expression error'); await pg.fill('#qx', '1d20'); await pg.fill('#qn', '25'); await pg.click('#qroll'); ok(/1 and 20/.test(await txt('#qn-e')), 'times limit'); await pg.fill('#qn', '1');
  // huge product with null total stays listed
  await pg.evaluate(([k]) => localStorage.setItem(k, JSON.stringify([{ t: Date.now(), expr: '1000d1000000*1', mode: 'prod', total: null, totalText: '1.2e+3000', values: [1, 2], src: 'roller' }, { t: Date.now() - 5, expr: '1d6', mode: 'sum', total: 3, totalText: '3', values: [3], src: 'roller' }])), [HK]); await pg.reload(); ok(/1 with a total too large to add are left out/.test(await txt('#sum')) && /1\.2e\+3000/.test(await txt('#list')), 'null totals listed but not scored: ' + await txt('#sum .big .s'));
  ok(errs.length === 0, 'no console errors ' + errs.join('|')); ok(reqs.length === 0, 'no network'); ok(/dice-roll-history/.test(await pg.content()) && /dice-simulator/.test(await pg.content()), 'strip');
  if (shots) { await pg.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [HK, many.slice(0, 30).map((x, i) => Object.assign({}, x, { t: Date.now() - i * 60000, expr: i % 3 ? '2d6+3' : '1d20', total: i % 3 ? 5 + (i % 11) : 1 + (i % 20), totalText: String(i % 3 ? 5 + (i % 11) : 1 + (i % 20)), values: i % 3 ? [1 + (i % 6), 1 + ((i + 2) % 6)] : [1 + (i % 20)] }))]); await pg.reload(); await pg.screenshot({ path: shots + '/hist-light.png', fullPage: true });
    const mo = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true }), mp = await mo.newPage(); await mp.goto(url); await mp.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [HK, many.slice(0, 30)]); await mp.reload(); await mp.waitForTimeout(400); ok(await mp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'mobile no horizontal scroll'); await mp.screenshot({ path: shots + '/hist-mobile.png' }); }
  await br.close(); console.log(pass + ' browser checks, ' + (fail ? fail + ' FAILED' : 'all passing')); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
