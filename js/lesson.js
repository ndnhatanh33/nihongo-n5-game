// Trang bài học theo lộ trình 5 bước: Từ vựng → Ngữ pháp → Câu mẫu → Kiểm tra → Hội thoại.
import * as store from './storage.js';
import { LESSONS, TYPE_LABEL, PARTICLES, VOCAB } from './data.js';
import { h, glue, mount, speakBtn, jpWord, shuffle, sample, options, progressBar, starsFor, toast } from './ui.js';
import { speak, speakAsync, stopSpeaking } from './tts.js';
import { sfx } from './sfx.js';
import { sentenceToRomaji } from './romaji.js';
import { photo } from './photo.js';
import { reward, celebrate, popup } from './rewards.js';
import { bookDialogs } from './dialogs.js';
import { drillHome } from './drill.js';
import { bubble, sceneBreak } from './games/roleplay.js';

// Từ hoặc nghĩa dài thì chữ trên thẻ lật nhỏ lại cho vừa thẻ.
export function cardSize(v) {
  const fit = cardFit(v) ? ' fit' : '';
  const len = Math.max((v.kanji || v.kana).length, v.vi.length / 4);
  return (len > 9 ? ' xlong' : len > 5 ? ' long' : '') + fit;
}
// Từ đơn (tối đa 8 chữ, không có dấu cách): báo số chữ cho CSS tính cỡ chữ vừa 1 dòng. Câu chào dài thì được xuống dòng.
export function cardFit(v) {
  const s = v.kanji || v.kana;
  return s.length <= 8 && !/\s/.test(s) ? `--n:${s.length}` : '';
}

export const STEPS = [
  { k: 'vocab', icon: '🃏', label: 'Từ vựng' },
  { k: 'grammar', icon: '📐', label: 'Ngữ pháp' },
  { k: 'sent', icon: '💬', label: 'Câu mẫu' },
  { k: 'quiz', icon: '✅', label: 'Kiểm tra' },
  { k: 'dialog', icon: '🗣️', label: 'Hội thoại' },
];
const STEP_XP = 5;

const romajiOf = text => sentenceToRomaji(text.replace(/[、。？?]/g, ' ').split(/\s+/).filter(Boolean));
const hasKanji = t => /[\u4e00-\u9fff]/.test(t);

export function firstOpenStep(no) {
  const p = store.lessonProgress(no);
  return (STEPS.find(s => !p.steps[s.k]) || STEPS[0]).k;
}
export function lessonStatus(no) {
  const p = store.lessonProgress(no);
  const done = STEPS.filter(s => p.steps[s.k]).length;
  return { done, total: STEPS.length, stars: p.stars, complete: done === STEPS.length };
}
export const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

// Đánh dấu một bước xong: cộng XP, báo khi xong cả bài.
function completeStep(no, k) {
  if (!store.markStep(no, k)) return false;
  const st = STEPS.find(s => s.k === k);
  if (store.isLessonDone(no)) {
    celebrate();
    popup('🏁', `Hoàn thành Bài ${no}!`, 'Đủ 5 bước. Học tiếp bài sau nhé!');
  } else popup(st.icon, `Xong bước ${st.label}`, `+${STEP_XP} XP`);
  reward(STEP_XP);
  refreshStepper?.();
  return true;
}
let refreshStepper = null;

// Thẻ hội thoại: chạm câu để nghe, nút nghe cả bài, nút mở game luyện hội thoại.
export function dialogCard(d, heading, note, onListened) {
  let playing = 0;
  const chat = h('div', { class: 'chat' }, d.lines.flatMap(x => [x.brk ? sceneBreak() : null, bubble(x, d, { onclick: () => { playing++; stopSpeaking(); speak(x.kana); } })]));
  const playBtn = h('button', { class: 'btn dlg-play', onclick: async () => {
    const my = ++playing;
    playBtn.disabled = true;
    for (const x of d.lines) {
      if (my !== playing) break;
      chat.querySelectorAll('.bubble').forEach(b => b.classList.toggle('now', b.dataset.id === x.id));
      await speakAsync(x.kana, { part: x.part });
    }
    chat.querySelectorAll('.bubble.now').forEach(b => b.classList.remove('now'));
    playBtn.disabled = false;
    if (my === playing) onListened?.();
  } }, '▶ Nghe cả bài');
  return h('section', { class: 'card dialog-card', 'data-dialog': d.id },
    h('div', { class: 'muted small' }, heading),
    h('h3', {}, d.title, d.titleJa ? h('span', { class: 'muted small', lang: 'ja' }, ` ${d.titleJa}`) : null),
    d.scene ? h('p', { class: 'muted small' }, d.scene) : null,
    chat,
    h('p', { class: 'muted small' }, note),
    h('div', { class: 'row center' }, playBtn,
      h('a', { class: 'btn primary', href: `#/game/roleplay/${d.id}`, onclick: () => onListened?.() }, '🗣️ Luyện nói')));
}

