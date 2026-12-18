/* UI check for Mode 05 (calculators/hours-minutes-seconds-converter/). Run: node tests/hours_convert_ui_check.js */
const { ok, eq, open, done } = require('./ui_common.js');
(async () => {
  const h = await open('hours-minutes-seconds-converter'), p = h.p, txt = async (s) => (await p.locator(s).innerText()).replace(/\s+/g, ' ').trim();
  eq(await txt('#ns .big'), '2:30:00', 'default 2.5 h'); const tb = await txt('#ns .ns-t'); ok(tb.includes('minutes 150.00 150') && tb.includes('seconds 9,000.00 9,000'), 'all units table'); ok((await txt('#ns .stats')).includes('Decimal hours → hours and minutes 2.5 h = 2:30'), 'quick conversion');
  await p.fill('#ns-value', '150'); await p.selectOption('#ns-unit', 'min'); eq(await txt('#ns .big'), '2:30:00', '150 minutes'); ok((await txt('#ns .ns-t tr.me')).startsWith('minutes'), 'source row highlighted');
  await p.fill('#ns-value', '7,200'); await p.selectOption('#ns-unit', 's'); ok((await txt('#ns .res .sub')).includes('2 hours'), '7,200 s = 2 hours'); await p.fill('#ns-value', '1'); await p.selectOption('#ns-unit', 'min'); ok((await txt('#ns .ns-t')).includes('(rounded)'), 'repeating flagged rounded');
  await p.selectOption('#ns-unit', 'hms'); await p.fill('#ns-value', '8:45'); ok((await txt('#ns .res .sub')).includes('8.75'), 'H:MM input'); await p.fill('#ns-value', '2'); ok((await txt('#ns-err')).includes('clock duration'), 'bare number refused for clock unit');
  await p.selectOption('#ns-unit', 'h'); await p.fill('#ns-value', '-3'); ok((await txt('#ns-err')).includes('Negative'), 'negative refused'); ok(await p.locator('#ns-value.bad').count() === 1, 'bad field marked'); await p.fill('#ns-value', '1,5'); ok((await txt('#ns-err')).includes('plain number'), 'comma decimal refused');
  await p.fill('#ns-value', '999999999999999999999'); ok((await txt('#ns .big')).startsWith('999999999999999999999:00:00'), 'huge value exact');
  await p.getByRole('button', { name: '3 days' }).click(); eq(await p.inputValue('#ns-unit'), 'd', 'chip unit'); ok((await txt('#ns .ns-t')).includes('hours 72.00'), '3 days = 72 h');
  await p.click('[data-act="reset"]'); await p.waitForTimeout(1500); ok((await txt('#ns-hist')).length > 20, 'history saved'); const dl = p.waitForEvent('download'); await p.click('[data-act="dl"]'); eq((await dl).suggestedFilename(), 'hours-converter.txt', 'download');
  await p.setViewportSize({ width: 375, height: 800 }); ok((await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 1, 'no horizontal overflow at 375px'); ok(!/undefined|NaN|\[object Object\]/.test(await p.locator('main').innerText()), 'no undefined/NaN');
  await done(h);
})();
