// Ảnh minh hoạ chụp thật (Open Images/Flickr, Wikimedia Commons). Xem data/photos.js và trang #/credits.
import { h } from './ui.js';
import { PHOTOS } from '../data/photos.js';

export const photoOf = key => PHOTOS[key] || null;
export const photoSrc = p => 'img/ph/' + p.f;

// cls: kiểu khung (ph-card, ph-thumb, ph-banner, ph-scene). Ảnh lỗi thì ẩn khung.
export function photo(key, cls = 'ph-card') {
  const p = photoOf(key);
  if (!p) return null;
  const img = h('img', { src: photoSrc(p), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });
  const box = h('div', { class: 'ph ' + cls }, img);
  img.addEventListener('error', () => box.remove(), { once: true });
  return box;
}