export function viewLesson(app, no, stepKey, setTitle) {
  const l = LESSONS.find(x => x.no === no);
  if (!l) return false;
  setTitle(`Bài ${no}`, true);
  followLesson(no);
  const step = STEPS.some(s => s.k === stepKey) ? stepKey : firstOpenStep(no);
  const idx = STEPS.findIndex(s => s.k === step);
  const go = k => location.replace(`#/lesson/${no}/${k}`);

  const head = h('div', { class: 'lesson-head' });
  const stepper = h('nav', { class: 'stepper', 'aria-label': 'Các bước học' });
  refreshStepper = () => {
    const p = store.lessonProgress(no);
    const st = lessonStatus(no);
    mount(head,
      photo(`B${String(no).padStart(2, '0')}`, 'ph-head'),
      h('div', { class: 'lesson-head-text' },
        h('div', { class: 'lesson-topic' }, glue(l.topic)),
        h('div', { class: 'small' }, `${st.done}/${st.total} bước`, ' · ', h('span', { class: 'stars-inline', 'aria-label': `${st.stars} sao` }, starText(st.stars))),
        h('div', { class: 'mini-bar' }, h('div', { style: `width:${st.done / st.total * 100}%` }))));
    mount(stepper, STEPS.map((s, i) => h('button', {
      class: 'step' + (s.k === step ? ' on' : '') + (p.steps[s.k] ? ' done' : ''), type: 'button', 'data-k': s.k,
      'aria-current': s.k === step ? 'step' : null, onclick: () => go(s.k),
    }, h('span', { class: 'step-icon' }, p.steps[s.k] ? '✓' : s.icon), h('span', { class: 'step-label' }, `${i + 1}. ${s.label}`))));
  };
  refreshStepper();

  const body = h('div', { class: 'step-body', 'data-step': step });
  const prev = STEPS[idx - 1], next = STEPS[idx + 1];
  const nav = h('div', { class: 'row step-nav' },
    prev ? h('button', { class: 'btn ghost', onclick: () => go(prev.k) }, `◀ ${prev.label}`) : h('a', { class: 'btn ghost', href: '#/learn' }, '◀ Danh sách bài'),
    next ? h('button', { class: 'btn primary step-next', onclick: () => go(next.k) }, `${next.label} ▶`)
      : no < LESSONS[LESSONS.length - 1].no ? h('a', { class: 'btn primary step-next', href: `#/lesson/${no + 1}` }, `Bài ${no + 1} ▶`) : h('a', { class: 'btn primary', href: '#/learn' }, 'Xong 🎓'));
  const playGames = h('a', { class: 'btn lesson-games', href: '#/learn/games', onclick: () => followLesson(no, true) }, `🎮 Chơi trò chơi Bài ${no}`);
  // PC rộng: .lesson-top là thanh bên đứng yên, .lesson-main là cột học. Hẹp hơn: xếp dọc.
  mount(app, h('div', { class: 'lesson-layout' }, h('div', { class: 'lesson-top' }, head, stepper), h('div', { class: 'lesson-main' }, body, nav, playGames,
    h('p', { class: 'muted small note' }, 'Ghi chú: phần tóm tắt, câu ví dụ và hội thoại luyện tập được biên soạn lại để luyện tập, không chép nguyên văn sách giáo trình.'))));
  ({ vocab: stepVocab, grammar: stepGrammar, sent: stepSentences, quiz: stepQuiz, dialog: stepDialog })[step](body, l);
}

// Trò chơi ôn theo bài đang học: mở Bài N mà N chưa nằm trong "bài đang ôn" thì chuyển trò chơi sang Bài N
// (đã chọn nhiều bài và có N thì giữ nguyên). only=true: nút "Chơi trò chơi Bài N" → chỉ ôn đúng Bài N.
export function followLesson(no, only = false) {
  const cur = store.settings().lessons || [];
  if (only ? (cur.length === 1 && cur[0] === no) : cur.includes(no)) return;
  store.setSetting('lessons', [no]);
}

