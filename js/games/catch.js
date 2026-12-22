// Hana bắt xương: nghe một từ, chạm cục xương mang nghĩa đúng trước khi rơi xuống đất.
import { h, sample, options, vocabPool, mount, jpWord } from '../ui.js';
import { speak, ttsSupported, hasJapaneseVoice } from '../tts.js';
import { sfx } from '../sfx.js';
import { mochiEl, setPose } from '../mochi.js';

const N = 10, LANES = 3;
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// Thời gian rơi (giây): chậm lúc đầu, nhanh dần.
export const fallTime = i => Math.max(4.5, 9 - i * 0.5);

export default {
  id: 'catch', name: 'Hana bắt xương', icon: '🦴', color: '#e9a23b',
  desc: 'Nghe từ, chạm xương đúng nghĩa cho Hana bắt',
  run(root, api) {
    if (!ttsSupported()) {
      mount(root, h('div', { class: 'card' }, h('p', {}, 'Trình duyệt này không hỗ trợ phát âm (Web Speech). Hãy thử Chrome hoặc Safari bản mới.')));
      return;
    }
    mount(root, h('div', { class: 'setup card' },
      mochiEl('run', { size: 110, cls: 'catch-intro' }),
      h('p', {}, `Nghe từ tiếng Nhật, rồi chạm vào cục xương 🦴 có nghĩa đúng để Hana chạy tới bắt. Xương rơi nhanh dần, ${N} lượt. Nhớ bật âm lượng nhé 🔈`),
      hasJapaneseVoice() ? null : h('p', { class: 'pill bad' }, 'Chưa thấy giọng tiếng Nhật trên máy, phát âm có thể không đúng. Xem hướng dẫn trong Cài đặt.'),
      h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    let timers = [];
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
    api.onCleanup?.(() => timers.forEach(clearTimeout));

    function play() {
      const pool = vocabPool(api.lessons, 8);
      const qs = sample(pool, Math.min(N, pool.length));
      let i = 0, score = 0, combo = 0;
      const correct = [], wrong = [], miss = {};
      const field = h('div', { class: 'catch-field' });
      const dog = mochiEl('idle', { size: 84, cls: 'catch-dog' });
      dog.style.left = '50%';
      const hud = h('div', { class: 'hud' });
      const reveal = h('div', { class: 'reveal catch-reveal' });
      let cur = null;
      const controls = h('div', { class: 'row center' },
        h('button', { class: 'btn', type: 'button', onclick: () => cur && speak(cur.kana) }, '🔊 Nghe lại'),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => cur && speak(cur.kana, 'slow') }, '🐢 Chậm'));
      mount(root, hud, controls, field, reveal);
      next();

      function next() {
        timers.forEach(clearTimeout); timers = [];
        if (i >= qs.length) return api.finish({ score, total: qs.length, correct, wrong, miss });
        const v = cur = qs[i];
        mount(hud, h('span', {}, `Lượt ${i + 1}/${qs.length}`), h('b', {}, combo >= 2 ? `🔥 ${combo} · Bắt được: ${score}` : `Bắt được: ${score}`));
        mount(reveal);
        setPose(dog, 'idle');
        const opts = options(v, pool, LANES, x => x.vi);
        const lanes = sample([...Array(LANES).keys()], LANES);
        const dur = fallTime(i);
        let done = false;
        const bones = opts.map((o, k) => {
          const ok = o.id === v.id || o.vi === v.vi;
          const b = h('button', { class: 'catch-bone' + (reduced() ? ' still' : ''), type: 'button', 'data-ok': ok ? '1' : null,
            style: `left:${(lanes[k] + 0.5) * (100 / LANES)}%;animation-duration:${dur}s;animation-delay:${k * 0.25}s`,
            onclick: () => pickBone(b, ok) }, h('span', { class: 'bone-ic', 'aria-hidden': 'true' }, '🦴'), h('span', { class: 'bone-tx' }, o.vi));
          b._lane = lanes[k];
          if (ok) b.addEventListener('animationend', () => { if (!done) missed(b); });
          return b;
        });
        mount(field, ...bones, dog);
        later(() => speak(v.kana), 200);

        const stopAll = () => bones.forEach(b => { b.style.animationPlayState = 'paused'; b.disabled = true; });
        const showAnswer = () => mount(reveal, jpWord(v), h('div', {}, v.vi));
        function pickBone(b, ok) {
          if (done) return;
          done = true; stopAll();
          dog.style.left = `${(b._lane + 0.5) * (100 / LANES)}%`;
          if (ok) {
            score++; combo++; correct.push(v.id); sfx.ok();
            setPose(dog, 'run');
            later(() => { b.classList.add('caught'); setPose(dog, 'eat'); }, 380);
            showAnswer();
            i++; later(next, 1300);
          } else {
            combo = 0; wrong.push(v.id); miss[v.id] = { y: b.querySelector('.bone-tx').textContent, a: v.vi }; sfx.bad();
            b.classList.add('bad');
            bones.find(x => x.dataset.ok)?.classList.add('ok');
            setPose(dog, 'surprise');
            showAnswer();
            i++; later(next, 2200);
          }
        }
        function missed(b) {
          done = true; stopAll();
          combo = 0; wrong.push(v.id); miss[v.id] = { y: 'không kịp chọn', a: v.vi }; sfx.bad();
          b.classList.add('ok');
          setPose(dog, 'sad');
          mount(reveal, h('div', { class: 'small muted' }, 'Xương rơi mất rồi! Đáp án:'), jpWord(v), h('div', {}, v.vi));
          i++; later(next, 2200);
        }
      }
    }
  },
};
