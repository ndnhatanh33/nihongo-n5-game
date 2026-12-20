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