// ---------- 1. Từ vựng: thẻ lật + luyện tập ----------
function stepVocab(body, l) {
  let view = 'cards';
  const area = h('div'), todo = h('p', { class: 'small center vocab-todo' });
  const seg = h('div', { class: 'seg' }, [['cards', '🃏 Thẻ lật'], ['drill', '🎯 Luyện tập'], ['list', '📋 Danh sách']].map(([v, t]) =>
    h('button', { class: 'seg-btn', type: 'button', 'data-v': v, onclick: () => open(v) }, t)));
  const open = v => { view = v; render(); };
  // Mỗi lần đổi tab dùng khung mới, để phần luyện đang chạy ở tab cũ không vẽ đè lên tab mới.
  const render = () => {
    seg.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b.dataset.v === view));
    const el = h('div', { class: `vocab-area v-${view}` });
    mount(area, el);
    if (view === 'cards') deck(el, l.vocab);
    else if (view === 'drill') drillHome(el, l, () => finishPart('drill'));
    else mount(el, h('div', { class: 'vocab-list' }, l.vocab.map(vocabRow)));
    showTodo();
  };
  // Bước Từ vựng xong khi đã xem hết thẻ và luyện ít nhất 1 lượt (bước đã xong từ trước thì giữ nguyên).
  function showTodo() {
    const p = store.lessonProgress(l.no);
    todo.hidden = !!p.steps.vocab;
    todo.textContent = `Để xong bước này: ${p.cards ? '✅' : '⬜'} xem hết thẻ · ${p.drill ? '✅' : '⬜'} luyện tập 1 lượt`;
  }
  function finishPart(part) {
    const first = store.markVocabPart(l.no, part) && completeStep(l.no, 'vocab');
    showTodo();
    return first;
  }
  mount(body, seg, todo, area);
  render();

  function deck(el, words) {
    let i = 0, known = 0;
    const unknown = [];
    show();
    function show() {
      if (i >= words.length) return end();
      const v = words[i], size = cardSize(v);
      const card = h('div', { class: 'flip-card', tabindex: 0, role: 'button', 'aria-label': 'Chạm để lật thẻ' },
        h('div', { class: 'flip-inner' },
          h('div', { class: 'flip-face front' },
            photo(v.id, 'ph-card'),
            h('div', { class: 'flip-text' + size, style: cardFit(v) || null }, jpWord(v, { big: true }),
              h('div', { class: 'muted small only-touch' }, 'Chạm để lật · vuốt phải: thuộc, trái: chưa'),
              h('div', { class: 'muted small only-wide' }, 'Bấm vào thẻ để xem nghĩa'))),
          h('div', { class: 'flip-face back' },
            photo(v.id, 'ph-card'),
            h('div', { class: 'flip-text' + size }, h('div', { class: 'fc-vi' }, glue(v.vi)),
              h('div', { class: 'muted small' }, TYPE_LABEL[v.type]),
              h('div', { lang: 'ja', class: 'muted' }, v.kanji ? `${v.kanji}（${v.kana}）` : v.kana)))));
      const flip = () => { card.classList.toggle('flipped'); };
      card.addEventListener('click', flip);
      card.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });
      // Vuốt trái / phải
      let x0 = null;
      card.addEventListener('pointerdown', e => { x0 = e.clientX; });
      card.addEventListener('pointerup', e => {
        if (x0 == null) return; const dx = e.clientX - x0; x0 = null;
        if (Math.abs(dx) > 60) { e.stopPropagation(); answer(dx > 0); }
      });
      // Điện thoại: xếp dọc. PC: thẻ lớn bên trái, tiến độ và nút bên phải (.deck).
      mount(el, h('div', { class: 'deck' },
        h('div', { class: 'deck-status' }, progressBar(i, words.length),
          h('div', { class: 'hud' }, h('span', {}, `Thẻ ${i + 1}/${words.length}`), h('span', { class: 'only-touch' }, speakBtn(v.kana, '🔊 Nghe')), h('b', {}, `Thuộc: ${known}`))),
        card,
        h('div', { class: 'deck-side' },
          h('div', { class: 'row center only-wide' }, speakBtn(v.kana, '🔊 Nghe')),
          h('div', { class: 'row center fc-btns' },
            h('button', { class: 'btn bad deck-no', onclick: () => answer(false) }, '😕 Chưa thuộc'),
            h('button', { class: 'btn ok deck-yes', onclick: () => answer(true) }, '😊 Đã thuộc')),
          h('p', { class: 'muted small kbd-hint' }, h('span', {}, h('kbd', {}, 'Space'), ' lật thẻ'), h('span', {}, h('kbd', {}, '←'), ' chưa thuộc'), h('span', {}, h('kbd', {}, '→'), ' đã thuộc')))));
      setTimeout(() => speak(v.kana), 150);
      function answer(ok) {
        if (card.classList.contains('leaving')) return;
        store.srsAnswer(v.id, ok);
        if (ok) { known++; sfx.ok(); } else unknown.push(v);
        card.classList.add('leaving', ok ? 'to-right' : 'to-left');
        setTimeout(() => { i++; show(); }, 260);
      }
    }
    function end() {
      const first = finishPart('cards');
      if (!first && known) reward(Math.ceil(known / 5));
      mount(el, h('div', { class: 'card center deck-end' },
        h('div', { class: 'big-emoji' }, unknown.length ? '💪' : '🎉'),
        h('h3', {}, `Đã xem hết ${words.length} thẻ`),
        h('p', {}, `Thuộc ${known} · cần ôn ${unknown.length}`),
        h('div', { class: 'row center' }, h('button', { class: 'btn primary big deck-drill', type: 'button', onclick: () => open('drill') }, '🎯 Luyện tập ngay')),
        h('div', { class: 'row center' },
          unknown.length ? h('button', { class: 'btn', onclick: () => deck(el, shuffle(unknown)) }, `🔁 Ôn lại ${unknown.length} từ chưa thuộc`) : null,
          h('button', { class: 'btn ghost', onclick: () => deck(el, shuffle(l.vocab)) }, '🔀 Xáo và học lại'))));
    }
  }
}

