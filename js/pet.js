// Mochi — phần tính toán thuần (không đụng DOM): ví XP, độ vui, cho ăn, cửa hàng phụ kiện.
// Tiêu XP ở cửa hàng KHÔNG làm giảm XP tổng / huy hiệu: chỉ ghi số đã tiêu (pet.spent).

export const BONE_PRICE = 10;
export const FEED_PER_DAY = 5;
export const HAPPY_START = 70;
const DECAY_PER_HOUR = 1.5;   // không học/không chơi: mỗi giờ bớt 1,5 điểm vui (~36/ngày)

// cat: hp (màu tai nghe) · glasses · neck · head · body. Mỗi nhóm mặc 1 món.
export const CATS = [
  { id: 'hp', name: 'Màu tai nghe' },
  { id: 'glasses', name: 'Kính' },
  { id: 'neck', name: 'Khăn & nơ' },
  { id: 'head', name: 'Trên đầu' },
  { id: 'body', name: 'Áo' },
];
export const SHOP = [
  { id: 'hp-pink', cat: 'hp', name: 'Tai nghe hồng', price: 60, hue: 330 },
  { id: 'hp-red', cat: 'hp', name: 'Tai nghe đỏ', price: 60, hue: 356 },
  { id: 'hp-green', cat: 'hp', name: 'Tai nghe xanh lá', price: 60, hue: 140 },
  { id: 'hp-yellow', cat: 'hp', name: 'Tai nghe vàng', price: 60, hue: 46 },
  { id: 'hp-purple', cat: 'hp', name: 'Tai nghe tím', price: 80, hue: 275 },
  { id: 'hp-black', cat: 'hp', name: 'Tai nghe đen', price: 100, hue: 'black' },
  { id: 'gl-round', cat: 'glasses', name: 'Kính tròn mọt sách', price: 50 },
  { id: 'gl-sun', cat: 'glasses', name: 'Kính râm', price: 80 },
  { id: 'gl-heart', cat: 'glasses', name: 'Kính trái tim', price: 80 },
  { id: 'nk-red', cat: 'neck', name: 'Khăn quàng đỏ', price: 50 },
  { id: 'nk-stripe', cat: 'neck', name: 'Khăn len sọc', price: 70 },
  { id: 'nk-bow', cat: 'neck', name: 'Nơ hồng', price: 50 },
  { id: 'nk-bell', cat: 'neck', name: 'Vòng cổ chuông', price: 60 },
  { id: 'hd-hachimaki', cat: 'head', name: 'Băng đô 必勝 (quyết thắng)', price: 80 },
  { id: 'hd-sakura', cat: 'head', name: 'Hoa anh đào cài tai', price: 60 },
  { id: 'hd-crown', cat: 'head', name: 'Vương miện', price: 200 },
  { id: 'bd-jp', cat: 'body', name: 'Áo yếm cờ Nhật', price: 70 },
  { id: 'bd-a', cat: 'body', name: 'Áo yếm chữ あ', price: 70 },
  { id: 'bd-cape', cat: 'body', name: 'Áo choàng siêu nhân', price: 150 },
  // Đồ hiếm: không bán, mở khi hoàn thành đủ nhiệm vụ trong N ngày (không cần liên tiếp).
  { id: 'nk-gold', cat: 'neck', name: 'Khăn vàng 金', price: 0, quest: 7 },
  { id: 'hp-rainbow', cat: 'hp', name: 'Tai nghe cầu vồng', price: 0, hue: 'rainbow', quest: 14 },
  { id: 'hd-ninja', cat: 'head', name: 'Băng đô ninja 忍', price: 0, quest: 21 },
];
export const ITEM = Object.fromEntries(SHOP.map(i => [i.id, i]));

export const LEVEL_TITLES = ['Cún con', 'Cún tập nghe', 'Cún học trò', 'Cún chăm chỉ', 'Cún giỏi tiếng Nhật', 'Cún N5'];
export const levelOf = p => 1 + Math.floor((p.fedTotal || 0) / 5);
export const titleOf = p => LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, levelOf(p) - 1)];

export const wallet = (xpTotal, p) => Math.max(0, (xpTotal || 0) - (p.spent || 0));

export function happyNow(p, now = Date.now()) {
  const base = p.happy ?? HAPPY_START;
  if (!p.t) return Math.round(base);
  const hours = Math.max(0, (now - p.t) / 3.6e6);
  return Math.round(Math.max(0, Math.min(100, base - hours * DECAY_PER_HOUR)));
}
// Ghi lại độ vui hiện tại rồi cộng/trừ thêm.
export function addHappy(p, d, now = Date.now()) {
  p.happy = Math.max(0, Math.min(100, happyNow(p, now) + d));
  p.t = now;
  return p.happy;
}
export const moodOf = v => v >= 70 ? 'happy' : v >= 35 ? 'idle' : 'sad';

