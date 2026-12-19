// Ảnh minh hoạ: bộ Fluent Emoji 3D của Microsoft (MIT, img/fx/LICENSE), chuyển sẵn sang WebP 160px.
// Cờ quốc gia không có trong bộ này nên vẽ riêng bằng SVG. Ảnh lỗi thì hiện emoji chữ của máy.
import { h } from './ui.js';

const FLAGS = { '🇯🇵': 'flag-jp.svg', '🇻🇳': 'flag-vn.svg', '🇬🇧': 'flag-gb.svg' };
const code = g => [...g.replace(/\ufe0f/g, '')].map(c => c.codePointAt(0).toString(16)).join('-');
export const picSrc = g => 'img/fx/' + (FLAGS[g] || code(g) + '.webp');

// Một hình. size: chiều cao (px). alt rỗng vì nghĩa đã có ở chữ bên cạnh.
export function pic(g, { size = 48, cls = '' } = {}) {
  const img = h('img', { class: 'pic ' + cls, src: picSrc(g), alt: '', width: size, height: size, loading: 'lazy', decoding: 'async', draggable: 'false' });
  img.addEventListener('error', () => img.replaceWith(h('span', { class: 'pic-fallback ' + cls, style: `font-size:${Math.round(size * 0.8)}px` }, g)), { once: true });
  return img;
}

// Chuỗi "🍎 🍊" → nhóm hình.
export const picList = s => String(s || '').split(/\s+/).filter(Boolean);
export function pics(s, opts = {}) {
  const list = picList(s);
  if (!list.length) return null;
  return h('span', { class: 'pics ' + (opts.cls || ''), 'aria-hidden': 'true' }, list.map(g => pic(g, opts)));
}
