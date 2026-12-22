// E2E luyện từ vựng (js/drill.js): node tests/e2e-drill.cjs <url> <thư mục ảnh>. Cần stack local (xem login-helper.cjs).
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');
const { solveDrill, answer } = require('./drill-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
let fails = 0; const errors = [];
const ok = (c, m) => { if (c) console.log('✓', m); else { fails++; console.error('✗', m); } };
const state = p => p.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)));
const fits = p => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
const open = async (ctx, name) => { const p = await ctx.newPage(); p.on('pageerror', e => errors.push(`${name}: ${e.message}`)); await p.goto(URL); await p.waitForSelector('.hero h2'); return p; };
const drill = async (p, no, k) => { await p.goto(URL + `#/lesson/${no}/vocab`); await p.locator('.seg-btn[data-v="drill"]').click(); await p.waitForSelector('.drill-home'); if (k) await p.locator(k === 'mix' ? '.drill-mix' : `.drill-kind[data-k="${k}"]`).click(); };

async function flow(browser) { // điều kiện xong bước, từ sai quay lại, đồng bộ
  const ctx = await browser.newContext({ ...devices['iPhone SE'] });
  const acc = await loginContext(ctx, URL, { display: 'Lan' });
  const p = await open(ctx, 'flow');
  await p.goto(URL + '#/lesson/1/vocab');
  while (await p.locator('.deck-yes').count()) { await p.locator('.deck-yes').click(); await p.waitForTimeout(280); }
  await p.waitForSelector('.deck-end');
  ok(!(await state(p)).progress[1].steps.vocab && /✅ xem hết thẻ · ⬜ luyện/.test(await p.textContent('.vocab-todo')), 'Xem hết thẻ nhưng chưa luyện → bước Từ vựng chưa xong, có nhắc');
  await p.locator('.deck-drill').click(); await p.waitForSelector('.drill-home'); await p.screenshot({ path: `${OUT}/drill-home.png` });
  const before = (await state(p)).srs;
  await p.locator('.drill-mix').click();
  let first = null;
  const seen = await solveDrill(p, { wrong: (k, n) => { if (k !== 'match' && first === null) { first = n; return true; } return false; } });
  ok(seen.match === 2 && seen.tiles && seen.cloze && seen.type && seen.match + seen.tiles + seen.cloze + seen.type === 11, `Luyện trộn đủ 4 dạng, câu sai quay lại 1 lần (${JSON.stringify(seen)})`);
  let s = await state(p);
  ok(s.progress[1].steps.vocab && !(await p.locator('.vocab-todo').isVisible()), 'Luyện xong 1 lượt → bước Từ vựng hoàn thành');
  ok(Object.keys(s.progress[1].steps).length === 1, 'Không làm sai lệch số bước đã đếm cho huy hiệu / nhiệm vụ');
  const ses = s.sessions[0], w = ses.wrong[0];
  ok(ses.game === 'drill' && ses.score === 7 && ses.total === 8 && ses.wrong.length === 1, `Ghi lịch sử: 7/8, 1 từ sai (${ses.score}/${ses.total})`);
  ok(s.srs[w].box === 1 && Object.keys(s.srs).every(id => s.srs[id].box <= (before[id]?.box || 0) + 1), 'SRS: từ sai về hộp 1, từ đúng lên tối đa 1 hộp');
  await p.screenshot({ path: `${OUT}/drill-end.png`, fullPage: true });
  await p.goto(URL + '#/stats/history'); ok((await p.textContent('main')).includes('Luyện từ vựng Bài 1'), 'Trang Tiến độ ghi "Luyện từ vựng Bài 1"');
  // Chỉ luyện (chưa xem thẻ) ở bài 2 → chưa xong; sang máy 2 vẫn nhớ
  await drill(p, 2, 'match'); await solveDrill(p);
  s = await state(p); ok(s.progress[2].drill && !s.progress[2].steps.vocab, 'Luyện trước khi xem thẻ → chưa xong bước');
  await p.waitForFunction(() => document.getElementById('sync-dot')?.dataset.st === 'pending' || true); await p.waitForTimeout(7000);
  const c2 = await browser.newContext(); await loginContext(c2, URL, { account: acc });
  const p2 = await open(c2, 'may2'); await p2.waitForTimeout(1200);
  s = await state(p2); ok(s.progress[1]?.steps.vocab && s.progress[2]?.drill, 'Máy 2 nhận đúng tiến độ luyện tập');
  await ctx.close(); await c2.close();
}

