// Mochi — chú corgi đồng hành: hình + phụ kiện, lời nhắc, phản ứng khi chơi, chạm để nói.
import * as store from './storage.js';
import { h, pick } from './ui.js';
import { speak, ttsSupported } from './tts.js';
import { ITEM, happyNow, moodOf, wallet, isHungry, onXP, pat } from './pet.js';

export const NAME = 'Mochi';
const IMG = p => `img/mochi/${p}.webp`;

// Vị trí gắn phụ kiện theo % khung ảnh của từng tư thế: [x, y, rộng] (+ góc xoay).
const AN = {
  idle:  { eyes: [50, 38.5, 61], neck: [50, 57.5, 60], chest: [50, 70, 34], head: [50, 23, 50], top: [50, 1, 26] },
  happy: { eyes: [50, 38.5, 68], neck: [50, 59, 58], chest: [50, 70, 32], head: [50, 23, 50], top: [50, 1, 26] },
  sad:   { eyes: [50, 36.5, 57], neck: [50, 56.5, 50], chest: [50, 69, 28], head: [50, 22, 42], top: [50, 2, 22] },
  eat:   { eyes: [50, 38.5, 65], neck: [50, 53.5, 58], chest: null, head: [50, 23, 50], top: [50, 1, 26] },
  wave:  { eyes: [50, 38.5, 57], neck: [50, 57.5, 52], chest: [50, 71, 30], head: [50, 23, 44], top: [50, 1, 24] },
  sleep: { eyes: [37.5, 61, 44, -20], neck: null, chest: null, head: null, top: null },
  run:      { nocape: true, eyes: [76, 40, 42, -3], neck: [70, 66, 44, -10], chest: null, head: [72, 25, 40, -6], top: [66, 8, 22, -8] },
  down:     { eyes: [50, 40, 50], neck: [50, 62.5, 50], chest: [50, 76, 28], head: [50, 24, 46], top: [50, 4, 24] },
  paw:      { eyes: [54, 39, 58], neck: [54, 61.5, 52], chest: [54, 76, 30], head: [55, 22, 46], top: [55, 4, 24] },
  back:     { nocape: true, eyes: [32, 38.5, 48, -4], neck: [38, 60, 46, -6], chest: null, head: [33, 23, 44, -8], top: [40, 6, 22, -10] },
  jump:     { eyes: [50.5, 34, 52], neck: [50, 54.5, 46], chest: [50, 68, 28], head: [50, 19, 44], top: [50, 2, 22] },
  surprise: { eyes: [50.5, 39, 56], neck: [50, 60, 50], chest: null, head: [50, 22, 46], top: [50, 3, 24] },
};

