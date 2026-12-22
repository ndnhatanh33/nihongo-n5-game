// E2E bố cục: Trang chủ, Học, Bài học, thông báo album — nội dung chính phải nằm trong màn hình đầu.
//   node tests/e2e-layout.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0;
const ok = (c, m, x = '') => { if (c) console.log('✓', m); else { fails++; console.error('✗', m, x); } };
const SCR = {
  se: { ...devices['iPhone SE'] }, ip13: { ...devices['iPhone 13'] }, ipad: { viewport: { width: 820, height: 1180 } },
  laptop: { viewport: { width: 1024, height: 700 } }, pc: { viewport: { width: 1440, height: 900 } }, 'pc-toi': { viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }, 'se-toi': { ...devices['iPhone SE'], colorScheme: 'dark' },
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
  ok(cols === ({ laptop: 2, pc: 3, 'pc-toi': 3 }[name] || 1), `${name}: danh sách bài ${cols} cột`);
  await p.click('.learn-tabs [data-t=games]'); await p.waitForSelector('.game-grid');
  // Bài học: đầu bài gọn, nội dung bước trong màn hình đầu, không lặp ảnh
  for (const s of Object.keys(all)) {
    await go('lesson/15/' + s); await p.waitForSelector('.step-body > *');
    const head = await box(p, '.lesson-head'), first = await box(p, '.step-body > *');
    ok(head.height <= 110 && first.y < Math.min(vh * .5, 330), `${name}: Bài học/${s} — đầu bài ${Math.round(head.height)}px, nội dung bắt đầu ở ${Math.round(first.y)}px`);
    if (await p.locator('.reward-pop.low:visible').count()) ok(false, `${name}: thông báo album che trang Bài học`);
    if (s === 'dialog') ok(await p.locator('.dialog-card .ph').count() === 0, `${name}: Hội thoại không lặp ảnh đầu bài`);
    if (s === 'sent' || s === 'grammar') {
      const n = await p.evaluate(() => new Set([...document.querySelectorAll('.step-grid > *')].map(e => Math.round(e.getBoundingClientRect().x))).size);
      ok(n === (wide ? 2 : 1), `${name}: ${s} ${n} cột`);
    }
    await shot('lesson-' + s);
  }
  for (const r of ['home', 'learn', 'learn/games', 'lesson/15/sent', 'lesson/15/grammar', 'lesson/18/vocab']) { await go(r); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) ok(false, `${name}: #/${r} tràn ngang`); }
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
  await browser.close();
  console.log(fails ? `✗ THẤT BẠI: ${fails}` : '✓ E2E bố cục OK'); process.exit(fails ? 1 : 0);
})();
