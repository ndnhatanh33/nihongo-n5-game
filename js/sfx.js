// Âm thanh hiệu ứng ngắn bằng Web Audio (không cần file âm thanh).
import { settings } from './storage.js';
let ctx = null;
function tone(freqs, dur = 0.12, type = 'sine') {
  if (!settings().sfx) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    let t = ctx.currentTime;
    freqs.forEach(f => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
      t += dur * 0.8;
    });
  } catch { /* thiết bị không hỗ trợ */ }
}
// Báo cho Mochi (mochi.js) biết vừa trả lời đúng/sai, kể cả khi tắt âm thanh.
const tell = kind => { try { window.dispatchEvent(new CustomEvent('mochi', { detail: kind })); } catch { /* */ } };
export const sfx = {
  ok: () => { tell('ok'); tone([660, 880]); },
  bad: () => { tell('bad'); tone([220, 180], 0.18, 'square'); },
  win: () => tone([523, 659, 784, 1047], 0.14),
  flip: () => tone([500], 0.05, 'triangle'),
};
