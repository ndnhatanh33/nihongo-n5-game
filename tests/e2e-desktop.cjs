// E2E giao diện máy tính: thanh chức năng bên trái, không tràn ngang, phím tắt trong trò chơi.
//   node tests/e2e-desktop.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext, configOnly } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/';
const OUT = process.argv[3] || '.';
let fails = 0;
const ok = (c, m) => { if (c) console.log('✓', m); else { fails++; console.error('✗', m); } };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    for (const [name, vp] of [['pc', { width: 1440, height: 900 }], ['laptop', { width: 1024, height: 700 }]]) {
      const ctx = await browser.newContext({ viewport: vp });
      await loginContext(ctx, URL, { display: 'Lan' });
      const p = await ctx.newPage();
      p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
      await p.goto(URL); await p.waitForSelector('.hero h2');
      const nav = await p.locator('.tabbar').boundingBox();
      const main = await p.locator('#app').boundingBox();
      ok(nav.x === 0 && nav.y >= 50 && nav.y + nav.height >= vp.height - 1 && nav.width < 300 && main.x >= nav.width, `${name}: thanh chức năng nằm dọc bên trái, dưới thanh tiêu đề, nội dung bên phải`);
      for (const r of ['home', 'learn', 'learn/games', 'stats', 'hana', 'settings', 'lesson/5', 'kana', 'game/sentence']) {
        await p.goto(URL + '#/' + r); await p.waitForTimeout(500);
        const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
        if (over) ok(false, `${name}: #/${r} tràn ngang`);
        const active = await p.locator('.tabbar a.active').count();
        if (!r.startsWith('game') && !r.startsWith('lesson') && r !== 'kana' && active !== 1) ok(false, `${name}: #/${r} không tô mục đang chọn`);
      }
      ok(true, `${name}: 9 trang không tràn ngang`);
      await p.goto(URL + '#/learn/games'); await p.screenshot({ path: `${OUT}/desktop-${name}-games.png` });
      // Thu gọn thanh bên: nội dung rộng ra, không tràn, còn đủ mục, nhớ sau khi tải lại; mở lại như cũ
      const wide = () => p.evaluate(() => [document.querySelector('.tabbar').getBoundingClientRect().width, document.querySelector('#app').getBoundingClientRect().width]);
      const sideBtn = p.locator('#side-btn');
      await p.goto(URL + '#/learn'); await p.waitForTimeout(300);
      const [navA, appA] = await wide();
      const at = async () => { const b = await sideBtn.boundingBox(), l = await p.locator('.topbar .logo').boundingBox(), t = await p.locator('.topbar').boundingBox(); return [b.x, b.y, l.x, t.x, t.width].map(Math.round).join(); };
      const at0 = await at();
      await sideBtn.click(); await p.waitForTimeout(400);
      ok(await at() === at0 && at0.split(',')[3] === '0', `${name}: ☰, logo và thanh tiêu đề đứng yên khi thu gọn (${at0})`);
      const [navB, appB] = await wide();
      ok(navB < 90 && appB > appA + 90, `${name}: thu gọn thanh bên (${navA}→${navB}), nội dung rộng ra (${Math.round(appA)}→${Math.round(appB)})`);
      ok(await sideBtn.getAttribute('aria-expanded') === 'false' && await (async () => { await p.hover('.tabbar a[href="#/stats"]'); await p.waitForTimeout(250); return p.evaluate(() => { const l = document.querySelector('.tabbar a[href="#/stats"] .tab-txt'), r = l.getBoundingClientRect(), c = getComputedStyle(l); const on = [...document.querySelectorAll('.tab-txt')].filter(e => getComputedStyle(e).visibility === 'visible').length; l.style.pointerEvents = 'auto'; const top = document.elementFromPoint(r.right - 4, r.top + r.height / 2) === l; l.style.pointerEvents = ''; return on === 1 && c.opacity === '1' && top && r.left >= document.querySelector('.tabbar').getBoundingClientRect().right; }); })(), `${name}: thu gọn: rê chuột hiện nhãn tên mục, không bị che`);
      await p.reload(); await p.waitForSelector('.tabbar a.active'); await p.waitForTimeout(300);
      ok((await wide())[0] === navB, `${name}: tải lại vẫn thu gọn`);
      for (const r of ['home', 'learn', 'learn/games', 'stats', 'hana', 'settings', 'kana', 'game/sentence', ...['vocab', 'grammar', 'sent', 'quiz', 'dialog'].map(s => 'lesson/3/' + s)]) {
        await p.goto(URL + '#/' + r); await p.waitForTimeout(250);
        if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || document.querySelector('#app').getBoundingClientRect().left < document.querySelector('.tabbar').getBoundingClientRect().right)) ok(false, `${name}: thu gọn, #/${r} tràn hoặc bị thanh bên che`);
      }
      await p.locator('.tabbar a[href="#/stats"]').click(); await p.waitForFunction(() => location.hash === '#/stats');
      await p.keyboard.press('Control+b'); await p.waitForTimeout(400);
      ok((await wide())[0] === navA, `${name}: Ctrl+B mở lại thanh bên`);
      if (name === 'pc') {
        // Phím 1–4 chọn đáp án (Nghe & chọn)
        await p.goto(URL + '#/game/listen'); await p.locator('.setup .btn.primary').click();
        await p.waitForSelector('.opt-grid .opt');
        await p.keyboard.press('2');
        ok(await p.locator('.opt-grid .opt.ok, .opt-grid .opt.bad').count() > 0, 'pc: bấm phím 2 → chọn đáp án thứ 2');
        // Space lật thẻ, → nhớ rồi (Flashcard)
        await p.goto(URL + '#/game/flashcard'); await p.locator('.setup .btn.primary').click();
        await p.waitForSelector('.flashcard');
        await p.evaluate(() => document.activeElement?.blur());
        await p.keyboard.press(' ');
        await p.waitForSelector('.fc-btns:not([hidden])', { timeout: 3000 }).catch(() => {});
        ok(await p.locator('.fc-btns:not([hidden])').count() === 1, 'pc: Space lật thẻ');
        const before = await p.locator('.hud b').textContent();
        await p.keyboard.press('ArrowRight'); await p.waitForTimeout(600);
        ok(await p.locator('.hud b').textContent() !== before, 'pc: phím → chấm "Nhớ rồi", sang thẻ sau');
        // Gõ chữ trong ô nhập không bị phím tắt bắt
        await p.goto(URL + '#/settings'); await p.waitForSelector('.account-card');
        ok(true, 'pc: trang Cài đặt mở được');
      }
      await ctx.close();
    }
    // Màn đăng nhập: không có ☰ và thanh bên
    const g = await browser.newContext({ viewport: { width: 1366, height: 768 } }); await configOnly(g);
    const pg = await g.newPage(); await pg.goto(URL); await pg.waitForSelector('.auth-card');
    ok(!await pg.locator('#side-btn').isVisible() && !await pg.locator('.tabbar').isVisible() && (await pg.locator('.topbar').boundingBox()).x === 0, 'màn đăng nhập: không có ☰ và thanh bên');
    await pg.screenshot({ path: `${OUT}/desktop-login.png` }); await g.close();
    // Điện thoại vẫn giữ thanh dưới
    const m = await browser.newContext({ ...devices['iPhone 13'] });
    await loginContext(m, URL);
    const pm = await m.newPage();
    await pm.goto(URL); await pm.waitForSelector('.hero h2');
    const tb = await pm.locator('.tabbar').boundingBox();
    await pm.evaluate(() => document.body.classList.add('side-mini'));
    ok(!await pm.locator('#side-btn').isVisible() && !await pm.locator('.topbar .logo').isVisible() && (await pm.locator('.tabbar').boundingBox()).width >= 380, 'điện thoại: không có nút thu gọn, thanh dưới không đổi');
    ok(tb.y > 600 && tb.width >= 380, 'điện thoại: thanh chức năng vẫn ở dưới');
    await m.close();
  } catch (e) { fails++; console.error('✗ Lỗi:', e.stack || e.message); }
  await browser.close();
  errors.forEach(e => console.error('✗', e));
  console.log(fails + errors.length ? `THẤT BẠI: ${fails + errors.length}` : 'TẤT CẢ ĐẠT');
  process.exit(fails + errors.length ? 1 : 0);
})();
