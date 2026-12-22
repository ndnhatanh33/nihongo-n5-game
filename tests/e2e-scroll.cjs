// E2E cuộn trang: mở mọi trang trên 8 cỡ màn hình, cuộn đầu/giữa/cuối.
// Phần dính không bị thanh tiêu đề che, nút cuối trang không bị thanh dưới che, không tràn ngang.
//   node tests/e2e-scroll.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0;
const seen = new Set();
const bad = (m, x = '') => { const k = m + x; if (seen.has(k)) return; seen.add(k); fails++; console.error('✗', m, x); };
const SCR = {
  nho320: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }, se: { ...devices['iPhone SE'], colorScheme: 'dark' },
  ip13: { ...devices['iPhone 13'] }, pixel7: { ...devices['Pixel 7'] }, cua656: { viewport: { width: 656, height: 690 } },
  ipad: { viewport: { width: 820, height: 1180 } }, laptop: { viewport: { width: 1024, height: 700 } }, pc: { viewport: { width: 1414, height: 720 }, colorScheme: 'dark' },
};
const LESSON = ['vocab', 'grammar', 'sent', 'quiz', 'dialog'].map(s => 'lesson/15/' + s);
const ROUTES = ['home', 'learn', 'learn/games', 'kana', ...LESSON, 'stats', 'stats/badges', 'stats/history', 'hana', 'hana/album', 'settings', 'settings/profile', 'settings/account', 'settings/app', 'settings/learn', 'settings/sound', 'settings/hana', 'settings/data', 'credits',
  'game/fall', 'game/memory', 'game/flashcard', 'game/listen', 'game/particle', 'game/sentence', 'game/conjugate', 'game/kaiwa', 'game/roleplay', 'game/catch'];
const INNER = { 'lesson/15/vocab': ['.seg-btn[data-v="drill"]', '.seg-btn[data-v="list"]'], hana: ['.seg-btn[data-tab="room"]', '.seg-btn[data-tab="cmd"]'] };

const probe = () => {
  const out = [], bar = document.querySelector('.topbar').getBoundingClientRect(), tab = document.querySelector('.tabbar').getBoundingClientRect(), W = document.documentElement.clientWidth;
  const bottom = tab.width >= W - 2 && tab.height ? tab.top : innerHeight;
  const maxY = document.documentElement.scrollHeight - innerHeight;
  if (document.documentElement.scrollWidth > W + 1) out.push(['tràn ngang', document.documentElement.scrollWidth + '>' + W]);
  const h1 = document.querySelector('.topbar h1'); if (h1.scrollWidth > h1.clientWidth + 1) out.push(['tiêu đề trang bị cắt chữ', h1.textContent]);
  const sticky = [...document.querySelectorAll('#app *')].filter(e => getComputedStyle(e).position === 'sticky' && e.getClientRects().length);
  for (const e of sticky) {
    const r = e.getBoundingClientRect(), t = parseFloat(getComputedStyle(e).top);
    if (Math.abs(r.top - t) > 1.5) continue; // chưa tới lúc dính
    if (r.top < bar.bottom - 1) out.push(['bị thanh tiêu đề che', `${e.className} (thanh tới ${Math.round(bar.bottom)}, phần dính từ ${Math.round(r.top)})`]);
    for (const b of e.querySelectorAll('a, button')) {
      const q = b.getBoundingClientRect(); if (!q.width || q.bottom > bottom) continue;
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + 3);
      if (!hit || !(b === hit || b.contains(hit))) out.push(['nút trong phần dính bị che', b.textContent.slice(0, 20)]);
    }
  }
  for (const b of document.querySelectorAll('#app button, #app a.btn, #app .step, .tabbar a')) {
    const q = b.getBoundingClientRect(); if (!q.width || b.closest('.flip-card')) continue;
    if (b.scrollWidth > b.clientWidth + 2 && b.clientWidth) out.push(['chữ tràn khỏi nút', b.textContent.slice(0, 25)]);
    if (q.right > W + 1 || q.left < -1) out.push(['nút ra ngoài màn hình', b.textContent.slice(0, 25)]);
  }
  for (const s of document.querySelectorAll('.step-body .seg-btn, .shop-tabs .seg-btn, .learn-tabs .tab')) { if (!s.getClientRects().length) continue; const g = document.createRange(); g.selectNodeContents(s); if (g.getBoundingClientRect().height > 34) out.push(['chữ trên tab rớt 2 dòng', s.textContent]); }
  if (scrollY >= maxY - 1) {
    const low = [...document.querySelectorAll('#app button, #app a')].map(e => e.getBoundingClientRect()).filter(r => r.width).reduce((m, r) => Math.max(m, r.bottom), 0);
    if (low > bottom + 1) out.push(['nút cuối trang bị thanh dưới che', `${Math.round(low)}>${Math.round(bottom)}`]);
  }
  return { out, bar: Math.round(bar.height), maxY };
};

