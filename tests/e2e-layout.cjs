// E2E bố cục: Trang chủ, Học, Bài học, thông báo album — nội dung chính phải nằm trong màn hình đầu.
//   node tests/e2e-layout.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0;
const ok = (c, m, x = '') => { if (c) console.log('✓', m); else { fails++; console.error('✗', m, x); } };
const SCR = {
  se: { ...devices['iPhone SE'] }, ip13: { ...devices['iPhone 13'] }, ipad: { viewport: { width: 820, height: 1180 } },
  laptop: { viewport: { width: 1024, height: 700 } }, 'pc-thap': { viewport: { width: 1414, height: 720 } }, pc: { viewport: { width: 1440, height: 900 } }, 'pc-toi': { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }, 'se-toi': { ...devices['iPhone SE'], colorScheme: 'dark' },
};
const box = (p, s) => p.locator(s).first().boundingBox();
const all = { vocab: 1, grammar: 1, sent: 1, quiz: 1, dialog: 1 };

async function screen(browser, name) {
  const c = await browser.newContext(SCR[name]);
  await loginContext(c, URL, { display: 'Lan', sync: false });
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => ok(false, `${name}: lỗi JS`, e.message));
  const go = async r => { await p.goto(URL + '#/' + r); await p.waitForTimeout(250); };
  const shot = n => p.screenshot({ path: `${OUT}/lay-${name}-${n}.png` });
  const wide = SCR[name].viewport.width >= 900;
  // Người mới (còn dòng "Để xong bước này"): PC vẫn thấy đủ nút trong một màn hình
  if (wide) { await p.goto(URL + '#/lesson/1/vocab'); await p.waitForSelector('.flip-card'); const b = await box(p, '.step-next'); ok(b.y + b.height <= SCR[name].viewport.height, `${name}: người mới mở Bài 1 thấy nút Ngữ pháp không cần cuộn`, JSON.stringify(b)); await p.evaluate(() => localStorage.removeItem('x')); }
  // Người mới: trang Học đứng ở đầu
  await p.goto(URL + '#/learn'); await p.waitForSelector('.list-item.current');
  ok(await p.evaluate(() => scrollY) === 0 && /^Học tiếp1\./.test(await p.textContent('.list-item.current .grow')), `${name}: người mới → trang Học ở đầu, gợi ý Bài 1`);
  // Đã xong bài 1–14, đang học dở bài 15
  await p.evaluate(all => { const s = JSON.parse(localStorage.getItem(window.__N5KEY)); s.progress = {}; for (let i = 1; i < 15; i++) s.progress[i] = { steps: all, stars: 3 }; s.progress[15] = { steps: { vocab: 1 }, stars: 0 }; s.xp = { total: 640, days: {} }; localStorage.setItem(window.__N5KEY, JSON.stringify(s)); }, all);
  await p.evaluate(() => history.replaceState(null, '', '#/home')); await p.reload(); await p.waitForSelector('.reward-pop.low.show');
  await p.waitForTimeout(350);
  const vh = p.viewportSize().height, bar = wide ? 0 : (await box(p, '.tabbar')).height;
  const pop = await box(p, '.reward-pop.low'), hero = await box(p, '.hero'), con = await box(p, '.continue');
  const titleH = (await box(p, '.reward-pop.low b')).height;
  await shot('home');
  ok(pop.y > con.y + con.height && pop.y + pop.height <= vh - bar, `${name}: thông báo album không che lời chào, Học tiếp, thanh chức năng`, JSON.stringify([pop, con]));
  ok(titleH < 32, `${name}: tiêu đề thông báo album nằm trên 1 dòng`, titleH);
  ok(con.y + con.height < vh - bar && con.y - hero.y - hero.height < 30, `${name}: Học tiếp ngay dưới lời chào, trong màn hình đầu`);
  ok(/Học tiếp · 1\/5/.test(await p.textContent('.continue')) && await p.getAttribute('.continue', 'href') === '#/lesson/15/grammar', `${name}: Học tiếp trỏ đúng Bài 15`);
  const y = {}; for (const k of ['continue', 'goal', 'mochi-home', 'quest-card', 'quiz-card', 'home-games', 'course-card']) y[k] = await box(p, '.' + k);
  if (wide) ok(y['mochi-home'].x >= y.continue.x + y.continue.width && Math.abs(y['mochi-home'].y - y.continue.y) < 4, `${name}: Trang chủ 2 cột`);
  else ok(Object.values(y).every((b, i, a) => !i || b.y >= a[i - 1].y + a[i - 1].height + 6), `${name}: Trang chủ đúng thứ tự, các thẻ cách nhau`, JSON.stringify(Object.entries(y).map(([k, b]) => [k, b.y])));
  // Học: tự cuộn tới Bài 15, tab vẫn bấm được, đúng số cột
  await go('learn'); await shot('learn');
  const cur = await box(p, '.list-item.current'), tabs = await box(p, '.learn-tabs'), top = await box(p, '.topbar');
  ok(/Đang học15\./.test(await p.textContent('.list-item.current')) && cur.y >= tabs.y + tabs.height && cur.y + cur.height <= vh - bar, `${name}: mở trang Học thấy ngay Bài 15`, JSON.stringify([cur, tabs]));
  ok(tabs.y >= 0 && Math.abs(tabs.y - top.y - top.height) <= 24, `${name}: tab Học / Trò chơi vẫn hiện`, JSON.stringify([tabs, top]));
  const cols = await p.evaluate(() => new Set([...document.querySelectorAll('.lesson-grid > *')].map(e => Math.round(e.getBoundingClientRect().x))).size);
  ok(cols === ({ laptop: 2, 'pc-thap': 3, pc: 3, 'pc-toi': 3 }[name] || 1), `${name}: danh sách bài ${cols} cột`);
  await p.click('.learn-tabs [data-t=games]'); await p.waitForSelector('.game-grid');
  // Bài học: đầu bài gọn, nội dung bước trong màn hình đầu, không lặp ảnh
  for (const s of Object.keys(all)) {
    await go('lesson/15/' + s); await p.waitForSelector('.step-body > *');
    const head = await box(p, '.lesson-head'), first = await box(p, '.step-body > *');
    const side = SCR[name].viewport.width >= 1280;
    if (side) {
      const st = await p.locator('.step').evaluateAll(a => a.map(e => e.getBoundingClientRect()).map(r => [r.x, r.y, r.right, r.bottom])), m = await box(p, '.lesson-main');
      ok(st.every((r, i) => r[2] < m.x && r[3] < vh && (!i || r[1] > st[i - 1][1])) && m.width > 700, `${name}: ${s} — thanh bên 5 bước xếp dọc, cột học bên phải`, JSON.stringify([st, m]));
      await p.evaluate(() => scrollTo(0, 400)); await p.waitForTimeout(80); const t = await box(p, '.lesson-top'); ok(t.y >= 60 || await p.evaluate(() => scrollY < 60), `${name}: ${s} — thanh bên đứng yên khi cuộn`, t.y); await p.evaluate(() => scrollTo(0, 0));
    }
    ok((side || head.height <= 110) && first.y < Math.min(vh * .5, 330), `${name}: Bài học/${s} — đầu bài ${Math.round(head.height)}px, nội dung bắt đầu ở ${Math.round(first.y)}px`);
    if (await p.locator('.reward-pop.low:visible').count()) ok(false, `${name}: thông báo album che trang Bài học`);
    if (s === 'dialog') ok(await p.locator('.dialog-card .ph').count() === 0, `${name}: Hội thoại không lặp ảnh đầu bài`);
    if (s === 'sent' || s === 'grammar') {
      const n = await p.evaluate(() => new Set([...document.querySelectorAll('.step-grid > *')].map(e => Math.round(e.getBoundingClientRect().x))).size);
      ok(n === (wide ? 2 : 1), `${name}: ${s} ${n} cột`);
    }
    if (s === 'vocab') {
      // Ảnh không bị ép dẹt; chữ không tràn thẻ; PC không phải cuộn mới thấy nút
      const f = await p.evaluate(() => { const r = q => document.querySelector(q)?.getBoundingClientRect(), a = r('.front .ph-card'), c = r('.flip-card'), t = r('.front .flip-text'); return { ratio: a.width / a.height, fit: t.bottom <= c.bottom - 6 && t.top >= c.top && a.top >= c.top + 6, yes: r('.deck-yes').bottom, next: r('.step-next').bottom, share: c.width / r('.step-body').width }; });
      ok(f.ratio > .6 && f.ratio < 1.5 && f.fit, `${name}: thẻ lật — ảnh đúng tỉ lệ, chữ nằm gọn trong thẻ`, JSON.stringify(f));
      if (wide) ok(f.yes < vh && f.next < vh && f.share > .5, `${name}: thẻ lật dùng hết bề ngang, đủ nút trong một màn hình`, JSON.stringify(f));
      if (wide) for (const v of ['drill', 'list']) { await p.click(`.seg-btn[data-v=${v}]`); await p.waitForTimeout(200); await shot('vocab-' + v); }
      if (wide) await p.click('.seg-btn[data-v=cards]');
    }
    await shot('lesson-' + s);
  }
  for (const r of ['home', 'learn', 'learn/games', 'lesson/15/sent', 'lesson/15/grammar', 'lesson/18/vocab']) { await go(r); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) ok(false, `${name}: #/${r} tràn ngang`); }
  await c.close();
}
// Tiến độ 3 tab; Hana: mặc thử món cuối cùng vẫn thấy Hana
async function statsHana(browser, name) {
  const c = await browser.newContext(SCR[name]); await loginContext(c, URL, { display: 'Lan', sync: false });
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => ok(false, `${name}: lỗi JS`, e.message));
  await p.goto(URL + '#/settings'); await p.waitForSelector('.account-card, .set-list, main .card, main a');
  await p.evaluate(async () => {
    const { VOCAB } = await import('./js/data.js'), s = JSON.parse(localStorage.getItem(window.__N5KEY)), H = 36e5, noon = new Date().setHours(12, 0, 0, 0);
    s.sessions = Array.from({ length: 60 }, (_, i) => ({ t: i < 3 ? noon - i * 6e4 : noon - (i < 5 ? 24 : 48 + 24 * Math.floor(i / 8)) * H - i * 6e4, game: ['listen', 'drill', 'lesson', 'flashcard'][i % 4], lessons: [1 + i % 3], score: 7 + i % 4, total: 10, wrong: [] }));
    s.stats = Object.fromEntries(VOCAB.slice(0, 12).map((v, i) => [v.id, { c: 1, w: 4 - i % 3 }]));
    s.srs = Object.fromEntries(VOCAB.slice(0, 80).map((v, i) => [v.id, { box: 1 + i % 5, due: 0 }])); s.xp = { total: 640, days: {} }; s.badges = { lesson5: 1, step1: 1 };
    s.pet = { ...(s.pet || {}), album: Object.fromEntries(['x'].map(k => [k, 1])) };
    localStorage.setItem(window.__N5KEY, JSON.stringify(s));
  });
  await p.reload(); await p.goto(URL + '#/stats'); await p.waitForSelector('.stat-grid');
  const vp = p.viewportSize(), wide = vp.width >= 900, bar = wide ? 0 : (await box(p, '.tabbar')).height;
  const shot = n => p.screenshot({ path: `${OUT}/lay-${name}-${n}.png` });
  const over = async r => { if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) ok(false, `${name}: ${r} tràn ngang`); };
  const cols = s => p.evaluate(s => new Set([...document.querySelectorAll(s)].map(e => Math.round(e.getBoundingClientRect().x))).size, s);
  const w = await box(p, '.stats-worst'), srs = await box(p, '.stats-srs');
  ok(await p.locator('.stat').count() === 6 && await cols('.stat') === (vp.width >= 1280 ? 6 : 3), `${name}: Tiến độ — 6 ô số liệu, đúng số cột`);
  ok(w.y + 90 < vp.height - bar, `${name}: "Từ hay sai" bắt đầu trong màn hình đầu`, w.y);
  ok(wide ? Math.abs(w.y - srs.y) < 3 && srs.x > w.x + w.width : srs.y > w.y + w.height, `${name}: Từ hay sai / SRS ${wide ? '2 cột' : 'xếp dọc'}`);
  await over('stats'); await shot('stats');
  const tb = await p.locator('.stats-tabs .tab').evaluateAll(a => a.every(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().height < 60)); ok(tb, `${name}: tên 3 tab không bị cắt`);
  await p.click('.stats-tabs [data-t=badges]'); await p.waitForSelector('.badge-grid'); await shot('badges'); await over('badges');
  const bd = await p.locator('.badge-item').evaluateAll(a => a.map(e => e.classList.contains('got'))); ok(bd.length === 17 && bd.lastIndexOf(true) < bd.indexOf(false), `${name}: 17 huy hiệu, đã đạt xếp trước`);
  await p.click('.stats-tabs [data-t=history]'); await p.waitForSelector('.history-day'); await shot('history'); await over('history');
  const hd = await p.locator('.history-day').evaluateAll(a => a.slice(0, 2).map(e => e.querySelector('h3').textContent + ':' + e.querySelectorAll('li').length));
  ok(hd.join() === 'Hôm nay:3,Hôm qua:2' && await p.locator('.history li').count() === 50, `${name}: lịch sử 50 lượt, gom theo ngày`, hd.join());
  await p.goBack(); ok(await p.locator('.badge-grid').count() > 0, `${name}: nút Back về tab trước`);
  // Hana
  await p.goto(URL + '#/hana'); await p.waitForSelector('.shop-item'); await p.waitForTimeout(300); await shot('hana'); await over('hana');
  if (wide) { const a = await box(p, '.album-btn'); ok(a.y + a.height <= vp.height, `${name}: các nút của Hana không bị cắt`, JSON.stringify(a)); }
  // Nón cao nhất (nón Noel, bán dịp Giáng sinh; ngoài dịp thì vương miện) không bị cắt ở phòng lớn và thanh xem thử
  const hat = await p.locator('.shop-item[data-id="hd-santa"]').count() ? 'hd-santa' : 'hd-crown';
  await p.locator(`.shop-item[data-id="${hat}"] .shop-name`).click(); await p.waitForTimeout(250);
  const cut = await p.evaluate(hat => ['.room-stage', '.room-peek'].map(r => { const R = document.querySelector(r), H = R.querySelector(`[data-item="${hat}"]`); return !R.offsetParent || H.getBoundingClientRect().top >= R.getBoundingClientRect().top - 1; }), hat);
  ok(cut.every(Boolean), `${name}: nón (${hat}) không bị cắt`, cut.join());
  await p.locator(`.shop-item[data-id="${hat}"] .shop-name`).click();
  for (const tab of ['wear', 'room']) {
    await p.click(`.shop-tabs [data-tab=${tab}]`);
    const it = p.locator('.shop-item').last(), id = await it.getAttribute('data-id');
    await it.scrollIntoViewIfNeeded(); await it.locator('.shop-name').click(); await p.waitForTimeout(250);
    const root = wide ? '.mochi-stage' : '.shop-peek', on = p.locator(`${root} [data-item="${id}"]`).first();
    const r = await box(p, wide ? '.room-stage' : '.room-peek'), i = await it.boundingBox();
    ok(await on.isVisible() && r.y >= 40 && r.y + r.height <= vp.height - bar && i.y >= 0 && i.y + i.height <= vp.height, `${name}: thử món cuối (${id}) vẫn thấy Hana mặc / dùng món đó`, JSON.stringify([r, i]));
    if (!wide) ok(/Đang thử/.test(await p.textContent('.shop-peek')), `${name}: thanh xem thử ghi tên món`);
    await shot('hana-' + tab);
  }
  ok(await p.locator('.shop-peek').isVisible() === !wide, `${name}: thanh xem thử chỉ có trên điện thoại`);
  await p.click('.shop-tabs [data-tab=cmd]'); await p.waitForSelector('.cmd'); await p.waitForTimeout(150); await shot('hana-cmd'); await over('hana cmd');
  const c0 = await box(p, '.cmd-card'), hd2 = await box(p, '.shop-head'); ok(c0.y >= hd2.y + hd2.height - 2 && c0.y + 200 < vp.height - bar, `${name}: đổi sang Dạy lệnh → thấy ngay đầu phần lệnh`, JSON.stringify([c0, hd2]));
  await p.evaluate(() => window.dispatchEvent(new Event('hana-sync'))); await p.waitForTimeout(400); ok(await p.locator('.cmd').first().isVisible(), `${name}: đồng bộ vẽ lại vẫn ở tab Dạy lệnh`);
  await c.close();
}
// Đồng bộ kéo dữ liệu về thì vẽ lại tại chỗ, không nhảy lên đầu trang
async function stay(browser) {
  const c = await browser.newContext(SCR.ip13); await loginContext(c, URL, { sync: false });
  const p = await c.newPage(); await p.goto(URL + '#/learn'); await p.waitForSelector('.lesson-grid');
  await p.evaluate(() => scrollTo(0, 900)); await p.evaluate(() => window.dispatchEvent(new Event('hana-sync'))); await p.waitForTimeout(500);
  ok(await p.evaluate(() => scrollY) === 900, 'Đồng bộ về → giữ nguyên chỗ đang xem'); await c.close();
}
(async () => {
  const browser = await chromium.launch();
  const run = f => f.catch(e => ok(false, 'Lỗi', e.stack));
  const names = Object.keys(SCR);
  await Promise.all(names.slice(0, 4).map(n => run(screen(browser, n)))); await Promise.all([...names.slice(4).map(n => run(screen(browser, n))), run(stay(browser))]);
  await Promise.all(names.slice(0, 4).map(n => run(statsHana(browser, n)))); await Promise.all(names.slice(4).map(n => run(statsHana(browser, n))));
  await browser.close();
  console.log(fails ? `✗ THẤT BẠI: ${fails}` : '✓ E2E bố cục OK'); process.exit(fails ? 1 : 0);
})();
