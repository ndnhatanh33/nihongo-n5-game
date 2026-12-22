// E2E cho game Luyện hội thoại: node tests/e2e-roleplay.cjs <url> <thư mục ảnh> [file hội thoại sách]
// Giả lập giọng đọc (speechSynthesis) và nhận giọng nói (SpeechRecognition) để chạy được trên máy không có loa/micro.
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');

const fs = require('fs');
const path = require('path');
const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const BOOK = process.argv[4] || path.join(__dirname, '../docs/dialog-template.json');
const wait = ms => new Promise(r => setTimeout(r, ms));

// Giọng đọc giả: "đọc" xong sau 20 ms, ghi lại câu đã đọc.
const MOCK_TTS = () => {
  window.__spoken = [];
  const synth = {
    speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 20); },
    cancel() {}, getVoices() { return []; }, addEventListener() {},
  };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};
// Nhận giọng giả: trả về đúng câu đang đến lượt (hoặc câu sai nếu __srWrong).
const MOCK_SR = () => {
  class FakeSR {
    start() {
      const id = document.querySelector('.bubble.now')?.dataset.id || '';
      const base = location.pathname.replace(/[^/]*$/, '');
      import(base + 'js/dialogs.js').then(m => {
        const line = m.dialogById(id.split('-')[0])?.lines.find(l => l.id === id);
        const said = window.__srWrong ? 'さようなら' : (line?.text || '');
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: said }]] });
          this.onend?.();
        }, 40);
      });
    }
    stop() {} abort() {}
  }
  window.SpeechRecognition = FakeSR;
};
const NO_SR = () => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; };

const setLessons = (page, lessons) => page.evaluate(ls => {
  const s = JSON.parse(localStorage.getItem(window.__N5KEY) || '{}');
  s.version = 1; s.settings = { ...(s.settings || {}), name: 'Test', lessons: ls };
  localStorage.setItem(window.__N5KEY, JSON.stringify(s));
}, lessons);

async function play(page, { mode, roleText, expectAll = true }) {
  await page.locator(`.seg-btn[data-v="${mode}"]`).click();
  if (roleText) await page.locator('.seg-btn', { hasText: roleText }).click();
  await page.locator('.rp-start').click();
  const t = Date.now();
  while (!(await page.locator('.result').count())) {
    if (Date.now() - t > 120000) throw new Error('Hết thời gian chơi ' + mode);
    const next = page.locator('.rp-next:visible');
    const selfOk = page.locator('.rp-self-ok:visible');
    const mic = page.locator('.mic:visible');
    if (await next.count()) { if (await page.locator('.rp-playback-row').count()) globalThis.__sawPlayback = (globalThis.__sawPlayback || 0) + 1; await next.click().catch(() => {}); }
    else if (await selfOk.count()) await selfOk.click().catch(() => {});
    else if (await mic.count()) {
      const label = await mic.textContent();
      await mic.click().catch(() => {});
      if (/Ghi âm|Ghi lại/.test(label)) { await wait(400); await page.locator('.mic').click().catch(() => {}); }
      else await page.waitForFunction(() => !document.querySelector('.mic.listening'), null, { timeout: 15000 }).catch(() => {});
    }
    await wait(150);
  }
  const score = (await page.locator('.result-score').textContent()).trim();
  const [a, b] = score.split('/').map(x => parseInt(x));
  if (expectAll && a !== b) throw new Error(`Điểm ${mode} không đủ: ${score}`);
  return score;
}

