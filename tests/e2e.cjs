// Kiểm thử end-to-end bằng Playwright: node tests/e2e.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));

async function until(page, sel, fn, timeout = 90000) {
  const t = Date.now();
  while (Date.now() - t < timeout) {
    if (await page.locator(sel).count()) return true;
    await fn();
  }
  throw new Error('Hết thời gian chờ ' + sel);
}

async function playGame(page, id) {
  await page.goto(URL + '#/game/' + id);
  await page.locator('.setup .btn.primary').click();
  const R = '.result';
  if (id === 'kana') await until(page, R, async () => { await page.locator('.opt').first().click({ timeout: 3000 }).catch(() => {}); await wait(1200); });
  if (id === 'memory') await until(page, R, async () => {
    const cards = await page.locator('.mem-card:not(.flipped)').elementHandles();
    if (cards.length >= 2) { const j = Math.floor(Math.random() * (cards.length - 1)) + 1; await cards[0].click(); await cards[j].click(); }
    await wait(1000);
  });
  if (id === 'flashcard') await until(page, R, async () => {
    if (await page.locator('.flashcard:not(.open)').count()) await page.locator('.flashcard').click();
    const ok = page.locator('.fc-btns .btn.ok');
    if (await ok.isVisible().catch(() => false)) await ok.click();
    await wait(100);
  });
  if (id === 'listen' || id === 'particle') await until(page, R, async () => { await page.locator('.opt').first().click({ timeout: 3000 }).catch(() => {}); await wait(2700); });
  if (id === 'conjugate') await until(page, R, async () => {
    await page.locator('.opt').first().click({ timeout: 3000 }).catch(() => {});
    await page.locator('.reveal .btn.primary').click({ timeout: 3000 }).catch(() => {});
  });
  if (id === 'sentence') await until(page, R, async () => {
    const next = page.locator('button', { hasText: 'Câu tiếp' });
    if (await next.count()) { await next.click(); return; }
    while (await page.locator('.bank .chunk').count()) await page.locator('.bank .chunk').first().click();
    await page.locator('button', { hasText: 'Kiểm tra' }).click();
    if (await next.count()) return;
    await page.locator('button', { hasText: 'Xem đáp án' }).click();
    const ans = (await page.locator('.reveal .sent-jp').textContent()).replace('Đáp án: ', '');
    const order = await page.evaluate(async a => (await import('./js/games/sentence.js')).chunksOf(a.split(' ')).map(c => c.text), ans);
    while (await page.locator('.answer-line .chunk').count()) await page.locator('.answer-line .chunk').first().click();
    for (const t of order) await page.locator('.bank .chunk', { hasText: t }).first().click();
    await page.locator('button', { hasText: 'Kiểm tra' }).click();
  });
  return (await page.locator('.result-score').textContent()).trim();
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, dev] of [['iphone13', devices['iPhone 13']], ['pixel7', devices['Pixel 7']]]) {
    const ctx = await browser.newContext({ ...dev });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
    await page.goto(URL);
    await page.waitForSelector('.game-grid');
    await page.screenshot({ path: `${OUT}/${name}-home.png` });
    if (name === 'iphone13') {
      for (const id of ['kana', 'memory', 'flashcard', 'listen', 'particle', 'sentence', 'conjugate']) {
        const s = await playGame(page, id);
        console.log(`${name} ${id}: ${s}`);
        await page.screenshot({ path: `${OUT}/${name}-result-${id}.png` });
      }
      // Lưu lịch sử: reload vẫn còn
      await page.reload();
      const n = await page.evaluate(() => JSON.parse(localStorage.getItem('n5game.v1')).sessions.length);
      console.log('Số lượt đã lưu sau reload:', n);
      if (n !== 7) errors.push('Lịch sử không đủ 7 lượt');
      // Xuất → xoá → nhập
      await page.goto(URL + '#/stats');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Xuất file' }).click()]);
      const file = `${OUT}/backup.json`; await dl.saveAs(file);
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      await page.locator('input[type=file]').setInputFiles(file);
      await wait(500);
      const n2 = await page.evaluate(() => JSON.parse(localStorage.getItem('n5game.v1')).sessions.length);
      console.log('Số lượt sau khi nhập lại file:', n2);
      if (n2 !== 7) errors.push('Nhập file không khôi phục đúng');
      await page.screenshot({ path: `${OUT}/${name}-stats.png`, fullPage: true });
      // Chụp màn hình giữa game
      for (const id of ['kana', 'memory', 'particle', 'sentence']) {
        await page.goto(URL + '#/game/' + id);
        await page.locator('.setup .btn.primary').click();
        await wait(900);
        await page.screenshot({ path: `${OUT}/${name}-play-${id}.png` });
      }
      await page.goto(URL + '#/lesson/14'); await page.screenshot({ path: `${OUT}/${name}-lesson14.png`, fullPage: false });
      // Offline: service worker đã cache
      await page.goto(URL); await page.evaluate(() => navigator.serviceWorker.ready); await wait(1500);
      await ctx.setOffline(true);
      await page.reload();
      const ok = await page.locator('.game-grid').count();
      console.log('Mở được khi offline:', !!ok);
      if (!ok) errors.push('Offline không chạy');
      await ctx.setOffline(false);
    } else {
      // Chọn cả 25 bài rồi chơi các game dùng câu
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('n5game.v1') || '{}'); s.version = 1; s.settings = { ...(s.settings || {}), lessons: Array.from({ length: 25 }, (_, i) => i + 1) }; localStorage.setItem('n5game.v1', JSON.stringify(s)); });
      await page.reload();
      for (const id of ['sentence', 'conjugate']) console.log(`${name} (25 bài) ${id}: ${await playGame(page, id)}`);
      await page.goto(URL + '#/game/flashcard'); await page.locator('.setup .btn.primary').click(); await page.locator('.flashcard').click();
      await page.screenshot({ path: `${OUT}/${name}-flashcard.png` });
      await page.goto(URL + '#/kana'); await page.screenshot({ path: `${OUT}/${name}-kana.png` });
    }
    await ctx.close();
  }
  await browser.close();
  if (errors.length) { console.error('LỖI:\n' + errors.join('\n')); process.exit(1); }
  console.log('✓ E2E OK');
})();
