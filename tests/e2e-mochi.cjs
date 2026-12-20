// E2E bạn đồng hành Mochi: node tests/e2e-mochi.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));
const MOCK_TTS = () => {
  const synth = { speak(u) { window.__said = (window.__said || []).concat(u.text); setTimeout(() => u.onend && u.onend(), 10); }, cancel() {}, getVoices() { return []; }, addEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};
let fails = 0;
const ok = (cond, msg) => { if (cond) console.log('✓', msg); else { fails++; console.error('✗', msg); } };
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('n5game.v1')));

(async () => {
  const browser = await chromium.launch();
  for (const [name, dev, scheme] of [['se-dark', devices['iPhone SE'], 'dark'], ['pixel7', devices['Pixel 7'], 'light']]) {
    const ctx = await browser.newContext({ ...dev, colorScheme: scheme });
    await ctx.addInitScript(MOCK_TTS);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    console.log(`— ${name}`);

    // 1) Màn chào: có Mochi vẫy tay
    await page.goto(URL);
    await page.waitForSelector('.welcome-mochi img');
    ok(await page.locator('.welcome-mochi img').evaluate(i => i.complete && i.naturalWidth > 0), 'màn chào có ảnh Mochi');

    // 2) Trang chủ với 120 XP
    await page.evaluate(() => localStorage.setItem('n5game.v1', JSON.stringify({ version: 1, settings: { name: 'Hân', lessons: [1] }, xp: { total: 120, days: {} } })));
    await page.goto(URL + '#/'); await page.reload();
    await page.waitForSelector('.mochi-home .mochi img');
    ok(await page.locator('.mochi-home .home-bub').isVisible(), 'Trang chủ có thẻ Mochi và bong bóng thoại');
    ok((await page.locator('.mochi-home .pet-wallet').textContent()).includes('120'), 'ví hiện 120 XP');
    await page.locator('.mochi-home .mochi').click();
    await wait(300);
    ok((await page.evaluate(() => window.__said || [])).length > 0, 'chạm Mochi → Mochi nói tiếng Nhật');
    await page.locator('.mochi-home .feed-btn').click();
    await wait(200);
    let st = await state(page);
    ok(st.pet.spent === 10 && st.pet.fedTotal === 1, 'cho ăn trừ 10 XP vào ví');
    ok(st.xp.total === 120, 'XP tổng không bị trừ');
    await wait(2000);
    ok((await page.locator('.mochi-home .pet-wallet').textContent()).includes('110'), 'ví còn 110 XP sau khi cho ăn');
    await page.screenshot({ path: `${OUT}/mochi-${name}-home.png` });

    // 3) Tủ đồ: thử, mua, cởi, thiếu XP
    await page.locator('.tabbar a[href="#/mochi"]').click();
    await page.waitForSelector('.shop-item');
    await page.locator('.shop-item[data-id="gl-sun"]').click();
    ok(await page.locator('.stage-mochi .mochi-acc[data-item="gl-sun"]').count() > 0, 'chạm món → Mochi mặc thử');
    st = await state(page);
    ok(!st.pet.owned?.['gl-sun'], 'mặc thử không mất XP');
    await page.locator('.shop-item[data-id="gl-sun"] .buy-btn').click();
    st = await state(page);
    ok(st.pet.owned['gl-sun'] && st.pet.equip.glasses === 'gl-sun' && st.pet.spent === 90, 'mua kính 80 XP → tự mặc, ví còn 30');
    ok(await page.locator('.shop-item[data-id="hd-crown"] .buy-btn').isDisabled(), 'món đắt hơn ví thì nút mua bị khoá');
    await page.locator('.shop-item[data-id="gl-sun"] .btn').click();
    st = await state(page);
    ok(!st.pet.equip.glasses, 'bấm "Đang mặc" → cởi ra');
    await page.locator('.shop-item[data-id="gl-sun"] .btn').click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    ok(!overflow, 'trang Mochi không tràn ngang');
    await page.screenshot({ path: `${OUT}/mochi-${name}-shop.png`, fullPage: true });

    // 4) Trong trò chơi: Mochi nhỏ phản ứng đúng/sai, rồi màn kết quả có Mochi
    await page.goto(URL + '#/game/listen');
    await page.locator('.setup .btn.primary').click();
    ok(await page.locator('#mochi-mini').isVisible(), 'Mochi nhỏ hiện trên thanh tiêu đề khi chơi');
    await page.waitForSelector('.opt');
    await page.locator('.opt').first().click();
    await wait(150);
    const pose = await page.locator('#mochi-mini .mochi').evaluate(e => e._pose);
    ok(pose === 'happy' || pose === 'sad', `Mochi nhỏ đổi dáng khi trả lời (${pose})`);
    for (let i = 0; i < 40 && !(await page.locator('.result').count()); i++) {
      await page.locator('.opt[data-ok="1"], .opt').first().click({ timeout: 3000 }).catch(() => {});
      await wait(2700);
    }
    await page.waitForSelector('.result .result-mochi img');
    ok(await page.locator('.result .mochi-bubble').isVisible(), 'màn kết quả có Mochi và lời khen/động viên');
    await page.screenshot({ path: `${OUT}/mochi-${name}-result.png` });
    await page.goto(URL + '#/');
    ok(!(await page.locator('#mochi-mini').isVisible()), 'Mochi nhỏ ẩn ngoài trò chơi');

    // 5) Tắt Mochi trong trò chơi
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('n5game.v1')); s.settings.mochiGame = false; localStorage.setItem('n5game.v1', JSON.stringify(s)); });
    await page.reload();
    await page.goto(URL + '#/game/listen');
    await page.waitForSelector('.setup');
    ok(!(await page.locator('#mochi-mini').isVisible()), 'tắt trong Cài đặt → không hiện Mochi nhỏ');

    ok(errors.length === 0, 'không có lỗi JS' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  await browser.close();
  if (fails) { console.error(`${fails} lỗi`); process.exit(1); }
  console.log('✓ Mochi E2E qua hết');
})();
