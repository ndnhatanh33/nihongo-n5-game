// E2E trang Cài đặt (js/settings.js): node tests/e2e-settings.cjs <url> <thư mục ảnh>. Cần stack local (xem login-helper.cjs).
const { chromium, devices } = require('playwright');
const { createUser, loginContext } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0; const errors = [];
const ok = (c, m) => { if (c) console.log('✓', m); else { fails++; console.error('✗', m); } };
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)));
const G = ['account', 'study', 'sound', 'hana', 'app', 'data'];
const page = async (ctx, name) => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(`${name}: ${e.message}`)); return p; };
// Tràn ngang, điều khiển lòi khỏi khung, hai nút cạnh nhau gần hơn 8px, vùng bấm thấp hơn 28px
const layout = p => p.evaluate(() => {
  const bad = [], W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth > W + 1) bad.push('tràn ngang');
  const vis = e => e.offsetParent;
  for (const r of [...document.querySelectorAll('.set-row')].filter(vis)) {
    const b = r.getBoundingClientRect(), t = r.querySelector('.set-text').getBoundingClientRect(), c = r.querySelector('.set-ctl')?.getBoundingClientRect();
    if (c && (c.right > b.right - 8 || c.left < b.left + 8)) bad.push('lòi: ' + r.textContent.slice(0, 30));
    if (c && !(c.top >= t.bottom || c.left >= t.right + 7)) bad.push('đè: ' + r.textContent.slice(0, 30));
    if (t.width < 110 && t.height > 32) bad.push('chữ bị ép: ' + r.textContent.slice(0, 30));
    const k = [...r.querySelectorAll('.set-ctl > *')].filter(vis).map(e => e.getBoundingClientRect());
    k.forEach((x, i) => { if (x.height < 20) bad.push('thấp'); k.slice(i + 1).forEach(y => { if (Math.max(y.left - x.right, x.left - y.right, y.top - x.bottom, x.top - y.bottom) < 7.5) bad.push('sát: ' + r.textContent.slice(0, 30)); }); });
  }
  return bad;
});

async function look(browser, [name, opt]) {
  const ctx = await browser.newContext(opt); await loginContext(ctx, URL, { display: 'Lan Anh', sync: false });
  const p = await page(ctx, name), wide = (opt.viewport.width >= 900);
  await p.goto(URL + '#/settings'); await p.waitForSelector('.set-nav');
  await p.screenshot({ path: `${OUT}/set-${name}.png` });
  ok(await p.locator('.set-panel').isVisible() === wide && await p.locator('.set-nav').isVisible(), `${name}: ${wide ? 'hai cột, mở sẵn nhóm đầu' : 'chỉ hiện danh sách nhóm'}`);
  const bad = [];
  for (const g of G) {
    if (!wide) await p.goto(URL + '#/settings');
    await p.locator(g === 'account' ? '.set-me' : `.set-item[data-g="${g}"]`).click();
    await p.waitForSelector(`.set-panel[data-group="${g}"]`);
    if (g === 'account') await p.locator('.set-user').evaluate(e => { e.textContent = '@' + 'm'.repeat(20); }); // tên đăng nhập dài nhất được phép
    bad.push(...(await layout(p)).map(x => g + ' ' + x));
    if (await p.locator('.set-nav').isVisible() !== wide) bad.push(g + ' danh sách nhóm hiện sai');
    await p.screenshot({ path: `${OUT}/set-${name}-${g}.png`, fullPage: true });
  }
  ok(!bad.length, `${name}: 6 nhóm không tràn, không dính nhau ${bad.join(' | ')}`);
  if (wide) ok(await p.locator('.set-item[aria-current="page"]').getAttribute('data-g') === 'data', `${name}: nhóm đang mở được đánh dấu`);
  else {
    ok((await p.textContent('#page-title')) === 'Dữ liệu', `${name}: tiêu đề là tên nhóm`);
    await p.click('#back-btn'); await p.waitForSelector('.set-list'); ok(await p.locator('.set-list').isVisible(), `${name}: nút quay lại về danh sách`);
  }
  await ctx.close();
}

