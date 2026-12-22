// Kiểm thử end-to-end bằng Playwright: node tests/e2e.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');

const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));

async function until(page, sel, fn, timeout = 240000) {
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
  if (id === 'kaiwa') await until(page, R, async () => {
    await page.locator('.opt').first().click({ timeout: 3000 }).catch(() => {});
    await page.locator('.kw-next:visible').click({ timeout: 3000 }).catch(() => {});
  });
  if (id === 'catch') await until(page, R, async () => { await wait(1300); await page.locator('.catch-bone[data-ok="1"]:not([disabled])').first().click({ timeout: 4000, force: true }).catch(() => {}); await wait(1500); });
  if (id === 'roleplay') { await wait(500); await page.locator('.rp-finish').click(); await page.waitForSelector(R); }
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
    // Khớp đúng nguyên khối (tránh "います" khớp nhầm "かいます")
    // khối có thể kèm romaji (<small>), nên so phần chữ Nhật = text node đầu tiên
    for (const t of order) await page.evaluate(t => [...document.querySelectorAll('.bank .chunk')].find(b => b.firstChild.textContent === t).click(), t);
    await page.locator('button', { hasText: 'Kiểm tra' }).click();
  });
  return (await page.locator('.result-score').textContent()).trim();
}

// Đã đăng nhập sẵn (login-helper): tên lấy từ tài khoản; lần đầu Trang chủ hỏi Hana gọi bạn là gì.
async function enterName(page, nm) {
  await page.waitForSelector('.hero h2, .welcome');
  if (await page.locator('.welcome').count()) {
    await page.locator('.welcome .seg-btn[data-call="co"]').click();
    await page.locator('.welcome button[type=submit]').click();
    await page.waitForSelector('.hero h2');
  }
  const hero = await page.locator('.hero h2').textContent();
  if (!hero.includes(nm)) throw new Error('Trang chủ không hiện tên: ' + hero);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, dev] of [['iphone13', devices['iPhone 13']], ['pixel7', devices['Pixel 7']]]) {
    const ctx = await browser.newContext({ ...dev });
    await loginContext(ctx, URL, { display: name === 'iphone13' ? 'Lan' : 'Minh' });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
    await page.goto(URL);
    await enterName(page, name === 'iphone13' ? 'Lan' : 'Minh');
    await page.screenshot({ path: `${OUT}/${name}-home.png` });
    if (name === 'iphone13') {
      for (const id of ['kana', 'memory', 'flashcard', 'listen', 'particle', 'sentence', 'conjugate', 'kaiwa', 'roleplay', 'catch']) {
        const s = await playGame(page, id);
        console.log(`${name} ${id}: ${s}`);
        await page.screenshot({ path: `${OUT}/${name}-result-${id}.png` });
      }
      // Lưu lịch sử: reload vẫn còn
      await page.reload();
      const n = await page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)).sessions.length);
      console.log('Số lượt đã lưu sau reload:', n);
      if (n !== 10) errors.push('Lịch sử không đủ 10 lượt');
      // Xuất → xoá → nhập
      await page.goto(URL + '#/settings/data');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Xuất file' }).click()]);
      const file = `${OUT}/backup.json`; await dl.saveAs(file);
      // Xoá dữ liệu trên máy → mở lại: tự lấy lại tiến độ từ máy chủ (đồng bộ)
      await page.waitForFunction(() => document.getElementById('sync-dot')?.dataset.st === 'ok', null, { timeout: 20000 });
      await page.evaluate(() => localStorage.removeItem(window.__N5KEY));
      await page.reload();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem(window.__N5KEY) || '{}').sessions?.length === 10, null, { timeout: 20000 }).catch(() => {});
      const n1 = await page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY) || '{}').sessions?.length);
      console.log('Sau khi xoá dữ liệu máy, đồng bộ lấy lại:', n1, 'lượt');
      if (n1 !== 10) errors.push('Đồng bộ không khôi phục lịch sử từ máy chủ');
      await page.goto(URL + '#/'); await enterName(page, 'Lan');
      await page.goto(URL + '#/settings/data');
      await page.locator('.data-file').setInputFiles(file);
      await wait(500);
      const n2 = await page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)).sessions.length);
      console.log('Số lượt sau khi nhập lại file:', n2);
      if (n2 !== 10) errors.push('Nhập file không khôi phục đúng');
      const nm = await page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)).settings.name);
      if (nm !== 'Lan') errors.push('Nhập file không khôi phục tên: ' + nm);
      await page.screenshot({ path: `${OUT}/${name}-stats.png`, fullPage: true });
      // Chụp màn hình giữa game
      for (const id of ['kana', 'memory', 'particle', 'sentence', 'kaiwa']) {
        await page.goto(URL + '#/game/' + id);
        await page.locator('.setup .btn.primary').click();
        await wait(900);
        await page.screenshot({ path: `${OUT}/${name}-play-${id}.png` });
      }
      await page.goto(URL + '#/lesson/14'); await page.screenshot({ path: `${OUT}/${name}-lesson14.png`, fullPage: false });
      await page.goto(URL + '#/lesson/7/dialog'); await page.waitForSelector('.dialog-card');
      const kw = await page.locator('.kaiwa-list .vocab-row').count();
      console.log('Bài 7 tab 会話:', kw, 'thẻ');
      if (kw < 3) errors.push('Tab 会話 trống');
      await page.screenshot({ path: `${OUT}/${name}-lesson7-kaiwa.png` });
      // Offline: service worker đã cache
      await page.goto(URL); await page.evaluate(() => navigator.serviceWorker.ready); await wait(1500);
      await ctx.setOffline(true);
      await page.reload();
      await page.waitForSelector('.hero h2', { timeout: 15000 }).catch(() => {});
      const ok = await page.locator('.hero h2').count();
      console.log('Mở được khi offline:', !!ok);
      if (!ok) errors.push('Offline không chạy');
      await ctx.setOffline(false);
    } else {
      // Chọn cả 25 bài rồi chơi các game dùng câu
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem(window.__N5KEY) || '{}'); s.version = 1; s.settings = { ...(s.settings || {}), lessons: Array.from({ length: 25 }, (_, i) => i + 1) }; localStorage.setItem(window.__N5KEY, JSON.stringify(s)); });
      await page.reload();
      for (const id of ['sentence', 'conjugate', 'kaiwa']) console.log(`${name} (25 bài) ${id}: ${await playGame(page, id)}`);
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
