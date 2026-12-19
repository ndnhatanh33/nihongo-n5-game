// Cảnh minh hoạ vẽ bằng SVG (tự vẽ trong code, không dùng ảnh ngoài) cho bài học và hội thoại.
const W = 320, H = 150;

// Người đơn giản: đầu tròn, tóc, thân. x = tâm, s = cỡ.
function person(x, { shirt = '#4f86c6', hair = '#3b2a20', skin = '#f3c9a4', s = 1, y = 128, long = false } = {}) {
  const k = n => +(n * s).toFixed(1);
  return `<g transform="translate(${x} ${y})">
    <rect x="${k(-13)}" y="${k(-46)}" width="${k(26)}" height="${k(46)}" rx="${k(11)}" fill="${shirt}"/>
    <circle cx="0" cy="${k(-60)}" r="${k(14)}" fill="${skin}"/>
    <path d="M${k(-14)} ${k(-60)} a${k(14)} ${k(14)} 0 0 1 ${k(28)} 0 q${k(-8)} ${k(-7)} ${k(-14)} ${k(-5)} q${k(-7)} ${k(-2)} ${k(-14)} ${k(5)}z" fill="${hair}"/>
    ${long ? `<rect x="${k(-15)}" y="${k(-62)}" width="${k(5)}" height="${k(20)}" rx="${k(2)}" fill="${hair}"/><rect x="${k(10)}" y="${k(-62)}" width="${k(5)}" height="${k(20)}" rx="${k(2)}" fill="${hair}"/>` : ''}
    <circle cx="${k(-5)}" cy="${k(-60)}" r="${k(1.6)}" fill="#3a2a2a"/><circle cx="${k(5)}" cy="${k(-60)}" r="${k(1.6)}" fill="#3a2a2a"/>
    <path d="M${k(-4)} ${k(-54)} q${k(4)} ${k(3)} ${k(8)} 0" stroke="#a0524a" stroke-width="${k(1.5)}" fill="none" stroke-linecap="round"/>
  </g>`;
}
const LAN = { shirt: '#e85d8a', hair: '#2b1d16', long: true };
const TANAKA = { shirt: '#4f86c6', hair: '#222' };
const STAFF = { shirt: '#2a9d8f', hair: '#4a3020' };

const sky = (c1 = '#cfe8ff', c2 = '#eef7ff') => `<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sk)"/>`;
const ground = (c = '#bfe3a6') => `<rect y="128" width="${W}" height="22" fill="${c}"/>`;
const floor = (c = '#e9d3b8') => `<rect y="122" width="${W}" height="28" fill="${c}"/>`;
const wall = (c = '#fff3e6') => `<rect width="${W}" height="${H}" fill="${c}"/>`;
const sun = (x = 280, y = 28) => `<circle cx="${x}" cy="${y}" r="14" fill="#ffd166"/>`;
const cloud = (x, y) => `<g fill="#fff" opacity=".9"><ellipse cx="${x}" cy="${y}" rx="18" ry="8"/><ellipse cx="${x + 14}" cy="${y - 5}" rx="12" ry="8"/></g>`;
const tree = (x, y = 128, c = '#5fb36b') => `<rect x="${x - 3}" y="${y - 26}" width="6" height="26" fill="#8a5a3b"/><circle cx="${x}" cy="${y - 36}" r="16" fill="${c}"/>`;
const sakura = (x, y = 128) => tree(x, y, '#f7b6c8');
const building = (x, w, h, c = '#d8dee9', label = '') => {
  let win = '';
  for (let yy = 128 - h + 10; yy < 118; yy += 16) for (let xx = x + 8; xx < x + w - 10; xx += 14) win += `<rect x="${xx}" y="${yy}" width="8" height="9" rx="1" fill="#9cc3e6"/>`;
  return `<rect x="${x}" y="${128 - h}" width="${w}" height="${h}" fill="${c}"/>${win}${label ? `<text x="${x + w / 2}" y="${128 - h - 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#555">${label}</text>` : ''}`;
};
const bubbleIcon = (x, y, t) => `<g><rect x="${x - 15}" y="${y - 13}" width="30" height="22" rx="8" fill="#fff" stroke="#e0c7d0"/><text x="${x}" y="${y + 3}" text-anchor="middle" font-size="12">${t}</text></g>`;
const windowFrame = (x, y, w = 60, h = 44) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#bfe1ff" stroke="#c9a77c" stroke-width="4"/><line x1="${x + w / 2}" y1="${y}" x2="${x + w / 2}" y2="${y + h}" stroke="#c9a77c" stroke-width="3"/>`;
const table = (x, w = 80) => `<rect x="${x}" y="98" width="${w}" height="8" rx="3" fill="#a9744f"/><rect x="${x + 6}" y="106" width="5" height="22" fill="#8a5a3b"/><rect x="${x + w - 11}" y="106" width="5" height="22" fill="#8a5a3b"/>`;
const cup = (x, y = 90, c = '#fff') => `<rect x="${x}" y="${y}" width="10" height="9" rx="2" fill="${c}" stroke="#bbb"/><path d="M${x + 10} ${y + 2} q5 2 0 6" stroke="#bbb" fill="none"/>`;

