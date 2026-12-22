// E2E lộ trình bài học, huy hiệu và nút sáng/tối: node tests/e2e-lesson.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const { solveDrill } = require('./drill-helper.cjs');

const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));
const MOCK_TTS = () => {
  const synth = { speak(u) { setTimeout(() => u.onend && u.onend(), 10); }, cancel() {}, getVoices() { return []; }, addEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};

async function doLesson(page, no) {
  await page.goto(URL + `#/lesson/${no}/vocab`);
  await page.waitForSelector('.flip-card');
  while (await page.locator('.deck-yes').count()) { await page.locator('.deck-yes').click(); await wait(300); }
  await page.waitForSelector('.deck-end');
  await page.locator('.deck-drill').click(); await page.locator('.drill-mix').click(); // bước Từ vựng: phải luyện 1 lượt mới xong
  await solveDrill(page);
  await page.goto(URL + `#/lesson/${no}/grammar`);
  for (const q of await page.locator('.quick').all()) {
    const ans = await q.getAttribute('data-answer');
    if (ans) for (const t of ans.split('|')) await q.locator('.chip-opt:not(.bad)', { hasText: t }).filter({ hasText: new RegExp(`^${t}$`) }).first().click();
    else await q.locator('.chip-opt[data-ok="1"]').click();
  }
  await page.goto(URL + `#/lesson/${no}/sent`);
  await page.locator('button', { hasText: 'Hiện tất cả nghĩa' }).click();
  await page.goto(URL + `#/lesson/${no}/quiz`);
  await page.locator('.quiz-start').click();
  while (!(await page.locator('.result').count())) { await page.locator('.opt[data-ok="1"]').first().click(); await page.locator('.quiz-next').click(); }
  const score = (await page.locator('.result-score').textContent()).trim();
  await page.goto(URL + `#/lesson/${no}/dialog`);
  await page.locator('.dlg-play').first().click();
  await page.waitForFunction(n => JSON.parse(localStorage.getItem(window.__N5KEY)).progress[n]?.steps?.dialog, no, { timeout: 30000 });
  return score;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  for (const [name, dev, scheme] of [['se-dark', devices['iPhone SE'], 'dark'], ['pixel7', devices['Pixel 7'], 'light']]) {
    const ctx = await browser.newContext({ ...dev, colorScheme: scheme });
    await loginContext(ctx, URL, { sync: false });
    await ctx.addInitScript(MOCK_TTS);
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
    await page.goto(URL);
    await page.evaluate(() => localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: 'Test', call: 'co', lessons: [1] } })));
    await page.reload();
    const no = name === 'se-dark' ? 1 : 12;
    console.log(`${name}: Bài ${no} kiểm tra`, await doLesson(page, no));
    const st = await page.evaluate(n => { const s = JSON.parse(localStorage.getItem(window.__N5KEY)); return { steps: Object.keys(s.progress[n].steps), stars: s.progress[n].stars, xp: s.xp.total, badges: Object.keys(s.badges) }; }, no);
    console.log(`${name}:`, JSON.stringify(st));
    if (st.steps.length !== 5) errors.push(`${name}: chưa đủ 5 bước`);
    if (st.stars !== 3) errors.push(`${name}: trả lời đúng hết mà không được 3 sao`);
    if (!st.badges.includes('lesson1') || !st.badges.includes('perfect')) errors.push(`${name}: thiếu huy hiệu`);
    await wait(2500);
    await page.goto(URL + '#/learn');
    if ((await page.locator('.list-item.complete').count()) !== 1) errors.push(`${name}: danh sách bài không đánh dấu hoàn thành`);
    await page.screenshot({ path: `${OUT}/${name}-learn.png` });
    await page.goto(URL + '#/stats/badges'); await page.screenshot({ path: `${OUT}/${name}-stats.png`, fullPage: true });
    if ((await page.locator('.badge-item.got').count()) < 3) errors.push(`${name}: trang Tiến độ không hiện huy hiệu`);
    await page.goto(URL + '#/home'); await page.screenshot({ path: `${OUT}/${name}-home.png` });
    // Nút sáng/tối ở thanh trên, giữ sau khi tải lại
    const before = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.locator('#theme-btn').click();
    const after = await page.evaluate(() => document.documentElement.dataset.theme);
    await page.reload(); await page.waitForFunction(() => document.documentElement.dataset.theme !== undefined);
    const kept = await page.evaluate(() => document.documentElement.dataset.theme);
    console.log(`${name}: theme ${before || 'auto'} → ${after} (sau reload: ${kept})`);
    if (after !== (scheme === 'dark' ? 'light' : 'dark') || kept !== after) errors.push(`${name}: nút sáng/tối không đúng`);
    // Mọi bài, mọi bước: không lỗi, không tràn ngang, không undefined
    for (let n = 1; n <= 25; n++) for (const k of ['vocab', 'grammar', 'sent', 'quiz', 'dialog']) {
      await page.goto(URL + `#/lesson/${n}/${k}`);
      await page.waitForSelector('.step-body > *');
      const bad = await page.evaluate(() => ({ over: document.scrollingElement.scrollWidth > innerWidth + 1, text: /undefined|NaN|\[object/.test(document.getElementById('app').textContent) }));
      if (bad.over) errors.push(`${name}: Bài ${n}/${k} tràn ngang`);
      if (bad.text) errors.push(`${name}: Bài ${n}/${k} có chữ lạ`);
    }
    await page.goto(URL + '#/lesson/9/grammar'); await page.screenshot({ path: `${OUT}/${name}-grammar9.png`, fullPage: true });
    await ctx.close();
  }
  await browser.close();
  if (errors.length) { console.error('LỖI:\n' + errors.join('\n')); process.exit(1); }
  console.log('✓ E2E lộ trình bài học OK');
})();