function vocabRow(v) {
  return h('div', { class: 'vocab-row', onclick: () => speak(v.kana) },
    photo(v.id, 'ph-thumb') || h('span', { class: 'ph-thumb ph-empty' }),
    jpWord(v), h('div', { class: 'vocab-vi' }, glue(v.vi), h('div', { class: 'muted small' }, TYPE_LABEL[v.type])));
}

// ---------- 2. Ngữ pháp: thử nhanh sau mỗi mẫu ----------
function grammarCheck(g, l) {
  const toks = (g.ex || '').replace(/[、。]/g, ' ').split(/\s+/).filter(Boolean);
  if (toks.length < 2 || hasKanji(g.ex)) return null;
  const pi = toks.findIndex((t, i) => i > 0 && PARTICLES.includes(t));
  if (pi >= 0) {
    const ans = toks[pi];
    const opts = shuffle([ans, ...shuffle(PARTICLES.filter(p => p !== ans && !['の', 'か'].includes(p))).slice(0, 3)]);
    return { type: 'blank', toks, at: pi, ans, opts };
  }
  if (toks.length >= 3 && toks.length <= 7) return { type: 'order', toks };
  // Thay một từ bằng từ khác cùng loại
  const at = toks.length - 1;
  const pool = l.vocab.filter(v => v.kana !== toks[at] && !v.kana.includes('～')).map(v => v.kana);
  return { type: 'blank', toks, at, ans: toks[at], opts: shuffle([toks[at], ...sample(pool, 3)]) };
}

function stepGrammar(body, l) {
  let answered = 0, right = 0;
  const checks = l.grammar.map(g => grammarCheck(g, l));
  const total = checks.filter(Boolean).length;
  const status = h('p', { class: 'muted small center' });
  const upd = () => {
    status.textContent = `Đã thử ${answered}/${total} câu hỏi nhanh`;
    if (answered === total) { completeStep(l.no, 'grammar'); if (right) reward(right); }
  };
  mount(body, h('div', { class: 'step-grid' }, l.grammar.map((g, i) => grammarCard(g, checks[i], ok => { answered++; if (ok) right++; upd(); }))), status);
  upd();
}

