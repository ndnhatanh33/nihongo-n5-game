// Phòng của Mochi: nền + đồ trang trí (SVG tự vẽ), đặt phía sau Mochi.
import { h } from './ui.js';

const BG = {
  // Phòng tatami: tường + cửa shoji + sàn chiếu
  'bg-tatami': `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice"><rect width="200" height="160" fill="#f6ead2"/>
    <g fill="#fffaf0" stroke="#b08a5a" stroke-width="2.5"><rect x="14" y="12" width="70" height="78"/><rect x="116" y="12" width="70" height="78"/></g>
    <g stroke="#c9a77a" stroke-width="1.2"><path d="M37 12V90M61 12V90M14 38H84M14 64H84M139 12V90M163 12V90M116 38H186M116 64H186"/></g>
    <rect y="96" width="200" height="64" fill="#cbd593"/><rect y="94" width="200" height="5" fill="#8f6a3e"/>
    <g stroke="#9fae62" stroke-width="2"><path d="M0 128H200M66 99V160M134 99V160"/></g>
    <g stroke="#b9c47c" stroke-width=".7" opacity=".8"><path d="M0 106H200M0 114H200M0 121H200M0 136H200M0 144H200M0 152H200"/></g></svg>`,
  // Công viên hoa anh đào
  'bg-sakura': `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sk" x2="0" y2="1"><stop offset="0" stop-color="#ffe0ec"/><stop offset="1" stop-color="#fff5f8"/></linearGradient></defs>
    <rect width="200" height="160" fill="url(#sk)"/><rect y="108" width="200" height="52" fill="#bfe3a8"/><path d="M0 108 Q100 98 200 108" fill="#cdeab7"/>
    <path d="M22 112 L28 52 M28 70 Q12 58 6 46 M28 62 Q40 48 52 44" stroke="#7a4b35" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M178 112 L172 56 M172 74 Q188 60 196 50 M172 64 Q160 52 148 48" stroke="#7a4b35" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g fill="#ffb7cf"><circle cx="10" cy="44" r="13"/><circle cx="30" cy="38" r="16"/><circle cx="52" cy="42" r="13"/><circle cx="20" cy="58" r="11"/><circle cx="190" cy="48" r="13"/><circle cx="170" cy="40" r="16"/><circle cx="148" cy="46" r="13"/><circle cx="182" cy="62" r="11"/></g>
    <g fill="#ff8fb8"><circle cx="34" cy="34" r="3"/><circle cx="16" cy="48" r="3"/><circle cx="166" cy="36" r="3"/><circle cx="186" cy="52" r="3"/></g>
    <g fill="#ffc9db"><circle cx="80" cy="30" r="2.5"/><circle cx="110" cy="58" r="2"/><circle cx="130" cy="24" r="2.5"/><circle cx="92" cy="84" r="2"/><circle cx="64" cy="92" r="2"/><circle cx="140" cy="86" r="2.5"/></g></svg>`,
  // Bãi biển
  'bg-beach': `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice"><rect width="200" height="160" fill="#bfe6ff"/>
    <circle cx="166" cy="30" r="15" fill="#ffd95a"/><g fill="#fff" opacity=".9"><ellipse cx="44" cy="28" rx="18" ry="7"/><ellipse cx="58" cy="24" rx="12" ry="7"/><ellipse cx="120" cy="40" rx="14" ry="5"/></g>
    <rect y="78" width="200" height="34" fill="#4fb3e0"/><path d="M0 84 Q12 80 24 84 T48 84 T72 84 T96 84 T120 84 T144 84 T168 84 T192 84 T216 84" stroke="#e8f7ff" stroke-width="2" fill="none"/>
    <path d="M0 108 Q50 100 100 106 T200 104 V160 H0Z" fill="#f6dfa4"/><g fill="#e8c983"><circle cx="30" cy="132" r="1.5"/><circle cx="80" cy="146" r="1.5"/><circle cx="150" cy="128" r="1.5"/><circle cx="176" cy="150" r="1.5"/></g>
    <path d="M182 150 l6 -10 l6 10 z" fill="#ff8fa3"/></svg>`,
  // Núi Phú Sĩ đêm trăng
  'bg-fuji': `<svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="nt" x2="0" y2="1"><stop offset="0" stop-color="#141b3d"/><stop offset="1" stop-color="#36447a"/></linearGradient></defs>
    <rect width="200" height="160" fill="url(#nt)"/><circle cx="160" cy="30" r="13" fill="#fff6c8"/><circle cx="166" cy="26" r="12" fill="#1a2248"/>
    <g fill="#fff"><circle cx="20" cy="20" r="1"/><circle cx="60" cy="12" r="1.3"/><circle cx="96" cy="26" r="1"/><circle cx="130" cy="10" r="1.2"/><circle cx="186" cy="56" r="1"/><circle cx="36" cy="50" r="1"/></g>
    <path d="M10 120 L84 44 Q100 36 116 44 L190 120Z" fill="#5d72ad"/><path d="M84 44 Q100 36 116 44 L128 56 L118 54 L110 60 L100 52 L90 60 L82 54 L72 56Z" fill="#f3f6ff"/>
    <rect y="116" width="200" height="44" fill="#22305a"/><path d="M0 120 Q100 112 200 120 V126 H0Z" fill="#2c3d6e"/></svg>`,
};

