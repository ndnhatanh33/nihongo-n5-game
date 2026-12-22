// E2E chữ của từ vựng: mọi từ của 25 bài ở Danh sách và Thẻ lật, thẻ câu 会話, và các chỗ khác có chữ Nhật cạnh nghĩa.
// Chữ không đè nhau, không lòi khỏi ô, không rớt thành hàng dọc, từ đơn không bị ngắt giữa chừng.
//   node tests/e2e-words.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0; const count = {};
const bad = (m, x = '') => { fails++; count[m] = (count[m] || 0) + 1; if (count[m] <= 4) console.error('✗', m, x); };
const SCR = {
  nho320: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }, se: { ...devices['iPhone SE'], colorScheme: 'dark' }, ip13: { ...devices['iPhone 13'] },
  laptop: { viewport: { width: 1024, height: 700 } }, pc: { viewport: { width: 1414, height: 720 }, colorScheme: 'dark' }, pc1738: { viewport: { width: 1738, height: 826 } },
};
// Chạy trong trang
const helpers = () => {
  const rects = e => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()].filter(r => r.width > 1); };
  window.T = {
    lines: e => { const y = []; for (const r of rects(e)) { const m = (r.top + r.bottom) / 2; if (!y.some(v => Math.abs(v - m) < r.height / 2)) y.push(m); } return y.length; },
    hit: (a, b) => rects(a).some(r => rects(b).some(q => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 3)),
    // từ (liền nhau, tối đa n chữ) bị ngắt giữa chừng trong một câu
    broken: (sel, n = 8) => [...document.querySelectorAll(sel)].filter(e => e.checkVisibility()).flatMap(e => {
      const out = [], w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) for (const m of w.currentNode.data.matchAll(/[^\s・、。]+/g)) {
        if (m[0].length > n) continue; const g = document.createRange(); g.setStart(w.currentNode, m.index); g.setEnd(w.currentNode, m.index + m[0].length);
        const r = [...g.getClientRects()].filter(r => r.width > 1); if (r.some(x => x.top - r[0].top > r[0].height / 2)) out.push(m[0]);
      }
      return out;
    }),
    // chữ ngắn mà bị xuống dòng
    split: (root, n) => [...root.querySelectorAll('[lang="ja"]')].filter(e => e.offsetParent && !e.querySelector('*') && e.textContent.trim().length <= n && !/\s/.test(e.textContent.trim()) && T.lines(e) > 1).map(e => e.textContent),
  };
};

