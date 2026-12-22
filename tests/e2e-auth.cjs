// E2E đăng nhập bắt buộc + tự đồng bộ + quản trị lớp: node tests/e2e-auth.cjs <url> <thư mục ảnh>
// Cần Supabase (GoTrue + PostgREST) và /api chạy (tests/dev-server.mjs), lớp N5-TEST đang mở.
// Biến môi trường: HANA_TEST_ANON, HANA_TEST_SERVICE (để cấp quyền admin cho tài khoản thử).
const { chromium, devices } = require('playwright');
const { loginContext, configOnly, createUser, SB } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/';
const OUT = process.argv[3] || '.';
let fails = 0;
const ok = (c, m) => { if (c) console.log('✓', m); else { fails++; console.error('✗', m); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY) || 'null'));
const synced = p => p.waitForFunction(() => document.getElementById('sync-dot')?.dataset.st === 'ok', null, { timeout: 20000 });
const addXP = (p, n) => p.evaluate(async n => { const s = await import('./js/storage.js'); s.addXP(n); }, n);
// Lần đầu vào app trên một máy: màn chào hỏi tên (điền sẵn) + giới tính.
const passWelcome = async (p, call = 'co') => {
  await p.waitForSelector('.hero h2, .welcome', { timeout: 20000 });
  if (await p.locator('.welcome').count()) {
    await p.locator(`.welcome .seg-btn[data-call="${call}"]`).click();
    await p.locator('.welcome button[type=submit]').click();
    await p.waitForSelector('.hero h2', { timeout: 10000 });
  }
};
const noOverflow = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

