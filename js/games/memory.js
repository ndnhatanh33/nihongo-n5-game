import { h, sample, shuffle, vocabPool, mount } from '../ui.js';
import { KANA } from '../data.js';
import { settings } from '../storage.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';

export default {
  id: 'memory', name: 'Lật thẻ', icon: '🃏', color: '#7a5af5',
  desc: 'Tìm cặp thẻ: từ tiếng Nhật ↔ nghĩa',
  run(root, api) {
    let mode = 'vocab';
    const seg = h('div', { class: 'seg' }, [['vocab', 'Từ ↔ Nghĩa'], ['kana', 'Kana ↔ Romaji']].map(([v, l]) =>
      h('button', { class: 'seg-btn' + (v === mode ? ' on' : ''), onclick: e => { mode = v; seg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, 'Lật 2 thẻ mỗi lần. Nếu là một cặp (từ tiếng Nhật và nghĩa của nó) thì thẻ được giữ lại. Lật ít lần nhất để được 3 sao!'),
      seg, h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const PAIRS = 6;
      const items = mode === 'vocab' ? sample(vocabPool(api.lessons, PAIRS), PAIRS) : sample(KANA.filter(k => k.set === 'basic'), PAIRS);
      const cards = shuffle(items.flatMap(it => [
        { id: it.id, side: 'jp', it },
        { id: it.id, side: 'ans', it },
      ]));
      let open = [], matched = 0, moves = 0, lock = false;
      const hud = h('div', { class: 'hud' });
      const drawHud = () => mount(hud, h('span', {}, `Lượt lật: ${moves}`), h('b', {}, `${matched}/${PAIRS} cặp`));
      const face = c => c.side === 'jp'
        ? h('div', { lang: 'ja', class: 'mem-jp' }, c.it.kanji || c.it.kana, c.it.kanji ? h('small', {}, c.it.kana) : null)
        : h('div', { class: 'mem-ans' }, mode === 'vocab' ? c.it.vi : c.it.romaji);
      const grid = h('div', { class: 'mem-grid' }, cards.map(c => {
        const el = h('button', { class: 'mem-card', onclick: () => flip(c, el) },
          h('div', { class: 'mem-inner' }, h('div', { class: 'mem-back' }, '?'), h('div', { class: 'mem-front ' + c.side }, face(c))));
        return el;
      }));
      mount(root, hud, grid);
      drawHud();

      function flip(c, el) {
        if (lock || el.classList.contains('flipped')) return;
        el.classList.add('flipped'); sfx.flip();
        if (c.side === 'jp') speak(c.it.kana);
        open.push({ c, el });
        if (open.length < 2) return;
        moves++; drawHud();
        const [a, b] = open; open = [];
        if (a.c.id === b.c.id) {
          matched++; sfx.ok();
          [a, b].forEach(x => x.el.classList.add('matched'));
          drawHud();
          if (matched === PAIRS) setTimeout(() => {
            // Điểm: tối đa 6, trừ dần theo số lượt thừa.
            const score = Math.max(1, PAIRS - Math.floor(Math.max(0, moves - PAIRS - 2) / 2));
            api.finish({ score, total: PAIRS, passive: true, lessons: [...new Set(items.map(i => i.lesson).filter(Boolean))].sort((a, b) => a - b), note: `${mode === 'vocab' ? '' : 'chữ cái · '}${moves} lượt lật`, extra: `Hoàn thành với ${moves} lượt lật.` });
          }, 700);
        } else {
          lock = true; sfx.bad();
          setTimeout(() => { a.el.classList.remove('flipped'); b.el.classList.remove('flipped'); lock = false; }, 900);
        }
      }
    }
  },
};