// ---------- Hình phụ kiện (SVG) ----------
const SVG = {
  'gl-round': '<svg viewBox="0 0 100 40"><g fill="rgba(255,255,255,.28)" stroke="#3b2a20" stroke-width="4"><circle cx="27" cy="20" r="16"/><circle cx="73" cy="20" r="16"/></g><path d="M43 18 Q50 11 57 18" fill="none" stroke="#3b2a20" stroke-width="4"/><path d="M17 13 Q21 9 26 9" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
  'gl-sun': '<svg viewBox="0 0 100 40"><g fill="#1f1d2b" stroke="#111" stroke-width="2.5"><path d="M6 8 H45 V20 Q45 35 26 35 Q8 35 6 20Z"/><path d="M55 8 H94 V20 Q92 35 74 35 Q55 35 55 20Z"/></g><path d="M45 12 Q50 8 55 12" stroke="#111" stroke-width="4" fill="none"/><path d="M13 14 L22 14 M62 14 L71 14" stroke="#7f8cff" stroke-width="3" stroke-linecap="round"/></svg>',
  'gl-heart': '<svg viewBox="0 0 100 40"><g fill="rgba(255,80,140,.78)" stroke="#c2185b" stroke-width="3"><path d="M27 37 C9 26 6 13 14 8 C20 4 25 8 27 12 C29 8 34 4 40 8 C48 13 45 26 27 37Z"/><path d="M73 37 C55 26 52 13 60 8 C66 4 71 8 73 12 C75 8 80 4 86 8 C94 13 91 26 73 37Z"/></g><path d="M41 15 Q50 10 59 15" stroke="#c2185b" stroke-width="3.5" fill="none"/></svg>',
  'nk-red': '<svg viewBox="0 0 100 46"><path d="M3 5 Q50 24 97 5 L97 17 Q50 35 3 17Z" fill="#d62839" stroke="#9e1b28" stroke-width="1.5"/><path d="M63 22 L57 44 L71 44 L76 20Z" fill="#b51f2e" stroke="#9e1b28" stroke-width="1.5"/><path d="M59 44 v-4 M63 44 v-4 M67 44 v-4" stroke="#ffd166" stroke-width="2"/></svg>',
  'nk-stripe': '<svg viewBox="0 0 100 46"><defs><pattern id="st" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(70)"><rect width="10" height="10" fill="#2a9d8f"/><rect width="4" height="10" fill="#f1faee"/></pattern></defs><path d="M3 5 Q50 24 97 5 L97 17 Q50 35 3 17Z" fill="url(#st)" stroke="#1f6f66" stroke-width="1.5"/><path d="M63 22 L57 44 L71 44 L76 20Z" fill="url(#st)" stroke="#1f6f66" stroke-width="1.5"/></svg>',
  'nk-bow': '<svg viewBox="0 0 100 46"><path d="M50 18 L26 6 Q18 18 26 32Z M50 18 L74 6 Q82 18 74 32Z" fill="#ff6fa1" stroke="#c2185b" stroke-width="2"/><circle cx="50" cy="19" r="7" fill="#ff8fb8" stroke="#c2185b" stroke-width="2"/></svg>',
  'nk-bell': '<svg viewBox="0 0 100 46"><path d="M3 6 Q50 22 97 6 L97 13 Q50 29 3 13Z" fill="#e63946" stroke="#9e1b28" stroke-width="1.5"/><circle cx="50" cy="29" r="10" fill="#ffd166" stroke="#c99400" stroke-width="2"/><path d="M42 27 H58" stroke="#c99400" stroke-width="2"/><circle cx="50" cy="33" r="2" fill="#8a6500"/></svg>',
  'hd-hachimaki': '<svg viewBox="0 0 100 30"><path d="M1 8 Q50 1 99 8 L99 22 Q50 15 1 22Z" fill="#fff" stroke="#d8cfd2" stroke-width="1.5"/><circle cx="50" cy="13.5" r="5.5" fill="#d62839"/><text x="28" y="18.5" font-size="11" font-weight="700" fill="#c1121f" text-anchor="middle" font-family="sans-serif">必</text><text x="72" y="18.5" font-size="11" font-weight="700" fill="#c1121f" text-anchor="middle" font-family="sans-serif">勝</text></svg>',
  'hd-sakura': '<svg viewBox="0 0 40 40"><g fill="#ffb7cf" stroke="#e85d8a" stroke-width="1.5"><ellipse cx="20" cy="9" rx="6" ry="9"/><ellipse cx="20" cy="9" rx="6" ry="9" transform="rotate(72 20 20)"/><ellipse cx="20" cy="9" rx="6" ry="9" transform="rotate(144 20 20)"/><ellipse cx="20" cy="9" rx="6" ry="9" transform="rotate(216 20 20)"/><ellipse cx="20" cy="9" rx="6" ry="9" transform="rotate(288 20 20)"/></g><circle cx="20" cy="20" r="4" fill="#ffd166"/></svg>',
  'hd-crown': '<svg viewBox="0 0 60 40"><path d="M5 36 L3 10 L17 22 L30 4 L43 22 L57 10 L55 36Z" fill="#ffd166" stroke="#c99400" stroke-width="2.5" stroke-linejoin="round"/><circle cx="30" cy="25" r="4" fill="#e63946"/><circle cx="16" cy="29" r="3" fill="#4f86c6"/><circle cx="44" cy="29" r="3" fill="#2a9d8f"/></svg>',
  'bd-jp': '<svg viewBox="0 0 100 84"><path d="M8 0 H92 V40 Q92 82 50 82 Q8 82 8 40Z" fill="#fff" stroke="#d8cfd2" stroke-width="2"/><circle cx="50" cy="38" r="16" fill="#d62839"/></svg>',
  'bd-a': '<svg viewBox="0 0 100 84"><path d="M8 0 H92 V40 Q92 82 50 82 Q8 82 8 40Z" fill="#4f86c6" stroke="#2c5f99" stroke-width="2"/><text x="50" y="54" font-size="38" font-weight="700" fill="#fff" text-anchor="middle" font-family="Hiragino Sans,Noto Sans JP,sans-serif">あ</text></svg>',
  'bd-cape': '<svg viewBox="0 0 100 64"><path d="M30 0 H70 L100 58 Q50 70 0 58Z" fill="#d62839" stroke="#9e1b28" stroke-width="2"/><path d="M36 3 L10 56" stroke="#b51f2e" stroke-width="3"/><path d="M64 3 L90 56" stroke="#b51f2e" stroke-width="3"/></svg>',
  'bd-cape-front': '<svg viewBox="0 0 100 30"><path d="M4 4 Q50 18 96 4 L96 11 Q50 25 4 11Z" fill="#d62839" stroke="#9e1b28" stroke-width="1.5"/><circle cx="50" cy="16" r="6" fill="#ffd166" stroke="#c99400" stroke-width="2"/><path d="M50 16 l-3 -3 h6z" fill="#c99400"/></svg>',
  'nk-gold': '<svg viewBox="0 0 100 46"><defs><linearGradient id="gd" x1="0" x2="1"><stop offset="0" stop-color="#f6c443"/><stop offset=".5" stop-color="#fff1a8"/><stop offset="1" stop-color="#e0a81e"/></linearGradient></defs><path d="M3 5 Q50 24 97 5 L97 17 Q50 35 3 17Z" fill="url(#gd)" stroke="#b07d0a" stroke-width="1.5"/><path d="M63 22 L57 44 L71 44 L76 20Z" fill="#f2b92e" stroke="#b07d0a" stroke-width="1.5"/><circle cx="36" cy="20" r="8" fill="#d62839"/><text x="36" y="24" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">金</text></svg>',
  'hd-ninja': '<svg viewBox="0 0 100 30"><path d="M1 8 Q50 1 99 8 L99 22 Q50 15 1 22Z" fill="#26345a" stroke="#111a33" stroke-width="1.5"/><rect x="36" y="5" width="28" height="15" rx="3" fill="#c9d1db" stroke="#6b7685" stroke-width="1.5"/><text x="50" y="17" font-size="11" font-weight="700" fill="#26345a" text-anchor="middle">忍</text><path d="M99 10 L100 26 L92 19Z" fill="#26345a"/></svg>',
};
export const itemSVG = id => SVG[id] || '';