function grammarCard(g, chk, onDone) {
  const romaji = store.settings().romaji;
  const box = h('div', { class: 'quick' });
  if (chk?.type === 'blank') {
    const line = h('div', { class: 'quick-line', lang: 'ja' }, chk.toks.map((t, i) => i === chk.at ? h('span', { class: 'blank' }, '＿＿') : t + ' '));
    let done = false;
    mount(box, h('div', { class: 'muted small' }, '🧩 Thử nhanh: chọn từ đúng điền vào chỗ trống'), line, g.exVi ? h('div', { class: 'muted small' }, g.exVi) : null,
      h('div', { class: 'chip-row' }, chk.opts.map(o => h('button', { class: 'chip-opt', lang: 'ja', type: 'button', 'data-ok': o === chk.ans ? '1' : '0', onclick: e => {
        if (done) return;
        const ok = o === chk.ans;
        e.currentTarget.classList.add(ok ? 'ok' : 'bad');
        if (!ok) { sfx.bad(); e.currentTarget.animate?.([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], 250); return; }
        done = true; sfx.ok();
        line.querySelector('.blank').textContent = chk.ans; line.querySelector('.blank').classList.add('filled');
        speak(g.ex);
        onDone(e.currentTarget.parentElement.querySelectorAll('.bad').length === 0);
      } }, o))));
  } else if (chk?.type === 'order') {
    const target = chk.toks;
    const picked = [];
    let mistakes = 0, done = false;
    const ans = h('div', { class: 'quick-line order-line', lang: 'ja' });
    const bank = h('div', { class: 'chip-row' });
    const render = () => {
      mount(ans, picked.length ? picked.join(' ') : h('span', { class: 'muted small' }, 'Chạm các từ theo đúng thứ tự…'));
      mount(bank, shuffled.map((t, i) => used.has(i) ? null : h('button', { class: 'chip-opt', lang: 'ja', type: 'button', onclick: e => {
        if (done) return;
        if (t !== target[picked.length]) { mistakes++; sfx.bad(); e.currentTarget.classList.add('bad'); setTimeout(() => e.currentTarget?.classList.remove('bad'), 300); return; }
        used.add(i); picked.push(t); render();
        if (picked.length === target.length) { done = true; sfx.ok(); ans.classList.add('filled'); speak(g.ex); onDone(mistakes === 0); }
      } }, t)));
    };
    let shuffled = shuffle(target);
    if (shuffled.join() === target.join()) shuffled = [...target].reverse();
    const used = new Set();
    box.dataset.answer = target.join('|');
    mount(box, h('div', { class: 'muted small' }, '🧩 Thử nhanh: sắp xếp lại câu ví dụ'), g.exVi ? h('div', { class: 'small' }, `“${g.exVi}”`) : null, ans, bank);
    render();
  }
  return h('div', { class: 'card grammar' },
    h('div', { class: 'pattern', lang: 'ja' }, glue(g.p)),
    h('p', {}, g.vi),
    g.ex ? h('details', { class: 'example' }, h('summary', {}, 'Xem câu ví dụ'),
      h('div', { lang: 'ja' }, g.ex, ' ', speakBtn(g.ex)),
      romaji && !hasKanji(g.ex) ? h('div', { class: 'romaji' }, romajiOf(g.ex)) : null,
      g.exVi ? h('div', { class: 'muted' }, g.exVi) : null) : null,
    chk ? box : null);
}

// ---------- 3. Câu mẫu: minh hoạ + chạm để xem nghĩa ----------
function stepSentences(body, l) {
  const romaji = store.settings().romaji;
  const seen = new Set();
  const status = h('p', { class: 'muted small center' });
  const upd = () => {
    status.textContent = `Đã xem nghĩa ${seen.size}/${l.sentences.length} câu`;
    if (seen.size === l.sentences.length) completeStep(l.no, 'sent');
  };
  const cards = l.sentences.map(s => {
    const vi = h('div', { class: 'sent-vi hidden-vi' }, '👆 Chạm để xem nghĩa');
    const card = h('div', { class: 'card sent-card', 'data-id': s.id, onclick: () => {
      speak(s.tokens.join(''));
      if (!seen.has(s.id)) { seen.add(s.id); vi.textContent = s.vi; vi.classList.remove('hidden-vi'); card.classList.add('seen'); upd(); }
    } },
      photo(s.id, 'ph-banner'),
      h('div', { lang: 'ja', class: 'sent-jp' }, s.tokens.join(' ')),
      romaji ? h('div', { class: 'romaji' }, s.romaji) : null,
      vi);
    return card;
  });
  mount(body, h('p', { class: 'muted small' }, 'Chạm vào mỗi câu để nghe và xem nghĩa. Thử đoán nghĩa trước khi chạm nhé!'),
    h('div', { class: 'step-grid' }, cards), status,
    h('div', { class: 'row center' }, h('button', { class: 'btn ghost small', onclick: () => cards.forEach(c => !c.classList.contains('seen') && c.click()) }, 'Hiện tất cả nghĩa')));
  upd();
}

