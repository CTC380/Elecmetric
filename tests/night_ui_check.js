/* UI check for Mode 03 (calculators/overnight-hours-calculator/). Run: node tests/night_ui_check.js */
const { ok, eq, open, done } = require('./ui_common.js');
(async () => {
  const h = await open('overnight-hours-calculator'), p = h.p, txt = async (s) => (await p.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  eq(await txt('#ns .big'), '8 hours', 'default 22:00-06:00'); ok((await txt('#ns .stats')).includes('Passes midnight? Yes'), 'passes midnight'); ok((await txt('#ns .ns-t')).includes('2 hours') && (await txt('#ns .ns-t')).includes('6 hours'), 'day split table');
  await p.check('#ns-win'); ok(await p.locator('#ns-wfrom').isVisible(), 'window fields shown'); ok((await txt('#ns .stats')).includes('Inside night window 22:00–06:00 8:00'), 'window hours'); await p.fill('#ns-wto', '25:00'); ok((await txt('#ns-err')).includes('hours must be 0 to 23'), 'bad window rejected'); await p.fill('#ns-wto', '06:00');
  await p.selectOption('#ns-endmode', 'same'); ok((await txt('#ns-err')).includes('earlier than start'), 'same day refused'); await p.click('[data-act="usenext"]'); eq(await p.inputValue('#ns-endmode'), 'next', 'one-click next day'); eq(await txt('#ns .big'), '8 hours', 'result back');
  await p.selectOption('#ns-endmode', 'date'); ok(await p.locator('#ns-edate').isVisible(), 'end date shown'); ok((await txt('#ns-err')).includes('start date'), 'date mode asks for start date'); await p.fill('#ns-sdate', '2026-12-04'); await p.fill('#ns-edate', '2026-12-06'); eq(await txt('#ns .big'), '32 hours', 'Fri to Sun'); ok((await txt('#ns .ns-t')).includes('Friday, 4 December 2026') && (await txt('#ns .ns-t')).includes('Sunday, 6 December 2026'), 'weekday rows');
  await p.click('[data-act="reset"]'); await p.fill('#ns-break', '30'); ok((await txt('#ns .stats')).includes('After break (30 minutes) 7:30'), 'net after break'); await p.fill('#ns-break', '');
  await p.click('[data-ex*="23:00"]'); eq(await txt('#ns .big'), '25 hours', '25 h chip'); ok((await txt('.hnotes')).includes('more than 24 hours'), 'warning note');
  await p.click('[data-ex*="10:00"][data-ex*=\'"pm"\']'); eq(await txt('#ns .big'), '8 hours', '12-hour chip'); eq(await p.inputValue('#ns-fmt'), '12', 'format switched by chip');
  await p.click('[data-act="reset"]'); await p.waitForTimeout(1500); ok((await txt('#ns-hist')).length > 20, 'history saved');
  const dl = p.waitForEvent('download'); await p.click('[data-act="dl"]'); eq((await dl).suggestedFilename(), 'overnight-hours.txt', 'download');
  await p.setViewportSize({ width: 375, height: 800 }); ok((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, 'no horizontal overflow at 375px'); ok(!/undefined|NaN|\[object Object\]/.test(await p.locator('main').innerText()), 'no undefined/NaN');
  await done(h);
})();
