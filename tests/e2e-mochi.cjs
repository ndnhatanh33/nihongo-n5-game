// E2E bạn đồng hành Hana: node tests/e2e-mochi.cjs <url> <thư mục ảnh>
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');

const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '.';
const wait = ms => new Promise(r => setTimeout(r, ms));
const MOCK_TTS = () => {
  const synth = { speak(u) { window.__said = (window.__said || []).concat(u.text); setTimeout(() => u.onend && u.onend(), 10); }, cancel() {}, getVoices() { return []; }, addEventListener() {} };
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
};
let fails = 0;
const ok = (cond, msg) => { if (cond) console.log('✓', msg); else { fails++; console.error('✗', msg); } };
const state = page => page.evaluate(() => JSON.parse(localStorage.getItem(window.__N5KEY)));

(async () => {
  const browser = await chromium.launch();
  for (const [name, dev, scheme] of [['se-dark', devices['iPhone SE'], 'dark'], ['pixel7', devices['Pixel 7'], 'light']]) {
    const ctx = await browser.newContext({ ...dev, colorScheme: scheme });
    await loginContext(ctx, URL, { sync: false });
    await ctx.addInitScript(MOCK_TTS);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    console.log(`— ${name}`);

    // 1) Màn chào: có Hana vẫy tay
    await page.goto(URL);
    await page.waitForSelector('.mochi-home .mochi img');
    ok(await page.locator('.mochi-home .mochi img').evaluate(i => i.complete && i.naturalWidth > 0), 'đăng nhập xong: Trang chủ có ảnh Hana');

    // 2) Trang chủ với 120 XP
    await page.goto(URL + '#/'); await page.waitForSelector('#app .hero'); await wait(300); // vào trang chủ trước, rồi mới ghi đè dữ liệu (app đang chạy lưu bản trong bộ nhớ khi chuyển trang)
    await page.evaluate(() => localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: 'Hân', call: 'co', lessons: [1] }, xp: { total: 120, days: {} } })));
    await page.reload();
    await page.waitForSelector('.mochi-home .mochi img');
    ok(await page.locator('.mochi-home .home-bub').isVisible(), 'Trang chủ có thẻ Hana và bong bóng thoại');
    ok((await page.locator('.mochi-home .pet-wallet').textContent()).includes('120'), 'ví hiện 120 XP');
    await page.locator('.mochi-home .mochi').click();
    await wait(300);
    ok((await page.evaluate(() => window.__said || [])).length > 0, 'chạm Hana → Hana nói tiếng Nhật');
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
      localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: 'Hân', call: 'co', lessons: [1] }, xp: { total: 120, days: { [k]: 40 } },
        sessions: games.map(g => ({ t, game: g, lessons: [1], score: 10, total: 10, wrong: [] })),
        progress: { 1: { steps: { vocab: t }, stars: 0 } }, pet: { happy: 50, t } }));
    });
    await page.reload();
    await page.waitForSelector('.mochi-home .mochi img');
    // Trang chủ có thêm thẻ Giáo trình ở trên → cuộn thẻ Hana vào giữa màn hình (máy nhỏ) trước khi kéo/vuốt
    await page.evaluate(() => document.querySelector('.mochi-home .mochi').scrollIntoView({ block: 'center' })); await wait(200);
    const mb = await page.locator('.mochi-home .mochi').boundingBox();
    const y = mb.y + mb.height * 0.25;
    await page.mouse.move(mb.x + mb.width * 0.3, y); await page.mouse.down();
    for (let k = 0; k < 3; k++) { await page.mouse.move(mb.x + mb.width * 0.7, y, { steps: 3 }); await page.mouse.move(mb.x + mb.width * 0.3, y, { steps: 3 }); }
    await page.mouse.up();
    ok(await page.locator('.mochi-home .heart-fx').count() > 0, 'vuốt đầu Hana → tim bay lên');
    st = await state(page);
    ok(st.pet.pats?.n === 1 && st.pet.happy > 50, 'xoa đầu tăng độ vui');
    const drag = async (tx, ty) => {
      const bb = await page.locator('.mochi-home .feed-btn').boundingBox();
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down();
      await page.mouse.move(tx, ty, { steps: 8 }); await page.mouse.up(); await wait(400);
    };
    await drag(mb.x + mb.width / 2, mb.y + mb.height * 0.5);
    st = await state(page);
    ok(st.pet.spent === 10, `kéo xương thả vào miệng → cho ăn, ví −10 (spent=${st.pet.spent})`);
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
      await page.waitForFunction(k => document.querySelector('.quiz-card .qc-head')?.textContent.includes(`Câu ${k + 1}/`), k);
      const vi = await page.evaluate(async () => { const s = JSON.parse(localStorage.getItem(window.__N5KEY)); const { VOCAB_BY_ID } = await import('./js/data.js'); return VOCAB_BY_ID[s.pet.quiz.ids[s.pet.quiz.ans.length]].vi; });
      await page.locator('.quiz-card .opt').evaluateAll((os, vi) => os.find(o => o.textContent.trim() === vi).click(), vi);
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
    await page.locator('.tabbar a[href="#/hana"]').click();
    await page.waitForSelector('.shop-item');
    await page.locator('.shop-item[data-id="gl-sun"]').click();
    ok(await page.locator('.stage-mochi .mochi-acc[data-item="gl-sun"]').count() > 0, 'chạm món → Hana mặc thử');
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
    ok(!overflow, 'trang Hana không tràn ngang');
    await page.screenshot({ path: `${OUT}/mochi-${name}-shop.png`, fullPage: true });

    // 3b) Dạy lệnh: chạm thẻ → Hana đổi dáng; giả lập nhận giọng nói 「お手」 → bắt tay
    await page.locator('.shop-tabs [data-tab="cmd"]').click();
    await page.locator('.cmd[data-cmd="down"]').click();
    ok(await page.locator('.stage-mochi').evaluate(e => e._pose) === 'down', 'chạm thẻ ふせ → Hana nằm xuống');
    st = await state(page);
    ok(st.pet.cmds?.down, 'ghi nhận lệnh đã dạy');
    await page.evaluate(() => { window.SpeechRecognition = class { start() { setTimeout(() => { this.onaudiostart?.(); this.onresult?.({ results: [Object.assign([{ transcript: 'お手' }], { isFinal: true })] }); this.onend?.(); }, 200); } stop() {} abort() {} }; });
    await page.goto(URL + '#/'); await page.goto(URL + '#/hana'); await page.waitForSelector('.mic-btn');
    await page.locator('.mic-btn').click();
    await page.waitForFunction(() => document.querySelector('.stage-mochi')?._pose === 'paw', null, { timeout: 5000 }).catch(() => {});
    ok(await page.locator('.stage-mochi').evaluate(e => e._pose) === 'paw', 'nói 「お手」 → Hana bắt tay');
    ok((await page.locator('.cmd-card .qc-head').textContent()).includes('2/8'), 'đếm 2/8 lệnh đã dạy');
    await page.evaluate(() => { window.SpeechRecognition = class { start() { setTimeout(() => { this.onresult?.({ results: [Object.assign([{ transcript: 'こんにちは' }], { isFinal: true })] }); this.onend?.(); }, 200); } stop() {} abort() {} }; });
    await page.goto(URL + '#/'); await page.goto(URL + '#/hana'); await page.waitForSelector('.mic-btn');
    await page.locator('.mic-btn').click();
    await page.waitForFunction(() => document.querySelector('.stage-mochi')?._pose === 'surprise', null, { timeout: 5000 }).catch(() => {});
    ok(await page.locator('.stage-mochi').evaluate(e => e._pose) === 'surprise', 'câu không phải lệnh → Hana ngạc nhiên');

    // 4) Trong trò chơi: Hana nhỏ phản ứng đúng/sai, rồi màn kết quả có Hana
    await page.goto(URL + '#/game/listen');
    await page.locator('.setup .btn.primary').click();
    ok(await page.locator('#mochi-mini').isVisible(), 'Hana nhỏ hiện trên thanh tiêu đề khi chơi');
    await page.waitForSelector('.opt');
    await page.locator('.opt').first().click();
    await wait(150);
    const pose = await page.locator('#mochi-mini .mochi').evaluate(e => e._pose);
    ok(pose === 'happy' || pose === 'sad', `Hana nhỏ đổi dáng khi trả lời (${pose})`);
    for (let i = 0; i < 40 && !(await page.locator('.result').count()); i++) {
      await page.locator('.opt[data-ok="1"], .opt').first().click({ timeout: 3000 }).catch(() => {});
      await wait(2700);
    }
    await page.waitForSelector('.result .result-mochi img');
    ok(await page.locator('.result .mochi-bubble').isVisible(), 'màn kết quả có Hana và lời khen/động viên');
    await page.screenshot({ path: `${OUT}/mochi-${name}-result.png` });

    // 4b) Hana bắt xương: chơi hết 10 lượt
    await page.goto(URL + '#/game/catch');
    await page.locator('.setup .btn.primary').click();
    await page.waitForSelector('.catch-bone');
    const bone = page.locator('.catch-bone[data-ok="1"]');
    // chờ xương rơi vào sân (lúc đầu còn ở trên mép, bị che)
    await page.waitForFunction(() => { const b = document.querySelector('.catch-bone[data-ok="1"]'), f = document.querySelector('.catch-field'); return b && f && b.getBoundingClientRect().top > f.getBoundingClientRect().top + 10; });
    await bone.click({ force: true });
    await wait(450);
    const dp = await page.locator('.catch-dog').evaluate(e => e._pose);
    ok(dp === 'eat' || dp === 'run', `chạm đúng xương → Hana chạy tới bắt (${dp})`);
    for (let k = 0; k < 40 && !(await page.locator('.result').count()); k++) {
      await wait(1300);
      await page.locator('.catch-bone[data-ok="1"]:not([disabled])').first().click({ force: true, timeout: 3000 }).catch(() => {});
    }
    ok(await page.locator('.result').count() === 1, 'chơi hết Hana bắt xương → màn kết quả');
    ok((await page.locator('.result-score').textContent()).includes('10'), 'bắt đúng cả 10 xương');
    await page.goto(URL + '#/');
    ok(!(await page.locator('#mochi-mini').isVisible()), 'Hana nhỏ ẩn ngoài trò chơi');

    // 5) Tắt Hana trong trò chơi
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem(window.__N5KEY)); s.settings.mochiGame = false; localStorage.setItem(window.__N5KEY, JSON.stringify(s)); });
    await page.reload();
    await page.goto(URL + '#/game/listen');
    await page.waitForSelector('.setup');
    ok(!(await page.locator('#mochi-mini').isVisible()), 'tắt trong Cài đặt → không hiện Hana nhỏ');

    ok(errors.length === 0, 'không có lỗi JS' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }

  // 6) Đợt 3: phòng, dịp lễ, album, sinh nhật (giả lập ngày bằng page.clock)
  {
    console.log('— đợt 3 (phòng, mùa, album)');
    const ctx = await browser.newContext({ ...devices['iPhone SE'] });
    await loginContext(ctx, URL, { sync: false });
    await ctx.addInitScript(MOCK_TTS);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    const setDay = async d => { await page.clock.setFixedTime(d); await page.reload(); };
    await page.clock.setFixedTime(new Date(2026, 11, 20, 10));
    await page.goto(URL);
    await page.goto(URL + '#/'); await page.waitForSelector('#app .hero'); await wait(300); // vào trang chủ trước, rồi mới ghi đè dữ liệu (app đang chạy lưu bản trong bộ nhớ khi chuyển trang)
    await page.evaluate(() => localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: 'Hân', lessons: [1] }, xp: { total: 600, days: {} } })));
    await page.reload();
    await page.waitForSelector('.welcome');
    ok(await page.inputValue('.welcome input') === 'Hân', 'chưa chọn cách gọi → màn chào hỏi tên (điền sẵn) + giới tính');
    await page.locator('.welcome .seg-btn[data-call="cau"]').click();
    await page.locator('.welcome button[type=submit]').click();
    await page.waitForSelector('.mochi-home .home-bub');
    ok((await state(page)).settings.call === 'cau', 'chọn Nam → lưu cách gọi "cậu chủ"');
    await page.locator('.mochi-home .home-bub').click();
    const bubs = []; for (let k = 0; k < 8; k++) { bubs.push(await page.locator('.mochi-home .home-bub').textContent()); await page.locator('.mochi-home .home-bub').click(); }
    ok(bubs.some(t => t.includes('cậu chủ') || t.includes('Cậu chủ')) && !bubs.some(t => t.includes('chủ nhân')), 'Hana gọi "cậu chủ" trong lời nhắc');
    await page.reload();
    await page.waitForSelector('.mochi-home .mochi img');
    ok((await page.locator('.mochi-home .home-bub').textContent()).includes('クリスマス'), '20/12: bong bóng chúc Giáng sinh');
    ok(await page.locator('.mochi-home .mochi-acc[data-item="hd-santa"]').count() === 1, '20/12: Hana tự đội nón Noel');
    await page.goto(URL + '#/hana');
    await page.waitForSelector('.event-card');
    ok((await page.locator('.event-card').textContent()).includes('Giáng sinh'), 'trang Hana có thẻ sự kiện Giáng sinh');
    const santa = page.locator('.shop-item[data-id="hd-santa"]');
    ok(await santa.locator('.season-tag').count() === 1, 'nón Noel có nhãn "theo mùa"');
    await santa.locator('.buy-btn').click();
    ok((await state(page)).pet.owned['hd-santa'], 'mua được nón Noel trong dịp');
    if ((await state(page)).pet.equip.head === 'hd-santa') await santa.locator('button').click(); // cởi ra để thử nón tự đội theo dịp
    ok(!(await state(page)).pet.equip.head, 'cởi nón Noel');
    ok(await page.locator('.shop-item[data-id="hd-pumpkin"]').count() === 0, 'đồ Halloween không bán dịp Giáng sinh');

    // Phòng: mua nền tatami → nền đổi
    await page.locator('.seg-btn[data-tab="room"]').click();
    await page.locator('.shop-item[data-id="bg-tatami"] .buy-btn').click();
    ok(await page.locator('.room-stage .room-bg[data-item="bg-tatami"]').count() === 1, 'mua nền tatami → phòng đổi nền');
    await page.locator('.shop-item[data-id="rm-lantern"] .buy-btn').click();
    ok(await page.locator('.room-stage .room-it[data-item="rm-lantern"]').count() === 1, 'mua đèn lồng → treo trong phòng');
    await page.goto(URL + '#/');
    ok(await page.locator('.room-mini .room-bg[data-item="bg-tatami"]').count() === 1, 'Trang chủ cũng hiện phòng tatami');

    // Ngày thường: không có sự kiện, đồ mùa đã mua vẫn giữ
    await setDay(new Date(2027, 5, 10, 10));
    await page.goto(URL + '#/hana'); await page.locator('.shop-tabs [data-tab="wear"]').click(); await page.waitForSelector('.shop-item');
    ok(await page.locator('.event-card').count() === 0, '10/6: không có thẻ sự kiện');
    ok(await page.locator('.shop-item[data-id="hd-santa"]').count() === 1, 'nón Noel đã mua vẫn còn trong tủ');
    ok(await page.locator('.shop-item[data-id="nk-xmas"]').count() === 0, 'đồ Noel chưa mua bị ẩn ngoài dịp');
    ok(await page.locator('.stage-mochi .mochi-acc[data-item="hd-santa"]').count() === 0, 'ngoài dịp Hana không tự đội nón');

    // 7/7 七夕
    await setDay(new Date(2027, 6, 7, 10));
    await page.goto(URL + '#/hana'); await page.waitForSelector('.event-card');
    ok((await page.locator('.event-card').textContent()).includes('七夕'), '7/7: thẻ sự kiện 七夕');
    await page.locator('.seg-btn[data-tab="room"]').click();
    ok(await page.locator('.shop-item[data-id="rm-tanzaku"]').count() === 1, '7/7: bán giấy ước tanzaku');

    // Album
    await page.goto(URL + '#/hana/album'); await page.waitForSelector('.album-grid');
    const got = await page.locator('.sticker:not(.locked)').count();
    ok(got >= 2, `album có ${got} ảnh đã mở (ngày đầu, món đồ đầu)`);
    ok(await page.locator('.sticker.locked').count() > 0, 'album có ảnh chưa mở (dấu ?)');
    await page.evaluate(() => { window.__said = []; });
    await page.locator('.sticker:not(.locked)').first().click();
    await wait(200);
    ok((await page.evaluate(() => window.__said)).length > 0, 'chạm ảnh album → đọc câu tiếng Nhật');

    // Sinh nhật
    await page.goto(URL + '#/settings/hana'); await page.waitForSelector('.bday-d');
    await page.selectOption('.bday-d', '15'); await page.selectOption('.bday-m', '6');
    ok((await state(page)).settings.birthday === '6-15', 'lưu sinh nhật 15/6 trong máy');
    await setDay(new Date(2027, 5, 15, 10));
    await page.goto(URL + '#/'); await page.waitForSelector('.mochi-home .home-bub');
    ok((await page.locator('.mochi-home .home-bub').textContent()).includes('sinh nhật'), 'ngày sinh nhật: Hana chúc mừng');
    ok((await state(page)).pet.owned['hd-party'], 'ngày sinh nhật: được tặng nón sinh nhật');
    ok(await page.locator('.mochi-home .mochi-acc[data-item="hd-party"]').count() === 1, 'Hana đội nón sinh nhật');

    // Tắt sự kiện
    await page.evaluate(() => { const s = JSON.parse(localStorage.getItem(window.__N5KEY)); s.settings.mochiEvents = false; localStorage.setItem(window.__N5KEY, JSON.stringify(s)); });
    await page.reload(); await page.goto(URL + '#/hana'); await page.waitForSelector('.shop-item');
    ok(await page.locator('.event-card').count() === 0, 'tắt "Hana theo mùa" → không có sự kiện');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'iPhone SE không tràn ngang');
    await page.screenshot({ path: OUT + '/mochi-p3.png' });
    ok(errors.length === 0, 'không có lỗi JS' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await ctx.close();
  }
  await browser.close();
  if (fails) { console.error(`${fails} lỗi`); process.exit(1); }
  console.log('✓ Hana E2E qua hết');
})();
