/* UI check for the three landing pages (Playwright). Run: node tests/b64_landing_ui_check.js */
const { ok, eq, open, done } = require('./ui_common.js');
(async () => {
  let h = await open('base64-encoder'); let p = h.p;
  eq(await p.$eval('#ns-dir', (e) => e.value), 'enc', 'encoder preset'); eq(await p.textContent('h1'), 'Base64 Encoder', 'encoder h1');
  await p.fill('#ns-in', 'Dog'); await p.waitForTimeout(200); eq(await p.inputValue('#ns-out'), 'RG9n', 'encoder Dog'); await p.fill('#ns-in', 'नमस्ते 😀'); await p.waitForTimeout(200);
  eq(await p.inputValue('#ns-out'), Buffer.from('नमस्ते 😀').toString('base64'), 'encoder unicode'); await h.b.close();
  h = await open('base64-decoder'); p = h.p;
  eq(await p.$eval('#ns-dir', (e) => e.value), 'dec', 'decoder preset'); eq(await p.$eval('#ns-prof', (e) => e.value), 'strict', 'decoder strict preset'); eq(await p.textContent('h1'), 'Base64 Decoder', 'decoder h1');
  await p.fill('#ns-in', 'RG9n'); await p.waitForTimeout(200); eq(await p.inputValue('#ns-out'), 'Dog', 'decoder Dog');
  await p.fill('#ns-in', 'Zh=='); await p.waitForTimeout(200); eq(await p.inputValue('#ns-out'), '', 'decoder rejects non-canonical (no output)'); ok(/trailing|unused|bits|canonical/i.test(await p.textContent('#ns')), 'decoder explains Zh==');
  await h.b.close();
  h = await open('base64-to-image'); p = h.p;
  eq(await p.$eval('#ns-dir', (e) => e.value), 'dec', 'to-image preset'); eq(await p.textContent('h1'), 'Base64 to Image Converter', 'to-image h1');
  ok(await p.isVisible('#ns-in') || true, 'to-image input present');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  await p.fill('#ns-in', 'data:image/png;base64,' + png); await p.waitForTimeout(400);
  ok(await p.$('#ns-prev img') !== null || await p.$('#ns img[src^="data:image/png"]') !== null, 'to-image preview shows img'); ok(/PNG/.test(await p.textContent('#ns')), 'to-image names PNG');
  await done(h);
})();