async function kinds(browser) { // từng dạng: sai, gợi ý, gõ romaji; tràn ngang
  const ctx = await browser.newContext({ ...devices['iPhone SE'], colorScheme: 'dark' });
  await loginContext(ctx, URL, { sync: false });
  const p = await open(ctx, 'kinds');
  await p.evaluate(() => localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: 'A', call: 'co' }, progress: { 5: { steps: { vocab: 1 }, stars: 0 } } })));
  await p.reload(); await p.waitForSelector('.hero h2');
  await drill(p, 5); ok(!(await p.locator('.vocab-todo').isVisible()), 'Bước đã xong từ trước vẫn giữ, không đòi luyện lại');
  for (const k of ['match', 'tiles', 'cloze', 'type']) {
    await drill(p, 5, k); await p.waitForSelector('.drill-stage');
    await p.screenshot({ path: `${OUT}/drill-${k}.png` });
    await answer(p, true); if (!(await fits(p))) ok(false, k + ' tràn ngang');
    await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/drill-${k}-sai.png` });
    if (k !== 'match') ok(/Đáp án đúng/.test(await p.textContent('.drill-fb')), `${k}: làm sai → hiện đáp án đúng`);
    const box = await p.locator('.drill-next').boundingBox(), tab = await p.locator('.tabbar').boundingBox();
    ok(box.y + box.height <= tab.y, `${k}: nút Tiếp không bị thanh dưới che`);
  }
  await drill(p, 5, 'type');
  const kana = await p.locator('.drill-stage').getAttribute('data-answer');
  const romaji = await p.evaluate(async k => (await import('./js/romaji.js')).kanaToRomaji(k), kana);
  await p.locator('.drill-input').pressSequentially(romaji); ok((await p.textContent('.drill-live')).length > 0, 'Gõ romaji → hiện kana xem trước');
  await p.locator('.drill-hint').click(); await p.keyboard.press('Enter');
  ok(/có gợi ý/.test(await p.textContent('.drill-fb')), `Gõ romaji "${romaji}" → đúng; dùng gợi ý thì ghi rõ`);
  await drill(p, 5, 'type');
  const st = await p.evaluate(() => { const i = document.querySelector('.drill-input'); i.dispatchEvent(new CompositionEvent('compositionstart')); i.value = 'が'; i.form.requestSubmit(); return document.querySelectorAll('.drill-fb').length; });
  ok(st === 0, 'Đang chọn chữ trong bộ gõ Nhật thì chưa chấm');
  for (let n = 1; n <= 25; n++) { await drill(p, n, n % 2 ? 'tiles' : 'match'); await p.waitForSelector('.drill-stage'); if (!(await fits(p)) || /undefined|NaN|\[object/.test(await p.textContent('main'))) ok(false, `Bài ${n} tràn ngang / chữ lạ`); }
  ok(true, '25 bài mở được phần luyện, không tràn ngang');
  await ctx.close();
}

async function desktop(browser) { // phím tắt
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await loginContext(ctx, URL, { sync: false });
  const p = await open(ctx, 'pc');
  await drill(p, 4, 'cloze'); await p.waitForSelector('.opt'); await p.keyboard.press('1'); ok(await p.locator('.drill-next').count() === 1, 'PC: phím 1 chọn đáp án');
  await p.keyboard.press('Enter'); await p.waitForSelector('.drill-check, .opt:not(.ok):not(.bad)'); ok(await p.locator('.drill-next').count() === 0, 'PC: Enter → câu tiếp');
  await drill(p, 4, 'tiles'); await p.locator('.tile-bank .tile').first().click(); await p.keyboard.press('Backspace'); ok(await p.locator('.tile-slots .tile').count() === 0, 'PC: Backspace gỡ ô chữ');
  await p.locator('.tile-bank .tile').first().click(); await p.keyboard.press('Enter'); ok(await p.locator('.drill-next').count() === 1, 'PC: Enter → Kiểm tra');
  await p.screenshot({ path: `${OUT}/drill-pc.png` });
  await drill(p, 4, 'mix'); await p.waitForSelector('.pairs'); await p.locator('.seg-btn[data-v="list"]').click(); ok(await p.locator('.vocab-list').count() === 1 && await p.locator('.drill-stage').count() === 0, 'Đang luyện mà đổi tab → không vẽ đè');
  await ctx.close();
}
(async () => {
  const browser = await chromium.launch();
  await Promise.all([flow, kinds, desktop].map(f => f(browser).catch(e => { fails++; console.error('✗ Lỗi', f.name, e.message.slice(0, 600)); })));
  await browser.close();
  errors.forEach(e => console.error('✗', e)); fails += errors.length;
  console.log(fails ? `THẤT BẠI: ${fails}` : 'TẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
})();
