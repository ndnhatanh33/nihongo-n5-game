import { h, sample, shuffle, pick, progressBar, mount } from '../ui.js';
import { SENTENCES, PARTICLES } from '../data.js';
import { settings } from '../storage.js';
import { sentenceToRomaji } from '../romaji.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';

const N = 10;
const COMMON = ['は','が','を','に','で','へ','と','も','の','か'];
const READ = { は: 'wa', へ: 'e', を: 'o' };

export function sentencePool(lessons, filter, min = 6) {
  let pool = SENTENCES.filter(s => lessons.includes(s.lesson) && filter(s));
  if (pool.length < min) {
    const maxL = Math.max(...lessons);
    pool = pool.concat(shuffle(SENTENCES.filter(s => !pool.includes(s) && s.lesson <= maxL && filter(s))).slice(0, min - pool.length));
  }
  return pool;
}

export default {
  id: 'particle', name: 'Điền trợ từ', icon: '🧩', color: '#e76f51',
  desc: 'は・が・を・に・で… chọn trợ từ đúng',
  run(root, api) {
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, `Mỗi câu có một chỗ trống（　）. Chọn trợ từ đúng. ${N} câu lấy từ các bài đã chọn.`),
      h('div', { class: 'tip' }, h('b', {}, 'Nhớ nhanh: '), 'は chủ đề · が chủ ngữ / đối tượng của すき, わかります, あります · を tân ngữ · に thời điểm, đích, người nhận · で nơi hành động, phương tiện · へ hướng đi · と cùng với · も cũng · の của'),
      h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const pool = sentencePool(api.lessons, s => s.tokens.some(t => PARTICLES.includes(t)));
      const qs = sample(pool, Math.min(N, pool.length)).map(s => {
        const idxs = s.tokens.map((t, i) => PARTICLES.includes(t) ? i : -1).filter(i => i >= 0);
        return { s, idx: pick(idxs) };
      });
      let i = 0, score = 0;
      const correct = [], wrong = [], miss = {};
      next();
      function next() {
        if (i >= qs.length) return api.finish({ score, total: qs.length, correct, wrong, miss });
        const { s, idx } = qs[i];
        const ans = s.tokens[idx];
        const accept = new Set([ans, ...s.alts[idx]]);
        const distract = shuffle((COMMON.includes(ans) ? COMMON : PARTICLES).filter(p => !accept.has(p))).slice(0, 3);
        const opts = shuffle([ans, ...distract]);
        const blank = h('span', { class: 'blank' }, '　');
        const romaji = settings().romaji;
        const line = h('div', { class: 'sent-jp big', lang: 'ja' }, s.tokens.map((t, k) => k === idx ? blank : h('span', {}, t)).flatMap(x => [x, ' ']));
        const roma = romaji ? h('div', { class: 'romaji' }, s.tokens.map((t, k) => k === idx ? '___' : (READ[t] ?? sentenceToRomaji([t]))).join(' ')) : null;
        const explain = h('div', { class: 'reveal' });
        let done = false;
        const grid = h('div', { class: 'opt-grid particles' }, opts.map(p => h('button', { class: 'opt', lang: 'ja', onclick: e => {
          if (done) return; done = true;
          const ok = accept.has(p);
          e.currentTarget.classList.add(ok ? 'ok' : 'bad');
          [...grid.children].forEach(b => { if (b.textContent === ans) b.classList.add('ok'); });
          blank.textContent = ans; blank.classList.add(ok ? 'ok' : 'bad');
          if (ok) { score++; correct.push(s.id); sfx.ok(); } else { wrong.push(s.id); miss[s.id] = { q: 'Điền trợ từ: ' + s.tokens.map((t, k) => k === idx ? '＿' : t).join(' '), y: p, a: ans }; sfx.bad(); }
          mount(explain, 
            s.alts[idx].length ? h('div', { class: 'muted small' }, `Cũng đúng: ${s.alts[idx].join(', ')}`) : null,
            romaji ? h('div', { class: 'romaji' }, s.romaji) : null);
          speak(s.tokens.join(''));
          i++; setTimeout(next, ok ? 1500 : 2600);
        } }, p)));
        mount(root, progressBar(i, qs.length),
          h('div', { class: 'hud' }, h('span', {}, `Câu ${i + 1}/${qs.length} · Bài ${s.lesson}`), h('b', {}, `Đúng: ${score}`)),
          h('div', { class: 'card q-card' }, line, roma, h('div', { class: 'muted' }, s.vi), explain),
          grid);
      }
    }
  },
};
