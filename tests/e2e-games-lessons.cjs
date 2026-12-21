// E2E: trò chơi lấy đúng nội dung theo bài đang ôn (lỗi cũ: luôn ra Bài 1).
//   node tests/e2e-games-lessons.cjs <url> <thư mục ảnh>
// Cần stack Supabase local + tests/dev-server.mjs (xem login-helper.cjs).
const { chromium } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/';
const OUT = process.argv[3] || '.';
let fails = 0;
const ok = (c, m) => { if (c) console.log('✓', m); else { fails++; console.error('✗', m); } };

// Bài của một chuỗi chữ hiển thị (nghĩa / kana / kanji) — có thể thuộc nhiều bài nếu trùng.
const lessonsOf = (p, texts) => p.evaluate(async ts => {
  const d = await import('./js/data.js');
  return ts.map(t => [...new Set(d.VOCAB.filter(v => v.vi === t || v.kana === t || v.kanji === t).map(v => v.lesson))]);
}, texts);
const allIn = (sets, no) => sets.length > 0 && sets.every(s => s.includes(no));
const label = p => p.locator('.lesson-pick b').textContent();

async function pickLessons(p, nos) {
  await p.goto(URL + '#/learn/games'); await p.waitForSelector('.lesson-pick');
  await p.locator('.lesson-pick .btn').click();
  await p.locator('dialog .btn.ghost', { hasText: 'Bỏ hết' }).click();
  for (const n of nos) await p.locator('dialog .chip', { hasText: new RegExp(`^${n}$`) }).click();
  await p.locator('dialog .btn.primary').click();
  await p.waitForTimeout(200);
}
async function listenLessons(p) {
  await p.goto(URL + '#/game/listen'); await p.locator('.setup .btn.primary').click();
  await p.waitForSelector('.opt-grid .opt');
  return lessonsOf(p, await p.locator('.opt-grid .opt').allTextContents());
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const acc = await loginContext(ctx, URL, { display: 'Hân' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(URL); await p.waitForSelector('.hero h2');
    await p.goto(URL + '#/learn/games'); await p.waitForSelector('.lesson-pick');
    ok((await label(p)).includes('1'), 'Mặc định trò chơi ôn Bài 1');

    // 1. Mở Bài 7 ở tab Học → trò chơi chuyển sang Bài 7
    await p.goto(URL + '#/learn'); await p.click('a[href="#/lesson/7"]'); await p.waitForSelector('.lesson-head');
    await p.goto(URL + '#/learn/games'); await p.waitForSelector('.lesson-pick');
    ok((await label(p)).includes('7') && !(await label(p)).includes('1'), 'Mở Bài 7 ở tab Học → trò chơi ôn Bài 7');
    ok(allIn(await listenLessons(p), 7), 'Nghe & chọn: mọi đáp án thuộc Bài 7');

    // 2. Chọn qua "Đổi bài" → Bài 5
    await pickLessons(p, [5]);
    ok((await label(p)).trim() === 'Bài 5', 'Đổi bài → "Bài 5"');
    ok(allIn(await listenLessons(p), 5), 'Nghe & chọn: mọi đáp án thuộc Bài 5');
    await p.goto(URL + '#/game/memory'); await p.locator('.setup .btn.primary').click(); await p.waitForSelector('.mem-grid');
    const memTexts = await p.locator('.mem-front.ans').allTextContents();
    ok(memTexts.length === 6 && allIn(await lessonsOf(p, memTexts), 5), 'Lật thẻ ghép cặp: 6 cặp đều thuộc Bài 5');
    await p.goto(URL + '#/game/flashcard'); await p.locator('.setup .btn.primary').click(); await p.waitForSelector('.flashcard');
    const fk = await p.locator('.flashcard [lang=ja]').first().textContent();
    ok(allIn(await lessonsOf(p, [fk.trim()]), 5) || allIn(await lessonsOf(p, [fk.replace(/\s+/g, '')]), 5), `Flashcard: thẻ đầu thuộc Bài 5 (${fk.trim()})`);

    // 3. Chọn nhiều bài, mở một bài trong số đó → giữ nguyên lựa chọn
    await pickLessons(p, [5, 6, 7]);
    await p.goto(URL + '#/lesson/6'); await p.waitForSelector('.lesson-head');
    await p.goto(URL + '#/learn/games'); await p.waitForSelector('.lesson-pick');
    ok((await label(p)).includes('5–7'), 'Đang ôn 5–7, mở Bài 6 → vẫn 5–7');

    // 4. Nút "Chơi trò chơi Bài N" trên trang bài học → chỉ Bài N
    await p.goto(URL + '#/lesson/6'); await p.waitForSelector('.lesson-games');
    await p.locator('.lesson-games').click(); await p.waitForSelector('.lesson-pick');
    ok((await label(p)).trim() === 'Bài 6', 'Nút "🎮 Chơi trò chơi Bài 6" → trò chơi ôn đúng Bài 6');
    await p.screenshot({ path: `${OUT}/games-lessons.png` });

    // 5. Flashcard: thẻ đến hạn của bài cũ (Bài 1) không chen trước bài đang chọn
    await p.evaluate(() => {
      const st = JSON.parse(localStorage.getItem(window.__N5KEY));
      st.srs = {}; for (let i = 1; i <= 20; i++) st.srs[`L01-${String(i).padStart(2, '0')}`] = { box: 1, due: 1 };
      localStorage.setItem(window.__N5KEY, JSON.stringify(st));
    });
    await p.reload(); await p.waitForSelector('.hero h2, .lesson-pick');
    await p.goto(URL + '#/game/flashcard'); await p.waitForSelector('.setup');
    const fc = await p.locator('.setup p').nth(1).textContent();
    ok(/Bài khác: 20 thẻ đến hạn/.test(fc), `Flashcard đếm riêng thẻ bài khác (${fc})`);
    await p.locator('.setup .btn.primary').click(); await p.waitForSelector('.flashcard');
    const fk2 = (await p.locator('.flashcard [lang=ja]').first().textContent()).trim();
    ok(allIn(await lessonsOf(p, [fk2]), 6), `Flashcard: thẻ đầu thuộc Bài 6, không phải thẻ đến hạn Bài 1 (${fk2})`);
    await p.goto(URL + '#/game/flashcard/due'); await p.locator('.setup .btn.primary').click(); await p.waitForSelector('.flashcard');
    const fk3 = (await p.locator('.flashcard [lang=ja]').first().textContent()).trim();
    ok(allIn(await lessonsOf(p, [fk3]), 1), `Từ thông báo "thẻ đến hạn": ôn thẻ đến hạn trước (${fk3})`);

    // 6. Đồng bộ: chọn Bài 9, chờ gửi lên, máy khác đăng nhập cùng tài khoản → cũng Bài 9
    await pickLessons(p, [9]);
    await p.waitForTimeout(6500);
    const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await loginContext(ctx2, URL, { account: acc });
    const p2 = await ctx2.newPage();
    await p2.goto(URL); await p2.waitForSelector('.hero h2');
    await p2.goto(URL + '#/learn/games'); await p2.waitForSelector('.lesson-pick'); await p2.waitForTimeout(1500);
    await p2.goto(URL + '#/learn/games'); await p2.waitForSelector('.lesson-pick');
    ok((await label(p2)).trim() === 'Bài 9', 'Máy 2 (đồng bộ) cũng ôn Bài 9');
    await p.reload(); await p.goto(URL + '#/learn/games'); await p.waitForSelector('.lesson-pick'); await p.waitForTimeout(1500);
    await p.goto(URL + '#/learn/games'); await p.waitForSelector('.lesson-pick');
    ok((await label(p)).trim() === 'Bài 9', 'Máy 1 sau tải lại + đồng bộ vẫn Bài 9 (không bị ghi đè về bài cũ)');
    ok(!errors.length, 'Không lỗi JS' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) { fails++; console.error('✗ Lỗi', e); }
  await browser.close();
  console.log(fails ? `\n${fails} lỗi` : '\nTất cả đạt');
  process.exit(fails ? 1 : 0);
})();