const noOverflow = page => page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth + 1);

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const errors = [];
  const watch = (page, name) => {
    page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${name} console: ${m.text()}`); });
  };

  // 1) Có nhận giọng nói (giả lập) — iPhone SE, giao diện tối
  {
    const ctx = await browser.newContext({ ...devices['iPhone SE'], colorScheme: 'dark', permissions: ['microphone'] });
    await loginContext(ctx, URL);
    await ctx.addInitScript(MOCK_TTS); await ctx.addInitScript(MOCK_SR);
    const page = await ctx.newPage(); watch(page, 'sr');
    await page.goto(URL); await setLessons(page, [5, 7]); await page.reload();

    // Nghe cả bài
    await page.goto(URL + '#/game/roleplay/D05');
    await page.locator('.rp-start').click();
    await page.locator('.rp-play').click();
    await page.waitForSelector('.pill.ok:visible', { timeout: 60000 });
    const lines5 = await page.locator('.chat .bubble').count();
    const spoken = await page.evaluate(() => window.__spoken.length);
    console.log('Nghe cả bài D05:', lines5, 'câu, đã đọc', spoken);
    if (spoken < lines5) errors.push('Nghe cả bài không đọc đủ câu');
    await page.screenshot({ path: `${OUT}/rp-listen.png`, fullPage: true });
    if (!(await noOverflow(page))) errors.push('Tràn ngang ở màn nghe');
    await page.locator('.rp-finish').click(); await page.waitForSelector('.result');

    // Nhập vai B (Tanaka) ở bài 7, máy chấm đúng hết
    await page.goto(URL + '#/game/roleplay/D07');
    await page.locator('.seg-btn[data-v="role"]').click();
    await page.screenshot({ path: `${OUT}/rp-setup.png` });
    globalThis.__sawPlayback = 0;
    console.log('Nhập vai D07 (máy nhận giọng):', await play(page, { mode: 'role', roleText: 'Tanaka' }));
    console.log('Có nút nghe lại giọng mình:', globalThis.__sawPlayback, 'câu');
    if (!globalThis.__sawPlayback) errors.push('Không có nút nghe lại giọng mình khi máy chấm');
    // Nói sai → không qua, dùng Bỏ qua
    await page.goto(URL + '#/game/roleplay/D05');
    await page.evaluate(() => { window.__srWrong = true; });
    await page.locator('.seg-btn[data-v="shadow"]').click();
    await page.locator('.rp-start').click();
    await page.locator('.mic').click();
    await page.waitForSelector('.rp-result .pill.bad');
    await page.screenshot({ path: `${OUT}/rp-wrong.png` });
    if (await page.locator('.rp-next:visible').count()) errors.push('Nói sai mà vẫn cho qua');
    await page.evaluate(() => { window.__srWrong = false; });

    // Nhập file hội thoại sách
    await page.goto(URL + '#/settings/study');
    await page.locator('.book-file').setInputFiles(BOOK);
    await page.waitForSelector('.book-clear');
    const info = await page.locator('.book-settings .muted').textContent();
    console.log('Sau khi nhập file sách:', info.slice(0, 90));
    const bookLesson = JSON.parse(fs.readFileSync(BOOK, 'utf8')).dialogs[0].lesson;
    await page.goto(URL + '#/lesson/' + bookLesson + '/dialog'); await page.waitForSelector('.dialog-card');
    const cards = await page.locator('.dialog-card').evaluateAll(els => els.map(e => e.dataset.dialog));
    console.log(`Bài ${bookLesson} tab 会話:`, cards.join(', '));
    if (!(cards.includes(`D${String(bookLesson).padStart(2, '0')}`) && cards.includes(`B${String(bookLesson).padStart(2, '0')}`))) errors.push('Không thấy đủ 2 mục hội thoại');
    if (!(await noOverflow(page))) errors.push('Tràn ngang ở tab 会話');
    await page.screenshot({ path: `${OUT}/rp-lesson-kaiwa.png`, fullPage: true });
    // Luyện hội thoại sách từ nút trong trang bài
    await page.locator('.dialog-card[data-dialog^="B"] a.btn').first().click();
    console.log('Nói theo hội thoại sách:', await play(page, { mode: 'shadow' }));
    // File sao lưu không chứa hội thoại sách
    await page.goto(URL + '#/settings/data');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button', { hasText: 'Xuất file' }).click()]);
    const backup = fs.readFileSync(await dl.path(), 'utf8');
    if (/n5game-dialogs|"lines"/.test(backup)) errors.push('File sao lưu có chứa hội thoại sách');
    // Xoá hội thoại sách → chỉ còn bản luyện tập
    await page.goto(URL + '#/settings/study');
    await page.locator('.book-clear').click(); await page.locator('.ask-ok').click();
    await page.waitForSelector('.book-import');
    await page.goto(URL + '#/lesson/' + bookLesson + '/dialog'); await page.waitForSelector('.dialog-card');
    const left = await page.locator('.dialog-card').count();
    console.log('Sau khi xoá: còn', left, 'mục hội thoại');
    if (left !== 1) errors.push('Xoá hội thoại sách không đúng');
    await ctx.close();
  }

  // 2) Không có nhận giọng nói → ghi âm (micro giả của Chromium) và tự chấm — Pixel 7
  {
    const ctx = await browser.newContext({ ...devices['Pixel 7'], permissions: ['microphone'] });
    await loginContext(ctx, URL);
    await ctx.addInitScript(MOCK_TTS); await ctx.addInitScript(NO_SR);
    const page = await ctx.newPage(); watch(page, 'rec');
    await page.goto(URL); await setLessons(page, [3]); await page.reload();
    await page.goto(URL + '#/game/roleplay');
    await page.locator('.seg-btn[data-v="shadow"]').click();
    const note = await page.locator('.speech-note').textContent();
    if (!/Ghi âm/.test(note)) errors.push('Không chuyển sang ghi âm khi thiếu nhận giọng: ' + note);
    await page.locator('.rp-start').click();
    await page.locator('.mic').click(); await wait(500);
    await page.locator('.mic').click();
    await page.waitForSelector('.rp-playback');
    await page.screenshot({ path: `${OUT}/rp-record.png` });
    await page.locator('.rp-self-ok').click();
    await page.goto(URL + '#/home'); await page.goto(URL + '#/game/roleplay');
    console.log('Nói theo D03 (ghi âm, tự chấm):', await play(page, { mode: 'shadow' }));
    // Tất cả các bài: mở được và không tràn
    for (let no = 1; no <= 25; no++) {
      await page.goto(URL + '#/lesson/' + no + '/dialog'); await page.waitForSelector('.dialog-card');
      const t = await page.locator('#app').textContent();
      if (/undefined|null|NaN/.test(t)) errors.push(`Bài ${no}: có chữ undefined/null`);
      if (!(await noOverflow(page))) errors.push(`Bài ${no}: tràn ngang`);
      if (await page.locator('.dialog-card').count() !== 1) errors.push(`Bài ${no}: thiếu hội thoại luyện tập`);
    }
    await ctx.close();
  }

  await browser.close();
  if (errors.length) { console.error('LỖI:\n' + errors.join('\n')); process.exit(1); }
  console.log('✓ E2E hội thoại OK');
})();
