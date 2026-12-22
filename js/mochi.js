// Hana — chú corgi đồng hành: hình + phụ kiện, lời nhắc, phản ứng khi chơi, chạm để nói.
import * as store from './storage.js';
import { h, pick } from './ui.js';
import { speak, ttsSupported } from './tts.js';
import { ITEM, happyNow, moodOf, wallet, isHungry, onXP, pat } from './pet.js';
import { eventsOn } from './events.js';

export const NAME = 'Hana';
// Hana gọi người học theo lựa chọn ở màn chào / Cài đặt: cô chủ, cậu chủ hoặc chủ nhân.
export const ADDRESS = { co: 'cô chủ', cau: 'cậu chủ', '': 'chủ nhân' };
export const chu = () => ADDRESS[store.settings().call] || ADDRESS[''];
export const Chu = () => { const c = chu(); return c[0].toUpperCase() + c.slice(1); };
export const xung = t => typeof t === 'string' ? t.replace(/\{chu\}/g, chu()).replace(/\{Chu\}/g, Chu()) : t;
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
  'hd-kagami': '<svg viewBox="0 0 60 50"><ellipse cx="30" cy="42" rx="26" ry="8" fill="#f4f1ea" stroke="#cfc6b6" stroke-width="2"/><ellipse cx="30" cy="30" rx="20" ry="9" fill="#fff" stroke="#cfc6b6" stroke-width="2"/><circle cx="30" cy="16" r="9" fill="#ff9a3c" stroke="#d9741d" stroke-width="2"/><path d="M30 7 q4 -6 9 -3" stroke="#4caf50" stroke-width="3" fill="none"/></svg>',
  'hd-pumpkin': '<svg viewBox="0 0 64 50"><path d="M32 10 q2 -9 9 -8" stroke="#4e7d2b" stroke-width="4" fill="none"/><ellipse cx="32" cy="30" rx="30" ry="19" fill="#ff8c1a" stroke="#c45f00" stroke-width="2"/><g stroke="#c45f00" stroke-width="2" fill="none"><path d="M20 13 Q14 30 20 48M44 13 Q50 30 44 48M32 11 V49"/></g><path d="M20 26 l5 5 l-8 0z M44 26 l-5 5 l8 0z" fill="#3b2310"/><path d="M22 38 q10 6 20 0 l-3 3 l-3 -2 l-4 3 l-4 -3 l-3 2z" fill="#3b2310"/></svg>',
  'hd-santa': '<svg viewBox="0 0 70 52"><path d="M6 42 Q20 6 46 4 Q62 6 64 26 L54 22 Q46 14 36 18 Q26 26 22 42Z" fill="#e63946" stroke="#9e1b28" stroke-width="2"/><rect x="2" y="38" width="48" height="12" rx="6" fill="#fff" stroke="#ddd" stroke-width="1.5"/><circle cx="62" cy="30" r="7" fill="#fff" stroke="#ddd" stroke-width="1.5"/></svg>',
  'hd-party': '<svg viewBox="0 0 44 56"><path d="M22 4 L40 52 H4Z" fill="#7ec8f2" stroke="#3f8fc0" stroke-width="2" stroke-linejoin="round"/><g fill="#ffd166"><path d="M22 4 L26 15 H18Z"/></g><path d="M14 30 L30 30 M10 42 L34 42" stroke="#ff8fb8" stroke-width="4"/><circle cx="22" cy="5" r="5" fill="#ff5d8f"/></svg>',
  'nk-xmas': '<svg viewBox="0 0 100 46"><defs><pattern id="pl" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#d62839"/><rect width="10" height="3" y="3.5" fill="#1f7a3a" opacity=".8"/><rect height="10" width="3" x="3.5" fill="#1f7a3a" opacity=".8"/></pattern></defs><path d="M3 5 Q50 24 97 5 L97 17 Q50 35 3 17Z" fill="url(#pl)" stroke="#7a1420" stroke-width="1.5"/><path d="M63 22 L57 44 L71 44 L76 20Z" fill="url(#pl)" stroke="#7a1420" stroke-width="1.5"/></svg>',
  'bd-aodai': '<svg viewBox="0 0 100 84"><path d="M14 0 H86 V44 Q86 82 50 82 Q14 82 14 44Z" fill="#d62839" stroke="#9e1b28" stroke-width="2"/><path d="M38 0 Q50 10 62 0" fill="none" stroke="#ffd166" stroke-width="3"/><g fill="#ffd166"><circle cx="50" cy="34" r="9"/><circle cx="34" cy="52" r="5"/><circle cx="66" cy="52" r="5"/><circle cx="50" cy="64" r="5"/></g><g fill="#d62839"><circle cx="50" cy="34" r="4"/></g></svg>',
  // Đồ ngày thường và Giáng sinh thêm sau
  'gl-star': '<svg viewBox="0 0 100 40"><g fill="rgba(255,209,70,.82)" stroke="#c98a00" stroke-width="3" stroke-linejoin="round"><path d="M27.0 2.0 L33.2 12.5 L45.1 15.1 L37.0 24.2 L38.2 36.4 L27.0 31.5 L15.8 36.4 L17.0 24.2 L8.9 15.1 L20.8 12.5Z"/><path d="M73.0 2.0 L79.2 12.5 L91.1 15.1 L83.0 24.2 L84.2 36.4 L73.0 31.5 L61.8 36.4 L63.0 24.2 L54.9 15.1 L66.8 12.5Z"/></g><path d="M42 17 Q50 11 58 17" stroke="#c98a00" stroke-width="3.5" fill="none"/></svg>',
  'gl-snow': '<svg viewBox="0 0 100 40"><g fill="rgba(200,235,255,.6)" stroke="#3f8fc0" stroke-width="3"><circle cx="27" cy="20" r="17"/><circle cx="73" cy="20" r="17"/></g><g stroke="#fff"><path d="M27 20L37.4 26.0M33.4 23.7L37.1 22.7M33.4 23.7L34.4 27.4M27 20L27.0 32.0M27.0 27.4L29.8 30.1M27.0 27.4L24.2 30.1M27 20L16.6 26.0M20.6 23.7L19.6 27.4M20.6 23.7L16.9 22.7M27 20L16.6 14.0M20.6 16.3L16.9 17.3M20.6 16.3L19.6 12.6M27 20L27.0 8.0M27.0 12.6L24.2 9.9M27.0 12.6L29.8 9.9M27 20L37.4 14.0M33.4 16.3L34.4 12.6M33.4 16.3L37.1 17.3" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M73 20L83.4 26.0M79.4 23.7L83.1 22.7M79.4 23.7L80.4 27.4M73 20L73.0 32.0M73.0 27.4L75.8 30.1M73.0 27.4L70.2 30.1M73 20L62.6 26.0M66.6 23.7L65.6 27.4M66.6 23.7L62.9 22.7M73 20L62.6 14.0M66.6 16.3L62.9 17.3M66.6 16.3L65.6 12.6M73 20L73.0 8.0M73.0 12.6L70.2 9.9M73.0 12.6L75.8 9.9M73 20L83.4 14.0M79.4 16.3L80.4 12.6M79.4 16.3L83.1 17.3" stroke-width="2.4" stroke-linecap="round" fill="none"/></g><path d="M44 17 Q50 11 56 17" stroke="#3f8fc0" stroke-width="3.5" fill="none"/></svg>',
  'nk-tie': '<svg viewBox="0 0 60 60"><path d="M30 12 L6 4 L12 22 L25 21Z M30 12 L54 4 L48 22 L35 21Z" fill="#fff" stroke="#b9c4d4" stroke-width="1.8" stroke-linejoin="round"/><path d="M23 11 H37 L35 22 H25Z" fill="#33508f" stroke="#1f3565" stroke-width="1.5"/><path d="M25 22 H35 L41 49 L30 58 L19 49Z" fill="#4468b8" stroke="#1f3565" stroke-width="1.5" stroke-linejoin="round"/><path d="M23 33 L36 28 M21 43 L39 36" stroke="#ffd166" stroke-width="2.8"/></svg>',
  'nk-pine': '<svg viewBox="0 0 100 46"><g fill="#2e8b57" stroke="#1f6b40" stroke-width="1.2"><circle cx="5" cy="7.1" r="7"/><circle cx="14" cy="11.4" r="7"/><circle cx="23" cy="14.7" r="7"/><circle cx="32" cy="17.1" r="7"/><circle cx="41" cy="18.5" r="7"/><circle cx="50" cy="19.0" r="7"/><circle cx="59" cy="18.5" r="7"/><circle cx="68" cy="17.1" r="7"/><circle cx="77" cy="14.7" r="7"/><circle cx="86" cy="11.4" r="7"/><circle cx="95" cy="7.1" r="7"/></g><g fill="#e63946"><circle cx="10" cy="10.6" r="2.4"/><circle cx="22" cy="12.4" r="2.4"/><circle cx="33" cy="19.3" r="2.4"/><circle cx="67" cy="19.3" r="2.4"/><circle cx="78" cy="12.4" r="2.4"/><circle cx="90" cy="10.6" r="2.4"/></g><path d="M50 25 L34 16 Q29 25 35 36Z M50 25 L66 16 Q71 25 65 36Z" fill="#e63946" stroke="#9e1b28" stroke-width="1.5"/><circle cx="50" cy="29" r="7.5" fill="#ffd166" stroke="#c99400" stroke-width="2"/><circle cx="50" cy="32" r="1.6" fill="#8a6500"/></svg>',
  'hd-cap': '<svg viewBox="0 0 80 48"><path d="M12 36 Q10 6 38 5 Q64 5 64 36Z" fill="#4f86c6" stroke="#2c5f99" stroke-width="2"/><path d="M38 5 Q30 20 31 36 M38 5 Q48 18 49 36" stroke="#2c5f99" stroke-width="1.5" fill="none"/><path d="M10 34 Q38 28 64 34 Q78 37 79 43 Q50 40 12 42Z" fill="#33508f" stroke="#1f3565" stroke-width="2" stroke-linejoin="round"/><circle cx="38" cy="5" r="3" fill="#ffd166"/><circle cx="40" cy="21" r="8" fill="#fff"/><text x="40" y="25" font-size="11" font-weight="700" fill="#d62839" text-anchor="middle">花</text></svg>',
  'hd-straw': '<svg viewBox="0 0 110 48"><ellipse cx="55" cy="36" rx="53" ry="10" fill="#f0cd7a" stroke="#b98a35" stroke-width="2"/><path d="M28 36 Q26 6 55 5 Q84 6 82 36 Q55 42 28 36Z" fill="#f7dc94" stroke="#b98a35" stroke-width="2"/><path d="M28 27 Q55 34 82 27 L82 35 Q55 42 28 35Z" fill="#e63946"/><g stroke="#d9b05a" stroke-width="1.2" fill="none"><path d="M33 17 Q55 23 77 17M8 36 Q30 43 55 43 Q80 43 102 36"/></g></svg>',
  'hd-reindeer': '<svg viewBox="0 0 100 56"><g stroke="#8b5a2b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M28 48 Q24 32 14 24 Q8 16 10 7 M21 30 Q28 22 26 10 M14 22 L3 19"/><path d="M72 48 Q76 32 86 24 Q92 16 90 7 M79 30 Q72 22 74 10 M86 22 L97 19"/></g><path d="M16 50 Q50 38 84 50" stroke="#e63946" stroke-width="6" fill="none" stroke-linecap="round"/><g fill="#2e8b57"><path d="M50 43 q-10 -9 -14 -1 q5 7 14 1z M50 43 q10 -9 14 -1 q-5 7 -14 1z"/></g><circle cx="50" cy="42" r="4" fill="#ffd166" stroke="#c99400"/></svg>',
  'bd-sailor': '<svg viewBox="0 0 100 84"><path d="M8 0 H92 V40 Q92 82 50 82 Q8 82 8 40Z" fill="#fff" stroke="#cfd6e2" stroke-width="2"/><path d="M8 0 H92 V14 L50 42 L8 14Z" fill="#2b4d9b" stroke="#1f3565" stroke-width="2"/><path d="M12 9 L50 34 L88 9" stroke="#fff" stroke-width="2.5" fill="none"/><path d="M50 40 L32 32 Q28 44 34 52Z M50 40 L68 32 Q72 44 66 52Z M50 40 L42 66 L50 60 L58 66Z" fill="#e63946" stroke="#9e1b28" stroke-width="1.5"/><circle cx="50" cy="42" r="5" fill="#ff6b77"/></svg>',
  'bd-happi': '<svg viewBox="0 0 100 84"><path d="M8 0 H92 V40 Q92 82 50 82 Q8 82 8 40Z" fill="#2b4d9b" stroke="#1b3370" stroke-width="2"/><path d="M36 0 L46 81 H54 L64 0 H54 L50 40 L46 0Z" fill="#f5f0e4" stroke="#1b3370" stroke-width="1.5"/><g fill="none" stroke="#fff" stroke-width="2.5"><path d="M12 54 q7 -9 14 0 q7 -9 14 0 M60 54 q7 -9 14 0 q7 -9 14 0"/></g><circle cx="26" cy="28" r="11" fill="#e63946"/><text x="26" y="33" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">祭</text><circle cx="75" cy="28" r="7" fill="none" stroke="#ffd166" stroke-width="2.5"/></svg>',
  'bd-santa': '<svg viewBox="0 0 100 84"><path d="M8 0 H92 V40 Q92 82 50 82 Q8 82 8 40Z" fill="#d62839" stroke="#9e1b28" stroke-width="2"/><path d="M8 0 H92 V9 Q50 20 8 9Z" fill="#fff"/><rect x="44" y="12" width="12" height="70" rx="5" fill="#fff"/><path d="M10 48 Q50 58 90 48 L87 60 Q50 70 13 60Z" fill="#2b2b33"/><rect x="39" y="49" width="22" height="18" rx="3" fill="#ffd166" stroke="#c99400" stroke-width="2"/><rect x="45" y="54" width="10" height="8" fill="#2b2b33"/><g fill="#2b2b33"><circle cx="50" cy="25" r="3"/><circle cx="50" cy="37" r="3"/></g></svg>',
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