const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const fedToday = (p, now = Date.now()) => (p.fed || {})[dayKey(new Date(now))] || 0;
export const isHungry = (p, now = Date.now()) => !p.lastFed || now - p.lastFed > 20 * 3.6e6;

// Học được XP → Mochi vui lên.
export function onXP(p, xp, now = Date.now()) { if (xp > 0) addHappy(p, xp * 0.6, now); }

// Trả về { ok, reason }. reason: 'money' (thiếu XP) | 'full' (đủ bữa hôm nay).
export function feed(p, xpTotal, now = Date.now()) {
  if (wallet(xpTotal, p) < BONE_PRICE) return { ok: false, reason: 'money' };
  if (fedToday(p, now) >= FEED_PER_DAY) return { ok: false, reason: 'full' };
  p.spent = (p.spent || 0) + BONE_PRICE;
  p.fed = { ...(p.fed || {}) };
  const k = dayKey(new Date(now));
  // chỉ giữ 14 ngày gần nhất
  p.fed = Object.fromEntries(Object.entries({ ...p.fed, [k]: (p.fed[k] || 0) + 1 }).slice(-14));
  p.fedTotal = (p.fedTotal || 0) + 1;
  p.lastFed = now;
  addHappy(p, 20, now);
  return { ok: true };
}

export function buy(p, xpTotal, id) {
  const it = ITEM[id];
  if (!it) return { ok: false, reason: 'unknown' };
  if (it.quest) return { ok: false, reason: 'quest' };
  if ((p.owned || {})[id]) return { ok: false, reason: 'owned' };
  if (wallet(xpTotal, p) < it.price) return { ok: false, reason: 'money' };
  p.spent = (p.spent || 0) + it.price;
  p.owned = { ...(p.owned || {}), [id]: Date.now() };
  equip(p, id);
  addHappy(p, 10);
  return { ok: true };
}
// Mặc món đã mua (cùng nhóm thì thay); gọi lại với món đang mặc để cởi ra.
export function equip(p, id) {
  const it = ITEM[id];
  if (!it || !(p.owned || {})[id]) return false;
  p.equip = { ...(p.equip || {}) };
  if (p.equip[it.cat] === id) delete p.equip[it.cat]; else p.equip[it.cat] = id;
  return true;
}

// ---------- Xoa đầu ----------
export const PAT_PER_DAY = 5;
// Trả về { gain }: số điểm vui được cộng (0 khi đã đủ lượt hôm nay).
export function pat(p, now = Date.now()) {
  const k = dayKey(new Date(now));
  const n = (p.pats && p.pats.day === k) ? p.pats.n : 0;
  p.pats = { day: k, n: n + 1 };
  if (n >= PAT_PER_DAY) return { gain: 0 };
  addHappy(p, 2, now);
  return { gain: 2 };
}

// Xương thưởng (đố vui): không trừ ví, không tính vào giới hạn mua.
export function freeBone(p, now = Date.now()) {
  p.fedTotal = (p.fedTotal || 0) + 1;
  p.lastFed = now;
  p.bonus = (p.bonus || 0) + 1;
  addHappy(p, 20, now);
}

// ---------- Ngẫu nhiên cố định theo ngày ----------
export function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const seededShuffle = (arr, rnd) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- Mochi đố từ mỗi ngày ----------
export const QUIZ_N = 3;
// ids: mã từ trong các bài đang học; due: Set mã đến hạn ôn. Ưu tiên từ đến hạn.
export function quizPick(ids, due, day, n = QUIZ_N) {
  const rnd = seeded('quiz' + day);
  const a = seededShuffle(ids.filter(i => due.has(i)), rnd), b = seededShuffle(ids.filter(i => !due.has(i)), rnd);
  return [...a, ...b].slice(0, n);
}
// Lấy (hoặc tạo) bộ câu đố hôm nay, lưu trong p.quiz để cố định cả ngày.
export function quizToday(p, ids, due, now = Date.now()) {
  const k = dayKey(new Date(now));
  if (!p.quiz || p.quiz.day !== k) p.quiz = { day: k, ids: quizPick(ids, due, k), ans: [] };
  return p.quiz;
}
export const quizDone = (p, now = Date.now()) => !!p.quiz && p.quiz.day === dayKey(new Date(now)) && p.quiz.ans.length >= p.quiz.ids.length;
// Ghi một câu trả lời. Trả về { done, perfect } khi vừa xong câu cuối (perfect → đã tặng xương).
export function quizAnswer(p, ok, now = Date.now()) {
  const q = p.quiz;
  if (!q || q.ans.length >= q.ids.length) return { done: true, perfect: false };
  q.ans.push(!!ok);
  if (q.ans.length < q.ids.length) return { done: false };
  const perfect = q.ans.every(Boolean);
  if (perfect) freeBone(p, now);
  return { done: true, perfect };
}