// ---------- Tô lại màu tai nghe (canvas, nhớ kết quả) ----------
const tintCache = new Map();
function tintedSrc(pose, hue) {
  const key = pose + '|' + hue;
  if (tintCache.has(key)) return tintCache.get(key);
  const p = new Promise(res => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
        for (let i = 0; i < a.length; i += 4) {
          if (a[i + 3] < 10) continue;
          const r = a[i] / 255, g = a[i + 1] / 255, b = a[i + 2] / 255;
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
          if (mx !== b || dl < 0.25 || mx < 0.2) continue;
          let hh = 60 * (((r - g) / dl) + 4);
          if (hh < 195 || hh > 250) continue;
          const s = dl / mx, v = mx;
          let nh = hue, ns = s, nv = v;
          if (hue === 'black') { nh = 240; ns = s * 0.15; nv = v * 0.45; }
          else if (hue === 'rainbow') { nh = ((i / 4) % c.width) / c.width * 420 % 360; ns = Math.max(s, 0.7); }
          const [R, G, B] = hsv2rgb(nh, ns, nv);
          a[i] = R; a[i + 1] = G; a[i + 2] = B;
        }
        x.putImageData(d, 0, 0);
        res(c.toDataURL('image/png'));
      } catch { res(IMG(pose)); }
    };
    img.onerror = () => res(IMG(pose));
    img.src = IMG(pose);
  });
  tintCache.set(key, p);
  return p;
}
function hsv2rgb(hh, s, v) {
  const f = n => { const k = (n + hh / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}

// ---------- Hình Mochi ----------
// equip: { hp, glasses, neck, head, body } (mặc định là đồ đang mặc).
export function mochiEl(pose = 'idle', { size = 120, equip, cls = '' } = {}) {
  const el = h('div', { class: 'mochi ' + cls, style: `width:${size}px` });
  el._equip = equip;
  setPose(el, pose);
  return el;
}
export function setPose(el, pose) {
  if (!el) return;
  el._pose = pose;
  const eq = el._equip || store.pet().equip || {};
  const A = AN[pose] || AN.idle;
  const img = h('img', { class: 'mochi-img', src: IMG(pose), alt: `${NAME} (${poseLabel[pose] || ''})`, draggable: 'false' });
  const hp = eq.hp && ITEM[eq.hp];
  if (hp) tintedSrc(pose, hp.hue).then(src => { if (el._pose === pose) img.src = src; });
  const layer = (id, anchor, tf, extra = '') => {
    if (!id || !anchor || !SVG[id]) return null;
    const [x, y, w, rot = 0] = anchor;
    return h('span', { class: 'mochi-acc', 'data-item': id, html: SVG[id], style: `left:${x}%;top:${y}%;width:${w}%;transform:translate(-50%,${tf}%) rotate(${rot}deg);${extra}` });
  };
  const head = eq.head;
  const headLayer = head === 'hd-crown' ? layer(head, A.top, -60)
    : head === 'hd-sakura' ? (A.head ? layer(head, [A.head[0] + A.head[2] * 0.42, A.head[1] - 6, 14], -50) : null)
      : layer(head, A.head, -50);
  const body = A.nocape && eq.body === 'bd-cape' ? null : eq.body;
  el.replaceChildren(...[
    body === 'bd-cape' && A.neck ? layer(body, [A.neck[0], A.neck[1] - 1, A.neck[2] * 1.9], -4, 'z-index:0') : null,
    body === 'bd-cape' && A.neck && !eq.neck ? layer('bd-cape-front', A.neck, -28) : null,
    img,
    body && body !== 'bd-cape' ? layer(body, A.chest, -20) : null,
    layer(eq.neck, A.neck && (eq.neck === 'nk-bow' ? [A.neck[0], A.neck[1], A.neck[2] * 0.55] : A.neck), -28),
    layer(eq.glasses, A.eyes, -50),
    headLayer,
  ].filter(Boolean));
}
const poseLabel = { idle: 'đang cười', happy: 'vui', sad: 'buồn', sleep: 'đang ngủ', eat: 'đang ăn', wave: 'vẫy tay', run: 'đang chạy', down: 'nằm', paw: 'bắt tay', back: 'quay lưng', jump: 'nhảy', surprise: 'ngạc nhiên' };

// ---------- Bong bóng lời nói ----------
export function bubble(text, cls = '') { return h('div', { class: 'mochi-bubble ' + cls, role: 'status' }, text); }

// Câu tiếng Nhật ngắn khi chạm vào Mochi.
export const PHRASES = [
  ['がんばって！', 'Cố lên!'], ['すごい！', 'Giỏi quá!'], ['いっしょに べんきょう しよう！', 'Cùng học nào!'],
  ['よく できました！', 'Làm tốt lắm!'], ['あと すこし！', 'Chút nữa thôi!'], ['だいじょうぶ！', 'Không sao đâu!'],
  ['こんにちは！', 'Xin chào!'], ['わんわん！', 'Gâu gâu!'], ['まいにち すこしずつ！', 'Mỗi ngày một chút!'],
];
export function talk(el, bub) {
  const [jp, vi] = pick(PHRASES);
  setPose(el, 'wave'); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
  if (bub) bub.replaceChildren(h('b', { lang: 'ja' }, jp), ' — ', vi);
  if (store.settings().mochiVoice !== false && ttsSupported()) speak(jp);
  return jp;
}

// Tư thế theo tâm trạng hiện tại.
export const moodPose = () => {
  const m = moodOf(happyNow(store.pet()));
  return m === 'happy' ? 'happy' : m === 'sad' ? 'sad' : 'idle';
};

// Lời nhắc ở Trang chủ (ưu tiên từ trên xuống). ctx: { name, streak, todayCount, due, xp, goal }
export function homeMessages(ctx) {
  const p = store.pet(), hap = happyNow(p), money = wallet(store.xpTotal(), p);
  const hour = new Date().getHours();
  const hi = hour < 11 ? 'Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const out = [];
  if (!ctx.todayCount && ctx.streak > 0) out.push(`Học hôm nay để giữ chuỗi 🔥 ${ctx.streak} ngày nhé, ${ctx.name}!`);
  if (hap < 35) out.push(`${NAME} buồn quá… lâu rồi mình chưa học cùng nhau. Chơi một lượt nhé? 🥺`);
  if (isHungry(p) && money >= 10) out.push(`${NAME} đói bụng rồi… cho ${NAME} một cục xương 🦴 nhé!`);
  if (ctx.due) out.push(`Có ${ctx.due} thẻ đến hạn ôn. Ôn 5 phút thôi là nhớ lâu hơn đó!`);
  if (ctx.xp >= ctx.goal) out.push(`Hôm nay đạt mục tiêu rồi! ${NAME} tự hào về ${ctx.name} lắm 🎉`);
  else if (ctx.xp > 0) out.push(`Còn ${ctx.goal - ctx.xp} XP nữa là đạt mục tiêu hôm nay. Cố lên!`);
  if (!out.length || hour >= 22) out.push(hour >= 22 ? `Khuya rồi, học xíu rồi ngủ sớm nha ${ctx.name} 😴` : `${hi}, ${ctx.name}! Hôm nay mình học gì nhỉ?`);
  out.push(`Chạm vào ${NAME} để nghe ${NAME} nói tiếng Nhật nha!`, `Vuốt qua lại trên đầu ${NAME} để xoa đầu nè 🥰`, `Kéo cục xương 🦴 thả vào miệng ${NAME} để cho ăn nha!`);
  return out;
}

// Lời theo kết quả lượt chơi.
export function resultLine(stars, name) {
  return [
    ['sad', `Không sao đâu ${name}! Mình ôn mấy từ bên dưới rồi thử lại nhé 💪`],
    ['wave', 'Khá rồi đó! Chơi lại để lên 2–3 sao nha!'],
    ['happy', `Giỏi quá ${name}! ${NAME} thích lắm!`],
    ['eat', `Xuất sắc! すごい！ ${NAME} thưởng cho mình cục xương nè 🦴`],
  ][stars];
}

// Cộng độ vui khi có XP (gọi từ rewards).
export function petOnXP(xp) { try { onXP(store.pet(), xp); store.savePet(); } catch { /* */ } }

// ---------- Mochi nhỏ trên thanh trên khi đang chơi / làm bài ----------
let mini = null, miniBub = null, combo = 0, miss = 0, miniTimer = 0, bubTimer = 0;
export function setupMini() {
  mini = document.getElementById('mochi-mini');
  if (!mini) return;
  mini.addEventListener('click', () => {
    const m = mini.firstChild; if (!m) return;
    const jp = talk(m, null); sayMini(jp);
  });
  window.addEventListener('mochi', e => react(e.detail));
}
export function showMini(on) {
  if (!mini) return;
  const show = on && store.settings().mochiGame !== false;
  mini.hidden = !show;
  combo = 0; miss = 0;
  if (show) mini.replaceChildren(mochiEl('idle', { size: 38, cls: 'tiny' }));
  else { mini.replaceChildren(); miniBub?.remove(); miniBub = null; }
}
function sayMini(text) {
  miniBub?.remove();
  miniBub = bubble(text, 'mini-say');
  document.body.append(miniBub);
  clearTimeout(bubTimer);
  const b = miniBub;
  bubTimer = setTimeout(() => { b.classList.add('out'); setTimeout(() => b.remove(), 300); }, 1700);
}
function react(kind) {
  if (!mini || mini.hidden || !mini.firstChild) return;
  const m = mini.firstChild;
  clearTimeout(miniTimer);
  if (kind === 'ok') {
    combo++; miss = 0;
    setPose(m, 'happy');
    m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop');
    if (combo === 3) sayMini('Combo 3! すごい！ 🔥');
    else if (combo === 5) sayMini('5 câu liền! てんさい！ 🌟');
    else if (combo > 5 && combo % 5 === 0) sayMini(`${combo} câu liền! 🔥`);
  } else if (kind === 'bad') {
    miss++; combo = 0;
    setPose(m, 'sad');
    m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake');
    if (miss === 2) sayMini('Không sao, từ từ thôi! だいじょうぶ 💪');
    else if (miss === 4) sayMini('Nghe lại 🔊 rồi đoán nhé!');
  }
  miniTimer = setTimeout(() => { if (m.isConnected) setPose(m, 'idle'); }, 1400);
}

// ---------- Vuốt ve & chạm ----------
const PAT_LINES = [['きもちいい〜', 'Dễ chịu quá~'], ['もっと もっと！', 'Nữa đi, nữa đi!'], ['うれしい！', 'Vui quá!']];
function hearts(el, n = 3) {
  for (let k = 0; k < n; k++) {
    const s = h('span', { class: 'heart-fx', 'aria-hidden': 'true', style: `left:${30 + Math.random() * 40}%;animation-delay:${k * 0.12}s` }, '❤️');
    el.append(s); setTimeout(() => s.remove(), 1400);
  }
}
const say = (bub, [jp, vi]) => { if (bub) bub.replaceChildren(h('b', { lang: 'ja' }, jp), ' — ', vi); if (store.settings().mochiVoice !== false && ttsSupported()) speak(jp); };
// Gắn tương tác: vuốt qua lại trên đầu = xoa đầu; chạm = nói; chạm nhanh 5 lần = nhột.
// opts.onChange(): gọi sau khi độ vui đổi (để vẽ lại thanh ❤️).
export function interact(el, bub, { onChange, after } = {}) {
  el.classList.add('pettable');
  let sx = 0, lastX = 0, dir = 0, flips = 0, moved = false, active = false, cool = 0, taps = [];
  el.addEventListener('pointerdown', e => {
    const r = el.getBoundingClientRect();
    active = e.clientY - r.top < r.height * 0.5;   // nửa trên = đầu
    sx = lastX = e.clientX; dir = 0; flips = 0; moved = false;
  });
  el.addEventListener('pointermove', e => {
    if (!active || e.buttons === 0 && e.pointerType === 'mouse') return;
    const dx = e.clientX - lastX;
    if (Math.abs(e.clientX - sx) > 8) moved = true;
    if (Math.abs(dx) < 6) return;
    const d = Math.sign(dx);
    if (dir && d !== dir) flips++;
    dir = d; lastX = e.clientX;
    if (flips >= 3 && Date.now() > cool) {
      cool = Date.now() + 1200; flips = 0;
      const r = pat(store.pet()); store.savePet();
      setPose(el, 'happy'); hearts(el, r.gain ? 3 : 1);
      say(bub, pick(PAT_LINES));
      onChange?.();
      setTimeout(() => { if (el.isConnected && el._pose === 'happy') setPose(el, moodPose()); after?.(); }, 1800);
    }
  });
  const end = () => { active = false; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', () => {
    if (moved) { moved = false; return; }   // vừa vuốt, không tính là chạm
    const now = Date.now();
    taps = taps.filter(t => now - t < 2000).concat(now);
    if (taps.length >= 5) {
      taps = [];
      setPose(el, 'happy'); el.classList.remove('tickle'); void el.offsetWidth; el.classList.add('tickle');
      hearts(el, 2); say(bub, ['くすぐったい！', 'Nhột quá!']);
    } else talk(el, bub);
    after?.();
    setTimeout(() => { if (el.isConnected && (el._pose === 'wave' || el._pose === 'happy')) setPose(el, moodPose()); }, 2200);
  });
}

// ---------- Kéo xương vào miệng để cho ăn ----------
// btn: nút cục xương; el: hình Mochi; feed(): hàm cho ăn. Chạm (không kéo) cũng cho ăn.
export function dragBone(btn, el, feed) {
  btn.classList.add('bone-btn');
  let ghost = null, sx = 0, sy = 0, down = false, dragging = false, near = false, prevPose = null;
  const mouth = () => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.5, rad: r.width * 0.38 }; };
  btn.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    sx = e.clientX; sy = e.clientY; down = true; dragging = false; near = false;
    btn.setPointerCapture?.(e.pointerId);
  });
  btn.addEventListener('pointermove', e => {
    if (!down) return;
    if (!dragging && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) {
      dragging = true; prevPose = el._pose;
      ghost = h('div', { class: 'bone-ghost', 'aria-hidden': 'true' }, '🦴');
      document.body.append(ghost); btn.classList.add('dragging');
    }
    if (!dragging) return;
    e.preventDefault();
    ghost.style.transform = `translate(${e.clientX - 22}px, ${e.clientY - 22}px)`;
    const m = mouth(), isNear = Math.hypot(e.clientX - m.x, e.clientY - m.y) < m.rad;
    if (isNear !== near) { near = isNear; setPose(el, near ? 'happy' : prevPose); el.classList.toggle('want', near); }
  });
  const finish = e => {
    down = false; btn.classList.remove('dragging'); el.classList.remove('want');
    if (!dragging) return;
    dragging = false;
    const g = ghost; ghost = null;
    if (near) {
      const m = mouth();
      g.style.transition = 'transform .25s ease-in, opacity .25s'; g.style.transform = `translate(${m.x - 22}px, ${m.y - 22}px) scale(.3)`; g.style.opacity = '0';
      setTimeout(() => g.remove(), 260);
      feed();
    } else {
      setPose(el, prevPose);
      const r = btn.getBoundingClientRect();
      g.style.transition = 'transform .3s ease-out'; g.style.transform = `translate(${r.left + r.width / 2 - 22}px, ${r.top + r.height / 2 - 22}px)`;
      setTimeout(() => g.remove(), 310);
    }
    btn._skipClick = true; setTimeout(() => { btn._skipClick = false; }, 50);
    e?.preventDefault?.();
  };
  btn.addEventListener('pointerup', finish);
  btn.addEventListener('pointercancel', () => { near = false; finish(); });
  btn.addEventListener('click', () => { if (btn._skipClick) return; feed(); });
}

