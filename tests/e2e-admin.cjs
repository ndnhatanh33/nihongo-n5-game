// E2E giao diện dashboard quản trị: node tests/e2e-admin.cjs <url> <thư mục ảnh>. Cần HANA_TEST_ANON + HANA_TEST_SERVICE (Supabase local).
// Tạo lớp thử riêng với dữ liệu mẫu, xoá khi xong. (Luồng thêm / sửa / khoá / xoá: e2e-auth.cjs.)
const { chromium, devices } = require('playwright');
const { loginContext, createUser, SB } = require('./login-helper.cjs');
const URL = process.argv[2] || 'http://localhost:8090/', OUT = process.argv[3] || '.';
if (!/localhost|127\.0\.0\.1/.test(SB)) { console.error('Chỉ chạy với Supabase local'); process.exit(1); }
let fails = 0; const errors = [];
const ok = (c, m) => { if (c) console.log('✓', m); else { fails++; console.error('✗', m); } };
const DAY = 86400000, key = n => { const d = new Date(Date.now() - n * DAY); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

// Lỗi bố cục: tràn ngang, chữ lạ, hai ô / nút cạnh nhau cách dưới 8px (hoặc đè lên nhau).
const layout = p => p.evaluate(() => {
  const out = [], root = document.querySelector('dialog[open]') || document.querySelector('.adm');
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`tràn ngang ${document.documentElement.scrollWidth}>${innerWidth}`);
  for (const t of root.querySelectorAll('.table-wrap')) if (t.scrollWidth > t.clientWidth + 1) out.push(`bảng bị cắt ${t.scrollWidth}>${t.clientWidth}`);
  if (/undefined|NaN|\[object|\bnull\b/.test(root.innerText)) out.push('chữ lạ');
  const box = [...root.querySelectorAll('.btn, .input, .adm-chip, .adm-panel, .adm-kpi, .adm-lesson')].filter(e => e.offsetParent && e.getClientRects().length);
  for (let i = 0; i < box.length; i++) for (let j = i + 1; j < box.length; j++) {
    if (box[i].contains(box[j]) || box[j].contains(box[i])) continue;
    const a = box[i].getBoundingClientRect(), b = box[j].getBoundingClientRect();
    const dx = Math.max(a.left, b.left) - Math.min(a.right, b.right), dy = Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);
    if (Math.max(dx, dy) < 7.5) out.push(`sát nhau ${Math.round(Math.max(dx, dy))}px: ${box[i].className} / ${box[j].className}`);
  }
  return [...new Set(out)].slice(0, 6);
});