// ---------- 4. Kiểm tra nhanh của bài ----------
function buildQuiz(l) {
  const vocab = l.vocab.filter(v => !v.kana.includes('～'));
  const pool = vocab.length >= 4 ? vocab : VOCAB;
  const qs = [];
  const words = sample(vocab, 6);
  words.forEach((v, i) => {
    const kind = ['meaning', 'listen', 'jp'][i % 3];
    qs.push({ kind, v, opts: options(v, pool, 4, kind === 'meaning' ? x => x.vi : x => x.kana) });
  });
  sample(l.sentences.filter(s => s.tokens.some((t, i) => i > 0 && PARTICLES.includes(t))), 2).forEach(s => {
    const at = s.tokens.findIndex((t, i) => i > 0 && PARTICLES.includes(t));
    const ans = s.tokens[at];
    const ok = [ans, ...(s.alts[at] || [])];
    qs.push({ kind: 'particle', s, at, ans, okSet: ok, opts: shuffle([ans, ...shuffle(PARTICLES.filter(p => !ok.includes(p))).slice(0, 3)]) });
  });
  return shuffle(qs);
}

function stepQuiz(body, l) {
  const p = store.lessonProgress(l.no);
  mount(body, h('div', { class: 'card center' },
    h('div', { class: 'big-emoji' }, '✅'),
    h('h3', {}, 'Kiểm tra nhanh Bài ' + l.no),
    h('p', {}, '8 câu: nghĩa của từ, nghe chọn từ, chọn từ tiếng Nhật, điền trợ từ.'),
    p.stars ? h('p', { class: 'pill ok' }, `Kỷ lục: ${starText(p.stars)}`) : null,
    h('button', { class: 'btn primary big quiz-start', onclick: () => run(buildQuiz(l)) }, 'Bắt đầu ▶')));

  function run(qs) {
    let i = 0, score = 0;
    const correct = [], wrong = [], miss = {};
    next();
    function next() {
      if (i >= qs.length) return finish();
      const q = qs[i];
      let done = false;
      const nextBtn = h('button', { class: 'btn primary quiz-next', hidden: true, onclick: () => { i++; next(); } }, i + 1 < qs.length ? 'Tiếp ▶' : 'Xem kết quả');
      const choose = (ok, el, id, m) => {
        if (done) return; done = true;
        el.classList.add(ok ? 'ok' : 'bad');
        if (ok) { score++; sfx.ok(); correct.push(id); } else { sfx.bad(); wrong.push(id); miss[id] = m; }
        [...grid.children].forEach((b, k) => { if (b.dataset.ok === '1') b.classList.add('ok'); void k; });
        nextBtn.hidden = false;
        nextBtn.scrollIntoView?.({ block: 'nearest' });
      };
      let prompt, grid;
      if (q.kind === 'particle') {
        prompt = h('div', { class: 'card center' }, h('div', { class: 'muted small' }, 'Chọn trợ từ đúng'),
          h('div', { class: 'sent-jp', lang: 'ja' }, q.s.tokens.map((t, k) => k === q.at ? h('span', { class: 'blank' }, '＿') : t + ' ')),
          h('div', { class: 'muted' }, q.s.vi));
        grid = h('div', { class: 'opt-grid' }, q.opts.map(o => h('button', { class: 'opt', lang: 'ja', 'data-ok': q.okSet.includes(o) ? '1' : '0', onclick: e => {
          choose(q.okSet.includes(o), e.currentTarget, q.s.id, { q: 'Điền trợ từ: ' + q.s.tokens.map((t, k) => k === q.at ? '＿' : t).join(' '), y: o, a: q.ans });
          if (done) { prompt.querySelector('.blank').textContent = q.ans; speak(q.s.tokens.join('')); }
        } }, o)));
      } else {
        const v = q.v;
        const key = q.kind === 'meaning' ? x => x.vi : x => x.kana;
        prompt = q.kind === 'meaning'
          ? h('div', { class: 'card center' }, h('div', { class: 'muted small' }, 'Từ này nghĩa là gì?'), jpWord(v, { big: true }), speakBtn(v.kana))
          : q.kind === 'listen'
            ? h('div', { class: 'card center' }, h('div', { class: 'muted small' }, 'Nghe và chọn từ đúng'), h('button', { class: 'btn big quiz-listen', onclick: () => speak(v.kana) }, '🔊 Nghe lại'))
            : h('div', { class: 'card center' }, h('div', { class: 'muted small' }, 'Chọn từ tiếng Nhật'), photo(v.id, 'ph-card'), h('div', { class: 'fc-vi' }, glue(v.vi)));
        grid = h('div', { class: 'opt-grid tall' }, q.opts.map(o => h('button', {
          class: 'opt', lang: q.kind === 'meaning' ? null : 'ja', 'data-ok': key(o) === key(v) ? '1' : '0',
          onclick: e => { choose(key(o) === key(v), e.currentTarget, v.id, { q: { meaning: 'Chọn nghĩa của từ', listen: 'Nghe và chọn từ' }[q.kind] || 'Chọn từ tiếng Nhật', y: key(o), a: key(v) }); if (q.kind !== 'listen') speak(v.kana); },
        }, glue(q.kind === 'meaning' ? o.vi : o.kana))));
        if (q.kind === 'listen') setTimeout(() => speak(v.kana), 250);
      }
      mount(body, progressBar(i, qs.length), h('div', { class: 'hud' }, h('span', {}, `Câu ${i + 1}/${qs.length}`), h('b', {}, `Đúng: ${score}`)),
        prompt, grid, h('div', { class: 'row center' }, nextBtn));
      body.scrollIntoView?.({ block: 'start' }); // câu mới luôn bắt đầu từ đầu khung
    }
    function finish() {
      const stars = starsFor(score, qs.length);
      store.recordSession({ game: 'lesson', lessons: [l.no], score, total: qs.length, correct, wrong, miss });
      const newBest = store.setLessonStars(l.no, stars);
      if (stars >= 1) completeStep(l.no, 'quiz');
      reward(score);
      if (stars >= 2) celebrate();
      mount(body, h('div', { class: 'result' },
        h('div', { class: 'result-stars' }, [0, 1, 2].map(k => h('span', { class: k < stars ? 'on' : '' }, '★'))),
        h('h2', {}, ['Cố lên nhé!', 'Khá lắm!', 'Giỏi quá!', 'Xuất sắc! すごい！'][stars]),
        h('div', { class: 'result-score' }, h('b', {}, score), ` / ${qs.length}`),
        h('p', { class: 'pill ok' }, `+${score} XP`),
        stars < 1 && !store.lessonProgress(l.no).steps.quiz ? h('p', { class: 'pill warn' }, `Đúng từ ${Math.ceil(qs.length * 0.4)}/${qs.length} câu để hoàn thành bước này. Thử lại nhé!`) : null,
        newBest ? h('p', { class: 'pill ok big' }, '🏆 Kỷ lục mới của bài!') : null,
        h('div', { class: 'row center' }, h('button', { class: 'btn', onclick: () => run(buildQuiz(l)) }, '↻ Làm lại'))));
    }
  }
}