// ---------- Làm theo lệnh ----------
// cmd: một lệnh trong js/commands.js. Trả về thời gian (ms) Mochi giữ dáng.
export function doCommand(el, cmd) {
  if (!el || !cmd) return 0;
  ['hop', 'spin', 'jumpup', 'runin', 'drop', 'tickle', 'shake'].forEach(c => el.classList.remove(c));
  void el.offsetWidth;
  if (cmd.id === 'spin') {
    setPose(el, 'back'); el.classList.add('spin');
    setTimeout(() => { if (el.isConnected) setPose(el, 'happy'); }, 650);
  } else {
    setPose(el, cmd.pose);
    if (cmd.anim) el.classList.add(cmd.anim);
    if (cmd.id === 'come') setTimeout(() => { if (el.isConnected) setPose(el, 'happy'); }, 900);
  }
  const hold = cmd.id === 'sleep' || cmd.id === 'down' ? 4000 : 2600;
  clearTimeout(el._cmdT);
  el._cmdT = setTimeout(() => { if (el.isConnected) { setPose(el, moodPose()); ['spin', 'jumpup', 'runin', 'drop'].forEach(c => el.classList.remove(c)); } }, hold);
  return hold;
}
// Không hiểu lệnh: nghiêng đầu ngạc nhiên.
export function confused(el) {
  if (!el) return;
  setPose(el, 'surprise'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
  clearTimeout(el._cmdT);
  el._cmdT = setTimeout(() => { if (el.isConnected) setPose(el, moodPose()); }, 2200);
}