const SCENES = {
  meet: () => sky() + cloud(60, 30) + cloud(210, 22) + building(14, 70, 80, '#e3e7ef') + building(236, 70, 96, '#dfe6f0') + ground() +
    person(130, TANAKA) + person(190, LAN) + bubbleIcon(116, 46, '👋') + bubbleIcon(206, 46, '🙇'),
  home: () => wall() + windowFrame(28, 30) + `<rect x="236" y="38" width="44" height="84" rx="3" fill="#c48b5a"/><circle cx="272" cy="82" r="3" fill="#ffd166"/>` + floor() +
    `<rect x="100" y="96" width="90" height="26" rx="8" fill="#9ccfb8"/><rect x="96" y="86" width="14" height="36" rx="6" fill="#86bfa6"/><rect x="180" y="86" width="14" height="36" rx="6" fill="#86bfa6"/>` +
    person(80, LAN, ) + person(215, TANAKA) + bubbleIcon(148, 56, '🍵'),
  shop: () => wall('#fff7ea') + `<rect x="10" y="20" width="300" height="16" fill="#e85d8a"/><text x="160" y="32" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">SHOP</text>` +
    [30, 70, 110].map(y => `<rect x="20" y="${y + 18}" width="110" height="5" fill="#c9a77c"/>` + ['👟', '👜', '🧢', '👕'].map((e, i) => `<text x="${30 + i * 26}" y="${y + 15}" font-size="16">${e}</text>`).join('')).join('') +
    floor('#efe2cf') + `<rect x="190" y="92" width="110" height="34" rx="4" fill="#d9b48a"/>` + person(225, STAFF, ) + person(150, LAN) + bubbleIcon(150, 50, '💴'),
  phone: () => wall('#eef6ff') + windowFrame(210, 26, 80, 50) + floor('#dcd3e8') + table(30, 120) +
    `<rect x="70" y="84" width="22" height="14" rx="3" fill="#333"/>` + `<circle cx="160" cy="40" r="18" fill="#fff" stroke="#999" stroke-width="3"/><line x1="160" y1="40" x2="160" y2="28" stroke="#333" stroke-width="2"/><line x1="160" y1="40" x2="169" y2="44" stroke="#333" stroke-width="2"/>` +
    person(130, LAN) + bubbleIcon(108, 54, '📞'),
  station: () => sky('#d7ecff') + cloud(80, 26) + `<rect y="100" width="${W}" height="10" fill="#9aa3ad"/>` +
    `<rect x="20" y="56" width="200" height="42" rx="14" fill="#f5f5f5" stroke="#3f88c5" stroke-width="3"/>` + [36, 76, 116, 156].map(x => `<rect x="${x}" y="64" width="26" height="16" rx="3" fill="#9cc3e6"/>`).join('') +
    `<rect x="20" y="84" width="200" height="5" fill="#3f88c5"/>` + `<rect y="110" width="${W}" height="40" fill="#d4d0c8"/><rect x="250" y="40" width="40" height="24" rx="3" fill="#2a3a55"/><text x="270" y="56" text-anchor="middle" font-size="11" fill="#ffd166">5番</text>` +
    person(262, { ...LAN, y: 140 }),
  city: () => sky() + sun() + building(10, 60, 90, '#e0e6ef') + building(80, 50, 70, '#f1dfe5', '🎬') + building(250, 60, 100, '#dde4ec') +
    `<rect y="128" width="${W}" height="22" fill="#a9afb7"/>` + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${20 + i * 52}" y="137" width="26" height="4" fill="#fff"/>`).join('') +
    person(160, LAN) + person(205, TANAKA) + bubbleIcon(182, 48, '🎟️'),
  street: () => sky() + cloud(240, 26) + building(10, 70, 80, '#e3e7ef', '〒') + building(230, 80, 70, '#e8e1d6', '🏦') +
    `<rect y="118" width="${W}" height="32" fill="#a9afb7"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${110 + i * 14}" y="120" width="8" height="28" fill="#fff"/>`).join('') +
    `<rect x="96" y="40" width="6" height="78" fill="#555"/><rect x="88" y="26" width="22" height="40" rx="4" fill="#333"/><circle cx="99" cy="36" r="5" fill="#e63946"/><circle cx="99" cy="48" r="5" fill="#ffd166" opacity=".4"/><circle cx="99" cy="59" r="5" fill="#2a9d8f" opacity=".4"/>` +
    person(170, { ...LAN, y: 132 }) + `<g transform="translate(212 96)"><rect width="70" height="22" rx="8" fill="#ffd166"/><rect x="12" y="-10" width="40" height="14" rx="5" fill="#ffd166"/><rect x="16" y="-7" width="32" height="9" rx="2" fill="#9cc3e6"/><circle cx="16" cy="22" r="7" fill="#333"/><circle cx="54" cy="22" r="7" fill="#333"/></g>`,
  post: () => wall('#fff5f0') + `<rect x="10" y="16" width="300" height="20" fill="#e63946"/><text x="160" y="31" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">〒 POST OFFICE</text>` + floor('#ead7c5') +
    `<rect x="40" y="70" width="30" height="56" rx="8" fill="#e63946"/><rect x="46" y="80" width="18" height="4" fill="#222"/>` + `<rect x="170" y="90" width="130" height="36" rx="4" fill="#d9b48a"/>` +
    person(235, STAFF) + person(130, LAN) + `<rect x="150" y="82" width="26" height="18" fill="#f2d7a7" stroke="#b58a52"/>` + bubbleIcon(130, 48, '✉️'),
  travel: () => sky('#bfe0ff', '#f0f8ff') + sun(50, 30) + `<path d="M0 128 L90 50 L150 110 L210 40 L320 128z" fill="#7aa6c9"/><path d="M90 50 L72 66 L108 66z M210 40 L188 60 L232 60z" fill="#fff"/>` + ground('#cde8c1') + person(150, LAN) + bubbleIcon(170, 44, '📸'),
  snow: () => sky('#dbe8f5', '#f7fbff') + `<path d="M0 128 L80 60 L140 110 L230 50 L320 128z" fill="#c9d9ea"/>` + ground('#fbfdff') +
    [20, 60, 110, 170, 240, 290, 140, 200].map((x, i) => `<circle cx="${x}" cy="${20 + (i * 23) % 70}" r="3" fill="#fff"/>`).join('') + person(160, { ...LAN, shirt: '#5b7bd5' }) + bubbleIcon(182, 46, '⛄'),
  cafe: () => wall('#f7ede3') + windowFrame(200, 24, 90, 50) + floor('#d9c2a7') + table(110, 100) + cup(130) + cup(180, 90, '#ffe8d6') +
    `<text x="150" y="96" font-size="14">🍰</text>` + person(85, TANAKA) + person(235, LAN) + `<text x="30" y="40" font-size="22">☕</text>`,
  doctor: () => wall('#effaf8') + `<rect x="30" y="24" width="34" height="34" rx="6" fill="#fff" stroke="#2a9d8f" stroke-width="2"/><rect x="43" y="30" width="8" height="22" fill="#e63946"/><rect x="36" y="37" width="22" height="8" fill="#e63946"/>` + floor('#dbe7e4') +
    `<rect x="190" y="90" width="110" height="18" rx="4" fill="#fff" stroke="#bcd"/><rect x="192" y="108" width="6" height="18" fill="#9ab"/><rect x="292" y="108" width="6" height="18" fill="#9ab"/>` +
    person(120, { shirt: '#ffffff', hair: '#555' }) + person(170, LAN) + bubbleIcon(170, 46, '🤒') + `<text x="92" y="98" font-size="14">🩺</text>`,
  park: () => sky() + sun(60, 30) + cloud(200, 30) + tree(40) + sakura(280) + sakura(250, 128) + ground() +
    `<rect x="120" y="108" width="80" height="6" rx="2" fill="#a9744f"/><rect x="126" y="114" width="5" height="14" fill="#8a5a3b"/><rect x="189" y="114" width="5" height="14" fill="#8a5a3b"/>` +
    person(140, { ...LAN, y: 128 }) + person(185, { shirt: '#f4a261', hair: '#5b3a29', long: true }) + bubbleIcon(162, 46, '🍙'),
  party: () => wall('#fff0f5') + [40, 90, 230, 280].map((x, i) => `<line x1="${x}" y1="${40 + i % 2 * 8}" x2="${x}" y2="90" stroke="#bbb"/><ellipse cx="${x}" cy="${30 + i % 2 * 8}" rx="13" ry="16" fill="${['#e85d8a', '#ffd166', '#4f86c6', '#2a9d8f'][i]}"/>`).join('') +
    `<path d="M0 12 Q80 30 160 12 T320 12" stroke="#e85d8a" stroke-width="3" fill="none"/>` + floor('#f1dce4') + table(120, 80) + `<text x="140" y="96" font-size="16">🎂</text>` +
    person(100, TANAKA) + person(225, LAN) + bubbleIcon(160, 50, '🎉'),
  school: () => wall('#f3f7ee') + `<rect x="40" y="20" width="240" height="70" rx="4" fill="#2f5d50"/><text x="160" y="62" text-anchor="middle" font-size="22" fill="#fff" font-family="sans-serif">あいうえお</text>` + floor('#e4d6c1') +
    person(70, { shirt: '#6c5ce7', hair: '#444' }) + person(250, LAN) + table(160, 60),
};

// Cảnh cho từng bài (dùng cho đầu trang bài và hội thoại của bài đó).
export const LESSON_SCENE = {
  1: 'meet', 2: 'home', 3: 'shop', 4: 'phone', 5: 'station', 6: 'city', 7: 'home', 8: 'home', 9: 'phone', 10: 'street',
  11: 'post', 12: 'snow', 13: 'cafe', 14: 'street', 15: 'home', 16: 'station', 17: 'doctor', 18: 'school', 19: 'party', 20: 'park',
  21: 'travel', 22: 'shop', 23: 'street', 24: 'home', 25: 'party',
};

let uid = 0;
export function sceneSVG(name, label = '') {
  const draw = SCENES[name] || SCENES.meet;
  const id = 'sk' + (++uid);
  return `<svg class="scene-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label || 'Hình minh hoạ'}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">${draw().replace(/id="sk"/g, `id="${id}"`).replace(/url\(#sk\)/g, `url(#${id})`)}</svg>`;
}
export const sceneNames = () => Object.keys(SCENES);
