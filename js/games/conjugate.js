import { h, sample, shuffle, pick, progressBar, mount } from '../ui.js';
import { VOCAB } from '../data.js';
import { settings } from '../storage.js';
import { kanaToRomaji } from '../romaji.js';
import { conjugate, distractors, ruleHint, FORMS, GROUP_LABEL } from '../conjugate.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';

const N = 10;
export default {
  id: 'conjugate', name: 'Chia động từ', icon: '🔄', color: '#264653',
  desc: 'Đổi thể ます sang て・ない・từ điển・た',
  run(root, api) {
    const maxL = Math.max(...api.lessons);
    const forms = new Set(Object.entries(FORMS).filter(([, f]) => f.lesson <= Math.max(maxL, 14)).map(([k]) => k));
    const chips = Object.entries(FORMS).map(([k, f]) => {
      const b = h('button', { class: 'chip wide' + (forms.has(k) ? ' on' : ''), onclick: () => {
        if (forms.has(k) && forms.size === 1) return;
        forms.has(k) ? forms.delete(k) : forms.add(k); b.classList.toggle('on');
      } }, `${f.label} (bài ${f.lesson})`);
      return b;
    });
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, `Cho động từ ở thể ます, chọn dạng đúng của thể được hỏi. ${N} câu. Động từ lấy từ bài 4 đến bài ${Math.max(maxL, 14)}.`),
      h('div', { class: 'tip' }, h('b', {}, 'Phân nhóm: '), 'Nhóm III: します, きます(来). Nhóm II: phần lớn có âm え trước ます (たべます) và một số âm い (みます, おきます, かります…). Còn lại là nhóm I.'),
      h('h4', {}, 'Luyện thể'), h('div', { class: 'chips' }, chips),
      h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const verbs = VOCAB.filter(v => v.type.startsWith('v') && v.lesson <= Math.max(maxL, 14));
      // Ưu tiên động từ thuộc bài đang chọn
      const mine = verbs.filter(v => api.lessons.includes(v.lesson));
      const seen = new Set();
      const uniq = arr => arr.filter(v => !seen.has(v.kana) && seen.add(v.kana));
      const qs = uniq([...shuffle(mine), ...shuffle(verbs)]).slice(0, N).map(v => ({ v, form: pick([...forms]) }));
      let i = 0, score = 0;
      const correct = [], wrong = [], miss = {};
      next();
      function next() {
        if (i >= qs.length) return api.finish({ score, total: qs.length, correct, wrong, miss });
        const { v, form } = qs[i];
        const ans = conjugate(v.kana, v.type, form);
        const opts = shuffle([ans, ...sample(distractors(v.kana, v.type, form), 3)]);
        const romaji = settings().romaji;
        const explain = h('div', { class: 'reveal' });
        let done = false;
        const grid = h('div', { class: 'opt-grid' }, opts.map(o => h('button', { class: 'opt', lang: 'ja', onclick: e => {
          if (done) return; done = true;
          const ok = o === ans;
          e.currentTarget.classList.add(ok ? 'ok' : 'bad');
          [...grid.children].forEach(b => { if (b.dataset.v === ans) b.classList.add('ok'); });
          if (ok) { score++; correct.push(v.id); sfx.ok(); } else { wrong.push(v.id); miss[v.id] = { q: `Chia sang: ${FORMS[form].label}`, y: o, a: ans }; sfx.bad(); }
          speak(ans);
          mount(explain, h('div', {}, h('b', {}, GROUP_LABEL[v.type]), ' · ', ruleHint(v.kana, v.type, form)));
          explain.append(h('button', { class: 'btn primary', onclick: () => { i++; next(); } }, 'Tiếp ▶'));
        }, 'data-v': o }, o, romaji ? h('small', {}, kanaToRomaji(o)) : null)));
        mount(root, progressBar(i, qs.length),
          h('div', { class: 'hud' }, h('span', {}, `Câu ${i + 1}/${qs.length}`), h('b', {}, `Đúng: ${score}`)),
          h('div', { class: 'card q-card center' },
            h('div', { class: 'sent-jp big', lang: 'ja' }, v.kana),
            romaji ? h('div', { class: 'romaji' }, v.romaji) : null,
            h('div', { class: 'muted' }, `${v.kanji ? v.kanji + ' · ' : ''}${v.vi}`),
            h('div', { class: 'ask' }, '→ ', h('b', {}, FORMS[form].label), ' ?')),
          grid, explain);
      }
    }
  },
};