async function save(browser) { // các cài đặt được lưu và còn sau khi tải lại
  const ctx = await browser.newContext(devices['iPhone 13']); await loginContext(ctx, URL, { sync: false }); const p = await page(ctx, 'save');
  const go = async g => { await p.goto(URL + '#/settings/' + g); await p.waitForSelector(`.set-panel[data-group="${g}"]`); };
  await go('account'); await p.fill('.set-name', 'Mai'); await p.locator('.set-name').blur();
  await go('study'); await p.selectOption('.goal-select', '50'); await p.click('.switch[data-key="romaji"]');
  await go('sound'); await p.click('.switch[data-key="sfx"]'); await p.locator('.tts-rate').fill('1'); ok((await p.locator('.set-val').first().textContent()) === '1,00×', 'Thanh trượt hiện giá trị');
  await p.locator('.slow-rate').fill('0.4');
  await go('hana'); await p.click('[data-call="cau"]'); for (const k of ['mochiGame', 'mochiVoice', 'mochiEvents']) await p.click(`.switch[data-key="${k}"]`);
  await go('app'); await p.click('.theme-seg [data-v="dark"]'); ok(await p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'Đổi sang giao diện tối ngay');
  await p.reload(); await p.waitForSelector('.theme-seg .on[data-v="dark"]');
  const s = (await state(p)).settings;
  ok(s.name === 'Mai' && s.dailyGoal === 50 && s.romaji === false && s.sfx === false && s.ttsRate === 1 && s.ttsSlow === 0.4 && s.call === 'cau' && s.mochiGame === false && s.mochiVoice === false && s.mochiEvents === false && s.theme === 'dark', 'Mọi cài đặt được lưu ' + JSON.stringify(s));
  await go('hana'); ok(!(await p.locator('.switch:checked').count()), 'Mở lại: công tắc đúng trạng thái đã lưu');
  await ctx.close();
}

async function wipe(browser) { // xoá tiến độ: mất cả trên máy chủ và máy khác, không quay lại
  const acc = await createUser(URL, { display: 'Lan' });
  const open = async n => { const c = await browser.newContext(devices['iPhone 13']); await loginContext(c, URL, { account: acc }); const p = await page(c, n); await p.goto(URL); await p.waitForSelector('.hero h2'); return p; };
  const xp = async p => (await state(p))?.xp?.total;
  const sync = async p => { await p.goto(URL + '#/settings/account'); await p.locator('button', { hasText: 'Đồng bộ ngay' }).click(); await p.waitForTimeout(300); await p.waitForFunction(() => /Đã đồng bộ/.test(document.querySelector('.sync-st').textContent)); };
  const a = await open('máy A');
  await a.goto(URL + '#/settings/account'); await a.waitForFunction(() => /Đã đồng bộ/.test(document.querySelector('.sync-st')?.textContent || ''));
  const file = `${OUT}/seed-backup.json`, st = await state(a); st.xp = { total: 120, days: { '2026-12-20': 120 } }; st.progress = { 1: { steps: { vocab: 1 }, stars: 2 } };
  require('fs').writeFileSync(file, JSON.stringify(st));
  const imp = async p => { await p.goto(URL + '#/settings/data'); await p.locator('.data-file').setInputFiles(file); await p.waitForFunction(() => JSON.parse(localStorage.getItem(window.__N5KEY)).xp.total === 120); };
  await imp(a); await sync(a);
  const b = await open('máy B'); await sync(b); ok(await xp(b) === 120, 'Máy B nhận 120 XP từ máy chủ');
  await a.goto(URL + '#/settings/data'); await a.click('.wipe-open'); await a.waitForSelector('.wipe-dlg[open]'); await a.screenshot({ path: `${OUT}/set-wipe.png` });
  const f = a.locator('.wipe-dlg');
  await f.locator('.input').fill('abc'); await f.locator('[type=submit]').click(); await a.waitForSelector('.adm-dlg-err:not([hidden])');
  ok(await xp(a) === 120, 'Chưa gõ XOA thì không xoá');
  await f.locator('.input').fill('XOA'); await f.locator('[type=submit]').click(); await f.waitFor({ state: 'detached' });
  await sync(a); await a.reload(); await a.waitForSelector('.set-panel'); await sync(a);
  const s = await state(a); ok(s.xp.total === 0 && !Object.keys(s.progress).length && s.settings.name === 'Lan', 'Xoá xong, đồng bộ và mở lại: tiến độ không quay về, tên vẫn giữ');
  await sync(b); ok(await xp(b) === 0, 'Máy B cũng mất tiến độ khi đồng bộ');
  await sync(a); ok(await xp(a) === 0, 'Máy B không đẩy ngược tiến độ cũ lên');
  await imp(a); await sync(a); await sync(b); ok(await xp(a) === 120 && await xp(b) === 120, 'Nhập lại file sao lưu cũ sau khi xoá: khôi phục được trên cả 2 máy');
}