async function screen(browser, name) {
  const c = await browser.newContext(SCR[name]);
  await loginContext(c, URL, { display: 'Lan', sync: false });
  const p = await c.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => bad(`${name}: lỗi JS`, e.message));
  await p.goto(URL + '#/home'); await p.waitForSelector('.hero');
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem(window.__N5KEY)), all = { vocab: 1, grammar: 1, sent: 1, quiz: 1, dialog: 1 }; s.progress = {}; for (let i = 1; i < 15; i++) s.progress[i] = { steps: all, stars: 3 }; s.xp = { total: 640, days: {} };
    s.history = Array.from({ length: 30 }, (_, i) => ({ game: 'memory', score: 100, at: Date.now() - i * 4e7, t: Date.now() - i * 4e7, date: new Date(Date.now() - i * 4e7).toISOString() })); localStorage.setItem(window.__N5KEY, JSON.stringify(s)); history.replaceState(null, '', '#/home'); });
  await p.reload(); await p.waitForSelector('.hero');
  const bars = new Set();
  const check = async label => {
    for (const at of ['đầu', 'giữa', 'cuối']) {
      await p.evaluate(a => scrollTo({ top: a === 'đầu' ? 0 : a === 'giữa' ? Math.min(420, (document.documentElement.scrollHeight - innerHeight) / 2) : 1e6, behavior: 'instant' }), at); await p.waitForTimeout(70);
      const r = await p.evaluate(probe); bars.add(r.bar);
      for (const [m, x] of r.out) bad(`${name} ${label}: ${m}`, x);
      if (at !== 'đầu' && r.maxY > 4) await p.screenshot({ path: `${OUT}/scr-${name}-${label.replace(/[/ ]/g, '-')}-${at === 'giữa' ? 'giua' : 'cuoi'}.png` });
    }
  };
  for (const r of ROUTES) {
    await p.goto(URL + '#/' + r); await p.waitForTimeout(200); await check(r);
    for (const sel of INNER[r] || []) { await p.evaluate(() => scrollTo(0, 0)); await p.click(sel); await p.waitForTimeout(150); await check(r + ' ' + sel.match(/"(\w+)"/)[1]); }
  }
  if (bars.size > 1) bad(`${name}: thanh tiêu đề không cùng chiều cao giữa các trang`, [...bars].join(', '));
  // Bấm được bước khác khi đã cuộn
  await p.goto(URL + '#/lesson/15/sent'); await p.waitForTimeout(200); await p.evaluate(() => scrollTo(0, 400)); await p.waitForTimeout(80);
  const st = await p.locator('.step').nth(1).boundingBox(); await p.mouse.click(st.x + st.width / 2, st.y + 5); await p.waitForTimeout(200);
  if (!/lesson\/15\/grammar/.test(p.url())) bad(`${name}: cuộn xuống rồi bấm mép trên bước Ngữ pháp không chuyển bước`, p.url());
  // Thẻ lật: đủ thẻ và 2 nút trong một màn hình (SE và 320px thấp nên không bắt buộc)
  await p.goto(URL + '#/lesson/15/vocab'); await p.waitForSelector('.deck-yes');
  const yes = await p.locator('.deck-yes').boundingBox(), tab = await p.locator('.tabbar').boundingBox(), vw = p.viewportSize();
  const limit = tab && tab.width > vw.width - 2 ? tab.y : vw.height;
  if (!['se', 'nho320'].includes(name) && yes.y + yes.height > limit) bad(`${name}: phải cuộn mới thấy nút Đã thuộc`, `${Math.round(yes.y + yes.height)}>${Math.round(limit)}`);
  else console.log(`  ${name}: nút Đã thuộc tới ${Math.round(yes.y + yes.height)}/${Math.round(limit)}`);
  // Mọi từ của 25 bài: chữ hai mặt nằm gọn trong thẻ
  let words = 0;
  for (let l = 1; l <= 25; l++) {
    await p.goto(URL + `#/lesson/${l}/vocab`); await p.waitForTimeout(60); await p.waitForSelector('.flip-card');
    const r = await p.evaluate(async l => {
      const { LESSONS, VOCAB, TYPE_LABEL } = await import('/js/data.js'), { jpWord } = await import('/js/ui.js');
      const { cardSize, cardFit } = await import('/js/lesson.js'), out = []; let n = 0;
      for (const v of VOCAB.filter(v => v.lesson === l)) {
        n++;
        for (const side of ['front', 'back']) {
          const t = document.querySelector(`.${side} .flip-text`), f = t.parentElement;
          t.className = 'flip-text' + cardSize(v); t.style.cssText = cardFit(v);
          if (side === 'front') t.querySelector('.jp-word').replaceWith(jpWord(v, { big: true }));
          else { t.children[0].textContent = v.vi; t.children[1].textContent = TYPE_LABEL[v.type]; t.children[2].textContent = v.kanji ? `${v.kanji}（${v.kana}）` : v.kana; }
          if (t.offsetTop < 3 || t.offsetTop + t.offsetHeight > f.clientHeight - 3 || t.scrollWidth > t.clientWidth + 1) out.push(`${side} ${v.kana} / ${v.vi} (${t.offsetTop}+${t.offsetHeight}/${f.clientHeight})`);
        }
      }
      return { n, out };
    }, l);
    words += r.n; for (const o of r.out) bad(`${name}: chữ tràn thẻ`, o);
  }
  if (words < 800) bad(`${name}: chỉ kiểm được ${words} từ`);
  await c.close();
}

(async () => {
  const browser = await chromium.launch();
  await Promise.all(Object.keys(SCR).map(n => screen(browser, n).catch(e => bad(`${n}: dừng giữa chừng`, e.message.slice(0, 300)))));
  await browser.close();
  console.log(fails ? `✗ THẤT BẠI: ${fails}` : '✓ E2E cuộn trang OK');
  process.exit(fails ? 1 : 0);
})();