// ---------- Dịp lễ đang diễn ra ----------
let evCache = { day: '', list: [] };
export function activeEvents() {
  const s = store.settings();
  if (s.mochiEvents === false) return [];
  const d = new Date(), k = d.toDateString() + '|' + (s.birthday || '');
  if (evCache.day !== k) evCache = { day: k, list: eventsOn(d, s.birthday) };
  return evCache.list;
}
// Mũ theo dịp: chỉ đội khi Hana chưa đội gì (không đè đồ Hân chọn).
const eventHead = () => activeEvents().find(e => e.head)?.head || null;

// ---------- Hình Hana ----------
// equip: { hp, glasses, neck, head, body } (mặc định là đồ đang mặc).
export function mochiEl(pose = 'idle', { size = 120, equip, cls = '', noEvent = false } = {}) {
  const el = h('div', { class: 'mochi ' + cls, style: `width:${size}px` });
  el._equip = equip; el._noEvent = noEvent;
  setPose(el, pose);
  return el;
}
// Mũ đội trên đỉnh đầu: [bề ngang so với chỗ đội, hạ xuống bao nhiêu %].
const WIDE = ['bd-sailor', 'bd-happi', 'bd-santa']; // áo rộng hơn yếm
const HATS = { 'hd-kagami': [1.45, 4], 'hd-pumpkin': [1.45, 4], 'hd-santa': [1.45, 4], 'hd-party': [0.9, 4], 'hd-cap': [2.1, 8], 'hd-straw': [2.3, 7], 'hd-reindeer': [2, 5] };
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
  const head = eq.head || (el._noEvent ? null : eventHead());
  const headLayer = head === 'hd-crown' ? layer(head, A.top, -60)
    : HATS[head] ? (A.top ? layer(head, [A.top[0], A.top[1] + HATS[head][1], A.top[2] * HATS[head][0], A.top[3] || 0], -62) : null)
    : head === 'hd-sakura' ? (A.head ? layer(head, [A.head[0] + A.head[2] * 0.42, A.head[1] - 6, 14], -50) : null)
      : layer(head, A.head, -50);
  const body = A.nocape && eq.body === 'bd-cape' ? null : eq.body;
  el.replaceChildren(...[
    body === 'bd-cape' && A.neck ? layer(body, [A.neck[0], A.neck[1] - 1, A.neck[2] * 1.9], -4, 'z-index:0') : null,
    body === 'bd-cape' && A.neck && !eq.neck ? layer('bd-cape-front', A.neck, -28) : null,
    img,
    body && body !== 'bd-cape' ? layer(body, A.chest && (WIDE.includes(body) ? [A.chest[0], A.chest[1] - 1, A.chest[2] * 1.32] : A.chest), -20) : null,
    layer(eq.neck, A.neck && (eq.neck === 'nk-bow' ? [A.neck[0], A.neck[1], A.neck[2] * 0.55] : eq.neck === 'nk-tie' ? [A.neck[0], A.neck[1] + 1, A.neck[2] * 0.48] : A.neck), eq.neck === 'nk-tie' ? -14 : -28),
    layer(eq.glasses, A.eyes, -50),
    headLayer,
  ].filter(Boolean));
}
const poseLabel = { idle: 'đang cười', happy: 'vui', sad: 'buồn', sleep: 'đang ngủ', eat: 'đang ăn', wave: 'vẫy tay', run: 'đang chạy', down: 'nằm', paw: 'bắt tay', back: 'quay lưng', jump: 'nhảy', surprise: 'ngạc nhiên' };

