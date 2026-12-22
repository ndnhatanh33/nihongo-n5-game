// E2E nhận giọng trong máy (Whisper): node tests/e2e-whisper.cjs <url> <thư mục ảnh>
// Giả lập Android: micro giả phát file mp3 trong tests/fixtures (giọng tổng hợp espeak-ng/mbrola).
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');

const fs = require('fs');
const path = require('path');
const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
let fails = 0;
const ok = (cond, msg) => { if (cond) console.log('✓', msg); else { fails++; console.error('✗', msg); } };
const b64 = f => fs.readFileSync(path.join(__dirname, 'fixtures', f)).toString('base64');
const AUDIO = { hajime: b64('hajimemashite.mp3'), osuwari: b64('osuwari.mp3') };

// Micro giả: phát window.__mic (tên file) qua MediaStreamDestination.
const FAKE_MIC = audio => {
  window.__mic = 'hajime';
  navigator.mediaDevices.getUserMedia = async () => {
    const ac = new AudioContext();
    const bin = Uint8Array.from(atob(audio[window.__mic]), c => c.charCodeAt(0));
    const buf = await ac.decodeAudioData(bin.buffer);
    const dst = ac.createMediaStreamDestination();
    const src = ac.createBufferSource(); src.buffer = buf; src.connect(dst);
    src.start(ac.currentTime + 0.3);
    return dst.stream;
  };
};
const MOCK_TTS = () => {
  const synth = { speak(u) { setTimeout(() => u.onend && u.onend(), 20); }, cancel() {}, getVoices() { return []; }, addEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};
const seed = extra => `if (!localStorage.getItem(window.__N5KEY)) localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: Object.assign({ name: 'Test', lessons: [1], call: 'co', sfx: false }, ${JSON.stringify(extra)}) }))`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const watch = (p, n) => { p.on('pageerror', e => errors.push(`${n}: ${e.message}`)); };
  try {
    // 1) Android có SpeechRecognition nhưng KHÔNG có start(track), bật "ghi âm để nghe lại" → Whisper tiny
    {
      const ctx = await browser.newContext({ ...devices['Pixel 7'] });
      await loginContext(ctx, URL, { welcome: true }); // tự ghi dữ liệu mẫu (đã có tên + cách gọi) ở seed()
      await ctx.addInitScript(new Function(seed({})));
      await ctx.addInitScript(MOCK_TTS);
      await ctx.addInitScript(() => {
        class SR { start() { setTimeout(() => this.onend?.(), 100); } stop() {} abort() {} } // start('x') không lỗi → không có start(track)
        window.SpeechRecognition = window.webkitSpeechRecognition = SR;
      });
      await ctx.addInitScript(FAKE_MIC, AUDIO);
      const page = await ctx.newPage(); watch(page, 'android-sr');

      // Mặc định (Android không dùng chung micro) → công tắc tắt, chưa dùng Whisper
      await page.goto(URL + '#/settings/sound');
      await page.waitForSelector('.speech-setting .rec-with');
      ok(!(await page.locator('.speech-setting .rec-with').isChecked()), 'Android không dùng chung micro: mặc định tắt ghi âm kèm nhận giọng');
      ok(await page.locator('.wsp-dl').count() === 0, 'Công tắc tắt → chưa hiện nút tải Whisper');
      await page.goto(URL + '#/game/roleplay/D01');
      await page.waitForSelector('.rp-start');
      await page.locator('.seg-btn[data-v="shadow"]').click();
      ok(!(await page.textContent('.speech-note')).includes('Whisper'), 'Tắt ghi âm → luyện nói dùng nhận giọng của trình duyệt');

      // Bật công tắc → hiện chọn mô hình + tải trước
      await page.goto(URL + '#/settings/sound');
      await page.locator('.speech-setting .rec-with').check();
      await page.waitForSelector('.wsp-dl');
      ok(await page.locator('.wsp-model .seg-btn').count() === 2, 'Có 2 lựa chọn mô hình (tiny / base)');
      await page.screenshot({ path: `${OUT}/whisper-settings.png`, fullPage: true });
      const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
      ok(noOverflow, 'Cài đặt không tràn ngang');
      await page.locator('.wsp-model .seg-btn[data-m="tiny"]').click();
      await page.locator('.wsp-dl').click();
      await page.waitForFunction(() => /Đã tải/.test(document.querySelector('.wsp-st')?.textContent || ''), null, { timeout: 180000 });
      ok(true, 'Tải trước Whisper tiny xong');
      await page.reload(); await page.waitForSelector('.wsp-st');
      await page.waitForFunction(() => /Đã tải/.test(document.querySelector('.wsp-st')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
      ok(/Đã tải/.test(await page.textContent('.wsp-st')), 'Mở lại vẫn nhận ra đã tải (cache)');

      // Luyện nói: câu 1 bài 1 「はじめまして。たなかです。」
      await page.goto(URL + '#/game/roleplay/D01');
      await page.waitForSelector('.rp-start');
      await page.locator('.seg-btn[data-v="shadow"]').click();
      ok((await page.textContent('.speech-note')).includes('Whisper'), 'Màn luyện nói ghi rõ đang dùng Whisper');
      await page.locator('.rp-start').click();
      await page.waitForSelector('.mic:visible');
      const t0 = Date.now();
      await page.locator('.mic:visible').click();
      await page.waitForSelector('.rp-playback', { timeout: 90000 });
      await page.waitForSelector('.rp-result .pill', { timeout: 10000 });
      const res = (await page.textContent('.rp-result')).replace(/\s+/g, ' ').trim();
      ok(/はじめ|始め/.test(res), `Whisper nghe được câu (${res.slice(0, 90)}) sau ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      ok(await page.locator('.rp-result .pill').count() > 0, 'Có chấm điểm + nút nghe lại giọng mình');
      await page.screenshot({ path: `${OUT}/whisper-shadow.png`, fullPage: true });
      await ctx.close();
    }

    // 2) Trình duyệt KHÔNG có SpeechRecognition, bật ghi âm → chọn base, ra lệnh Hana 「おすわり」
    {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], colorScheme: 'dark' });
      await loginContext(ctx, URL, { welcome: true }); // tự ghi dữ liệu mẫu (đã có tên + cách gọi) ở seed()
      await ctx.addInitScript(new Function(seed({ recWithSR: true })));
      await ctx.addInitScript(MOCK_TTS);
      await ctx.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; });
      await ctx.addInitScript(FAKE_MIC, AUDIO);
      const page = await ctx.newPage(); watch(page, 'no-sr');
      await page.goto(URL + '#/settings/sound');
      await page.waitForSelector('.wsp-dl');
      await page.locator('.wsp-model .seg-btn[data-m="base"]').click();
      ok(await page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)).settings.whisperModel) === 'base', 'Chọn mô hình base được lưu');
      await page.locator('.wsp-dl').click();
      await page.waitForFunction(() => /Đã tải/.test(document.querySelector('.wsp-st')?.textContent || ''), null, { timeout: 240000 });
      await page.screenshot({ path: `${OUT}/whisper-settings-dark.png`, fullPage: true });
      ok(true, 'Tải trước Whisper base xong');

      await page.evaluate(() => { window.__mic = 'osuwari'; });
      await page.goto(URL + '#/hana');
      await page.locator('.shop-tabs [data-tab="cmd"]').click(); await page.waitForSelector('.mic-btn');
      const t0 = Date.now();
      await page.locator('.mic-btn').click();
      await page.waitForFunction(() => JSON.parse(localStorage.getItem(window.__N5KEY)).pet?.cmds?.sit
        || document.querySelector('.stage-mochi')?._pose === 'surprise', null, { timeout: 90000 }).catch(() => {});
      const st = await page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)));
      const pose = await page.locator('.stage-mochi').evaluate(e => e._pose);
      console.log('  Hana bubble:', (await page.locator('.stage-bub, .bubble-mochi, .home-bub').first().textContent().catch(() => '')).trim().slice(0, 80));
      ok(st.pet?.cmds?.sit || pose === 'surprise', `Ra lệnh bằng Whisper có phản hồi (sit=${!!st.pet?.cmds?.sit}, pose=${pose}) sau ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      await page.screenshot({ path: `${OUT}/whisper-mochi.png`, fullPage: true });
      await ctx.close();
    }
  } catch (e) { fails++; console.error('✗ Lỗi:', e.message); }
  await browser.close();
  errors.forEach(e => console.error('✗', e));
  console.log(fails + errors.length ? `THẤT BẠI: ${fails + errors.length}` : 'TẤT CẢ ĐẠT');
  process.exit(fails + errors.length ? 1 : 0);
})();
