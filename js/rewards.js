// XP, mục tiêu hằng ngày, huy hiệu và hiệu ứng ăn mừng.
import * as store from './storage.js';
import { h } from './ui.js';
import { sfx } from './sfx.js';
import { petOnXP, mochiEl } from './mochi.js';

const lessonsDone = () => Array.from({ length: 25 }, (_, i) => i + 1).filter(store.isLessonDone).length;
const stepsDone = () => Array.from({ length: 25 }, (_, i) => i + 1).reduce((a, n) => a + Object.keys(store.lessonProgress(n).steps).length, 0);
const anyStars = n => Array.from({ length: 25 }, (_, i) => i + 1).some(no => store.lessonProgress(no).stars >= n);
const games = () => new Set(store.sessions().map(s => s.game));
const learned = () => Object.values(store.srsAll()).filter(x => x.box >= 4).length;

export const BADGES = [
  { id: 'step1', icon: '👣', name: 'Bước đầu tiên', desc: 'Hoàn thành 1 bước học trong bài', test: () => stepsDone() >= 1 },
  { id: 'lesson1', icon: '📘', name: 'Xong bài đầu', desc: 'Hoàn thành đủ 5 bước của 1 bài', test: () => lessonsDone() >= 1 },
  { id: 'lesson5', icon: '📚', name: '5 bài', desc: 'Hoàn thành 5 bài', test: () => lessonsDone() >= 5 },
  { id: 'lesson10', icon: '🎒', name: '10 bài', desc: 'Hoàn thành 10 bài', test: () => lessonsDone() >= 10 },
  { id: 'lesson25', icon: '🎓', name: 'Xong N5', desc: 'Hoàn thành cả 25 bài', test: () => lessonsDone() >= 25 },
  { id: 'perfect', icon: '💯', name: 'Hoàn hảo', desc: 'Đạt 3 sao ở bài kiểm tra của 1 bài', test: () => anyStars(3) },
  { id: 'streak3', icon: '🔥', name: 'Chăm chỉ', desc: 'Học 3 ngày liên tiếp', test: () => store.currentStreak() >= 3 },
  { id: 'streak7', icon: '⚡', name: 'Một tuần', desc: 'Học 7 ngày liên tiếp', test: () => store.currentStreak() >= 7 },
  { id: 'streak30', icon: '🌋', name: 'Bền bỉ', desc: 'Học 30 ngày liên tiếp', test: () => store.currentStreak() >= 30 },
  { id: 'goal1', icon: '🎯', name: 'Đạt mục tiêu', desc: 'Đạt mục tiêu XP trong ngày', test: () => store.goalDayCount() >= 1 },
  { id: 'goal7', icon: '🏹', name: '7 lần đạt mục tiêu', desc: 'Đạt mục tiêu ngày 7 lần', test: () => store.goalDayCount() >= 7 },
  { id: 'xp100', icon: '⭐', name: '100 XP', desc: 'Tích được 100 XP', test: () => store.xpTotal() >= 100 },
  { id: 'xp500', icon: '🌟', name: '500 XP', desc: 'Tích được 500 XP', test: () => store.xpTotal() >= 500 },
  { id: 'xp2000', icon: '💫', name: '2000 XP', desc: 'Tích được 2000 XP', test: () => store.xpTotal() >= 2000 },
  { id: 'words50', icon: '🧠', name: 'Nhớ 50 từ', desc: '50 thẻ lên hộp 4–5 trong SRS', test: () => learned() >= 50 },
  { id: 'talker', icon: '🗣️', name: 'Dám nói', desc: 'Chơi một lượt Luyện hội thoại', test: () => games().has('roleplay') },
  { id: 'explorer', icon: '🧭', name: 'Nhà thám hiểm', desc: 'Thử hết các trò chơi', test: () => ['kana', 'memory', 'flashcard', 'listen', 'particle', 'sentence', 'conjugate', 'kaiwa', 'roleplay', 'catch'].every(g => games().has(g)) },
];

// Cộng XP, kiểm tra mục tiêu ngày và huy hiệu. Trả về { xp, goal, badges }.
export function reward(xp = 0) {
  const before = store.xpToday();
  const today = xp > 0 ? store.addXP(xp) : before;
  if (xp > 0) petOnXP(xp);
  const goal = store.settings().dailyGoal || 20;
  let goalHit = false;
  if (before < goal && today >= goal && store.markGoalDay()) goalHit = true;
  const fresh = BADGES.filter(b => !store.badges()[b.id] && safe(b.test) && store.awardBadge(b.id));
  if (goalHit) { celebrate(); popup(mochiEl('happy', { size: 44 }), 'Đạt mục tiêu hôm nay!', `${today}/${goal} XP — Hana vui lắm!`); }
  fresh.forEach(b => popup(b.icon, 'Huy hiệu mới: ' + b.name, b.desc));
  if (fresh.length && !goalHit) celebrate();
  return { xp, goal: goalHit, badges: fresh };
}
const safe = fn => { try { return fn(); } catch { return false; } };

// ---------- Hiệu ứng ----------
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function celebrate() {
  try { if (store.settings().sfx) sfx.win(); } catch { /* */ }
  if (reduced() || typeof document === 'undefined') return;
  const c = h('canvas', { class: 'confetti', 'aria-hidden': 'true' });
  document.body.append(c);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const ctx = c.getContext('2d');
  if (!ctx) { c.remove(); return; }
  const colors = ['#e85d8a', '#ffd166', '#2a9d8f', '#4f86c6', '#f4a261', '#9b5de5'];
  const parts = Array.from({ length: 110 }, () => ({
    x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .35,
    vx: (Math.random() - .5) * 9, vy: -Math.random() * 9 - 3, r: Math.random() * 360, vr: (Math.random() - .5) * 14,
    w: 6 + Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  (function frame(t) {
    const k = t - t0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += .25; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r * Math.PI / 180);
      ctx.globalAlpha = Math.max(0, 1 - k / 1800);
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); ctx.restore();
    }
    if (k < 1800) requestAnimationFrame(frame); else c.remove();
  })(t0);
}

let queue = Promise.resolve();
let pending = 0;
// low: hiện phía dưới (trang tổng quan), để không che đầu trang. Trong bài / trò chơi để mặc định vì phía dưới là nút trả lời.
export function popup(icon, title, desc = '', { low = false } = {}) {
  if (typeof document === 'undefined' || pending >= 3) return;
  pending++;
  queue = queue.then(() => new Promise(res => {
    const el = h('div', { class: 'reward-pop' + (low ? ' low' : ''), role: 'status' }, h('div', { class: 'rp-icon' }, icon), h('div', {}, h('b', {}, title), desc ? h('div', { class: 'small' }, desc) : null));
    document.body.append(el);
    setTimeout(() => el.classList.add('show'), 20);
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => { el.remove(); pending--; res(); }, 300); }, 1900);
  }));
}
