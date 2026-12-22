// Unit test quy tắc gộp tiến độ giữa 2 máy (js/merge.js): node tests/merge.test.mjs
import assert from 'node:assert/strict';
import { merge, toServer, summary, sameData, SESSIONS_MAX } from '../js/merge.js';

let n = 0;
const t = (name, f) => { f(); n++; console.log('✓', name); };

const A = {
  version: 1,
  settings: { name: 'Lan', lessons: [1, 2], dailyGoal: 20, theme: 'dark', birthday: '2000-01-02', call: 'co', ttsRate: 1 },
  srs: { 'L01-01': { box: 2, due: 100 }, 'L01-02': { box: 3, due: 500 } },
  stats: { 'L01-01': { c: 3, w: 1 } },
  sessions: [{ t: 10, game: 'listen', score: 5 }, { t: 20, game: 'kana', score: 8 }],
  best: { listen: 5 },
  streak: { count: 3, last: '2026-12-20' },
  progress: { 1: { steps: { vocab: 1000 }, stars: 1 } },
  xp: { total: 50, days: { '2026-12-20': 50 } },
  goalDays: { '2026-12-20': true },
  badges: { first: 1 },
  bookDialogs: { secret: 'không được gửi' },
  pet: { spent: 10, owned: { 'gl-sun': 1 }, happy: 60, t: 5, fedTotal: 1 },
  meta: { settingsT: 100 },
};
const B = {
  version: 1,
  settings: { name: 'Lan', lessons: [3], dailyGoal: 30 },
  srs: { 'L01-01': { box: 4, due: 900 } },
  stats: { 'L01-01': { c: 1, w: 4 }, 'L02-01': { c: 2, w: 0 } },
  sessions: [{ t: 20, game: 'kana', score: 8 }, { t: 30, game: 'memory', score: 6 }],
  best: { listen: 7, kana: 9 },
  streak: { count: 4, last: '2026-12-21' },
  progress: { 1: { steps: { grammar: 2000 }, stars: 2 }, 2: { steps: { vocab: 3000 }, stars: 0 } },
  xp: { total: 40, days: { '2026-12-21': 40 } },
  goalDays: { '2026-12-21': true },
  badges: { streak3: 2 },
  pet: { spent: 30, owned: { hat: 1 }, happy: 80, t: 9, fedTotal: 3 },
  meta: { settingsT: 200 },
};