// ---------- Nhiệm vụ ngày ----------
// ctx: { sessions: [{ game, score, total }] (hôm nay), xp (XP hôm nay), steps (bước bài học xong hôm nay), quiz (đã đố xong) }
const games = (c, g) => c.sessions.filter(s => s.game === g).length;
export const QUESTS = [
  { id: 'play2', text: 'Chơi 2 lượt trò chơi bất kỳ', goal: 2, prog: c => c.sessions.length },
  { id: 'right15', text: 'Trả lời đúng 15 câu', goal: 15, prog: c => c.sessions.reduce((n, s) => n + (s.score || 0), 0) },
  { id: 'star3', text: 'Đạt 3 sao trong một lượt', goal: 1, prog: c => c.sessions.filter(s => s.total && s.score / s.total >= 0.9).length },
  { id: 'xp20', text: 'Kiếm 20 XP', goal: 20, prog: c => c.xp },
  { id: 'step', text: 'Xong 1 bước trong bài học', goal: 1, prog: c => c.steps },
  { id: 'quiz', text: 'Trả lời đố vui của Mochi', goal: 1, prog: c => c.quiz ? 1 : 0 },
  { id: 'listen', text: 'Chơi 1 lượt Nghe & chọn', goal: 1, prog: c => games(c, 'listen') },
  { id: 'flash', text: 'Ôn 1 lượt Thẻ ghi nhớ', goal: 1, prog: c => games(c, 'flashcard') },
  { id: 'talk', text: 'Luyện 1 lượt hội thoại', goal: 1, prog: c => games(c, 'roleplay') },
  { id: 'sentence', text: 'Chơi 1 lượt Ghép câu', goal: 1, prog: c => games(c, 'sentence') },
  { id: 'particle', text: 'Chơi 1 lượt Trợ từ', goal: 1, prog: c => games(c, 'particle') },
];
export const QUEST_N = 3, QUEST_XP = 10;
// 3 nhiệm vụ cố định theo ngày: luôn có 1 nhiệm vụ chung (2 lượt / 15 câu / 20 XP) + 2 nhiệm vụ khác.
export function questsFor(day) {
  const rnd = seeded('quest' + day);
  const general = QUESTS.filter(q => ['play2', 'right15', 'xp20'].includes(q.id));
  const other = QUESTS.filter(q => !general.includes(q));
  return [seededShuffle(general, rnd)[0], ...seededShuffle(other, rnd).slice(0, QUEST_N - 1)];
}
export function questState(p, ctx, now = Date.now()) {
  const k = dayKey(new Date(now));
  const claimed = (p.quests && p.quests.day === k) ? p.quests.claimed : {};
  return questsFor(k).map(q => {
    const n = Math.min(q.goal, Math.max(0, q.prog(ctx) || 0));
    return { ...q, n, done: n >= q.goal, claimed: !!claimed[q.id] };
  });
}
export const questDayCount = p => Object.keys(p.questDays || {}).length;
// Nhận thưởng một nhiệm vụ đã xong. Trả về { ok, xp, allDone, unlocked: [id] }.
export function claimQuest(p, ctx, id, now = Date.now()) {
  const k = dayKey(new Date(now));
  const qs = questState(p, ctx, now);
  const q = qs.find(x => x.id === id);
  if (!q || !q.done || q.claimed) return { ok: false };
  if (!p.quests || p.quests.day !== k) p.quests = { day: k, claimed: {} };
  p.quests = { day: k, claimed: { ...p.quests.claimed, [id]: now } };
  const allDone = qs.every(x => x.claimed || x.id === id);
  let unlocked = [];
  if (allDone) {
    p.questDays = { ...(p.questDays || {}), [k]: true };
    unlocked = unlockQuestItems(p);
  }
  return { ok: true, xp: QUEST_XP, allDone, unlocked };
}
// Mở đồ hiếm đủ điều kiện. Trả về danh sách mã vừa mở.
export function unlockQuestItems(p) {
  const days = questDayCount(p), out = [];
  for (const it of SHOP) if (it.quest && days >= it.quest && !(p.owned || {})[it.id]) {
    p.owned = { ...(p.owned || {}), [it.id]: Date.now() };
    out.push(it.id);
  }
  return out;
}

// ---------- Lệnh đã dạy Mochi ----------
// Trả về { fresh: true } nếu đây là lần đầu Mochi làm được lệnh này.
export function learnCommand(p, id, now = Date.now()) {
  const fresh = !(p.cmds || {})[id];
  p.cmds = { ...(p.cmds || {}), [id]: (p.cmds || {})[id] || now };
  addHappy(p, fresh ? 5 : 1, now);
  return { fresh };
}
export const commandCount = p => Object.keys(p.cmds || {}).length;