// ---------- Bong bóng lời nói ----------
export function bubble(text, cls = '') { return h('div', { class: 'mochi-bubble ' + cls, role: 'status' }, text); }

// Câu tiếng Nhật ngắn khi chạm vào Hana.
export const PHRASES = [
  ['ごしゅじんさま、がんばって！', '{Chu} cố lên nha!'], ['すごい！ ワン！', '{Chu} giỏi quá, gâu!'], ['いっしょに べんきょう しよう！', 'Mình cùng học nha {chu}!'],
  ['ごしゅじんさま、だいすき！', 'Hana thương {chu} nhất!'], ['あと すこし！', 'Chút xíu nữa thôi ạ!'], ['だいじょうぶ！ ワン！', 'Không sao đâu, có Hana đây!'],
  ['こんにちは、ごしゅじんさま！', 'Chào {chu} ạ!'], ['わんわん！', 'Gâu gâu! (vẫy đuôi)'], ['まいにち すこしずつ！', 'Mỗi ngày một chút nha {chu}!'],
  ['あそぼう！', 'Chơi với Hana nha!'], ['なでて！', 'Xoa đầu Hana đi ạ~'], ['いい こ に する！', 'Hana sẽ ngoan mà!'],
];
export function talk(el, bub) {
  const [jp, vi] = pick(PHRASES);
  setPose(el, 'wave'); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
  if (bub) bub.replaceChildren(h('b', { lang: 'ja' }, jp), ' — ', xung(vi));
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
  const hi = hour < 11 ? 'おはよう！ Chào buổi sáng' : hour < 14 ? 'Chào buổi trưa' : hour < 18 ? 'Chào buổi chiều' : 'こんばんは！ Chào buổi tối';
  const out = activeEvents().map(e => e.id === 'bday' ? `🎂 ${e.jp} Chúc mừng sinh nhật ${chu()} ${ctx.name}! ${NAME} có quà là nón sinh nhật nè, ${chu()} đội thử nha 🎉` : `${e.deco[0]} ${e.jp} — ${Chu()} ơi, ${e.vi} 🐾`);
  if (!ctx.todayCount && ctx.streak > 0) out.push(`${Chu()} ơi, hôm nay mình học chút xíu để giữ chuỗi 🔥 ${ctx.streak} ngày nha! ${NAME} ngồi chờ nè 🐾`);
  if (hap < 35) out.push(`Ẳng ẳng… ${NAME} nhớ ${chu()} lắm. Lâu rồi mình chưa học cùng nhau, chơi với ${NAME} một lượt nha? 🥺`);
  if (isHungry(p) && money >= 10) out.push(`Bụng ${NAME} kêu ọt ọt rồi… ${chu()} cho ${NAME} một cục xương 🦴 được không ạ?`);
  if (ctx.due) out.push(`${Chu()} ơi, có ${ctx.due} thẻ tới giờ ôn rồi. Ôn 5 phút với ${NAME} thôi là nhớ lâu lắm đó!`);
  if (ctx.xp >= ctx.goal) out.push(`${Chu()} đạt mục tiêu hôm nay rồi! ${NAME} vẫy đuôi tít mù luôn nè 🎉`);
  else if (ctx.xp > 0) out.push(`Còn ${ctx.goal - ctx.xp} XP nữa là đạt mục tiêu rồi. ${Chu()} cố lên, ${NAME} cổ vũ nè! 📣`);
  if (!out.length || hour >= 22) out.push(hour >= 22 ? `Khuya rồi ${chu()} ơi, học xíu rồi đi ngủ sớm với ${NAME} nha 😴` : `${hi}, ${chu()} ${ctx.name}! Gâu gâu~ Hôm nay mình học gì đây ạ?`);
  out.push(`${Chu()} chạm vào ${NAME} đi, ${NAME} nói tiếng Nhật cho nghe nè!`, `${Chu()} xoa đầu ${NAME} đi ạ~ (vuốt qua lại trên đầu) 🥰`, `Kéo cục xương 🦴 thả vào miệng ${NAME} nha, ${NAME} há miệng chờ rồi nè!`);
  return out;
}

