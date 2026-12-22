// E2E "Từ và câu hay sai" + Lịch sử: node tests/e2e-review.cjs <url> <thư mục ảnh>. Cần stack local (xem login-helper.cjs).
// Chơi thật từng trò, ghi lại đã bấm gì, rồi so với số liệu app lưu và chữ hiện trên trang Tiến độ.
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const { solveDrill } = require('./drill-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0; const ok = (c, m, x = '') => { if (c) console.log('✓', m); else { fails++; console.error('✗', m, x); } };
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)));
const open = async (b, opts, seed) => {
  const c = await b.newContext(opts); await loginContext(c, URL, { display: 'Lan', sync: false });
  const p = await c.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', e => ok(false, 'lỗi JS', e.message));
  await p.goto(URL); await p.waitForSelector('.hero h2');
  await p.evaluate(s => { const d = JSON.parse(localStorage.getItem(window.__N5KEY)); localStorage.setItem(window.__N5KEY, JSON.stringify({ ...d, ...s, settings: { ...d.settings, lessons: [3, 14] } })); }, seed || {});
  await p.reload(); await p.waitForSelector('.hero h2'); return p;
};
// Luôn bấm ô đầu tiên; ghi lại những lần sai: đã chọn gì, ô nào đúng.
async function pickFirst(p, next) {
  const misses = [];
  for (let n = 0; n < 40 && !(await p.locator('.result-score').count()); n++) {
    const opt = p.locator('.opt-grid .opt').first(); await opt.waitFor();
    const r = await p.evaluate(() => { const b = document.querySelector('.opt-grid .opt'); b.click(); const t = e => (e.firstChild?.textContent || '').trim(); return { bad: b.classList.contains('bad'), y: t(b), a: t(document.querySelector('.opt-grid .opt.ok') || b) }; });
    if (r.bad) misses.push(r);
    if (next) await p.locator(next).first().click();
    else await p.evaluate(() => new Promise(res => { const g = document.querySelector('.opt-grid'); const t = setInterval(() => { if (document.querySelector('.opt-grid') !== g || document.querySelector('.result-score')) { clearInterval(t); res(); } }, 50); }));
  }
  return misses;
}
const start = async (p, id) => { await p.goto(URL + '#/game/' + id); await p.locator('.setup .btn.primary').click(); };
async function verify(p, name, before, misses, { answers = true } = {}) {
  const s = await state(p), x = s.sessions[0], { items } = await p.evaluate(async ids => { const { itemById } = await import('./js/data.js'); return { items: ids.map(i => itemById(i)?.lesson) }; }, x.wrong);
  const sum = (o, k) => Object.values(o || {}).reduce((a, v) => a + v[k], 0);
  ok(x.score + x.wrong.length === x.total && sum(s.stats, 'w') - sum(before.stats, 'w') === x.wrong.length && sum(s.stats, 'c') - sum(before.stats, 'c') === x.score, `${name}: đúng ${x.score} + sai ${x.wrong.length} = ${x.total}, khớp thống kê`, JSON.stringify(x));
  ok(items.every(l => x.lessons.includes(l)), `${name}: bài ghi trong lịch sử chứa bài của câu sai`, JSON.stringify([x.lessons, items]));
  if (answers) ok(misses.length === x.wrong.length && x.wrong.every((id, i) => x.miss?.[id]?.y === misses[i].y && (!misses[i].a || x.miss[id].a === misses[i].a)), `${name}: lưu đúng câu đã chọn và đáp án (${misses.length} câu sai)`, JSON.stringify([misses, x.miss]));
  return s;
}

