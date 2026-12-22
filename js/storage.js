// Lưu tiến độ trong localStorage (trên thiết bị). Có xuất/nhập JSON để chuyển máy.
// Mỗi tài khoản một khoá riêng (máy dùng chung không lẫn tiến độ). LEGACY_KEY: dữ liệu trước khi có đăng nhập.
export const LEGACY_KEY = 'n5game.v1';
let KEY = LEGACY_KEY;
import { SYNC_SETTINGS } from './merge.js';
const DEFAULT = () => ({
  version: 1,
  settings: { name: '', romaji: true, sfx: true, ttsRate: 0.85, theme: 'auto', lessons: [1], speechMode: 'auto', dailyGoal: 20 },
  srs: {},        // itemId -> { box: 1..5, due: timestamp }
  stats: {},      // itemId -> { c: đúng, w: sai }
  sessions: [],   // { t, game, lessons, score, total, wrong: [ids], miss: { id: { q: hỏi gì, y: bạn trả lời, a: đáp án } }, note, passive: chỉ nghe / lật thẻ, v: 2 }
  best: {},       // game -> điểm cao nhất
  streak: { count: 0, last: null },
  progress: {},   // số bài -> { steps: { vocab, grammar, sent, quiz, dialog: thời điểm xong }, stars }
  xp: { total: 0, days: {} },   // điểm kinh nghiệm, theo ngày
  goalDays: {},   // ngày -> đã đạt mục tiêu
  badges: {},     // mã huy hiệu -> thời điểm nhận
  meta: {},      // settingsT: lần đổi cài đặt đồng bộ gần nhất; activeT: lần học gần nhất; resetT: lần xoá tiến độ gần nhất
  pet: { spent: 0, owned: {}, equip: {}, happy: 70, t: 0, fed: {}, fedTotal: 0, lastFed: 0, bonus: 0, pats: null, quiz: null, quests: null, questDays: {}, cmds: {} },   // Hana: XP đã tiêu, đồ đã mua/đang mặc, độ vui
});

let state = null;

function merge(base, data) {
  const s = { ...base, ...data };
  s.settings = { ...base.settings, ...(data.settings || {}) };
  s.streak = { ...base.streak, ...(data.streak || {}) };
  s.xp = { ...base.xp, ...(data.xp || {}) };
  s.xp.days = { ...(data.xp?.days || {}) };
  s.pet = { ...base.pet, ...(data.pet || {}) };
  return s;
}