// Lời theo kết quả lượt chơi.
export function resultLine(stars, name) {
  return [
    ['sad', `Không sao đâu ${chu()}! ${NAME} ở đây mà. Mình ôn mấy từ bên dưới rồi thử lại nha 🐾`],
    ['wave', `${Chu()} làm khá lắm rồi! Chơi lại với ${NAME} để lên 2–3 sao nha!`],
    ['happy', `${Chu()} giỏi quá! ${NAME} vui đến mức vẫy đuôi không ngừng luôn! ワン！`],
    ['eat', `すごい！ ${Chu()} là số một! ${NAME} xin được thưởng cục xương nha 🦴`],
  ][stars];
}

// Cộng độ vui khi có XP (gọi từ rewards).
export function petOnXP(xp) { try { onXP(store.pet(), xp); store.savePet(); } catch { /* */ } }

// ---------- Hana nhỏ trên thanh trên khi đang chơi / làm bài ----------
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
  if (show) mini.replaceChildren(mochiEl('idle', { size: 32, cls: 'tiny' }));
  else { mini.replaceChildren(); miniBub?.remove(); miniBub = null; }
}
function sayMini(text) {
  text = xung(text);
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
    if (combo === 3) sayMini('Combo 3! すごい！ ワン！ 🔥');
    else if (combo === 5) sayMini('5 câu liền! {Chu} thiên tài! 🌟');
    else if (combo > 5 && combo % 5 === 0) sayMini(`${combo} câu liền! Gâu gâu! 🔥`);
  } else if (kind === 'bad') {
    miss++; combo = 0;
    setPose(m, 'sad');
    m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake');
    if (miss === 2) sayMini('だいじょうぶ！ Từ từ thôi {chu} 🐾');
    else if (miss === 4) sayMini('{Chu} nghe lại 🔊 nha, Hana tin {chu}!');
  }
  miniTimer = setTimeout(() => { if (m.isConnected) setPose(m, 'idle'); }, 1400);
}

