// Tranh tình huống đầu mỗi bài: ghép 3 hình Fluent 3D (xem js/pic.js) trên nền theo bối cảnh.
// Hình chọn theo tình huống hội thoại của bài, không lấy từ sách.
import { h } from './ui.js';
import { pic, picList } from './pic.js';

export const LESSON_SCENE = {"1": "🧑‍💼 🤝 👩‍🎓", "2": "🏠 🎁 👩", "3": "🏬 👞 💴", "4": "📞 🖼️ 🕘", "5": "🚉 🚃 🎒", "6": "🎬 🍿 🎟️", "7": "🏠 🎁 🍵", "8": "🏙️ 🌤️ 💼", "9": "⚽ 🏟️ 🙏", "10": "🏣 🏪 🔋", "11": "🏣 ✉️ 📦", "12": "❄️ ⛄ 🧳", "13": "☕ 🧃 🍰", "14": "🚕 🗺️ 🚦", "15": "📷 👨 👩", "16": "🚉 🎫 🚃", "17": "🏥 🧑‍⚕️ 🤒", "18": "🎹 🍳 🎵", "19": "🤼 🏟️ 🎌", "20": "🏞️ 🌳 🧑", "21": "🧺 🌧️ ☀️", "22": "💼 💻 🏬", "23": "🚦 🏥 🗺️", "24": "🧶 📄 🎁", "25": "✈️ 👋 🧳"};
const THEME = {"1": "room", "2": "room", "3": "room", "4": "room", "5": "sky", "6": "night", "7": "room", "8": "sky", "9": "sky", "10": "sky", "11": "room", "12": "snow", "13": "room", "14": "sky", "15": "room", "16": "sky", "17": "room", "18": "room", "19": "sky", "20": "sky", "21": "sky", "22": "room", "23": "sky", "24": "room", "25": "sky"};

export function sceneEl(no, label = '') {
  const [a, b, c] = picList(LESSON_SCENE[no] || '');
  return h('div', { class: `scene scene-${THEME[no] || 'room'}`, role: 'img', 'aria-label': label ? `Minh hoạ: ${label}` : 'Minh hoạ' },
    h('div', { class: 'scene-ground' }),
    a ? pic(a, { size: 78, cls: 'sc-side sc-l' }) : null,
    b ? pic(b, { size: 112, cls: 'sc-main' }) : null,
    c ? pic(c, { size: 78, cls: 'sc-side sc-r' }) : null);
}
