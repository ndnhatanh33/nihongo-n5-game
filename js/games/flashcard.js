import { photo } from '../photo.js';
import { h, shuffle, jpWord, speakBtn, progressBar, mount } from '../ui.js';
import { VOCAB, TYPE_LABEL } from '../data.js';
import * as store from '../storage.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';

const SESSION = 15;

export default {
  id: 'flashcard', name: 'Flashcard SRS', icon: '📚', color: '#2a9d8f',
  desc: 'Ôn từ vựng lặp lại ngắt quãng, nhớ lâu',
  run(root, api) {
    const now = Date.now();
    const inLessons = VOCAB.filter(v => api.lessons.includes(v.lesson));
    const dueAll = VOCAB.filter(v => store.srsOf(v.id) && store.srsOf(v.id).due <= now).sort((a, b) => store.srsOf(a.id).due - store.srsOf(b.id).due);
    const fresh = shuffle(inLessons.filter(v => !store.srsOf(v.id)));
    // Ưu tiên bài đang chọn: thẻ đến hạn của bài đó → thẻ mới của bài đó → thẻ đến hạn của bài khác.
    // Mở từ thông báo "có thẻ đến hạn" (#/game/flashcard/due) thì ôn mọi thẻ đến hạn trước.
    const allDue = api.param === 'due';
    const dueMine = dueAll.filter(v => api.lessons.includes(v.lesson));
    const dueOther = dueAll.filter(v => !api.lessons.includes(v.lesson));
    const order = allDue ? [...dueAll, ...fresh] : [...dueMine, ...fresh, ...dueOther];
    let front = 'jp';
    const counts = h('p', {}, allDue
      ? `Đến hạn ôn: ${dueAll.length} thẻ · Thẻ mới trong bài đã chọn: ${fresh.length}`
      : `Bài đã chọn: ${dueMine.length} thẻ đến hạn, ${fresh.length} thẻ mới${dueOther.length ? ` · Bài khác: ${dueOther.length} thẻ đến hạn` : ''}`);
    const seg = h('div', { class: 'seg' }, [['jp', 'Mặt trước: tiếng Nhật'], ['vi', 'Mặt trước: tiếng Việt']].map(([v, l]) =>
      h('button', { class: 'seg-btn' + (v === front ? ' on' : ''), onclick: e => { front = v; seg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, 'Nhìn thẻ, tự nhớ nghĩa, chạm để lật rồi tự chấm "Nhớ" hoặc "Chưa nhớ". Thẻ nhớ rồi sẽ hẹn ôn lại sau 1, 3, 7, 14 ngày; thẻ quên sẽ ôn lại sớm.'),
      counts, seg,
      h('button', { class: 'btn primary big', onclick: play, disabled: !(dueAll.length + fresh.length) }, 'Bắt đầu ▶')));

    function play() {
      let queue = order.slice(0, SESSION);
      const total = queue.length;
      const retried = new Set();
      const correct = [], wrong = [];
      let done = 0, score = 0;
      const wrap = h('div');
      mount(root, wrap);
      show();

      function show() {
        if (!queue.length) return api.finish({ score, total, correct, wrong, note: front === 'jp' ? 'nhìn tiếng Nhật, nhớ nghĩa' : 'nhìn nghĩa, nhớ tiếng Nhật', extra: 'Các thẻ đã được hẹn lịch ôn tiếp theo.' });
        const v = queue[0];
        const box = store.srsOf(v.id)?.box;
        let flipped = false;
        const jp = h('div', { class: 'fc-side' }, jpWord(v, { big: true }), speakBtn(v.kana));
        const vi = h('div', { class: 'fc-side' }, photo(v.id, 'ph-card'), h('div', { class: 'fc-vi' }, v.vi), h('div', { class: 'muted small' }, TYPE_LABEL[v.type] + ` · Bài ${v.lesson}`));
        const card = h('button', { class: 'flashcard', onclick: flip },
          front === 'jp' ? jp : vi,
          h('div', { class: 'fc-hint muted small' }, 'Chạm để lật'));
        const btns = h('div', { class: 'row center fc-btns', hidden: true },
          h('button', { class: 'btn bad big', onclick: () => grade(false) }, '✗ Chưa nhớ'),
          h('button', { class: 'btn ok big', onclick: () => grade(true) }, '✓ Nhớ rồi'));
        mount(wrap, progressBar(done, total),
          h('div', { class: 'hud' }, h('span', {}, box ? `Hộp ${box}` : '✨ Thẻ mới'), h('b', {}, `${done + 1}/${total}`)),
          card, btns);
        if (front === 'jp') speak(v.kana);
        function flip() {
          if (flipped) return;
          flipped = true; sfx.flip();
          mount(card, jp, h('hr'), vi);
          card.classList.add('open');
          if (front === 'vi') speak(v.kana);
          btns.hidden = false;
        }
        function grade(ok) {
          store.srsAnswer(v.id, ok);
          queue.shift();
          if (ok) { if (!retried.has(v.id)) { score++; correct.push(v.id); } done++; sfx.ok(); }
          else {
            sfx.bad();
            if (!retried.has(v.id)) { wrong.push(v.id); retried.add(v.id); queue.splice(Math.min(3, queue.length), 0, v); }
            else done++;
          }
          show();
        }
      }
    }
  },
};