async function choices(b) {
  const p = await open(b, devices['iPhone 13']); let s = await state(p);
  for (const [id, next] of [['conjugate', '.reveal .btn.primary'], ['kaiwa', '.kw-next']]) { await start(p, id); s = await verify(p, id, s, await pickFirst(p, next)); }
  await p.goto(URL + '#/lesson/3/quiz'); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/rev-quiz.png` });
}
async function timed(b, id) { const p = await open(b, devices['iPhone 13']); const s = await state(p); await start(p, id); await verify(p, id, s, await pickFirst(p)); }

async function drillAndPages(b, name, opts) {
  const p = await open(b, opts, {
    stats: { 'L01-01': { c: 9, w: 2 }, 'S03-01': { c: 0, w: 9 }, 'H-xx': { c: 0, w: 50 } },
    sessions: [ // lượt cũ (trước n5-v37)
      { t: Date.now() - 864e5, game: 'sentence', lessons: Array.from({ length: 25 }, (_, i) => i + 1), score: 9, total: 10, wrong: ['S03-01'] },
      { t: Date.now() - 865e5, game: 'memory', lessons: [1], score: 5, total: 8, wrong: [] },
      { t: Date.now() - 866e5, game: 'roleplay', lessons: [1], score: 1, total: 9, wrong: [] }],
  });
  const s0 = await state(p);
  await p.goto(URL + '#/lesson/2/vocab'); await p.locator('.seg-btn[data-v="drill"]').click(); await p.locator('.drill-mix').click();
  await solveDrill(p, { wrong: k => k === 'type' });
  const s = await verify(p, `${name} luyện từ vựng`, s0, [], { answers: false }), x = s.sessions[0];
  ok(x.wrong.length && x.wrong.every(id => /^Gõ/.test(x.miss[id].q) && x.miss[id].y && x.miss[id].a) && x.note === 'luyện trộn', `${name}: luyện từ vựng ghi dạng bài, chữ đã gõ, đáp án`, JSON.stringify(x.miss));
  // Tổng quan
  await p.goto(URL + '#/stats'); await p.waitForSelector('.miss-list');
  const li = p.locator('.stats-worst .miss-list li'), first = await li.first().textContent();
  ok(/Bài 3 · Câu mẫu, câu 1/.test(first) && /Sai ở:.*Xếp câu|Sai ở:.*[Ss]ắp/.test(first) && /sai 9/.test(first), `${name}: câu sai nhiều nhất ghi rõ bài, trò chơi`, first);
  ok(await li.count() === 1 + x.wrong.length && !(await p.textContent('.stats-worst')).includes('H-xx'), `${name}: câu đã làm đúng lại nhiều và mã lạ không hiện`, await li.count());
  ok(/Sai ở: 🎯 Luyện từ vựng/.test(await li.nth(1).textContent()) && /Đã trả lời: /.test(await li.nth(1).textContent()), `${name}: từ sai lúc luyện có "Đã trả lời"`);
  const pct = Math.round((x.score + 9) / (x.total + 10) * 100) + '%';
  ok((await p.locator('.stat', { hasText: 'tỉ lệ đúng' }).textContent()).includes(pct), `${name}: tỉ lệ đúng ${pct}, không tính lật thẻ và chỉ nghe`);
  const over = () => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  ok(!(await over()), `${name}: Tổng quan không tràn ngang`); await p.screenshot({ path: `${OUT}/rev-${name}-stats.png`, fullPage: true });
  // Lịch sử
  await p.goto(URL + '#/stats/history'); await p.waitForSelector('.history-day');
  const rows = p.locator('.history > li'), txt = await rows.allTextContents();
  ok(txt.length === 4 && /Luyện từ vựng Bài 2/.test(txt[0]) && /Câu sai thuộc Bài 3/.test(txt[1]) && !/Sai/.test(txt[2] + txt[3]), `${name}: mỗi lượt ghi bài nào; lật thẻ, chỉ nghe không báo sai`, txt.join('\n'));
  for (const i of [0, 1]) await rows.nth(i).locator('summary').click();
  await rows.nth(1).locator('.h-miss li').first().waitFor();
  ok(await rows.nth(0).locator('.h-miss li').count() === x.wrong.length && /đáp án: /.test(await rows.nth(0).textContent()) && await rows.nth(1).locator('.h-miss li').count() === 1, `${name}: mở lượt ra thấy từng câu sai, cả lượt cũ`);
  ok(!(await over()), `${name}: Lịch sử không tràn ngang`); await p.screenshot({ path: `${OUT}/rev-${name}-history.png`, fullPage: true });
  await rows.nth(1).locator('.miss-where a').click(); await p.waitForSelector('.stepper'); ok(p.url().includes('#/lesson/3/sent'), `${name}: bấm 📍 mở đúng bài`);
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([choices(b), timed(b, 'listen'), timed(b, 'particle'), drillAndPages(b, 'phone', { ...devices['iPhone SE'], colorScheme: 'dark' }), drillAndPages(b, 'pc', { viewport: { width: 1366, height: 768 } })]);
  await b.close(); if (fails) { console.error(fails + ' lỗi'); process.exit(1); } console.log('Tất cả đạt');
})().catch(e => { console.error(e); process.exit(1); });
