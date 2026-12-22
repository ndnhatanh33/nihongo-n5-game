import { settings } from './storage.js';
import { speak, ttsSupported } from './tts.js';
import { VOCAB, LESSONS, itemById } from './data.js';

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

// Thay nội dung phần tử, bỏ qua null/false (tránh hiện chữ "null").
export function mount(el, ...kids) { el.replaceChildren(...kids.flat().filter(k => k != null && k !== false)); return el; }

// Giữ dấu ～ dính với chữ liền nó khi xuống dòng (～ / ています → ～ています).
export const glue = s => s.replace(/([^\s・、。/]?)([～〜])/g, (m, a, w) => (a ? a + '\u2060' : '') + w + '\u2060');

export const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sample = (arr, n) => shuffle(arr).slice(0, n);
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];

// Đáp án nhiễu: n phần tử khác correct theo key (không trùng hiển thị).
export function options(correct, pool, n = 4, key = x => x) {
  const seen = new Set([key(correct)]);
  const out = [correct];
  for (const x of shuffle(pool)) { if (out.length >= n) break; const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } }
  return shuffle(out);
}

// Lấy đủ min từ vựng: ưu tiên bài đã chọn, thiếu thì lấy thêm bài trước đó.
export function vocabPool(lessons, min = 4, filter = () => true) {
  let pool = VOCAB.filter(v => lessons.includes(v.lesson) && filter(v));
  if (pool.length < min) {
    const maxL = Math.max(...lessons);
    const extra = VOCAB.filter(v => !lessons.includes(v.lesson) && v.lesson <= maxL && filter(v));
    pool = pool.concat(shuffle(extra).slice(0, min - pool.length));
  }
  if (pool.length < min) pool = pool.concat(shuffle(VOCAB.filter(v => !pool.includes(v) && filter(v))).slice(0, min - pool.length));
  return pool;
}

export function speakBtn(text, label = '🔊') {
  if (!ttsSupported()) return null;
  return h('button', { class: 'icon-btn speak', type: 'button', 'aria-label': 'Nghe phát âm', onclick: e => { e.stopPropagation(); speak(text); } }, label);
}

// Hiển thị một từ: kanji (nếu có) + kana + romaji (tuỳ cài đặt).
export function jpWord(v, { big = false, showKanji = true } = {}) {
  const r = settings().romaji;
  return h('div', { class: 'jp-word' + (big ? ' big' : '') },
    showKanji && v.kanji ? h('div', { class: 'jp-main', lang: 'ja' }, v.kanji) : null,
    h('div', { class: showKanji && v.kanji ? 'jp-reading' : 'jp-main', lang: 'ja' }, v.kana),
    r && v.romaji ? h('div', { class: 'romaji' }, v.romaji) : null,
  );
}

export function lessonLabel(lessons) {
  const s = [...lessons].sort((a, b) => a - b);
  if (s.length === LESSONS.length) return `Tất cả ${LESSONS.length} bài`;
  const parts = []; let start = s[0], prev = s[0];
  for (let i = 1; i <= s.length; i++) {
    if (s[i] === prev + 1) { prev = s[i]; continue; }
    parts.push(start === prev ? `${start}` : `${start}–${prev}`);
    start = prev = s[i];
  }
  return 'Bài ' + parts.join(', ');
}

export function toast(msg, ms = 1800) {
  const t = h('div', { class: 'toast', role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, ms);
}

export function progressBar(cur, total) {
  return h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': cur, 'aria-valuemax': total },
    h('div', { class: 'progress-fill', style: `width:${(cur / total) * 100}%` }));
}

export function starsFor(score, total) {
  const p = total ? score / total : 0;
  return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.4 ? 1 : 0;
}

export function itemLabel(id) {
  const it = itemById(id);
  if (!it) return id;
  if (it.tokens) return `${it.tokens.join(' ')} — ${it.vi}`;
  if (it.vi) return `${it.kanji ? it.kanji + ' · ' : ''}${it.kana} — ${it.vi}`;
  return `${it.kana} — ${it.romaji}`;
}