(async () => {
  const { createClient } = await import('@supabase/supabase-js');
  const svc = createClient(SB, process.env.HANA_TEST_SERVICE, { auth: { persistSession: false } });
  const must = async r => { const { data, error } = await r; if (error) throw error; return data; };
  const tag = Date.now().toString(36).slice(-5).toUpperCase(), FULL = 'N5-D' + tag, EMPTY = 'N5-R' + tag;
  const ids = []; const browser = await chromium.launch();
  try {
    await must(svc.from('classes').insert([{ code: FULL, name: 'Lớp mẫu tối T3–T5', course: 'n5' }, { code: EMPTY, name: 'Lớp trống', course: 'n5' }]));
    const adm = await createUser(URL, { display: 'Cô Hân' });
    await must(svc.from('profiles').update({ role: 'admin' }).eq('username', adm.username));
    const names = ['Nguyễn Thị Lan', 'Trần Minh', 'Lê Hoàng Phương Uyên Thảo', 'Phạm Mai', 'Đỗ An', 'Vũ Hà', 'Bùi Khoa', 'Ngô Yến'];
    const steps = ['vocab', 'grammar', 'sent', 'quiz', 'dialog'];
    const users = await Promise.all(names.map(async (nm, i) => {
      const u = await createUser(URL, { display: nm }), id = (await must(svc.from('profiles').select('id').eq('username', u.username).single())).id;
      ids.push(id);
      const last = [0, 1, 3, 9, 20, null, 2, 30][i], days = {}, progress = {}, srs = {};
      if (last != null) for (let k = last; k < 30; k += 1 + i % 3) days[key(k)] = 20 + (k * 37 + i * 13) % 90;
      for (let l = 1; l <= 14 - i * 2; l++) progress[l] = { steps: Object.fromEntries(steps.map(s => [s, 1])), stars: 1 + l % 3 };
      if (last != null) progress[15] = { steps: { vocab: 1, grammar: 1 }, stars: 0 };
      for (let k = 1; k <= 20; k++) srs['L01-' + String(k).padStart(2, '0')] = { box: 1 + k % 5, due: Date.now() + (k - 8) * DAY };
      const xp = Object.values(days).reduce((a, b) => a + b, 0);
      const data = last == null ? {} : { version: 1, settings: { name: nm, call: 'co', lessons: [1, 2] }, xp: { total: xp, days }, progress, srs, badges: { step1: 1 }, goalDays: {}, pet: { happy: 80, fedTotal: 4 },
        stats: { 'L01-01': { c: 3, w: 5 }, 'L01-02': { c: 1, w: 3 } }, sessions: Array.from({ length: 12 }, (_, k) => ({ t: Date.now() - (last + k) * DAY, game: ['memory', 'drill', 'lesson', 'listen'][k % 4], lessons: [1 + k % 5], score: 6 + k % 4, total: 10, wrong: k % 4 === 3 ? ['L01-01', 'L01-02'] : [], v: 2, ...(k % 4 === 3 ? { miss: { 'L01-01': { y: 'bác sĩ', a: 'tôi' } } } : {}) })) };
      await must(svc.from('progress').upsert({ user_id: id, data, xp_total: xp, lessons_done: Math.max(0, 14 - i * 2), streak: last === 0 ? 6 : 0, last_active: last == null ? null : new Date(Date.now() - last * DAY).toISOString() }));
      await must(svc.from('profiles').update({ class_code: FULL, ...(i === 7 ? { locked: true } : {}) }).eq('id', id));
      return id;
    }));

    // Từ tiếng Nhật ngắn (tối đa 12 chữ, liền nhau) bị xuống dòng giữa chừng
    const cut = p => p.evaluate(() => {
      const out = [], w = document.createTreeWalker(document.querySelector('#app'), NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const n = w.currentNode; if (!n.parentElement.checkVisibility()) continue;
        for (const m of n.data.matchAll(/[^\s・、。（）]+/g)) {
          if (m[0].length > 12 || !/[\u3040-\u30ff\u4e00-\u9fff]/.test(m[0])) continue;
          const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length);
          const r = [...g.getClientRects()].filter(r => r.width > 1);
          if (r.some(x => x.top - r[0].top > r[0].height / 2)) out.push(m[0]);
        }
      }
      return out;
    });
    const run = async (name, opts) => {
      const c = await browser.newContext(opts); await loginContext(c, URL, { account: adm, sync: false });
      const p = await c.newPage(); p.on('pageerror', e => errors.push(`${name}: ${e.message}`));
      const bad = []; const look = async what => {
        for (const x of await layout(p)) bad.push(`${what}: ${x}`);
        for (const x of await cut(p)) bad.push(`${what}: ngắt giữa từ ${x}`);
        if (name === 'pc') { // thanh bên thu gọn: ô rộng khác đi
          await p.evaluate(() => document.body.classList.add('side-mini'));
          for (const x of [...await layout(p), ...(await cut(p)).map(x => `ngắt giữa từ ${x}`)]) bad.push(`${what} (thu gọn thanh bên): ${x}`);
          await p.evaluate(() => document.body.classList.remove('side-mini'));
        }
        await p.screenshot({ path: `${OUT}/adm-${name}-${what}.png`, fullPage: what !== 'them' }); };
      await p.goto(`${URL}#/admin/c/${FULL}`); await p.waitForSelector('.adm-row');
      await look('lop');
      if (name === 'pc') {
        const rows = () => p.$$eval('.adm-row a', x => x.map(a => a.textContent));
        ok((await rows()).length === 8 && (await p.textContent('.adm-kpis')).includes('4'), 'Bảng đủ 8 học viên; có số liệu lớp');
        await p.click('.adm-chip[data-g="idle"]'); ok((await rows()).length === 3, 'Lọc "Lâu chưa học": 3 người (gồm người chưa học)');
        await p.click('.adm-chip[data-g="locked"]'); ok((await rows()).join() === 'Ngô Yến', 'Lọc "Đã khoá": 1 người');
        await p.click('.adm-chip[data-g="all"]'); await p.fill('.adm-toolbar input', 'mai'); ok((await rows()).join() === 'Phạm Mai', 'Tìm theo tên');
        await p.fill('.adm-toolbar input', ''); await p.click('th[data-k="xp"] .th-sort');
        const xp = await p.$$eval('.adm-row td[data-l="XP"]', x => x.map(t => +t.textContent));
        ok(xp.every((v, i) => !i || xp[i - 1] >= v) && await p.getAttribute('th[data-k="xp"]', 'aria-sort') === 'descending', 'Sắp xếp theo XP giảm dần');
        await p.hover('.adm-activity .day-col:nth-child(5)');
        ok(await p.evaluate(() => getComputedStyle(document.querySelector('.adm-activity .day-col:nth-child(5)'), '::after').content.includes('học viên')), 'Biểu đồ có tooltip');
        await p.click('.adm-head .adm-menu summary'); const dl = p.waitForEvent('download'); await p.click('.adm-export');
        ok(/hana-N5-D/.test((await dl).suggestedFilename()), 'Menu ⋯ → Xuất JSON');
        await p.click('.adm-add-open'); await p.fill('.adm-add input[aria-label="Tên đăng nhập"]', 'A!'); await p.click('.adm-add button[type=submit]');
        ok(/3–20 ký tự/.test(await p.textContent('.adm-dlg-err')), 'Hộp thoại báo lỗi ngay trong hộp'); await p.keyboard.press('Escape');
        await p.click('.adm-row td[data-l="XP"]'); await p.waitForSelector('.adm-profile'); ok(true, 'Bấm vào hàng → mở chi tiết'); await p.goBack(); await p.waitForSelector('.adm-row');
        await p.click('.adm-class.on .adm-menu summary'); await p.click('.adm-class.on .adm-menu-list button:nth-child(2)'); await p.fill('.adm-rename input', 'Lớp đổi tên'); await p.click('.adm-rename button[type=submit]');
        await p.waitForSelector('.adm-class.on:has-text("Lớp đổi tên")'); ok(true, 'Đổi tên lớp');
        await p.selectOption('.adm-class-pick', 'ALL'); await p.waitForFunction(() => /Tất cả/.test(document.querySelector('.adm-students h3')?.textContent)); ok(true, 'Đổi sang "Tất cả học viên"');
      }
      await p.click('.adm-add-open'); await p.waitForSelector('.adm-add[open]'); await look('them'); await p.keyboard.press('Escape');
      await p.goto(`${URL}#/admin/c/${EMPTY}`); await p.waitForFunction(() => /chưa có học viên/i.test(document.querySelector('.adm-students')?.textContent)); await look('lop-trong');
      await p.goto(`${URL}#/admin/u/${users[0]}`); await p.waitForSelector('.adm-profile');
      for (const t of ['overview', 'lessons', 'history', 'account']) {
        await p.click(`[data-tab="${t}"]`); await look(t);
        if (name === 'pc' && t === 'history') { ok(!/memory|listen/.test(await p.textContent('[role=tabpanel]')), 'Lịch sử hiện tên trò chơi tiếng Việt'); await p.locator('summary.h-row').first().click(); await p.waitForSelector('.h-miss li'); ok(/Đã trả lời: bác sĩ → đáp án: tôi/.test(await p.textContent('.h-miss')) && await p.locator('.h-miss li').count() === 2, 'Lịch sử: mở lượt ra thấy từng từ sai'); await look('lich-su-mo'); }
      }
      await p.goto(`${URL}#/admin/u/${users[5]}`); await p.waitForFunction(() => /Vũ Hà/.test(document.querySelector('.adm-profile')?.textContent)); await look('chua-hoc');
      ok(!bad.length, `${name}: không tràn, các ô và nút cách nhau ≥ 8px${bad.length ? '\n   ' + bad.join('\n   ') : ''}`);
      await c.close();
    };
    await Promise.all([run('se', { ...devices['iPhone SE'] }), run('ipad', { ...devices['iPad Mini'], colorScheme: 'dark' }), run('pc', { viewport: { width: 1440, height: 900 } })]
      .map(x => x.catch(e => { fails++; console.error('✗ Lỗi:', e.message.slice(0, 500)); })));
    ids.push((await must(svc.from('profiles').select('id').eq('username', adm.username).single())).id);
  } catch (e) { fails++; console.error('✗ Lỗi:', e.stack || e.message); }
  // Dọn dữ liệu do chính bài test này tạo
  for (const id of ids) await svc.auth.admin.deleteUser(id);
  await svc.from('classes').delete().in('code', [FULL, EMPTY]);
  await browser.close();
  errors.forEach(e => console.error('✗', e)); fails += errors.length;
  console.log(fails ? `THẤT BẠI: ${fails}` : 'TẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
})();