// ---------- 5. Hội thoại ----------
function stepDialog(body, l) {
  const done = () => completeStep(l.no, 'dialog');
  const book = bookDialogs().filter(d => d.lesson === l.no);
  mount(body, h('div', { class: 'dialog-grid' }, h('div', {},
    l.dialog ? dialogCard(l.dialog, '🗣️ Hội thoại luyện tập', 'Hội thoại tự soạn theo tình huống của bài, để luyện nghe – nói.', done) : null,
    book.map(d => dialogCard(d, '📖 Hội thoại sách', 'Từ file hội thoại sách bạn đã nhập (chỉ lưu trên máy này).', done))),
    h('aside', {}, h('h3', { class: 'section-title' }, 'Thẻ câu 会話'),
    l.kaiwa.length
      ? h('div', { class: 'vocab-list kaiwa-list' }, l.kaiwa.map(v => h('div', { class: 'vocab-row', onclick: () => speak(v.kana.replace(/[～〜…]/g, ' ')) },
          jpWord(v), h('div', { class: 'vocab-vi' }, v.vi))))
      : h('p', { class: 'muted center' }, 'Bài này không có thẻ câu 会話 trong sách.'))),
    h('p', { class: 'muted small center' }, 'Nghe hết hội thoại (▶) hoặc mở Luyện nói để hoàn thành bước này.'));
}

export { toast };
