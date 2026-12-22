// Dò lỗi toàn app: node tests/e2e-audit.cjs <url> [thư mục ảnh]. Mọi trang, 25 bài × 5 bước, 9 game; 3 cỡ máy, sáng/tối.
// Báo: lỗi JS/console, request lỗi, tràn ngang, chữ undefined/NaN, ảnh hỏng, nút không nhãn, chữ bị cắt.
const { chromium, devices } = require('playwright');
const { loginContext } = require('./login-helper.cjs');

const URL = process.argv[2] || 'http://localhost:8080/';
const OUT = process.argv[3] || '';
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch(); const issues = new Set();
  const devs = [['se', devices['iPhone SE'], 'dark'], ['p7', devices['Pixel 7'], 'light'], ['ipad', devices['iPad Mini'], 'light']];
  const routes = ['home', 'learn', 'kana', 'stats', 'stats/badges', 'stats/history', 'hana', 'settings', 'settings/account', 'settings/study', 'settings/sound', 'settings/hana', 'settings/app', 'settings/data', 'credits'];
  for (let i = 1; i <= 25; i++) for (const s of ['vocab', 'vocab#drill', 'grammar', 'sent', 'quiz', 'dialog']) routes.push(`lesson/${i}/${s}`);
  for (const g of ['kana', 'memory', 'flashcard', 'listen', 'particle', 'sentence', 'conjugate', 'kaiwa', 'roleplay', 'catch']) routes.push('game/' + g, 'game/' + g + '#start');
  // Mỗi việc = 1 cỡ máy × 1 nhóm trang; WORKERS việc chạy song song (đi tuần tự mất hơn 10 phút).
  const WORKERS = 6, CHUNK = 22, jobs = [];
  for (const d of devs) for (let i = 0; i < routes.length; i += CHUNK) jobs.push([...d, routes.slice(i, i + CHUNK)]);
  let visited = 0;
  const run = async ([dn, dev, theme, part]) => {
    const c = await b.newContext({ ...dev }); const p = await c.newPage();
    await loginContext(c, URL, { sync: false }); let cur = '';
    p.on('pageerror', e => issues.add(`${dn} ${cur} PAGEERROR ${e.message}`));
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') issues.add(`${dn} ${cur} console.${m.type()}: ${m.text().slice(0, 200)}`); });
    p.on('requestfailed', r => issues.add(`${dn} ${cur} REQFAIL ${r.url()} ${r.failure()?.errorText}`));
    p.on('response', r => { if (r.status() >= 400) issues.add(`${dn} ${cur} HTTP ${r.status()} ${r.url()}`); });
    await p.goto(URL);
    await p.evaluate(t => localStorage.setItem(window.__N5KEY, JSON.stringify({ version: 1, settings: { name: 'Hân', call: 'co', theme: t, lessons: Array.from({ length: 25 }, (_, i) => i + 1) } })), theme); await p.reload(); await p.waitForSelector('.hero h2'); // chờ app khởi động xong (6 cửa sổ cùng mở thì chậm)
    for (const r of part) {
      visited++; cur = r; const start = r.endsWith('#start'), drill = r.endsWith('#drill'); const rr = r.replace(/#.*/, '');
      await p.goto(URL + '#/' + rr); await wait(350);
      if (start) { await p.locator('.setup .btn.primary').click({ timeout: 2000 }).catch(() => issues.add(`${dn} ${r} không có nút bắt đầu`)); await wait(900); }
      // bấm "Danh sách" ở bước từ vựng để render đủ ảnh
      if (rr.endsWith('/vocab')) await p.locator(`.seg-btn[data-v="${drill ? 'drill' : 'list'}"]`).click({ timeout: 6000 }).catch(e => issues.add(`${dn} ${r} không bấm được tab: ${e.message.slice(0, 300)}`));
      if (drill) { await p.locator('.drill-mix').click({ timeout: 2000 }).catch(() => issues.add(`${dn} ${r} không bắt đầu luyện được`)); await wait(300); }
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
      await wait(300);
      const res = await p.evaluate(() => {
        const out = []; const W = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > W + 1) {
          const wide = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed'; }).slice(0, 3).map(e => e.tagName + '.' + e.className + ' "' + (e.textContent || '').slice(0, 30) + '"');
          out.push('TRÀN NGANG ' + document.documentElement.scrollWidth + '>' + W + ' ' + wide.join(' | '));
        }
        const txt = document.body.innerText;
        for (const bad of ['undefined', 'NaN', '[object', 'null']) if (new RegExp('\\b' + bad.replace('[', '\\[') + '\\b').test(txt)) out.push('CHỮ LẠ ' + bad + ': ' + txt.slice(Math.max(0, txt.search(new RegExp(bad.replace('[', '\\['))) - 40), txt.search(new RegExp(bad.replace('[', '\\['))) + 40).replace(/\n/g, ' '));
        for (const im of document.images) if (im.complete && im.naturalWidth === 0 && im.getAttribute('src')) out.push('ẢNH HỎNG ' + im.getAttribute('src'));
        for (const bt of document.querySelectorAll('button, a.btn')) if (!bt.textContent.trim() && !bt.getAttribute('aria-label') && !bt.title && bt.offsetParent) out.push('NÚT KHÔNG NHÃN ' + bt.className);
        // chữ bị cắt: phần tử có overflow hidden và scrollWidth > clientWidth
        for (const e of document.querySelectorAll('button, .btn, h1, h2, h3, .pill, .step-label')) { if (e.offsetParent && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible') out.push('CHỮ BỊ CẮT ' + e.className + ' "' + e.textContent.slice(0, 30) + '"'); }
        return out;
      });
      res.forEach(x => issues.add(`${dn} ${r} ${x}`));
      if (OUT && (/^(home|learn|kana|stats|settings|credits|lesson\/(1|13|25)\/)/.test(rr) || start)) await p.screenshot({ path: OUT + '/' + `${dn}-${r.replace(/[\/#]/g, '_')}.png` });
    }
    await c.close();
  };
  await Promise.all(Array.from({ length: WORKERS }, async () => { while (jobs.length) await run(jobs.shift()); }));
  await b.close();
  if (visited !== routes.length * devs.length) issues.add(`Chỉ mở ${visited}/${routes.length * devs.length} lượt trang`);
  if (issues.size) { console.log([...issues].join('\n')); process.exit(1); } console.log(`✓ Dò lỗi: ${visited} lượt trang, không thấy lỗi`);
})();
