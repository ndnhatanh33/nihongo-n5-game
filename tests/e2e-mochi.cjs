// E2E bạn đồng hành Mochi: node tests/e2e-mochi.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));
const MOCK_TTS = () => {
  const synth = { speak(u) { window.__said = (window.__said || []).concat(u.text); setTimeout(() => u.onend && u.onend(), 10); }, cancel() {}, getVoices() { return []; }, addEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};
let fails = 0;
const ok = (cond, msg) => { if (cond) console.log('✓', msg); else { fails++; console.error('✗', msg); } };
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem('n5game.v1')));

(async () => {
  const browser = await chromium.launch();
  for (const [name, dev, scheme] of [['se-dark', devices['iPhone SE'], 'dark'], ['pixel7', devices['Pixel 7'], 'light']]) {
    const ctx = await browser.newContext({ ...dev, colorScheme: scheme });
    await ctx.addInitScript(MOCK_TTS);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    console.log(`— ${name}`);

    // 1) Màn chào: có Mochi vẫy tay
    await page.goto(URL);
    await page.waitForSelector('.welcome-mochi img');
    ok(await page.locator('.welcome-mochi img').evaluate(i => i.complete && i.naturalWidth > 0), 'màn chào có ảnh Mochi');

    // 2) Trang chủ với 120 XP
    await page.evaluate(() => localStorage.setItem('n5game.v1', JSON.stringify({ version: 1, settings: { name: 'Hân', lessons: [1] }, xp: { total: 120, days: {} } })));
    await page.goto(URL + '#/'); await page.reload();
    await page.waitForSelector('.mochi-home .mochi img');
    ok(await page.locator('.mochi-home .home-bub').isVisible(), 'Trang chủ có thẻ Mochi và bong bóng thoại');
    ok((await page.locator('.mochi-home .pet-wallet').textContent()).includes('120'), 'ví hiện 120 XP');
    await page.locator('.mochi-home .mochi').click();
    await wait(300);
    ok((await page.evaluate(() => window.__said || [])).length > 0, 'chạm Mochi → Mochi nói tiếng Nhật');
    await page.locator('.mochi-home .feed-btn').click();
    await wait(200);
    let st = await state(page);
    ok(st.pet.spent === 10 && st.pet.fedTotal === 1, 'cho ăn trừ 10 XP vào ví');
    ok(st.xp.total === 120, 'XP tổng không bị trừ');
    await wait(2000);
    ok((await page.locator('.mochi-home .pet-wallet').textContent()).includes('110'), 'ví còn 110 XP sau khi cho ăn');
    await page.screenshot({ path: `${OUT}/mochi-${name}-home.png` });

    // 2b) Vuốt đầu → tim + độ vui; kéo xương vào miệng / thả ngoài; đố vui; nhiệm vụ
    await page.evaluate(() => {
      const d = new Date(), k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, t = Date.now();
      const games = ['listen', 'flashcard', 'roleplay', 'sentence', 'particle', 'kana'];
      localStorage.setItem('n5game.v1', JSON.stringify({ version: 1, settings: { name: 'Hân', lessons: [1] }, xp: { total: 120, days: { [k]: 40 } },
        sessions: games.map(g => ({ t, game: g, lessons: [1], score: 10, total: 10, wrong: [] })),
        progress: { 1: { steps: { vocab: t }, stars: 0 } }, pet: { happy: 50, t } }));
    });
    await page.reload();
    await page.waitForSelector('.mochi-home .mochi img');
    await page.evaluate(() => scrollTo(0, 0));
    const mb = await page.locator('.mochi-home .mochi').boundingBox();
    const y = mb.y + mb.height * 0.25;
    await page.mouse.move(mb.x + mb.width * 0.3, y); await page.mouse.down();
    for (let k = 0; k < 3; k++) { await page.mouse.move(mb.x + mb.width * 0.7, y, { steps: 3 }); await page.mouse.move(mb.x + mb.width * 0.3, y, { steps: 3 }); }
    await page.mouse.up();
    ok(await page.locator('.mochi-home .heart-fx').count() > 0, 'vuốt đầu Mochi → tim bay lên');
    st = await state(page);
    ok(st.pet.pats?.n === 1 && st.pet.happy > 50, 'xoa đầu tăng độ vui');
    const drag = async (tx, ty) => {
      const bb = await page.locator('.mochi-home .feed-btn').boundingBox();
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down();
      await page.mouse.move(tx, ty, { steps: 8 }); await page.mouse.up(); await wait(400);
    };
    await drag(mb.x + mb.width / 2, mb.y + mb.height * 0.5);
    st = await state(page);
    ok(st.pet.spent === 10, 'kéo xương thả vào miệng → cho ăn, ví −10');
    await wait(1900);
    await drag(5, 5);
    st = await state(page);
    ok(st.pet.spent === 10 && !(await page.locator('.bone-ghost').count()), 'thả xương ra ngoài → không cho ăn');

    // Nhiệm vụ: dữ liệu mẫu đủ điều kiện → nhận cả 3
    const xp0 = (await state(page)).xp.total;
    for (let k = 0; k < 3; k++) { const b = page.locator('.quest-card .claim-btn').first(); if (await b.count()) { await b.click(); await wait(150); } }
    st = await state(page);
    const quizQuest = await page.locator('.quest[data-q="quiz"]').count();
    ok(await page.locator('.quest-card .quest-ok').count() === 3 - quizQuest && st.xp.total === xp0 + 10 * (3 - quizQuest), 'nhận thưởng nhiệm vụ đã xong (+10 XP mỗi cái)');

    // Đố vui: chọn đúng cả 3 → được xương miễn phí, ví không đổi
    await page.locator('.quiz-start').click();
    for (let k = 0; k < 3; k++) {
      await page.waitForSelector('.quiz-card .opt:not(.ok):not(.bad)');
      const vi = await page.evaluate(async () => { const s = JSON.parse(localStorage.getItem('n5game.v1')); const { VOCAB_BY_ID } = await import('./js/data.js'); return VOCAB_BY_ID[s.pet.quiz.ids[s.pet.quiz.ans.length]].vi; });
      await page.locator('.quiz-card .opt', { hasText: vi }).first().click();
      await wait(1500);
    }
    st = await state(page);
    ok(st.pet.quiz.ans.length === 3 && st.pet.quiz.ans.every(Boolean) && st.pet.bonus === 1 && st.pet.spent === 10, 'đố đúng 3/3 → được 🦴 miễn phí, ví không bị trừ');
    ok((await page.locator('.quiz-card').textContent()).includes('Hôm nay xong'), 'thẻ đố thu gọn khi xong');
    if (quizQuest) { await page.reload(); await page.locator('.quest-card .claim-btn').first().click(); }
    st = await state(page);
    ok(Object.keys(st.pet.questDays || {}).length === 1, 'xong đủ 3 nhiệm vụ → tính 1 ngày cho đồ hiếm');
    await page.screenshot({ path: `${OUT}/mochi-${name}-home2.png`, fullPage: true });

    // 3) Tủ đồ: thử, mua, cởi, thiếu XP
    await page.locator('.tabbar a[href="#/mochi"]').click();
    await page.waitForSelector('.shop-item');
    await page.locator('.shop-item[data-id="gl-sun"]').click();
    ok(await page.locator('.stage-mochi .mochi-acc[data-item="gl-sun"]').count() > 0, 'chạm món → Mochi mặc thử');
    st = await state(page);
    ok(!st.pet.owned?.['gl-sun'], 'mặc thử không mất XP');
    await page.locator('.shop-item[data-id="gl-sun"] .buy-btn').click();
    st = await state(page);
    ok(st.pet.owned['gl-sun'] && st.pet.equip.glasses === 'gl-sun' && st.pet.spent === 90, 'mua kính 80 XP → tự mặc');
    ok(await page.locator('.shop-item[data-id="nk-gold"] .btn').isDisabled(), 'đồ hiếm khoá, không mua bằng XP');
    ok(await page.locator('.shop-item[data-id="hd-crown"] .buy-btn').isDisabled(), 'món đắt hơn ví thì nút mua bị khoá');
    await page.locator('.shop-item[data-id="gl-sun"] .btn').click();
    st = await state(page);
    ok(!st.pet.equip.glasses, 'bấm "Đang mặc" → cởi ra');
    await page.locator('.shop-item[data-id="gl-sun"] .btn').click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    ok(!overflow, 'trang Mochi không tràn ngang');
    await page.screenshot({ path: `${OUT}/mochi-${name}-shop.png`, fullPage: true });

    // 3b) Dạy lệnh: chạm thẻ → Mochi đổi dáng; giả lập nhận giọng nói 「お手」 → bắt tay
    await page.locator('.cmd[data-cmd="down"]').click();
    ok(await page.locator('.stage-mochi').evaluate(e => e._pose) === 'down', 'chạm thẻ ふせ → Mochi nằm xuống');
    st = await state(page);
    ok(st.pet.cmds?.down, 'ghi nhận lệnh đã dạy');
    await page.evaluate(() => { window.SpeechRecognition = class { start() { setTimeout(() => { this.onaudiostart?.(); this.onresult?.({ results: [Object.assign([{ transcript: 'お手' }], { isFinal: true })] }); this.onend?.(); }, 200); } stop() {} abort() {} }; });
    await page.goto(URL + '#/'); await page.goto(URL + '#/mochi'); await page.waitForSelector('.mic-btn');
    await page.locator('.mic-btn').click();
    await page.waitForFunction(() => document.querySelector('.stage-mochi')?._pose === 'paw', null, { timeout: 5000 }).catch(() => {});
    ok(await page.locator('.stage-mochi').evaluate(e => e._pose) === 'paw', 'nói 「お手」 → Mochi bắt tay');
    ok((await page.locator('.cmd-card .qc-head').textContent()).includes('2/8'), 'đếm 2/8 lệnh đã dạy');
    await page.evaluate(() => { window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult?.({ results: [Object.assign([{ transcript: 'こんにちは' }], { isFinal: true })] }); this.onend?.(); }, 200); } stop() {} abort() {} }; });
    await page.goto(URL + '#/'); await page.goto(URL + '#/mochi'); await page.waitForSelector('.mic-btn');
    await page.locator('.mic-btn').click();
    await page.waitForFunction(() => document.querySelector('.stage-mochi')?._pose === 'surprise', null, { timeout: 5000 }).catch(() => {});
    ok(await page.locator('.stage-mochi').evaluate(e => e._pose) === 'surprise', 'câu không phải lệnh → Mochi ngạc nhiên');

    // 4) Trong trò chơi: Mochi nhỏ phản ứng đúng/sai, rồi màn kết quả có Mochi
    await page.goto(URL + '#/game/listen');
    await page.locator('.setup .btn.primary').click();
    ok(await page.locator('#mochi-mini').isVisible(), 'Mochi nhỏ hiện trên thanh tiêu đề khi chơi');
    await page.waitForSelector('.opt');
    await page.locator('.opt').first().click();
    await wait(150);
    const pose = await page.locator('#mochi-mini .mochi').evaluate(e => e._pose);
    ok(pose === 'happy' || pose === 'sad', `Mochi nhỏ đổi dáng khi trả lời (${pose})`);
    for (let i = 0; i < 40 && !(await page.locator('.result').count()); i++) {
      await page.locator('.opt[data-ok="1"], .opt').first().click({ timeout: 3000 }).catch(() => {});
      await wait(2700);
    }
    await page.waitForSelector('.result .result-mochi img');
    ok(await page.locator('.result .mochi-bubble').isVisible(), 'màn kết quả có Mochi và lời khen/động viên');
    await page.screenshot({ path: `${OUT}/mochi-${name}-result.png` });

    // 4b) Mochi bắt xương: chơi hết 10 lượt
    await page.goto(URL + '#/game/catch');
    await page.locator('.setup .btn.primary').click();
    await page.waitForSelector('.catch-bone');
    const bone = page.locator('.catch-bone[data-ok="1"]');
    // chờ xương rơi vào sân (lúc đầu còn ở trên mép, bị che)
    await page.waitForFunction(() => { const b = document.querySelector('.catch-bone[data-ok="1"]'), f = document.querySelector('.catch-field'); return b && f && b.getBoundingClientRect().top > f.getBoundingClientRect().top + 10; });
    await bone.click({ force: true });
    await wait(450);
    const dp = await page.locator('.catch-dog').evaluate(e => e._pose);
    ok(dp === 'eat' || dp === 'run', `chạm đúng xương → Mochi chạy tới bắt (${dp})`);
    for (let k = 0; k < 40 && !(await page.locator('.result').count()); k++) {
      await wait(1300);
      await page.locator('.catch-bone[data-ok="1"]:not([disabled])').first().click({ force: true, timeout: 3000 }).catch(() => {});
    }
    ok(await page.locator('.result').count() === 1, 'chơi hết Mochi bắt xương → màn kết quả');
    ok((await page.locator('.result-score').textContent()).includes('10'), 'bắt đúng cả 10 xương');
    await page.goto(URL + '#/');
    ok(!(await page.locator('#mochi-mini').isVisible()), 'Mochi nhỏ ẩn ngoài trò chơi');

    // 5) Tắt Mochi trong trò chơi
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('n5game.v1')); s.settings.mochiGame = false; localStorage.setItem('n5game.v1', JSON.stringify(s)); });
    await page.reload();
    await page.goto(URL + '#/game/listen');
    await page.waitForSelector('.setup');
    ok(!(await page.locator('#mochi-mini').isVisible()), 'tắt trong Cài đặt → không hiện Mochi nhỏ');

    ok(errors.length === 0, 'không có lỗi JS' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  await browser.close();
  if (fails) { console.error(`${fails} lỗi`); process.exit(1); }
  console.log('✓ Mochi E2E qua hết');
})();