async function screen(browser, name) {
  const c = await browser.newContext(SCR[name]); await loginContext(c, URL, { display: 'Lan', sync: false });
  await c.addInitScript(helpers);
  const p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => bad(`${name}: lỗi JS`, e.message));
  await p.goto(URL); await p.waitForSelector('.hero h2');
  await p.evaluate(async () => { // 12 từ có nghĩa dài nhất vào "hay sai" và Lịch sử
    const { VOCAB } = await import('./js/data.js'), s = JSON.parse(localStorage.getItem(window.__N5KEY));
    const ids = [...VOCAB].sort((a, b) => b.vi.length - a.vi.length).slice(0, 12).map(v => v.id);
    s.stats = Object.fromEntries(ids.map(i => [i, { c: 1, w: 9 }]));
    s.sessions = [{ t: Date.now(), game: 'listen', lessons: [1], score: 0, total: 12, wrong: ids, v: 2, miss: Object.fromEntries(ids.map(i => [i, { y: 'nhân viên công ty rất dài để thử xuống dòng', a: 'đáp án cũng dài để thử xuống dòng' }])) }];
    s.settings.lessons = [1]; localStorage.setItem(window.__N5KEY, JSON.stringify(s));
  });
  await p.reload(); await p.waitForSelector('.hero h2');
  let words = 0;
  for (let l = 1; l <= 25; l++) {
    await p.goto(URL + `#/lesson/${l}/vocab`); await p.waitForFunction(l => location.hash === `#/lesson/${l}/vocab` && document.querySelector('.flip-card'), l); await p.waitForTimeout(40);
    if (l === 1) await p.screenshot({ path: `${OUT}/word-${name}-card.png` });
    const card = await p.evaluate(async l => {
      const { VOCAB, TYPE_LABEL } = await import('/js/data.js'), { jpWord } = await import('/js/ui.js'), { cardSize, cardFit } = await import('/js/lesson.js'), out = []; let n = 0;
      for (const v of VOCAB.filter(v => v.lesson === l)) {
        n++;
        for (const side of ['front', 'back']) {
          const t = document.querySelector(`.${side} .flip-text`), f = t.parentElement, im = f.querySelector('.ph-card');
          t.className = 'flip-text' + cardSize(v); if (cardFit) t.style.cssText = cardFit(v);
          if (side === 'front') t.querySelector('.jp-word').replaceWith(jpWord(v, { big: true }));
          else { t.children[0].textContent = v.vi; t.children[1].textContent = TYPE_LABEL[v.type]; t.children[2].textContent = v.kanji ? `${v.kanji}（${v.kana}）` : v.kana; }
          if (t.offsetTop < 3 || t.offsetTop + t.offsetHeight > f.clientHeight - 3 || t.scrollWidth > t.clientWidth + 1) out.push(['chữ tràn thẻ', side + ' ' + v.kana]);
          if (im?.offsetWidth && T.hit(t, im)) out.push(['chữ đè ảnh', side + ' ' + v.kana]);
          if (side === 'front') for (const x of T.split(t, 8)) out.push(['từ bị ngắt trên thẻ', x]);
        }
      }
      return { n, out };
    }, l);
    words += card.n; for (const [m, x] of card.out) bad(`${name}: ${m}`, x);
    await p.click('.seg-btn[data-v="list"]'); await p.waitForSelector('.vocab-list');
    if (l === 1) await p.screenshot({ path: `${OUT}/word-${name}-list.png` });
    const list = await p.evaluate(rows);
    if (list.n !== card.n) bad(`${name}: danh sách bài ${l} thiếu từ`, `${list.n}/${card.n}`);
    for (const [m, x] of list.out) bad(`${name}: danh sách ${m}`, `bài ${l}: ${x}`);
    await p.goto(URL + `#/lesson/${l}/dialog`); await p.waitForTimeout(60);
    const tab = p.locator('.seg-btn, .tab').filter({ hasText: '会話' }).first(); if (await tab.count()) { await tab.click(); await p.waitForTimeout(30); }
    for (const [m, x] of (await p.evaluate(rows)).out) bad(`${name}: thẻ câu 会話 ${m}`, `bài ${l}: ${x}`);
  }
  // Các bước còn lại của cả 25 bài: tên bài, câu, đáp án không ngắt giữa từ
  const brk = async what => { for (const x of await p.evaluate(() => [...T.broken('.lesson-topic, .fc-vi, .pattern, .quick-line, .sent-jp, .chip-opt, .opt')])) bad(`${name}: ${what}: ngắt giữa từ`, x); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) bad(`${name}: ${what}: tràn ngang`); };
  for (let l = 1; l <= 25; l++) for (const st of ['grammar', 'sent']) { await p.goto(URL + `#/lesson/${l}/${st}`); await p.waitForSelector(`.step-body[data-step="${st}"]`); await p.waitForTimeout(40); await brk(`${st} bài ${l}`); }
  await p.goto(URL + '#/learn'); await p.waitForTimeout(200);
  for (const x of await p.evaluate(() => T.broken('.keep', 12))) bad(`${name}: danh sách bài: ngắt giữa từ`, x);
  // Nghĩa và chữ của mọi từ trong khung câu hỏi / ô đáp án (đề thật lấy ngẫu nhiên nên dò hết ở đây)
  await p.goto(URL + '#/lesson/1/quiz'); await p.locator('.quiz-start').click(); await p.waitForSelector('.opt-grid .opt');
  for (const x of await p.evaluate(async () => {
    const { VOCAB } = await import('/js/data.js'), { h, glue } = await import('/js/ui.js'), out = [];
    const card = document.querySelector('.step-body .card'), grid = document.querySelector('.opt-grid'); grid.className = 'opt-grid tall';
    const vi = h('div', { class: 'fc-vi t-vi' }), a = h('button', { class: 'opt t-a' }), b = h('button', { class: 'opt t-b', lang: 'ja' }); card.replaceChildren(vi); grid.replaceChildren(a, b);
    for (const v of VOCAB) { vi.textContent = a.textContent = glue(v.vi); b.textContent = glue(v.kana); out.push(...T.broken('.t-vi, .t-a, .t-b')); }
    return out;
  })) bad(`${name}: câu hỏi ngắt giữa từ`, x);
  await p.goto(URL + '#/home'); await p.waitForSelector('.hero h2');
  // Kiểm tra: sang câu mới thì thấy đề ngay; trả lời xong thấy nút Tiếp; điện thoại thường thấy đủ đề và đáp án
  for (const l of [2, 3, 14, 20]) {
    await p.goto(URL + `#/lesson/${l}/quiz`); await p.locator('.quiz-start').click();
    for (let q = 0; q < 8; q++) {
      await p.waitForFunction(q => document.querySelector('.step-body .hud')?.textContent.includes(`Câu ${q + 1}/`), q); await p.waitForTimeout(60);
      const g = () => p.evaluate(() => { const b = s => document.querySelector(s)?.getBoundingClientRect(), t = b('.tabbar'), top = b('.step-body .hud').top, stick = innerWidth < 1280 ? b('.stepper').bottom : b('header').bottom; return { top, stick, end: b('.opt-grid').bottom, next: b('.quiz-next').bottom, low: t && t.width > innerWidth - 2 ? t.top : innerHeight }; });
      let r = await g(); await brk(`quiz bài ${l}`);
      if (r.top < r.stick - 2) bad(`${name}: Kiểm tra: đề bị che khi sang câu`, `bài ${l} câu ${q + 1}: ${Math.round(r.top)}<${Math.round(r.stick)}`);
      if (!['nho320', 'se'].includes(name) && r.end > r.low) bad(`${name}: Kiểm tra: phải cuộn mới thấy đủ đáp án`, `bài ${l} câu ${q + 1}: ${Math.round(r.end)}>${Math.round(r.low)}`);
      if (l === 3) await p.screenshot({ path: `${OUT}/word-${name}-quiz${q}.png` });
      await p.evaluate(() => document.querySelector('.opt-grid .opt').click()); await p.waitForTimeout(60);
      r = await g(); if (r.next > r.low) bad(`${name}: Kiểm tra: nút Tiếp nằm ngoài màn hình`, `bài ${l} câu ${q + 1}`);
      await p.evaluate(() => document.querySelector('.quiz-next').click());
    }
    await p.waitForSelector('.result');
  }
  if (words < 800) bad(`${name}: chỉ kiểm được ${words} từ`);
  // Chỗ khác có chữ Nhật cạnh nghĩa
  const other = async (what, n = 5) => { for (const x of await p.evaluate(n => T.split(document.querySelector('main'), n), n)) bad(`${name}: ${what}: từ bị ngắt`, x); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) bad(`${name}: ${what}: tràn ngang`); await p.screenshot({ path: `${OUT}/word-${name}-${what}.png` }); };
  await p.goto(URL + '#/stats'); await p.waitForSelector('.miss-list'); await other('haysai', 7);
  await p.goto(URL + '#/stats/history'); await p.locator('summary.h-row').last().click(); await p.waitForSelector('.h-miss li'); await other('lichsu', 7);
  await p.goto(URL + '#/game/flashcard'); await p.locator('.setup .btn.primary').click(); await p.waitForSelector('.flashcard'); await other('flashcard');
  for (const l of [1, 8, 15, 22]) { await p.goto(URL + `#/lesson/${l}/vocab`); await p.locator('.seg-btn[data-v="drill"]').click(); await p.locator('.drill-kind[data-k="match"]').click(); await p.waitForSelector('.pairs'); await other('noicap'); await p.evaluate(() => { location.hash = '#/home'; }); await p.waitForSelector('.hero h2'); }
  console.log(`  ${name}: ${words} từ`);
  await c.close();
}
// Mỗi dòng của danh sách từ: chữ Nhật và nghĩa
function rows() {
  const out = [], all = [...document.querySelectorAll('.vocab-row')];
  for (const r of all) {
    const j = r.querySelector('.jp-word'), v = r.querySelector('.vocab-vi'), b = r.getBoundingClientRect(), name = j.firstChild.textContent;
    if (T.hit(j, v)) out.push(['đè nhau', name]);
    for (const e of [j, v]) { const q = e.getBoundingClientRect(); if (q.left < b.left || q.right > b.right + 1 || e.scrollWidth > e.clientWidth + 1) out.push(['lòi khỏi ô', name]); }
    if (T.split(j, 4).length || (!r.closest('.kaiwa-list') && j.getBoundingClientRect().width < 72)) out.push(['bị ép thành hàng dọc', name]);
  }
  return { n: all.length, out };
}

(async () => {
  const b = await chromium.launch();
  await Promise.all(Object.keys(SCR).map(n => screen(b, n).catch(e => bad(`${n}: dừng giữa chừng`, e.message.slice(0, 400)))));
  await b.close();
  for (const [m, n] of Object.entries(count)) if (n > 4) console.error(`  (${m}: ${n} chỗ)`);
  console.log(fails ? `✗ THẤT BẠI: ${fails}` : '✓ E2E chữ từ vựng OK'); process.exit(fails ? 1 : 0);
})();
