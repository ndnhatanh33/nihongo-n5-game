// Lệnh tiếng Nhật để dạy Mochi (phần thuần, test được bằng Node).
import { normalizeJa, similarity } from './speech.js';

// forms: các cách máy nhận giọng nói có thể viết ra (kana, chữ Hán).
export const COMMANDS = [
  { id: 'sit', jp: 'おすわり', romaji: 'osuwari', vi: 'Ngồi', pose: 'idle', anim: 'hop', forms: ['おすわり', 'お座り', 'すわれ', 'すわって', '座って'] },
  { id: 'down', jp: 'ふせ', romaji: 'fuse', vi: 'Nằm xuống', pose: 'down', anim: 'drop', forms: ['ふせ', '伏せ', 'ふせて'] },
  { id: 'paw', jp: 'おて', romaji: 'ote', vi: 'Bắt tay', pose: 'paw', anim: 'hop', forms: ['おて', 'お手', 'おてて'] },
  { id: 'spin', jp: 'まわって', romaji: 'mawatte', vi: 'Xoay vòng', pose: 'back', anim: 'spin', forms: ['まわって', '回って', 'くるりん', 'くるっと'] },
  { id: 'jump', jp: 'ジャンプ', romaji: 'janpu', vi: 'Nhảy lên', pose: 'jump', anim: 'jumpup', forms: ['ジャンプ', 'じゃんぷ', 'とんで', '跳んで', '飛んで'] },
  { id: 'come', jp: 'おいで', romaji: 'oide', vi: 'Lại đây', pose: 'run', anim: 'runin', forms: ['おいで', 'こっち', 'こっちおいで', 'きて', '来て'] },
  { id: 'sleep', jp: 'ねんね', romaji: 'nenne', vi: 'Đi ngủ', pose: 'sleep', anim: '', forms: ['ねんね', 'ねて', '寝て', 'おやすみ', 'お休み'] },
  { id: 'banzai', jp: 'ばんざい', romaji: 'banzai', vi: 'Vạn tuế! (giơ tay)', pose: 'happy', anim: 'hop', forms: ['ばんざい', 'バンザイ', '万歳'] },
];
export const COMMAND_BY_ID = Object.fromEntries(COMMANDS.map(c => [c.id, c]));
export const MATCH_MIN = 0.6;

// heard: mảng câu máy nghe được. Trả về { cmd, score, heard } của lệnh khớp nhất, cmd = null nếu dưới ngưỡng.
export function matchCommand(heard) {
  let best = { cmd: null, score: 0, heard: '' };
  for (const raw of [].concat(heard || [])) {
    const hn = normalizeJa(raw);
    if (!hn) continue;
    for (const c of COMMANDS) for (const f of c.forms) {
      const fn = normalizeJa(f);
      // Câu dài có chứa lệnh (vd. "モチおすわり") cũng tính là khớp.
      const sc = hn.includes(fn) && fn.length >= 2 ? 1 : similarity(hn, fn);
      if (sc > best.score) best = { cmd: c, score: sc, heard: raw };
    }
  }
  if (best.score < MATCH_MIN) best.cmd = null;
  return best;
}