const ITEMS = {
  'rm-zabuton': '<svg viewBox="0 0 100 34"><ellipse cx="50" cy="20" rx="48" ry="13" fill="#7b4fa0"/><ellipse cx="50" cy="16" rx="46" ry="12" fill="#a06cc8"/><circle cx="50" cy="16" r="3" fill="#e9d5ff"/></svg>',
  'rm-rug': '<svg viewBox="0 0 100 30"><ellipse cx="50" cy="16" rx="49" ry="13" fill="#ff9fbf"/><ellipse cx="50" cy="16" rx="38" ry="9" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3"/></svg>',
  'rm-plant': '<svg viewBox="0 0 60 90"><path d="M30 52 C10 40 6 20 16 8 C24 22 30 34 30 52Z" fill="#4caf50"/><path d="M30 52 C50 40 56 20 44 6 C36 22 30 34 30 52Z" fill="#66bb6a"/><path d="M30 54 C22 36 26 22 30 14 C34 22 38 36 30 54Z" fill="#81c784"/><path d="M14 52 H46 L42 86 H18Z" fill="#d9825b" stroke="#a85a38" stroke-width="2"/><rect x="11" y="50" width="38" height="8" rx="3" fill="#e89a72" stroke="#a85a38" stroke-width="2"/></svg>',
  'rm-kotatsu': '<svg viewBox="0 0 110 70"><rect x="6" y="10" width="98" height="10" rx="3" fill="#a86b3c" stroke="#6e4220" stroke-width="2"/><path d="M4 20 Q55 32 106 20 L110 60 Q55 72 0 60Z" fill="#e85d6a" stroke="#b23a46" stroke-width="2"/><g stroke="#ffd1d6" stroke-width="2"><path d="M14 30 L10 60M34 34 L32 64M56 35 V66M78 34 L80 64M98 30 L102 60"/></g><circle cx="40" cy="6" r="6" fill="#ff9a3c"/><circle cx="54" cy="6" r="6" fill="#ffa94d"/></svg>',
  'rm-hina': '<svg viewBox="0 0 90 80"><rect x="2" y="60" width="86" height="18" fill="#d62839"/><rect x="2" y="56" width="86" height="6" fill="#222"/><g><path d="M14 58 L24 28 L34 58Z" fill="#2c3e8a"/><circle cx="24" cy="24" r="8" fill="#fff3e6"/><path d="M17 20 Q24 10 31 20Z" fill="#111"/></g><g><path d="M54 58 L66 28 L78 58Z" fill="#e63946"/><circle cx="66" cy="24" r="8" fill="#fff3e6"/><path d="M58 22 Q66 12 74 22 L72 18 Q66 8 60 18Z" fill="#111"/><circle cx="66" cy="13" r="2.5" fill="#ffd166"/></g></svg>',
  'rm-bowl': '<svg viewBox="0 0 80 50"><ellipse cx="40" cy="16" rx="34" ry="8" fill="#fff8e7"/><path d="M6 16 Q40 30 74 16 Q72 44 40 46 Q8 44 6 16Z" fill="#e85d8a" stroke="#b23a62" stroke-width="2"/><text x="40" y="38" font-size="12" font-weight="700" fill="#fff" text-anchor="middle">モチ</text><path d="M30 10 l10 -6 l10 6" stroke="#c9a77a" stroke-width="3" fill="none"/></svg>',
  'rm-daruma': '<svg viewBox="0 0 70 80"><ellipse cx="35" cy="46" rx="31" ry="32" fill="#d62839" stroke="#9e1b28" stroke-width="2"/><ellipse cx="35" cy="38" rx="19" ry="17" fill="#fff3e6"/><circle cx="28" cy="36" r="5" fill="#fff" stroke="#222" stroke-width="2"/><circle cx="28" cy="36" r="2.5" fill="#222"/><circle cx="42" cy="36" r="5" fill="#fff" stroke="#222" stroke-width="2"/><path d="M28 47 Q35 51 42 47" stroke="#222" stroke-width="2" fill="none"/><path d="M22 60 Q35 66 48 60" stroke="#ffd166" stroke-width="3" fill="none"/></svg>',
  'rm-maneki': '<svg viewBox="0 0 70 86"><ellipse cx="35" cy="62" rx="24" ry="22" fill="#fff" stroke="#3b2a20" stroke-width="2"/><circle cx="35" cy="32" r="20" fill="#fff" stroke="#3b2a20" stroke-width="2"/><path d="M18 20 L16 6 L28 14Z M52 20 L54 6 L42 14Z" fill="#fff" stroke="#3b2a20" stroke-width="2"/><path d="M50 40 Q66 30 60 14" stroke="#3b2a20" stroke-width="2" fill="#fff"/><circle cx="60" cy="14" r="6" fill="#fff" stroke="#3b2a20" stroke-width="2"/><path d="M27 30 q3 -3 6 0 M37 30 q3 -3 6 0" stroke="#3b2a20" stroke-width="2" fill="none"/><path d="M15 50 Q35 58 55 50" stroke="#d62839" stroke-width="4" fill="none"/><circle cx="35" cy="56" r="5" fill="#ffd166" stroke="#c99400" stroke-width="1.5"/><ellipse cx="35" cy="72" rx="10" ry="7" fill="#ffd166" stroke="#c99400" stroke-width="1.5"/><text x="35" y="75" font-size="7" font-weight="700" fill="#9e1b28" text-anchor="middle">千万</text></svg>',
  'rm-lantern': '<svg viewBox="0 0 50 90"><path d="M25 0 V10" stroke="#3b2a20" stroke-width="2"/><rect x="14" y="10" width="22" height="6" rx="2" fill="#222"/><ellipse cx="25" cy="44" rx="20" ry="28" fill="#e63946"/><g stroke="#b5202d" stroke-width="1.5" fill="none"><ellipse cx="25" cy="44" rx="20" ry="8"/><ellipse cx="25" cy="30" rx="18" ry="6"/><ellipse cx="25" cy="58" rx="18" ry="6"/></g><text x="25" y="49" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">祭</text><rect x="14" y="70" width="22" height="6" rx="2" fill="#222"/><path d="M25 76 V88" stroke="#ffd166" stroke-width="2"/></svg>',
  'rm-furin': '<svg viewBox="0 0 50 90"><path d="M25 0 V14" stroke="#3b2a20" stroke-width="1.5"/><path d="M8 34 Q8 14 25 14 Q42 14 42 34Z" fill="rgba(190,230,255,.85)" stroke="#5aa9d6" stroke-width="2"/><g fill="#e63946"><circle cx="18" cy="26" r="3"/><circle cx="32" cy="24" r="2.5"/></g><path d="M25 34 V52" stroke="#3b2a20" stroke-width="1.5"/><rect x="16" y="52" width="18" height="30" rx="2" fill="#ffe08a" stroke="#c99400" stroke-width="1.5"/><text x="25" y="70" font-size="9" fill="#9e1b28" text-anchor="middle">涼</text></svg>',
  'rm-koinobori': '<svg viewBox="0 0 120 90"><path d="M6 0 V90" stroke="#8b5a2b" stroke-width="4"/><g><path d="M8 10 H96 L112 18 L96 26 H8Z" fill="#2b4d9b"/><circle cx="20" cy="18" r="5" fill="#fff"/><circle cx="20" cy="18" r="2.5" fill="#111"/></g><g><path d="M8 34 H86 L100 41 L86 48 H8Z" fill="#e63946"/><circle cx="20" cy="41" r="4.5" fill="#fff"/><circle cx="20" cy="41" r="2.2" fill="#111"/></g><g><path d="M8 56 H74 L86 62 L74 68 H8Z" fill="#ff8fb8"/><circle cx="19" cy="62" r="4" fill="#fff"/><circle cx="19" cy="62" r="2" fill="#111"/></g></svg>',
  'rm-tanzaku': '<svg viewBox="0 0 80 90"><path d="M10 0 Q30 40 20 90" stroke="#4caf50" stroke-width="4" fill="none"/><g fill="#81c784"><path d="M16 14 Q34 8 46 16 Q32 20 16 14Z"/><path d="M22 36 Q42 30 56 40 Q38 44 22 36Z"/><path d="M22 58 Q40 54 52 62 Q36 66 22 58Z"/></g><rect x="40" y="18" width="10" height="26" fill="#ff8fb8"/><rect x="58" y="40" width="10" height="26" fill="#ffd166"/><rect x="44" y="60" width="10" height="26" fill="#7ec8f2"/><text x="45" y="34" font-size="7" fill="#7a1f3d" text-anchor="middle" writing-mode="tb">ねがい</text></svg>',
  'rm-ongsao': '<svg viewBox="0 0 70 90"><path d="M35 0 V18" stroke="#8b5a2b" stroke-width="2"/><path d="M35 18 L42 38 L64 38 L46 51 L53 72 L35 59 L17 72 L24 51 L6 38 L28 38Z" fill="#e63946" stroke="#ffd166" stroke-width="2.5" stroke-linejoin="round"/><circle cx="35" cy="46" r="7" fill="#ffd166" opacity=".9"/><g stroke="#ffd166" stroke-width="2"><path d="M30 72 L27 86M40 72 L43 86M35 72 V88"/></g></svg>',
};
// SVG nhỏ để hiện ở cửa hàng
export const roomSVG = id => BG[id] || ITEMS[id] || '';

