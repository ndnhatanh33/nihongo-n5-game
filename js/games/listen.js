import { h, sample, options, vocabPool, progressBar, jpWord, mount } from '../ui.js';
import { speak, ttsSupported, hasJapaneseVoice } from '../tts.js';
import { sfx } from '../sfx.js';

const N = 10;
export default {
  id: 'listen', name: 'Nghe & chọn', icon: '🎧', color: '#f4a261',
  desc: 'Nghe phát âm, chọn nghĩa đúng',
  run(root, api) {
    if (!ttsSupported()) {
      mount(root, h('div', { class: 'card' }, h('p', {}, 'Trình duyệt này không hỗ trợ phát âm (Web Speech). Hãy thử Chrome hoặc Safari bản mới.')));
      return;
    }
    let mode = 'vi';
    const seg = h('div', { class: 'seg' }, [['vi', 'Chọn nghĩa tiếng Việt'], ['jp', 'Chọn chữ Nhật']].map(([v, l]) =>
      h('button', { class: 'seg-btn' + (v === mode ? ' on' : ''), onclick: e => { mode = v; seg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, `Nghe từ được đọc và chọn đáp án đúng. ${N} câu, có thể nghe lại nhiều lần. Nhớ bật âm lượng nhé 🔈`),
      hasJapaneseVoice() ? null : h('p', { class: 'pill bad' }, 'Chưa thấy giọng tiếng Nhật trên máy, phát âm có thể không đúng. Xem hướng dẫn trong Cài đặt.'),
      seg, h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const pool = vocabPool(api.lessons, 8);
      const qs = sample(pool, Math.min(N, pool.length));
      let i = 0, score = 0;
      const correct = [], wrong = [], miss = {};
      next();
      function next() {
        if (i >= qs.length) return api.finish({ score, total: qs.length, correct, wrong, miss, note: mode === 'vi' ? 'nghe → chọn nghĩa' : 'nghe → chọn chữ Nhật' });
        const v = qs[i];
        const reveal = h('div', { class: 'reveal' });
        const opts = options(v, pool, 4, x => mode === 'vi' ? x.vi : x.kana);
        let done = false;
        const grid = h('div', { class: 'opt-grid' + (mode === 'vi' ? ' tall' : '') }, opts.map(o =>
          h('button', { class: 'opt', lang: mode === 'jp' ? 'ja' : null, onclick: e => {
            if (done) return; done = true;
            const ok = o.id === v.id || (mode === 'vi' ? o.vi === v.vi : o.kana === v.kana);
            e.currentTarget.classList.add(ok ? 'ok' : 'bad');
            if (ok) { score++; correct.push(v.id); sfx.ok(); } else { wrong.push(v.id); miss[v.id] = mode === 'vi' ? { y: o.vi, a: v.vi } : { y: o.kana, a: v.kana }; sfx.bad(); }
            [...grid.children].forEach((b, k) => { if (opts[k].id === v.id) b.classList.add('ok'); });
            mount(reveal, jpWord(v), h('div', {}, v.vi));
            i++; setTimeout(next, ok ? 1100 : 2000);
          } }, mode === 'vi' ? o.vi : (o.kanji ? `${o.kanji}（${o.kana}）` : o.kana))));
        mount(root, progressBar(i, qs.length),
          h('div', { class: 'hud' }, h('span', {}, `Câu ${i + 1}/${qs.length}`), h('b', {}, `Đúng: ${score}`)),
          h('div', { class: 'center' },
            h('button', { class: 'btn listen-btn', onclick: () => speak(v.kana) }, '🔊'),
            h('div', { class: 'row center' },
              h('button', { class: 'btn ghost', onclick: () => speak(v.kana, 'slow') }, '🐢 Nghe chậm'))),
          reveal, grid);
        setTimeout(() => speak(v.kana), 250);
      }
    }
  },
};
