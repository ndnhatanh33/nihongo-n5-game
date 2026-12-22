import { h, sample, shuffle, progressBar, mount } from '../ui.js';
import { PARTICLES } from '../data.js';
import { settings } from '../storage.js';
import { sentenceToRomaji } from '../romaji.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';
import { sentencePool } from './particle.js';

const N = 8;
// Gộp trợ từ vào từ đứng trước để thành khối dễ xếp: "わたし は" → "わたしは".
export function chunksOf(tokens) {
  const out = [];
  tokens.forEach(t => {
    if (out.length && PARTICLES.includes(t)) out[out.length - 1].push(t);
    else out.push([t]);
  });
  return out.map(c => ({ text: c.join(''), tokens: c }));
}

export default {
  id: 'sentence', name: 'Xếp câu', icon: '🧱', color: '#457b9d',
  desc: 'Sắp xếp các khối từ thành câu đúng',
  run(root, api) {
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, `Đọc nghĩa tiếng Việt, chạm các khối từ theo đúng thứ tự để tạo câu tiếng Nhật. Chạm vào khối đã xếp để bỏ ra. ${N} câu.`),
      h('div', { class: 'tip' }, h('b', {}, 'Mẹo: '), 'câu tiếng Nhật thường theo trật tự Chủ ngữ は → (thời gian) → (nơi chốn) → Tân ngữ を → Động từ ở cuối câu.'),
      h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const pool = sentencePool(api.lessons, s => chunksOf(s.tokens).length >= 3);
      const qs = sample(pool, Math.min(N, pool.length));
      let i = 0, score = 0;
      const correct = [], wrong = [], miss = {};
      next();
      function next() {
        if (i >= qs.length) return api.finish({ score, total: qs.length, correct, wrong, miss });
        const s = qs[i];
        const chunks = chunksOf(s.tokens);
        const target = chunks.map(c => c.text).join('|');
        let bank = shuffle(chunks.map((c, k) => ({ ...c, k })));
        if (bank.map(c => c.text).join('|') === target && chunks.length > 1) bank = [...bank.slice(1), bank[0]];
        let placed = [], firstTry = true;
        const answer = h('div', { class: 'answer-line' });
        const bankEl = h('div', { class: 'bank' });
        const feedback = h('div', { class: 'reveal' });
        const checkBtn = h('button', { class: 'btn primary big', onclick: check }, 'Kiểm tra');
        const romaji = settings().romaji;
        function draw() {
          mount(answer, ...(placed.length ? placed.map(c => h('button', { class: 'chunk placed', lang: 'ja', onclick: () => { placed = placed.filter(x => x !== c); bank.push(c); draw(); } },
            c.text, romaji ? h('small', {}, sentenceToRomaji(c.tokens)) : null)) : [h('span', { class: 'muted' }, 'Chạm các khối bên dưới…')]));
          mount(bankEl, ...bank.map(c => h('button', { class: 'chunk', lang: 'ja', onclick: () => { bank = bank.filter(x => x !== c); placed.push(c); draw(); } },
            c.text, romaji ? h('small', {}, sentenceToRomaji(c.tokens)) : null)));
          checkBtn.disabled = bank.length > 0;
        }
        function check() {
          const ok = placed.map(c => c.text).join('|') === target;
          if (ok) {
            if (firstTry) { score++; correct.push(s.id); }
            sfx.ok(); speak(s.tokens.join(''));
            answer.classList.add('ok');
            mount(feedback, h('b', {}, '✔ Chính xác!'), romaji ? h('div', { class: 'romaji' }, s.romaji) : null);
            checkBtn.replaceWith(h('button', { class: 'btn primary big', onclick: () => { i++; next(); } }, 'Câu tiếp ▶'));
          } else {
            sfx.bad(); answer.classList.add('shake'); setTimeout(() => answer.classList.remove('shake'), 500);
            if (firstTry) { firstTry = false; wrong.push(s.id); miss[s.id] = { y: placed.map(c => c.text).join(' ') }; }
            mount(feedback, h('span', {}, 'Chưa đúng, thử lại nhé! '),
              h('button', { class: 'btn ghost', onclick: () => { mount(feedback, h('div', { lang: 'ja', class: 'sent-jp' }, 'Đáp án: ' + s.tokens.join(' ')), romaji ? h('div', { class: 'romaji' }, s.romaji) : null); } }, 'Xem đáp án'));
          }
        }
        mount(root, progressBar(i, qs.length),
          h('div', { class: 'hud' }, h('span', {}, `Câu ${i + 1}/${qs.length} · Bài ${s.lesson}`), h('b', {}, `Đúng: ${score}`)),
          h('div', { class: 'card q-card' }, h('div', { class: 'q-vi' }, s.vi)),
          answer, bankEl, feedback, h('div', { class: 'center' }, checkBtn));
        draw();
      }
    }
  },
};
