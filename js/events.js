// Dịp lễ theo mùa cho Mochi (phần thuần, test được bằng Node).
// Ngày âm lịch đổi ra dương lịch theo giờ Việt Nam (UTC+7): Tết 2030 là 2/2/2030 (Trung Quốc 3/2).
const TET = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 2] };
const TRUNG_THU = { 2026: [9, 25], 2027: [9, 15], 2028: [10, 3], 2029: [9, 22], 2030: [9, 12] };

const md = d => (d.getMonth() + 1) * 100 + d.getDate();          // 3/25 → 325
const between = (d, a, b) => { const x = md(d); return x >= a && x <= b; };
const nearLunar = (table, before, after) => d => {
  const t = table[d.getFullYear()];
  if (!t) return false;
  const day = new Date(d.getFullYear(), t[0] - 1, t[1]);
  const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - day) / 864e5);
  return diff >= -before && diff <= after;
};

// head: phụ kiện đầu tự đeo trong dịp (chỉ khi Mochi chưa đội gì). deco: hình trang trí trong phòng.
export const EVENTS = [
  { id: 'tet', name: 'Tết Nguyên đán', jp: 'あけまして おめでとう！', vi: 'Chúc mừng năm mới!', deco: ['🧧', '🌼'], head: null, test: nearLunar(TET, 3, 6) },
  { id: 'shogatsu', name: 'お正月 Năm mới', jp: 'あけまして おめでとう ございます！', vi: 'Chúc mừng năm mới!', deco: ['🎍', '🎌'], head: 'hd-kagami', test: d => between(d, 101, 107) },
  { id: 'hina', name: 'ひなまつり Lễ bé gái', jp: 'ひなまつり おめでとう！', vi: 'Chúc mừng lễ Hina (3/3)!', deco: ['🎎', '🌸'], head: null, test: d => between(d, 301, 303) },
  { id: 'hanami', name: '花見 Ngắm hoa anh đào', jp: 'おはなみに いこう！', vi: 'Đi ngắm hoa anh đào nào!', deco: ['🌸', '🍡'], head: 'hd-sakura', test: d => between(d, 325, 410) },
  { id: 'kodomo', name: 'こどもの日 Ngày trẻ em', jp: 'こどもの日 おめでとう！', vi: 'Chúc mừng ngày trẻ em (5/5)!', deco: ['🎏', '🎏'], head: null, test: d => between(d, 501, 505) },
  { id: 'tanabata', name: '七夕 Thất tịch', jp: 'ねがいごとを かこう！', vi: 'Viết điều ước lên giấy nào (7/7)!', deco: ['🎋', '✨'], head: null, test: d => between(d, 701, 707) },
  { id: 'trungthu', name: 'Tết Trung thu', jp: 'つきが きれいですね！', vi: 'Trăng đẹp quá! Vui Trung thu nha!', deco: ['🥮', '🏮'], head: null, test: nearLunar(TRUNG_THU, 4, 1) },
  { id: 'halloween', name: 'ハロウィン Halloween', jp: 'トリック オア トリート！', vi: 'Cho kẹo hay bị ghẹo!', deco: ['🎃', '🦇'], head: 'hd-pumpkin', test: d => between(d, 1025, 1031) },
  { id: 'xmas', name: 'クリスマス Giáng sinh', jp: 'メリー クリスマス！', vi: 'Giáng sinh vui vẻ!', deco: ['🎄', '❄️'], head: 'hd-santa', test: d => between(d, 1218, 1226) },
];
export const BIRTHDAY = { id: 'bday', name: 'Sinh nhật', jp: 'おたんじょうび おめでとう！', deco: ['🎂', '🎈'], head: 'hd-party' };

// birthday: 'M-D' (vd. '7-15') hoặc rỗng. Trả về danh sách dịp đang diễn ra (sinh nhật đứng đầu).
export function eventsOn(date = new Date(), birthday = '') {
  const out = [];
  const [bm, bd] = String(birthday || '').split('-').map(Number);
  if (bm && bd && date.getMonth() + 1 === bm && date.getDate() === bd) out.push(BIRTHDAY);
  for (const e of EVENTS) if (e.test(date)) out.push(e);
  return out;
}
export const EVENT_BY_ID = Object.fromEntries([...EVENTS, BIRTHDAY].map(e => [e.id, e]));
