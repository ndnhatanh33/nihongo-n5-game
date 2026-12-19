// Phát âm tiếng Nhật bằng Web Speech API (giọng có sẵn trên thiết bị).
import { settings } from './storage.js';

let voice = null;
let jaVoices = [];
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

// Giọng "vui" của Apple (Eddy, Flo, Grandma…) cũng nói được tiếng Nhật nhưng nghe lạ: để cuối danh sách.
const GOOD = /google|kyoko|otoya|hattori|o-ren|haruka|nanami|keita|ayumi|ichiro|sayaka|mizuki|takumi|siri/i;
const NOVELTY = /eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|bad news|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox/i;

function pickVoice() {
  if (!synth) return;
  const vs = synth.getVoices().filter(v => /^ja[-_]?/i.test(v.lang));
  const rank = v => (GOOD.test(v.name) ? 0 : NOVELTY.test(v.name) ? 2 : 1);
  jaVoices = vs.slice().sort((a, b) => rank(a) - rank(b));
  voice = jaVoices[0] || null;
}
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }

export const ttsSupported = () => !!synth;
export const hasJapaneseVoice = () => !!voice;
// Số giọng tiếng Nhật dùng được cho hội thoại (bỏ giọng "vui").
export const dialogVoiceCount = () => jaVoices.filter(v => !NOVELTY.test(v.name)).length;

const clean = text => String(text).replace(/\s+/g, '').replace(/[～~]/g, '');

export function speak(text, rate) {
  if (!synth || !text) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  u.lang = 'ja-JP';
  if (voice) u.voice = voice;
  u.rate = rate ?? settings().ttsRate ?? 0.85;
  synth.speak(u);
}

export function stopSpeaking() { try { synth?.cancel(); } catch { /* */ } }

// Đọc một câu và chờ đọc xong. part = thứ tự vai trong hội thoại: mỗi vai một giọng
// (máy có ≥2 giọng tiếng Nhật) hoặc một độ cao giọng khác nhau (máy chỉ có 1 giọng).
const PITCH = [1.15, 0.85, 1.35, 0.7];
export function speakAsync(text, { rate, part = 0 } = {}) {
  return new Promise(resolve => {
    if (!synth || !text) return resolve();
    const t = clean(text);
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'ja-JP';
    const usable = jaVoices.filter(v => !NOVELTY.test(v.name));
    if (usable.length >= 2) {
      u.voice = usable[part % usable.length];
      if (part >= usable.length) u.pitch = PITCH[part % PITCH.length];
    } else {
      if (voice) u.voice = voice;
      u.pitch = PITCH[part % PITCH.length];
    }
    u.rate = rate ?? settings().ttsRate ?? 0.85;
    let done = false;
    const fin = () => { if (done) return; done = true; clearTimeout(timer); resolve(); };
    u.onend = fin;
    u.onerror = fin;
    // iOS đôi khi không gọi onend: hẹn giờ dự phòng theo độ dài câu.
    const timer = setTimeout(fin, 1500 + (t.length * 220) / u.rate);
    synth.speak(u);
  });
}
