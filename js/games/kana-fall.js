import { h, pick, options, mount } from '../ui.js';
import { KANA } from '../data.js';
import { speak } from '../tts.js';
import { sfx } from '../sfx.js';

export default {
  id: 'kana', name: 'Kana Rơi', icon: '🌸', color: '#e85d8a',
  desc: 'Chọn đúng romaji trước khi chữ rơi chạm đất',
  run(root, api) {
    const cfg = { script: 'h', sets: new Set(['basic']) };
    const seg = (key, items) => h('div', { class: 'seg' }, items.map(([v, label]) => {
      const b = h('button', { class: 'seg-btn' + (cfg[key] === v ? ' on' : ''), onclick: () => { cfg[key] = v; b.parentNode.querySelectorAll('.seg-btn').forEach(x => x.classList.toggle('on', x === b)); } }, label);
      return b;
    }));
    const setBtn = (v, label) => {
      const b = h('button', { class: 'chip wide' + (cfg.sets.has(v) ? ' on' : ''), onclick: () => {
        if (cfg.sets.has(v) && cfg.sets.size === 1) return;
        cfg.sets.has(v) ? cfg.sets.delete(v) : cfg.sets.add(v); b.classList.toggle('on');
      } }, label);
      return b;
    };
    mount(root, h('div', { class: 'setup card' },
      h('p', {}, 'Chữ kana rơi từ trên xuống. Chạm đáp án romaji đúng trước khi chữ chạm đáy. Có 3 mạng ❤️, càng đúng nhiều chữ rơi càng nhanh!'),
      h('h4', {}, 'Bảng chữ'), seg('script', [['h', 'Hiragana'], ['k', 'Katakana'], ['both', 'Cả hai']]),
      h('h4', {}, 'Nhóm âm'),
      h('div', { class: 'chips' }, setBtn('basic', 'Cơ bản'), setBtn('daku', 'Âm đục ゛゜'), setBtn('yoon', 'Âm ghép ゃゅょ')),
      h('button', { class: 'btn primary big', onclick: play }, 'Bắt đầu ▶')));

    function play() {
      const pool = KANA.filter(k => (cfg.script === 'both' || k.script === cfg.script) && cfg.sets.has(k.set));
      let score = 0, lives = 3, speed = 6000, raf = 0, cur = null, t0 = 0, locked = false;
      const correct = [], wrong = [], miss = {};
      const hud = h('div', { class: 'hud' });
      const tile = h('div', { class: 'fall-tile', lang: 'ja' });
      const field = h('div', { class: 'fall-field' }, tile, h('div', { class: 'ground' }));
      const opts = h('div', { class: 'opt-grid' });
      mount(root, hud, field, opts);
      const drawHud = () => mount(hud, h('span', {}, '❤️'.repeat(lives) + '🤍'.repeat(3 - lives)), h('b', {}, `Điểm: ${score}`));

      function next() {
        locked = false;
        let k; do { k = pick(pool); } while (pool.length > 1 && cur && k.id === cur.id);
        cur = k;
        tile.textContent = k.kana; tile.className = 'fall-tile';
        tile.style.left = `${10 + Math.random() * 60}%`;
        mount(opts, ...options(k, pool, 4, x => x.romaji).map(o =>
          h('button', { class: 'opt', onclick: e => answer(o, e.currentTarget) }, o.romaji)));
        t0 = performance.now();
        cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
      }
      function tick(now) {
        const p = (now - t0) / speed;
        const max = field.clientHeight - tile.offsetHeight - 8;
        tile.style.transform = `translateY(${Math.min(1, p) * max}px)`;
        if (p >= 1) return fail(null);
        raf = requestAnimationFrame(tick);
      }
      function answer(o, btn) {
        if (locked) return;
        if (o.id === cur.id || o.romaji === cur.romaji) {
          locked = true; cancelAnimationFrame(raf);
          score++; correct.push(cur.id); sfx.ok(); speak(cur.kana);
          btn.classList.add('ok'); tile.classList.add('pop');
          speed = Math.max(2200, speed * 0.96);
          drawHud(); setTimeout(next, 450);
        } else fail(btn);
      }
      function fail(btn) {
        locked = true; cancelAnimationFrame(raf);
        lives--; wrong.push(cur.id); miss[cur.id] = { y: btn?.textContent || 'không kịp chọn', a: cur.romaji }; sfx.bad();
        btn?.classList.add('bad');
        [...opts.children].find(b => b.textContent === cur.romaji)?.classList.add('ok');
        tile.classList.add('shake');
        drawHud();
        setTimeout(() => lives > 0 ? next() : api.finish({ score, total: score + wrong.length, correct, wrong, miss, note: { h: 'Hiragana', k: 'Katakana', both: 'Hiragana và Katakana' }[cfg.script], extra: `Bạn đã trả lời đúng ${score} chữ.` }), 1100);
      }
      api.onCleanup(() => cancelAnimationFrame(raf));
      drawHud(); next();
    }
  },
};