t('Học 2 máy khác ngày: XP cộng đủ, không mất ngày nào', () => {
  const m = merge(A, B);
  assert.deepEqual(m.xp.days, { '2026-12-20': 50, '2026-12-21': 40 });
  assert.equal(m.xp.total, 90);
});
t('Cùng ngày: lấy max (không cộng trùng)', () => {
  const m = merge({ xp: { total: 30, days: { d: 30 } } }, { xp: { total: 20, days: { d: 20 } } });
  assert.equal(m.xp.total, 30);
});
t('SRS lấy bản đến hạn muộn hơn; stats lấy max', () => {
  const m = merge(A, B);
  assert.deepEqual(m.srs['L01-01'], { box: 4, due: 900 });
  assert.deepEqual(m.srs['L01-02'], { box: 3, due: 500 });
  assert.deepEqual(m.stats['L01-01'], { c: 3, w: 4 });
  assert.ok(m.stats['L02-01']);
});
t('Lịch sử chơi: hợp, không trùng, mới nhất trước, tối đa ' + SESSIONS_MAX, () => {
  const m = merge(A, B);
  assert.deepEqual(m.sessions.map(s => s.t), [30, 20, 10]);
  const many = Array.from({ length: 400 }, (_, i) => ({ t: i, game: 'x' }));
  assert.equal(merge({ sessions: many }, { sessions: [] }).sessions.length, SESSIONS_MAX);
});
t('Tiến độ bài: hợp các bước, sao lấy max; huy hiệu/mục tiêu hợp', () => {
  const m = merge(A, B);
  assert.deepEqual(m.progress[1].steps, { vocab: 1000, grammar: 2000 });
  assert.equal(m.progress[1].stars, 2);
  assert.ok(m.progress[2]);
  assert.deepEqual(Object.keys(m.badges).sort(), ['first', 'streak3']);
  assert.equal(Object.keys(m.goalDays).length, 2);
  assert.deepEqual(m.best, { listen: 7, kana: 9 });
});
t('Chuỗi ngày: lấy bản có ngày mới hơn', () => {
  assert.deepEqual(merge(A, B).streak, { count: 4, last: '2026-12-21' });
  assert.equal(merge({ streak: { count: 9, last: '2026-12-9' } }, { streak: { count: 2, last: '2026-12-10' } }).streak.count, 2);
});
t('Hana: đồ đã mua hợp lại, XP đã tiêu lấy max', () => {
  const m = merge(A, B);
  assert.deepEqual(Object.keys(m.pet.owned).sort(), ['gl-sun', 'hat']);
  assert.equal(m.pet.spent, 30);
  assert.equal(m.pet.happy, 80); // bản mới hơn (t=9)
  assert.equal(m.pet.fedTotal, 3);
});
t('Cài đặt đồng bộ: lấy bên đổi gần nhất; cài đặt riêng máy giữ nguyên', () => {
  const m = merge(A, B);
  assert.deepEqual(m.settings.lessons, [3]);
  assert.equal(m.settings.dailyGoal, 30);
  assert.equal(m.settings.theme, 'dark');
  assert.equal(m.settings.birthday, '2000-01-02');
  const m2 = merge({ ...A, meta: { settingsT: 300 } }, B);
  assert.deepEqual(m2.settings.lessons, [1, 2]);
});
t('Máy mới (chưa có gì) nhận toàn bộ từ server', () => {
  const m = merge({ settings: { theme: 'auto' } }, B);
  assert.equal(m.xp.total, 40);
  assert.deepEqual(m.settings.lessons, [3]);
});
t('Không gửi lên server: sinh nhật, giao diện, hội thoại sách; CÓ gửi tên + cách gọi', () => {
  const s = toServer(A);
  assert.equal(s.bookDialogs, undefined);
  for (const k of ['birthday', 'theme', 'ttsRate']) assert.equal(s.settings[k], undefined, k);
  assert.equal(s.settings.call, 'co');
  assert.equal(s.settings.name, 'Lan');
  assert.deepEqual(s.settings.lessons, [1, 2]);
  assert.equal(A.settings.birthday, '2000-01-02'); // không sửa bản gốc
});
t('Đăng nhập lại / máy mới nhận cách gọi từ server (không hỏi lại giới tính)', () => {
  const m = merge({ settings: { theme: 'auto' } }, toServer({ ...A, settings: { ...A.settings, call: 'cau' } }));
  assert.equal(m.settings.call, 'cau');
  assert.equal(m.settings.name, 'Lan');
});
t('Tóm tắt cho trang quản trị', () => {
  const m = merge(A, B);
  m.progress[3] = { steps: { vocab: 1, grammar: 1, sent: 1, quiz: 1, dialog: 1 } };
  const s = summary(m);
  assert.equal(s.xp_total, 90);
  assert.equal(s.lessons_done, 1);
  assert.equal(s.streak, 4);
  assert.ok(s.last_active);
});
t('sameData: bỏ qua meta và thứ tự key (Postgres jsonb sắp lại key)', () => {
  assert.ok(sameData({ a: 1, b: { x: 1, y: 2 }, meta: { t: 1 } }, { b: { y: 2, x: 1 }, a: 1 }));
  assert.ok(!sameData({ a: 1 }, { a: 2 }));
  assert.ok(!sameData({ a: [1, 2] }, { a: [2, 1] }));
});
t('Gộp 2 lần liên tiếp cho cùng kết quả (ổn định, không đồng bộ lặp)', () => {
  const m = merge(A, B);
  assert.ok(sameData(merge(m, toServer(m)), m));
});
t('Xoá tiến độ: bản cũ trên server / máy khác không gộp ngược lại; cài đặt và tên vẫn giữ', () => {
  const wiped = { settings: { ...A.settings }, progress: {}, xp: { total: 0, days: {} }, sessions: [], srs: {}, meta: { ...A.meta, resetT: 5000 } };
  const m = merge(wiped, B); // máy vừa xoá gặp server còn dữ liệu
  assert.equal(m.xp.total, 0); assert.deepEqual(m.progress, {}); assert.equal(m.meta.resetT, 5000);
  const other = merge(B, toServer(m)); // máy khác còn dữ liệu gặp server đã xoá
  assert.equal(other.xp.total, 0); assert.deepEqual(other.progress, {}); assert.equal(other.settings.name, m.settings.name);
  const learn = { ...other, xp: { total: 7, days: { '2026-12-25': 7 } } }; // học tiếp sau khi xoá thì gộp bình thường
  assert.equal(merge(learn, toServer(m)).xp.total, 7);
});
console.log(`✓ merge: ${n} kiểm tra đều qua`);