// equip: đồ phòng đang dùng (bg, floor, left, right, top); deco: emoji trang trí theo dịp.
export function roomLayers(equip = {}, deco = []) {
  const L = [];
  if (BG[equip.bg]) L.push(h('div', { class: 'room-bg', 'data-item': equip.bg, html: BG[equip.bg] }));
  else L.push(h('div', { class: 'room-bg room-plain' }));
  if (ITEMS[equip.top]) L.push(h('div', { class: 'room-it room-top', 'data-item': equip.top, html: ITEMS[equip.top] }));
  if (ITEMS[equip.left]) L.push(h('div', { class: 'room-it room-left', 'data-item': equip.left, html: ITEMS[equip.left] }));
  if (ITEMS[equip.right]) L.push(h('div', { class: 'room-it room-right', 'data-item': equip.right, html: ITEMS[equip.right] }));
  if (ITEMS[equip.floor]) L.push(h('div', { class: 'room-it room-floor', 'data-item': equip.floor, html: ITEMS[equip.floor] }));
  deco.forEach((d, i) => L.push(h('span', { class: `room-deco d${i}`, 'aria-hidden': 'true' }, d)));
  return L;
}
// Bọc Mochi trong một "phòng". Trả về phần tử; gọi .setRoom(equip, deco) để vẽ lại.
export function roomEl(mochi, equip, deco, cls = '') {
  const back = h('div', { class: 'room-layers' });
  const el = h('div', { class: 'room ' + cls }, back, mochi);
  el.setRoom = (eq, dc) => back.replaceChildren(...roomLayers(eq, dc));
  el.setRoom(equip, deco);
  return el;
}
