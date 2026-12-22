import { h, sample, shuffle, options, progressBar, jpWord, speakBtn, mount } from '../ui.js';
import { KAIWA } from '../data.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';

const N = 10;
const MIN = 4;
const say = v => v.kana.replace(/[～〜…]/g, ' ');

// Lấy câu 会話 của các bài đã chọn; thiếu thì lấy thêm bài trước đó, rồi các bài khác.
export function kaiwaPool(lessons) {
  let pool = KAIWA.filter(v => lessons.includes(v.lesson));
  const own = pool.length;
  // Bài đã chọn có quá ít câu: lấy thêm cho đủ một lượt chơi.
  const want = own >= MIN ? MIN : N;
  if (pool.length < want) {
    const maxL = Math.max(...lessons);
    pool = pool.concat(shuffle(KAIWA.filter(v => !lessons.includes(v.lesson) && v.lesson <= maxL)).slice(0, want - pool.length));
  }
  if (pool.length < want) pool = pool.concat(shuffle(KAIWA.filter(v => !pool.includes(v))).slice(0, want - pool.length));
  return { pool, own };
}

export default {
  id: 'kaiwa', name: 'Hội thoại 会話', icon: '💬', color: '#d62e6f',
  desc: 'Câu giao tiếp trong phần 会話 của sách',
  run(root, api) {
    let mode = 'vi';
    const { pool, own } = kaiwaPool(api.lessons);
    const seg = h('div', { class: 'seg' }, [['vi', 'Câu Nhật → nghĩa'], ['jp', 'Tình huống → câu Nhật']].map(([v, l]) =>
      h('button', { class: 'seg-btn' + (v === mode ? ' on' : ''), onclick: e => { mode = v; seg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, l)));
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, 'Luyện các câu chào hỏi, mời, cảm ơn… trong phần 会話 (hội thoại) của từng bài. Chọn nghĩa đúng của câu, hoặc chọn câu tiếng Nhật hợp với tình huống.'),
      h('p', { class: 'muted small' }, own
        ? `Bài đã chọn có ${own} thẻ 会話.`
        : 'Bài đã chọn không có mục 会話 trong sách, nên lấy thẻ từ bài khác.'),
      seg, h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const qs = sample(own >= MIN ? pool.filter(v => api.lessons.includes(v.lesson)) : pool, N);
      let i = 0, score = 0;
      const correct = [], wrong = [], miss = {};
      next();
      function next() {
        if (i >= qs.length) return api.finish({ score, total: qs.length, correct, wrong, miss, note: mode === 'vi' ? 'câu Nhật → nghĩa' : 'tình huống → câu Nhật' });
        const v = qs[i];
        const key = x => mode === 'vi' ? x.vi : x.kana;
        const opts = options(v, pool.length >= MIN ? pool : KAIWA, 4, key);
        const reveal = h('div', { class: 'reveal' });
        const nextBtn = h('button', { class: 'btn primary kw-next', hidden: true, onclick: () => { i++; next(); } }, 'Tiếp ▶');
        let done = false;
        const grid = h('div', { class: 'opt-grid tall' }, opts.map(o =>
          h('button', { class: 'opt', lang: mode === 'jp' ? 'ja' : null, onclick: e => {
            if (done) return; done = true;
            const ok = o.id === v.id || key(o) === key(v);
            e.currentTarget.classList.add(ok ? 'ok' : 'bad');
            if (ok) { score++; correct.push(v.id); sfx.ok(); } else { wrong.push(v.id); miss[v.id] = { y: key(o), a: key(v) }; sfx.bad(); }
            [...grid.children].forEach((b, k) => { if (opts[k].id === v.id) b.classList.add('ok'); });
            mount(reveal, jpWord(v), h('div', {}, v.vi, ' ', speakBtn(say(v))), h('div', { class: 'muted small' }, `Bài ${v.lesson}`));
            if (mode === 'jp') speak(say(v));
            nextBtn.hidden = false;
          } }, mode === 'vi' ? o.vi : o.kana)));
        const prompt = mode === 'vi'
          ? h('div', { class: 'card center' }, jpWord(v, { big: true }), speakBtn(say(v)))
          : h('div', { class: 'card center' }, h('div', { class: 'muted small' }, 'Nói thế nào bằng tiếng Nhật?'), h('div', { class: 'fc-vi' }, v.vi));
        mount(root, progressBar(i, qs.length),
          h('div', { class: 'hud' }, h('span', {}, `Câu ${i + 1}/${qs.length}`), h('b', {}, `Đúng: ${score}`)),
          prompt, grid, reveal, h('div', { class: 'row center' }, nextBtn));
        if (mode === 'vi') setTimeout(() => speak(say(v)), 250);
      }
    }
  },
};