async function serviceClient() {
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(SB, process.env.HANA_TEST_SERVICE, { auth: { persistSession: false } });
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p, n) => { p.on('pageerror', e => errors.push(`${n}: ${e.message}`)); };
  try {
    // 0) Màn chờ có Hana: mạng nghẽn (boot.js không về) → vẫn đổi lời, báo chậm, có nút Tải lại
    const lines = p => p.locator('.load-say').textContent();
    const dog = p => p.waitForFunction(() => { const i = document.querySelector('.loading img'); return i?.complete && i.naturalWidth > 0; });
    for (const [n, o] of [['320', { viewport: { width: 320, height: 568 }, colorScheme: 'dark' }], ['ip13', devices['iPhone 13']], ['pc', { viewport: { width: 1440, height: 900 } }]]) {
      const c = await browser.newContext(o); await configOnly(c);
      const p = await c.newPage(); watch(p, 'cho-' + n);
      let hold = true; await p.route('**/js/boot.js', r => hold ? undefined : r.continue());
      await p.clock.install(); await p.goto(URL, { waitUntil: 'commit' }); await p.waitForSelector('.loading'); await dog(p);
      await p.waitForFunction(() => document.querySelector('.load-retry')?.onclick);
      const a = await lines(p); await p.clock.runFor(2600); const b = await lines(p); await p.clock.runFor(2500); const d = await lines(p);
      ok(/Chờ Hana một chút/.test(a) && new Set([a, b, d]).size === 3 && !await p.locator('.load-slow').isVisible(), `Màn chờ ${n}: có hình Hana, lời thoại đổi`);
      await wait(600); ok(await p.evaluate(() => getComputedStyle(document.querySelector('.loading')).opacity) === '1', `Màn chờ ${n}: hiện rõ`); // chờ thật (đồng hồ của trang đang bị tua)
      await p.screenshot({ path: `${OUT}/load-${n}.png` });
      await p.clock.runFor(3200); const slow = await p.locator('.load-slow').isVisible(), early = await p.locator('.load-retry').isVisible();
      await p.clock.runFor(12000);
      ok(slow && !early && await p.locator('.load-retry').isVisible() && await noOverflow(p), `Màn chờ ${n}: 8 giây báo mạng chậm, 20 giây có nút Tải lại, không tràn`);
      await p.screenshot({ path: `${OUT}/load-${n}-lau.png` });
      hold = false; await p.locator('.load-retry').click(); await p.waitForSelector('.auth-card');
      ok(await p.locator('.loading').count() === 0, `Màn chờ ${n}: bấm Tải lại → vào được, màn chờ biến mất`);
      await c.close();
    }
    { // Màn chờ khác: lấy tiến độ sau đăng nhập, đăng xuất
      const c = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await loginContext(c, URL, { welcome: true });
      const p = await c.newPage(); watch(p, 'cho-khac');
      let open; const gate = new Promise(r => { open = r; });
      await p.route('**/rest/v1/progress**', async r => { await gate; await r.continue().catch(() => {}); });
      await p.goto(URL); await p.waitForFunction(() => /tiến độ của bạn/.test(document.querySelector('.load-say')?.textContent)); await dog(p); await p.waitForTimeout(500);
      ok(await p.locator('.loading').count() === 1, 'Màn chờ lấy tiến độ sau đăng nhập'); await p.screenshot({ path: `${OUT}/load-tien-do.png` });
      open(); await passWelcome(p); ok(await p.locator('.loading').count() === 0, 'Tải xong tiến độ → màn chờ biến mất');
      await synced(p); await p.route('**/auth/v1/logout**', async r => { await wait(2000); await r.continue().catch(() => {}); });
      const out = p.evaluate(() => import('./js/session.js').then(s => s.logout({ force: true }))).catch(() => {});
      await p.waitForFunction(() => /Hẹn gặp lại/.test(document.querySelector('.load-say')?.textContent), null, { timeout: 15000, polling: 20 });
      await dog(p); ok(/wave/.test(await p.locator('.loading img').getAttribute('src')), 'Màn chờ lúc đăng xuất: Hana vẫy chào'); await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/load-dang-xuat.png` });
      await out; await p.waitForSelector('.auth-card'); await c.close();
    }

    // 1) Chưa đăng nhập: mọi trang chỉ hiện màn đăng nhập
    const c0 = await browser.newContext({ ...devices['iPhone SE'] });
    await configOnly(c0);
    const p0 = await c0.newPage(); watch(p0, 'guest');
    for (const r of ['home', 'learn', 'learn/games', 'lesson/1', 'game/flashcard', 'hana', 'stats', 'settings', 'admin']) {
      await p0.goto(URL + '#/' + r); await p0.waitForSelector('.auth-card');
      const leak = await p0.locator('.game-grid, .list-item, .mochi-home, .lesson, .account-card, .adm').count();
      ok(!leak && !(await p0.locator('.tabbar').isVisible()), `Chưa đăng nhập: #/${r} chỉ thấy màn đăng nhập`);
    }
    await p0.screenshot({ path: `${OUT}/auth-login.png` });
    // Sai mật khẩu
    await p0.goto(URL + '#/home'); await p0.waitForSelector('.auth-card');
    await p0.fill('input[name=username]', 'khongcoai'); await p0.fill('input[name=password]', 'saimatkhau');
    await p0.click('.auth-card button[type=submit]');
    await p0.waitForSelector('.auth-err:not([hidden])');
    ok(/Sai tên đăng nhập/.test(await p0.textContent('.auth-err')), 'Sai mật khẩu → báo lỗi, không vào được');
    // Đăng ký: sai mã lớp, mật khẩu không khớp, rồi đúng
    await p0.click('.auth-card .btn.ghost'); await p0.waitForSelector('input[name=class_code]');
    const uname = 'hv' + Date.now().toString(36);
    const fill = async (code, pw2) => {
      await p0.fill('input[name=username]', uname); await p0.fill('input[name=display_name]', 'Lan');
      await p0.fill('input[name=password]', 'matkhau123'); await p0.fill('input[name=password2]', pw2); await p0.fill('input[name=class_code]', code);
      await p0.click('.auth-card button[type=submit]');
    };
    await fill('N5-TEST', 'khac1234');
    await p0.waitForSelector('.auth-err:not([hidden])');
    { const t = await p0.textContent('.auth-err'); if (!/chưa khớp/.test(t)) console.error('  auth-err:', t); } ok(/chưa khớp/.test(await p0.textContent('.auth-err')), 'Nhập lại mật khẩu không khớp → báo lỗi');
    await fill('SAI-MA', 'matkhau123');
    await p0.waitForFunction(() => /Mã lớp/.test(document.querySelector('.auth-err')?.textContent || ''), null, { timeout: 10000 });
    ok(true, 'Sai mã lớp → không tạo được tài khoản');
    await p0.screenshot({ path: `${OUT}/auth-register.png` });
    await fill('n5-test', 'matkhau123');
    await p0.waitForSelector('.welcome', { timeout: 20000 });
    ok(await p0.inputValue('.welcome input') === 'Lan', 'Đăng ký xong → màn chào hỏi tên (điền sẵn tên hiển thị) + giới tính');
    await p0.locator('.welcome button[type=submit]').click();
    ok(await p0.locator('.welcome .pill.bad:not([hidden])').count() === 1, 'Chưa chọn giới tính → nhắc chọn, chưa cho vào');
    await passWelcome(p0, 'co');
    ok((await p0.textContent('.hero h2')).includes('Lan'), 'Đăng ký có mã lớp → vào app, Hana chào bằng tên hiển thị');
    const uid = await p0.evaluate(() => JSON.parse(localStorage.getItem('hana.profile')).id);
    await p0.evaluate(id => { window.__N5KEY = 'n5game.v1.' + id; }, uid);
    ok(await p0.locator('.course-card').count() === 1 && await p0.locator('.game-grid').count() === 0, 'Trang chủ có thẻ Giáo trình, không còn lưới trò chơi');

    // 2) Học → tự đồng bộ (không bấm gì)
    await addXP(p0, 30);
    await p0.waitForFunction(() => document.getElementById('sync-dot')?.dataset.st === 'pending', null, { timeout: 5000 }).catch(() => {});
    await synced(p0);
    const svc = await serviceClient();
    let row = (await svc.from('progress').select('xp_total, data').eq('user_id', uid).single()).data;
    ok(row?.xp_total >= 30, `Tự đồng bộ lên máy chủ sau khi học (xp_total=${row?.xp_total})`);
    ok(!row.data.settings.birthday && !('theme' in row.data.settings), 'Không gửi sinh nhật / giao diện lên máy chủ');
    ok(row.data.settings.call === 'co' && row.data.settings.name === 'Lan', 'Tên + giới tính được đồng bộ lên máy chủ');

    // 3) Máy thứ hai đăng nhập: thấy đúng XP; học ở máy 2 → máy 1 nhận được
    const c2 = await browser.newContext({ ...devices['Pixel 7'] });
    await configOnly(c2);
    const p2 = await c2.newPage(); watch(p2, 'may2');
    await p2.goto(URL); await p2.waitForSelector('.auth-card');
    await p2.fill('input[name=username]', uname.toUpperCase()); await p2.fill('input[name=password]', 'matkhau123');
    await p2.click('.auth-card button[type=submit]');
    await p2.waitForSelector('.hero h2, .welcome', { timeout: 20000 });
    ok(await p2.locator('.welcome').count() === 0, 'Máy thứ hai đăng nhập → vào thẳng Trang chủ, không hỏi lại tên / giới tính');
    await p2.evaluate(id => { window.__N5KEY = 'n5game.v1.' + id; }, uid);
    await p2.waitForFunction(() => JSON.parse(localStorage.getItem(window.__N5KEY) || '{}').xp?.total >= 30, null, { timeout: 15000 }).catch(() => {});
    ok((await state(p2))?.xp?.total >= 30, 'Máy thứ hai đăng nhập (tên viết hoa vẫn được) → có đúng XP từ máy 1');
    await addXP(p2, 20); await synced(p2);
    // máy 1 quay lại app → kéo về
    await p0.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await p0.waitForFunction(() => JSON.parse(localStorage.getItem(window.__N5KEY)).xp.total >= 50, null, { timeout: 15000 }).catch(() => {});
    ok((await state(p0)).xp.total >= 50, 'Học ở máy 2 → máy 1 tự nhận tiến độ mới');

    // 4) Mất mạng: học vẫn lưu, có mạng lại tự gửi
    await c2.setOffline(true);
    await p2.evaluate(() => window.dispatchEvent(new Event('offline')));
    await addXP(p2, 7);
    await p2.waitForFunction(() => ['offline', 'pending'].includes(document.getElementById('sync-dot')?.dataset.st), null, { timeout: 8000 }).catch(() => {});
    ok(['offline', 'pending'].includes(await p2.evaluate(() => document.getElementById('sync-dot').dataset.st)), 'Mất mạng: báo chờ đồng bộ');
    await p2.reload().catch(() => {});
    await p2.waitForSelector('.hero h2', { timeout: 15000 }).catch(() => {});
    ok(await p2.locator('.hero h2').count() === 1, 'Mất mạng vẫn mở app được (phiên lưu trên máy)');
    await c2.setOffline(false);
    await p2.evaluate(() => window.dispatchEvent(new Event('online')));
    await synced(p2);
    row = (await svc.from('progress').select('xp_total').eq('user_id', uid).single()).data;
    ok(row.xp_total >= 57, `Có mạng lại → tự gửi phần học offline (xp_total=${row.xp_total})`);

    // 5) Học viên không vào được trang quản trị
    await p0.goto(URL + '#/admin'); await p0.waitForSelector('.card h2');
    ok(/Không có quyền/.test(await p0.textContent('.card h2')), 'Học viên vào #/admin → bị chặn');
    await p0.goto(URL + '#/settings/account'); await p0.waitForSelector('.account-card');
    ok(await p0.locator('.admin-link').count() === 0, 'Học viên không thấy nút Quản trị');

    // 6) Admin: xem lớp, chi tiết học viên, đặt lại mật khẩu
    const c3 = await browser.newContext({ ...devices['iPad Mini'] });
    const adm = await createUser(URL, { display: 'Cô Hân' });
    await svc.from('profiles').update({ role: 'admin' }).eq('username', adm.username);
    await loginContext(c3, URL, { account: adm });
    const p3 = await c3.newPage(); watch(p3, 'admin');
    await p3.goto(URL + '#/settings/account'); await p3.waitForSelector('.admin-link');
    await p3.route('**/rest/v1/classes**', async r => { await wait(1500); await r.continue().catch(() => {}); });
    await p3.click('.admin-link'); await p3.waitForFunction(() => /mở sổ lớp/.test(document.querySelector('.load-say')?.textContent)); await dog(p3); await p3.waitForTimeout(500);
    ok(await noOverflow(p3), 'Màn chờ mở trang quản trị'); await p3.screenshot({ path: `${OUT}/load-admin.png` });
    await p3.waitForSelector('.adm-class-pick'); await p3.unroute('**/rest/v1/classes**');
    ok(await p3.locator('.loading').count() === 0, 'Trang quản trị tải xong → màn chờ biến mất');
    await p3.selectOption('.adm-class-pick', 'N5-TEST');
    await p3.waitForSelector(`.adm-cards a[href="#/admin/u/${uid}"]`);
    ok(true, 'Admin: chọn lớp N5-TEST thấy học viên vừa đăng ký');
    await p3.screenshot({ path: `${OUT}/admin-class.png`, fullPage: true });
    ok(await noOverflow(p3), 'Trang quản trị không tràn ngang (iPad)');
    await p3.click(`.adm-cards a[href="#/admin/u/${uid}"]`);
    await p3.waitForSelector('.adm-xp .day-chart');
    await p3.click('[data-tab="lessons"]'); const nL = await p3.locator('.adm-lesson').count();
    await p3.click('[data-tab="history"]'); const his = await p3.textContent('[role=tabpanel]');
    ok(nL === 25 && his.includes('Lịch sử học'), 'Admin: chi tiết học viên có biểu đồ XP 30 ngày, tiến độ 25 bài, lịch sử');
    await p3.click('.adm-reset'); await p3.click('.ask-no'); await p3.waitForSelector('.ask-dlg', { state: 'detached' });
    ok(await p3.locator('.adm-pw:not([hidden])').count() === 0, 'Đặt lại mật khẩu: bấm Huỷ thì không làm gì');
    await p3.click('.adm-reset'); await p3.click('.ask-ok');
    await p3.waitForSelector('.temp-pw');
    const tmp = (await p3.textContent('.temp-pw')).trim();
    await p3.screenshot({ path: `${OUT}/admin-student.png`, fullPage: true });
    ok(tmp.length >= 10, 'Admin đặt lại mật khẩu → hiện mật khẩu tạm');
    // Admin tạo lớp mới
    const newCode = 'N5-E' + Date.now().toString(36).slice(-4).toUpperCase();
    await p3.goto(URL + '#/admin');
    await p3.click('.adm-new-open'); await p3.waitForSelector('.adm-new[open]');
    await p3.fill('.adm-new input[aria-label="Mã lớp mới"]', newCode); await p3.fill('.adm-new input[aria-label="Tên lớp"]', 'Lớp E2E');
    await p3.click('.adm-new button[type=submit]');
    await p3.waitForSelector(`.adm-class[data-code="${newCode}"]`);
    ok(true, 'Admin tạo lớp mới bằng mã ' + newCode);

    // 7) Học viên đăng nhập bằng mật khẩu tạm; mật khẩu cũ hết hiệu lực; đăng xuất xoá dữ liệu máy
    const c4 = await browser.newContext({ ...devices['iPhone SE'], colorScheme: 'dark' });
    await configOnly(c4);
    const p4 = await c4.newPage(); watch(p4, 'hv-tmp');
    await p4.goto(URL); await p4.waitForSelector('.auth-card');
    await p4.fill('input[name=username]', uname); await p4.fill('input[name=password]', 'matkhau123');
    await p4.click('.auth-card button[type=submit]'); await p4.waitForSelector('.auth-err:not([hidden])');
    ok(true, 'Mật khẩu cũ không dùng được nữa');
    await p4.fill('input[name=password]', tmp); await p4.click('.auth-card button[type=submit]');
    await passWelcome(p4);
    ok(true, 'Đăng nhập bằng mật khẩu tạm thành công');
    await p4.goto(URL + '#/settings/account'); await p4.waitForSelector('.account-card');
    // Đổi mật khẩu: phải nhập đúng mật khẩu hiện tại
    const pwForm = p4.locator('.pw-dlg form');
    await p4.locator('.account-card button', { hasText: 'Đổi mật khẩu' }).click();
    const pwIn = pwForm.locator('input');
    await pwIn.nth(0).fill('saihoantoan1'); await pwIn.nth(1).fill('matkhaumoi1'); await pwIn.nth(2).fill('matkhaumoi1');
    await pwForm.locator('button[type=submit]').click();
    await p4.waitForFunction(() => /hiện tại không đúng/.test(document.querySelector('.pw-dlg .adm-dlg-err')?.textContent || ''), null, { timeout: 10000 });
    ok(true, 'Đổi mật khẩu: sai mật khẩu hiện tại → từ chối');
    await pwIn.nth(0).fill(tmp); await pwForm.locator('button[type=submit]').click();
    await p4.waitForFunction(() => [...document.querySelectorAll('.toast')].some(t => /Đã đổi mật khẩu/.test(t.textContent)), null, { timeout: 10000 }).catch(async e => { console.error('toast:', await p4.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent))); throw e; });
    ok(true, 'Đổi mật khẩu: đúng mật khẩu hiện tại → đổi được');
    await p4.waitForTimeout(3200);
    await p4.screenshot({ path: `${OUT}/auth-settings-dark.png` });
    ok(await noOverflow(p4), 'Cài đặt (tài khoản) không tràn ngang');
    await p4.evaluate(() => { sessionStorage.removeItem('sawWelcome'); new MutationObserver(() => { if (document.querySelector('.welcome')) sessionStorage.setItem('sawWelcome', '1'); }).observe(document.body, { childList: true, subtree: true }); });
    await p4.click('.logout-btn'); await p4.waitForSelector('.ask-dlg[open]'); await p4.screenshot({ path: `${OUT}/ask-logout.png` });
    await p4.keyboard.press('Escape'); await p4.waitForSelector('.ask-dlg', { state: 'detached' });
    ok(await p4.locator('.account-card').count() === 1, 'Đăng xuất: bấm Esc thì ở lại');
    await p4.click('.logout-btn'); await p4.click('.ask-ok');
    await p4.waitForSelector('.auth-card', { timeout: 15000 });
    ok(!(await p4.evaluate(() => sessionStorage.getItem('sawWelcome'))), 'Đăng xuất không hiện lại màn chào (tên/giới tính)');
    const left = await p4.evaluate(id => ({ data: !!localStorage.getItem('n5game.v1.' + id), auth: !!localStorage.getItem('hana.auth') }), uid);
    ok(!left.data && !left.auth, 'Đăng xuất → quay về màn đăng nhập, xoá tiến độ và phiên trên máy');
    // Đăng nhập lại cùng máy (mật khẩu vừa đổi): không hỏi lại tên / giới tính
    await p4.fill('input[name=username]', uname); await p4.fill('input[name=password]', 'matkhaumoi1');
    await p4.click('.auth-card button[type=submit]');
    await p4.waitForSelector('.hero h2, .welcome', { timeout: 20000 });
    ok(await p4.locator('.welcome').count() === 0 && (await p4.textContent('.hero h2')).includes('Lan'), 'Đăng xuất rồi đăng nhập lại → vào thẳng Trang chủ, giữ tên + giới tính');

    // 8) Admin quản lý học viên: thẻ Quản trị viên, thêm, sửa, khoá, xoá
    await p3.goto(URL + '#/admin/c/N5-TEST'); await p3.waitForSelector('.adm-admins');
    ok((await p3.textContent('.adm-admins')).includes('Cô Hân') && !(await p3.textContent('.adm-cards')).includes('Cô Hân'),
      'Thẻ "Quản trị viên" hiện admin; bảng học viên không tính admin');
    const nu = 'e' + Date.now().toString(36).slice(-8);
    await p3.click('.adm-add-open'); await p3.waitForSelector('.adm-add[open]');
    await p3.fill('.adm-add input[aria-label="Tên đăng nhập"]', nu); await p3.fill('.adm-add input[aria-label="Tên hiển thị"]', 'Bé Mai');
    await p3.click('.adm-add button[type=submit]');
    await p3.waitForSelector('.adm-add-out .temp-pw');
    const npw = (await p3.textContent('.adm-add-out .temp-pw')).trim();
    await p3.waitForSelector('.adm-cards :text("Bé Mai")');
    ok(npw.length >= 10 && (await p3.textContent('.adm-cards')).includes('Bé Mai'), 'Admin thêm học viên → hiện mật khẩu tạm, học viên có trong bảng');
    await p3.screenshot({ path: `${OUT}/admin-add.png` });
    await p3.click('.adm-dlg button:has-text("Xong")');
    const c5 = await browser.newContext({ ...devices['iPhone SE'] });
    await configOnly(c5);
    const p5 = await c5.newPage(); watch(p5, 'hv-moi');
    const loginUi = async (u, pw) => { await p5.goto(URL); await p5.waitForSelector('.auth-card'); await p5.fill('input[name=username]', u); await p5.fill('input[name=password]', pw); await p5.click('.auth-card button[type=submit]'); };
    await loginUi(nu, npw); await passWelcome(p5);
    ok((await p5.textContent('.hero h2')).includes('Bé Mai'), 'Học viên do admin tạo đăng nhập được bằng mật khẩu tạm');
    await synced(p5);
    // Sửa tên hiển thị
    await p3.click(`.adm-cards a:has-text("Bé Mai")`); await p3.click('.adm-edit-open'); await p3.waitForSelector('.adm-edit');
    const nuId = p3.url().split('/').pop();
    await p3.fill('.adm-edit input[aria-label="Tên hiển thị"]', 'Mai Anh');
    await p3.click('.adm-edit button[type=submit]');
    await p3.waitForFunction(() => document.querySelector('main h2')?.textContent.includes('Mai Anh'));
    await p3.click('[data-tab="overview"]');
    ok((await p3.textContent('.adm-info')).includes('Nữ'), 'Sửa tên hiển thị → lưu; chi tiết hiện giới tính đã đồng bộ');
    await p3.screenshot({ path: `${OUT}/admin-manage.png`, fullPage: true });
    // Khoá → học viên bị đẩy ra màn đăng nhập kèm thông báo; mở khoá → vào lại được
    await p3.click('[data-tab="account"]'); await p3.click('.adm-lock'); await p3.click('.ask-ok'); await p3.waitForSelector('.adm-profile .adm-locked');
    await p5.reload(); await p5.waitForSelector('.auth-card');
    ok(/bị khoá/.test(await p5.textContent('.auth-card')), 'Bị khoá → đang mở app cũng bị đưa về màn đăng nhập, báo "bị khoá"');
    await p5.fill('input[name=username]', nu); await p5.fill('input[name=password]', npw); await p5.click('.auth-card button[type=submit]');
    await p5.waitForSelector('.auth-err:not([hidden])');
    ok(/bị khoá/.test(await p5.textContent('.auth-err')), 'Bị khoá → đăng nhập báo "Tài khoản đã bị khoá"');
    await p3.goto(URL + '#/admin/c/N5-TEST'); await p3.waitForSelector('.adm-cards');
    ok(await p3.locator(`.adm-cards tr:has(a[href="#/admin/u/${nuId}"]) .adm-locked`).count() === 1, 'Bảng học viên có nhãn 🔒 Đã khoá');
    await p3.goto(URL + '#/admin/u/' + nuId); await p3.click('[data-tab="account"]'); await p3.waitForSelector('.adm-edit');
    await p3.click('.adm-lock'); await p3.click('.ask-ok'); await p3.waitForSelector('.adm-lock:has-text("Khoá tài khoản")');
    await loginUi(nu, npw); await p5.waitForSelector('.hero h2');
    ok(true, 'Mở khoá → đăng nhập lại được');
    // Xoá: xác nhận → tải file sao lưu → gõ lại tên đăng nhập
    await p3.click('.adm-delete'); await p3.fill('.del-dlg .input', 'saiten'); await p3.click('.del-dlg [type=submit]'); await p3.waitForSelector('.del-dlg .adm-dlg-err:not([hidden])');
    ok(/không khớp/.test(await p3.textContent('.del-dlg .adm-dlg-err')), 'Xoá: gõ sai tên → không xoá');
    const dl = p3.waitForEvent('download');
    await p3.fill('.del-dlg .input', nu); await p3.click('.del-dlg [type=submit]');
    const file = await dl;
    await p3.waitForURL(/#\/admin\/c\//); await p3.waitForSelector('.adm-cards');
    ok(/hana-backup-/.test(file.suggestedFilename()), 'Xoá: gõ đúng tên → tải file sao lưu trước khi xoá');
    ok(await p3.locator('.adm-row').count() > 0 && await p3.locator(`.adm-cards a[href="#/admin/u/${nuId}"]`).count() === 0, 'Xoá xong → học viên biến khỏi bảng');
    await p5.reload(); await p5.waitForSelector('.auth-card');
    ok(true, 'Tài khoản đã xoá → máy học viên về màn đăng nhập');
    ok(await noOverflow(p3), 'Trang quản trị (có form thêm học viên) không tràn ngang (iPad)');
    await c5.close();
    await c4.close(); await c3.close(); await c2.close(); await c0.close();
  } catch (e) { fails++; console.error('✗ Lỗi:', e.stack || e.message); for (const c of browser.contexts()) for (const pg of c.pages()) { console.error('  trang:', pg.url(), (await pg.textContent('main').catch(() => '')).slice(0, 200)); await pg.screenshot({ path: `${OUT}/auth-fail-${Math.random().toString(36).slice(2, 6)}.png` }).catch(() => {}); } }
  await browser.close();
  errors.forEach(e => console.error('✗', e));
  console.log(fails + errors.length ? `THẤT BẠI: ${fails + errors.length}` : 'TẤT CẢ ĐẠT');
  process.exit(fails + errors.length ? 1 : 0);
})();