// ---------- Vuốt ve & chạm ----------
const PAT_LINES = [['きもちいい〜', 'Dễ chịu quá {chu} ơi~'], ['もっと もっと！', 'Nữa đi ạ, nữa đi ạ!'], ['うれしい！ ワン！', 'Hana vui quá!'], ['ごしゅじんさま、だいすき！', 'Hana thương {chu} nhất!']];
function hearts(el, n = 3) {
  for (let k = 0; k < n; k++) {
    const s = h('span', { class: 'heart-fx', 'aria-hidden': 'true', style: `left:${30 + Math.random() * 40}%;animation-delay:${k * 0.12}s` }, '❤️');
    el.append(s); setTimeout(() => s.remove(), 1400);
  }
}
const say = (bub, [jp, vi]) => { if (bub) bub.replaceChildren(h('b', { lang: 'ja' }, jp), ' — ', xung(vi)); if (store.settings().mochiVoice !== false && ttsSupported()) speak(jp); };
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
      hearts(el, 2); say(bub, ['くすぐったい！ ワン！', 'Nhột quá {chu} ơi, hihi!']);
    } else talk(el, bub);
    after?.();
    setTimeout(() => { if (el.isConnected && (el._pose === 'wave' || el._pose === 'happy')) setPose(el, moodPose()); }, 2200);
  });
}

// ---------- Kéo xương vào miệng để cho ăn ----------
// btn: nút cục xương; el: hình Hana; feed(): hàm cho ăn. Chạm (không kéo) cũng cho ăn.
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
// cmd: một lệnh trong js/commands.js. Trả về thời gian (ms) Hana giữ dáng.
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