async function dialogs(browser) { // hỏi gộp tiến độ cũ khi mở app; đăng xuất lúc mất mạng
  const acc = await createUser(URL, { display: 'Lan' }), c = await browser.newContext(devices['iPhone 13']);
  let native = 0; c.on('dialog', d => { native++; d.dismiss(); });
  await loginContext(c, URL, { account: acc });
  await c.addInitScript(() => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; Object.keys(localStorage).filter(k => k.startsWith('hana.legacyAsked')).forEach(k => localStorage.removeItem(k)); localStorage.setItem('n5game.v1', JSON.stringify({ version: 1, settings: { name: 'Lan', call: 'co' }, xp: { total: 77, days: { '2026-12-1': 77 } }, sessions: [] })); } });
  const p = await page(c, 'dialogs'); await p.goto(URL); await p.waitForSelector('.ask-dlg[open]');
  ok(/77 XP/.test(await p.textContent('.ask-dlg')), 'Mở app có tiến độ cũ: hỏi gộp bằng hộp thoại trong app'); await p.screenshot({ path: `${OUT}/ask-merge.png` });
  await p.click('.ask-ok'); await p.waitForSelector('.hero h2'); ok((await state(p)).xp.total === 77, 'Bấm Gộp: tiến độ cũ vào tài khoản');
  await p.goto(URL + '#/settings/account'); await p.waitForFunction(() => /Đã đồng bộ/.test(document.querySelector('.sync-st').textContent));
  await c.setOffline(true); await p.fill('.set-name', 'Mai'); await p.locator('.set-name').blur();
  await p.click('.logout-btn'); await p.click('.ask-ok'); await p.waitForSelector('.ask-dlg:has-text("Chưa gửi được")');
  await p.click('.ask-no'); await p.waitForSelector('.ask-dlg', { state: 'detached' });
  ok(await p.locator('.account-card').count() === 1 && (await state(p)).settings.name === 'Mai', 'Đăng xuất khi mất mạng: chọn Ở lại thì giữ nguyên');
  await c.setOffline(false); await p.waitForFunction(() => /Đã đồng bộ/.test(document.querySelector('.sync-st').textContent), null, { timeout: 15000 });
  ok(true, 'Có mạng lại: vẫn tự đồng bộ tiếp sau khi chọn Ở lại');
  await p.click('.pw-open'); await p.click('.pw-dlg [type=submit]'); ok(/Hãy nhập: Mật khẩu hiện tại/.test(await p.textContent('.pw-dlg .adm-dlg-err')), 'Bỏ trống ô bắt buộc: báo lỗi trong app');
  await p.click('.pw-dlg .adm-dlg-x'); ok(native === 0, 'Không có hộp thoại nào của trình duyệt');
}

(async () => {
  const browser = await chromium.launch();
  const run = f => f.catch(e => { fails++; console.error('✗', e.message.slice(0, 400)); });
  await Promise.all([
    ...[['pc', { viewport: { width: 1366, height: 768 } }], ['pc-toi', { viewport: { width: 1920, height: 1080 }, colorScheme: 'dark' }], ['ipad', devices['iPad Mini']], ['se', { ...devices['iPhone SE'], colorScheme: 'dark' }], ['ip13', devices['iPhone 13']]].map(x => run(look(browser, x))),
    run(save(browser)), run(wipe(browser)), run(dialogs(browser))]);
  await browser.close();
  if (errors.length) { fails++; console.error('Lỗi trang:', errors); }
  console.log(fails ? `✗ ${fails} lỗi` : '✓ E2E Cài đặt OK'); process.exit(fails ? 1 : 0);
})();