export function load() {
  if (state) return state;
  try { state = merge(DEFAULT(), JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch { state = DEFAULT(); }
  return state;
}
const persistHooks = new Set();
export const onPersist = f => { persistHooks.add(f); return () => persistHooks.delete(f); };
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Không lưu được', e); }
  persistHooks.forEach(f => { try { f(); } catch (e) { console.error(e); } });
}

// ----- Tài khoản -----
export function useUser(uid) { KEY = `${LEGACY_KEY}.${uid}`; state = null; }
export const hasLocal = () => { try { return !!localStorage.getItem(KEY); } catch { return false; } };
export function legacyData() { try { const t = localStorage.getItem(LEGACY_KEY); return t ? JSON.parse(t) : null; } catch { return null; } }
export function dropLegacy() { try { localStorage.removeItem(LEGACY_KEY); } catch { /* */ } }
// Thay toàn bộ dữ liệu (sau khi gộp với server). Không gọi hook đồng bộ để tránh gửi lặp.
export function replaceState(data) {
  state = merge(DEFAULT(), data || {});
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Không lưu được', e); }
}
export const snapshot = () => structuredClone(load());
export function clearUserData() { try { localStorage.removeItem(KEY); } catch { /* */ } state = null; }

export const settings = () => load().settings;
export function setSetting(k, v) {
  const st = load();
  st.settings[k] = v;
  if (SYNC_SETTINGS.includes(k)) (st.meta ||= {}).settingsT = Date.now();
  persist();
}

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

function touchStreak() {
  const s = load().streak;
  const today = dayKey();
  if (s.last === today) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  s.count = s.last === dayKey(y) ? s.count + 1 : 1;
  s.last = today;
}
export function currentStreak() {
  const s = load().streak;
  const y = new Date(); y.setDate(y.getDate() - 1);
  return (s.last === dayKey() || s.last === dayKey(y)) ? s.count : 0;
}

// Ghi kết quả một lượt chơi.
export function recordSession({ game, lessons = [], score, total, correct = [], wrong = [], miss = {}, note, passive }) {
  const st = load();
  correct.forEach(id => { (st.stats[id] ||= { c: 0, w: 0 }).c++; });
  wrong.forEach(id => { (st.stats[id] ||= { c: 0, w: 0 }).w++; });
  const ids = [...new Set(wrong)], short = {};
  for (const id of ids.slice(0, 20)) if (miss[id]) short[id] = Object.fromEntries(Object.entries(miss[id]).filter(([, x]) => x).map(([k, x]) => [k, String(x).slice(0, 90)]));
  st.sessions.unshift({ t: Date.now(), game, lessons, score, total, wrong: ids, v: 2,
    ...(Object.keys(short).length ? { miss: short } : {}), ...(note ? { note } : {}), ...(passive ? { passive: true } : {}) });
  st.sessions = st.sessions.slice(0, 300);
  const isBest = score > (st.best[game] ?? -1);
  if (isBest) st.best[game] = score;
  touchStreak();
  persist();
  return { isBest };
}

// SRS kiểu Leitner: hộp 1..5, khoảng ôn (ngày).
export const SRS_DAYS = [0, 0, 1, 3, 7, 14];
export const srsOf = id => load().srs[id];
export function srsAnswer(id, ok) {
  const st = load();
  const cur = st.srs[id]?.box ?? 0;
  const box = ok ? Math.min(5, Math.max(1, cur + 1)) : 1;
  st.srs[id] = { box, due: Date.now() + SRS_DAYS[box] * 86400000 };
  persist();
  return box;
}

export function exportJSON() { return JSON.stringify(load(), null, 2); }
export function importJSON(text) {
  const data = JSON.parse(text);
  if (!data || data.version !== 1 || !data.settings) throw new Error('File không đúng định dạng của game.');
  // Giữ mốc xoá mới nhất: nhập bản sao lưu cũ sau khi đã xoá thì bản nhập vẫn được giữ khi đồng bộ.
  const resetT = Math.max(load().meta?.resetT || 0, data.meta?.resetT || 0);
  state = merge(DEFAULT(), data);
  if (resetT) state.meta = { ...state.meta, resetT };
  persist();
}
// Xoá tiến độ, giữ cài đặt. resetT để máy chủ và các máy khác cũng xoá theo khi đồng bộ (merge.js).
export function resetAll() {
  const { settings, meta } = load();
  state = { ...DEFAULT(), settings, meta: { settingsT: meta?.settingsT, resetT: Date.now() } };
  persist();
}
export const sessions = () => load().sessions;
export const stats = () => load().stats;
export const best = () => load().best;
export const srsAll = () => load().srs;

// Hội thoại sách (file người dùng tự nhập): lưu riêng, KHÔNG nằm trong file sao lưu tiến độ.
const BOOK_KEY = 'n5game.bookDialogs';
export function getBookRaw() { try { return localStorage.getItem(BOOK_KEY); } catch { return null; } }
export function setBookRaw(text) { localStorage.setItem(BOOK_KEY, text); }
export function clearBookRaw() { try { localStorage.removeItem(BOOK_KEY); } catch { /* */ } }

// ---------- Lộ trình bài học, XP, huy hiệu ----------
export const STEP_KEYS = ['vocab', 'grammar', 'sent', 'quiz', 'dialog'];
export function lessonProgress(no) {
  const p = load().progress[no] || {};
  return { steps: { ...(p.steps || {}) }, stars: p.stars || 0, cards: p.cards || 0, drill: p.drill || 0 };
}
export const isLessonDone = no => STEP_KEYS.every(k => lessonProgress(no).steps[k]);
// Trả về true nếu bước này vừa được đánh dấu lần đầu.
export function markStep(no, key) {
  const st = load();
  const p = (st.progress[no] ||= { steps: {}, stars: 0 });
  p.steps ||= {};
  if (p.steps[key]) return false;
  p.steps[key] = Date.now();
  persist();
  return true;
}
// Hai phần của bước Từ vựng: 'cards' (xem hết thẻ), 'drill' (luyện xong 1 lượt). Đủ cả hai mới xong bước.
// Để ngoài `steps` vì `steps` được đếm cho huy hiệu và nhiệm vụ ngày.
export function markVocabPart(no, part) {
  const st = load();
  const p = (st.progress[no] ||= { steps: {}, stars: 0 });
  if (!p[part]) { p[part] = Date.now(); persist(); }
  return !!(p.cards && p.drill);
}
export function setLessonStars(no, stars) {
  const st = load();
  const p = (st.progress[no] ||= { steps: {}, stars: 0 });
  if (stars > (p.stars || 0)) { p.stars = stars; persist(); return true; }
  return false;
}
export function addXP(n) {
  const st = load();
  const d = dayKey();
  st.xp.total += n;
  st.xp.days[d] = (st.xp.days[d] || 0) + n;
  (st.meta ||= {}).activeT = Date.now();
  touchStreak();
  persist();
  return st.xp.days[d];
}
export const xpToday = () => load().xp.days[dayKey()] || 0;
export const xpTotal = () => load().xp.total;
export function markGoalDay() {
  const st = load(); const d = dayKey();
  if (st.goalDays[d]) return false;
  st.goalDays[d] = true; persist(); return true;
}
export const goalDayCount = () => Object.keys(load().goalDays).length;
export const badges = () => load().badges;
export function awardBadge(id) {
  const st = load();
  if (st.badges[id]) return false;
  st.badges[id] = Date.now(); persist(); return true;
}

// Hana (thú cưng): lưu chung trong file sao lưu.
export const pet = () => load().pet;
export const savePet = () => persist();
