// Phát âm tiếng Nhật bằng Web Speech API (giọng có sẵn trên thiết bị).
import { settings } from './storage.js';

let voice = null;
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

function pickVoice() {
  if (!synth) return;
  const vs = synth.getVoices().filter(v => /^ja[-_]?/i.test(v.lang));
  voice = vs.find(v => /google|kyoko|otoya|haruka|nanami/i.test(v.name)) || vs[0] || null;
}
if (synth) { pickVoice(); synth.addEventListener?.('voiceschanged', pickVoice); }

export const ttsSupported = () => !!synth;
export const hasJapaneseVoice = () => !!voice;

export function speak(text, rate) {
  if (!synth || !text) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\s+/g, '').replace(/[～~]/g, ''));
  u.lang = 'ja-JP';
  if (voice) u.voice = voice;
  u.rate = rate ?? settings().ttsRate ?? 0.85;
  synth.speak(u);
}
