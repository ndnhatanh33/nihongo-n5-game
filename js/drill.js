// Luyện từ vựng tương tác trong bước 1 của bài học: Nối cặp, Xếp chữ, Điền vào câu, Gõ lại từ, và Luyện trộn.
import * as store from './storage.js';
import { VOCAB } from './data.js';
import { h, glue, mount, shuffle, sample, speakBtn, jpWord, progressBar, starsFor } from './ui.js';
import { speak, hasJapaneseVoice } from './tts.js';
import { sfx } from './sfx.js';
import { photo } from './photo.js';
import { diffChars } from './speech.js';
import { reward, celebrate } from './rewards.js';
import { mochiEl, resultLine } from './mochi.js';
import { romajiToKana, typedOK, kanaKey } from './romaji.js';
import { bare, isTemplate, clozeOf, clozeWrong, loadCloze } from './cloze.js';

const MIX_WORDS = 8, ONE_WORDS = 8, MATCH_WORDS = 10, RETRY = 2;
export const KINDS = [
  { k: 'match', icon: '🔗', name: 'Nối cặp', desc: 'Nối từ với nghĩa' },
  { k: 'tiles', icon: '🧩', name: 'Xếp chữ', desc: 'Ghép các ô kana' },
  { k: 'cloze', icon: '✏️', name: 'Điền vào câu', desc: 'Chọn từ hợp ngữ cảnh' },
  { k: 'type', icon: '⌨️', name: 'Gõ lại từ', desc: 'Nhớ và tự gõ' },
];

// Tách kana thành ô chữ; âm ghép (しょ, ティ) đi liền. Từ dài gộp 2 âm một ô để vừa màn hình.
export function kanaTiles(kana) {
  const t = [];
  for (const ch of bare(kana).replace(/[\s、]/g, '')) if (/[ゃゅょぁぃぅぇぉャュョァィゥェォ]/.test(ch) && t.length) t[t.length - 1] += ch; else t.push(ch);
  if (t.length <= 8) return t;
  const out = []; for (let i = 0; i < t.length; i += 2) out.push(t[i] + (t[i + 1] || ''));
  return out;
}
const canTiles = v => !isTemplate(v) && kanaTiles(v.kana).length >= 2 && !/[a-z0-9]/i.test(v.kana);
const canType = v => !isTemplate(v);

// Ưu tiên từ chưa thuộc (hộp SRS thấp) và ít được luyện.
function pickWords(words, n) {
  const st = store.stats();
  const rank = v => (store.srsOf(v.id)?.box ?? 0) * 100 + Math.min(99, (st[v.id]?.c || 0) + (st[v.id]?.w || 0));
  return shuffle(words).sort((a, b) => rank(a) - rank(b)).slice(0, n);
}
// Chia bảng nối cặp: trong một bảng không có 2 từ trùng nghĩa hoặc trùng cách viết.
function boards(words, size) {
  const out = [];
  for (const v of words) {
    const b = out.find(x => x.length < size && !x.some(y => y.vi === v.vi || y.kana === v.kana));
    if (b) b.push(v); else out.push([v]);
  }
  return out.filter(b => b.length > 1);
}

// Dựng một lượt: danh sách câu hỏi theo thứ tự dễ → khó.
export function buildRound(l, mode, cloze, only = null) {
  const src = only || l.vocab;
  const clozeQ = v => ({ kind: 'cloze', v, c: sample(cloze.get(v.id), 1)[0] });
  if (mode === 'match') { const w = pickWords(src, MATCH_WORDS); return boards(w, 5).map(words => ({ kind: 'match', words })); }
  if (mode === 'tiles') return pickWords(src.filter(canTiles), ONE_WORDS).map(v => ({ kind: 'tiles', v }));
  if (mode === 'type') return pickWords(src.filter(canType), ONE_WORDS).map(v => ({ kind: 'type', v }));
  if (mode === 'cloze') return pickWords(src.filter(v => cloze.has(v.id)), ONE_WORDS).map(clozeQ);
  // Ít nhất 2 từ có câu điền (nếu bài có), để lượt trộn nào cũng đủ 4 dạng.
  const usable = src.filter(v => canTiles(v) || canType(v) || cloze.has(v.id));
  const sure = pickWords(usable.filter(v => cloze.has(v.id)), 2);
  const words = [...sure, ...pickWords(usable.filter(v => !sure.includes(v)), MIX_WORDS - sure.length)];
  const inCloze = shuffle(words.filter(v => cloze.has(v.id))).slice(0, 3);
  const rest = shuffle(words.filter(v => !inCloze.includes(v)));
  const tiles = rest.filter(canTiles).slice(0, Math.ceil(rest.length / 2));
  const typed = rest.filter(v => !tiles.includes(v));
  return [...boards(words, 4).map(w => ({ kind: 'match', words: w })), ...tiles.map(v => ({ kind: 'tiles', v })), ...inCloze.map(clozeQ), ...typed.map(v => ({ kind: 'type', v }))];
}

// Tab "Luyện tập". onDone(): báo đã luyện xong một lượt.
export async function drillHome(el, l, onDone) {
  mount(el, h('p', { class: 'muted center' }, 'Đang chuẩn bị…'));
  const cloze = clozeOf(l, await loadCloze(l.no));
  const back = () => drillHome(el, l, onDone);
  const start = (mode, only) => play(el, l, mode, cloze, { only, back, start, onDone });
  mount(el, h('div', { class: 'card center drill-home' },
    h('h3', {}, '🎯 Luyện từ vựng'),
    h('p', { class: 'muted small' }, `Mỗi lượt ${MIX_WORDS} từ, đi từ dễ tới khó. Từ làm sai sẽ quay lại cuối lượt.`),
    h('button', { class: 'btn primary big drill-mix', type: 'button', onclick: () => start('mix') }, '🔀 Luyện trộn ▶'),
    h('div', { class: 'muted small drill-or' }, 'hoặc chọn một dạng'),
    h('div', { class: 'drill-kinds' }, KINDS.map(x => {
      const off = x.k === 'cloze' && cloze.size < 2;
      return h('button', { class: 'drill-kind', type: 'button', 'data-k': x.k, disabled: off, onclick: () => start(x.k) },
        h('span', { class: 'drill-icon' }, x.icon), h('b', {}, x.name), h('small', { class: 'muted' }, off ? 'Bài này chưa có câu' : x.desc));
    }))));
}

function play(el, l, mode, cloze, ctx) {
  const queue = buildRound(l, mode, cloze, ctx.only);
  if (!queue.length) return ctx.back();
  const words = [...new Map(queue.flatMap(q => q.words || [q.v]).map(v => [v.id, v])).values()];
  const missed = new Set(), info = {}, retries = new Map();
  let i = 0;
  next();

  function next() {
    if (i >= queue.length) return finish();
    const q = queue[i], kind = KINDS.find(k => k.k === q.kind);
    const stage = h('div', { class: 'drill-stage', 'data-kind': q.kind });
    const foot = h('div', { class: 'drill-foot' });
    mount(el, progressBar(i, queue.length),
      h('div', { class: 'hud' }, h('span', {}, `${kind.icon} ${kind.name}`, q.retry ? h('span', { class: 'pill warn' }, 'Ôn lại') : null), h('button', { class: 'btn ghost small drill-quit', type: 'button', onclick: ctx.back }, '✕ Dừng')),
      stage, foot);
    const go = () => { i++; next(); };
    const miss = (v, m) => { if (!missed.has(v.id)) info[v.id] = { q: kind.name, ...m }; missed.add(v.id); };
    // Hiện đáp án + nút Tiếp. ok=false: từ quay lại cuối lượt (tối đa RETRY lần).
    const done = (ok, v, { say = bare(v.kana), detail = null, hinted = false, said, ans, ask } = {}) => {
      if (!ok || hinted) miss(v, { y: ok ? 'làm được nhưng phải xem gợi ý' : said, a: ok ? null : ans, ...(ask ? { q: `${kind.name}: ${ask}` } : {}) });
      if (!ok && (retries.get(v.id) || 0) < RETRY) {
        retries.set(v.id, (retries.get(v.id) || 0) + 1);
        queue.push({ ...q, retry: true });
      }
      (ok ? sfx.ok : sfx.bad)();
      speak(say);
      const btn = h('button', { class: 'btn primary drill-next', type: 'button', onclick: go }, i + 1 < queue.length ? 'Tiếp ▶' : 'Xem kết quả');
      mount(foot, h('div', { class: 'drill-fb ' + (ok ? 'ok' : 'bad'), role: 'status' },
        h('b', {}, ok ? (hinted ? '👍 Đúng rồi (có gợi ý)' : '🎉 Chính xác!') : '💡 Đáp án đúng'),
        h('div', { class: 'row center' }, jpWord(v), speakBtn(say)), detail, h('div', { class: 'muted small' }, v.vi)), btn);
      btn.focus({ preventScroll: true });
      btn.scrollIntoView?.({ block: 'nearest' });
    };
    ({ match, tiles, cloze: clozeQ, type })[q.kind](stage, foot, q, { done, go, miss });
    el.scrollIntoView?.({ block: 'start' }); // câu mới luôn bắt đầu từ đầu khung
  }

  function finish() {
    const wrong = words.filter(v => missed.has(v.id)), right = words.filter(v => !missed.has(v.id));
    // SRS: mỗi từ tính một lần mỗi lượt. Đúng nhưng chưa tới hạn ôn thì giữ hộp, tránh lên hộp vì luyện dồn trong ngày.
    right.forEach(v => { const s = store.srsOf(v.id); if (!s || s.due <= Date.now()) store.srsAnswer(v.id, true); });
    wrong.forEach(v => store.srsAnswer(v.id, false));
    const stars = starsFor(right.length, words.length), [pose, line] = resultLine(stars);
    store.recordSession({ game: 'drill', lessons: [l.no], score: right.length, total: words.length, correct: right.map(v => v.id), wrong: wrong.map(v => v.id), miss: info, note: mode === 'mix' ? 'luyện trộn' : KINDS.find(k => k.k === mode)?.name });
    reward(right.length + 2);
    if (stars === 3) celebrate();
    mount(el, h('div', { class: 'result drill-end' },
      mochiEl(pose, { size: 96 }),
      h('p', {}, line),
      h('div', { class: 'result-score' }, h('b', {}, right.length), ` / ${words.length}`),
      h('p', { class: 'muted small' }, 'từ làm đúng ngay, không cần gợi ý'),
      h('p', { class: 'pill ok' }, `+${right.length + 2} XP`),
      wrong.length ? h('div', { class: 'card left' }, h('b', {}, 'Từ cần ôn thêm'), h('ul', { class: 'plain' }, wrong.map(v => h('li', {}, h('span', { lang: 'ja' }, v.kanji ? `${v.kanji}（${v.kana}）` : v.kana), h('span', { class: 'muted' }, ` — ${v.vi}`), speakBtn(bare(v.kana)))))) : null,
      h('div', { class: 'row center' },
        wrong.length > 1 ? h('button', { class: 'btn drill-again-wrong', type: 'button', onclick: () => ctx.start(mode, wrong) }, `🔁 Ôn ${wrong.length} từ sai`) : null,
        h('button', { class: 'btn primary drill-again', type: 'button', onclick: () => ctx.start(mode) }, 'Lượt nữa ▶'),
        h('button', { class: 'btn ghost', type: 'button', onclick: ctx.back }, 'Chọn dạng khác'))));
    el.scrollIntoView?.({ block: 'start' });
    ctx.onDone();
  }
}

// ---------- 🔗 Nối cặp ----------
function match(stage, foot, q, { go, miss }) {
  let picked = null, left = q.words.length;
  const card = (v, side) => {
    const b = h('button', { class: 'pair ' + side, type: 'button', 'data-id': v.id, 'aria-pressed': 'false', onclick: () => tap(b, v, side) },
      side === 'jp' ? [h('span', { lang: 'ja' }, v.kanji || v.kana), v.kanji ? h('small', { lang: 'ja' }, v.kana) : null] : [photo(v.id, 'ph-pair'), h('span', {}, v.vi)].filter(Boolean));
    return b;
  };
  const clear = () => { picked?.b.classList.remove('sel'); picked?.b.setAttribute('aria-pressed', 'false'); picked = null; };
  function tap(b, v, side) {
    if (b.classList.contains('gone')) return;
    if (side === 'jp') speak(bare(v.kana));
    if (!picked || picked.side === side) { const same = picked?.b === b; clear(); if (!same) { picked = { b, v, side }; b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); } return; }
    const a = picked; clear();
    if (a.v.id === v.id) {
      sfx.ok(); [a.b, b].forEach(x => { x.classList.add('gone'); x.disabled = true; });
      if (--left === 0) { const btn = h('button', { class: 'btn primary drill-next', type: 'button', onclick: go }, 'Tiếp ▶'); mount(foot, h('div', { class: 'drill-fb ok', role: 'status' }, h('b', {}, '🎉 Nối đúng hết rồi!')), btn); btn.focus({ preventScroll: true }); btn.scrollIntoView?.({ block: 'nearest' }); }
    } else {
      const [jp, vi] = side === 'vi' ? [a.v, v] : [v, a.v];
      sfx.bad(); miss(jp, { y: vi.vi, a: jp.vi }); miss(vi, { y: jp.kana, a: vi.kana });
      [a.b, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 450); });
    }
  }
  mount(stage, h('p', { class: 'muted small center' }, 'Chạm một từ rồi chạm nghĩa của nó'),
    h('div', { class: 'pairs' }, h('div', { class: 'pair-col' }, shuffle(q.words).map(v => card(v, 'jp'))), h('div', { class: 'pair-col' }, shuffle(q.words).map(v => card(v, 'vi')))));
}

const prompt = (v, label, ...more) => h('div', { class: 'card center drill-prompt' }, h('div', { class: 'muted small' }, label), photo(v.id, 'ph-drill'), h('div', { class: 'fc-vi' }, glue(v.vi)), more);

// ---------- 🧩 Xếp chữ ----------
function tiles(stage, foot, q, { done }) {
  const { v } = q, target = kanaTiles(v.kana), word = target.join('');
  const kata = /[ァ-ヶ]/.test(word);
  const noise = shuffle([...new Set((kata ? 'アイウカキクサシスタトナニマミラリルレン' : 'あいうかがきくけこさしたってとなにのはまみもやりるれん').split(''))].filter(c => !word.includes(c))).slice(0, target.length > 6 ? 2 : 3);
  const bank = shuffle([...target, ...noise]).map((t, id) => ({ t, id }));
  const placed = [];
  let hinted = false, over = false;
  const slots = h('div', { class: 'tile-slots', lang: 'ja', 'aria-label': 'Từ đang ghép' }), pool = h('div', { class: 'tile-bank', lang: 'ja' });
  const check = h('button', { class: 'btn primary drill-check', type: 'button', onclick: () => {
    if (over || !placed.length) return; over = true;
    const said = placed.map(x => x.t).join(''), ok = said === word;
    slots.classList.add(ok ? 'ok' : 'bad'); render();
    done(ok, v, { hinted, said, ans: word, detail: ok ? null : diffLine(said, word) });
  } }, 'Kiểm tra');
  const hint = hintBtn(() => {
    hinted = true;
    const n = placed.findIndex((x, i) => x.t !== target[i]), at = n < 0 ? placed.length : n;
    if (at >= target.length) return;
    placed.splice(at); const x = bank.find(b => b.t === target[at] && !placed.includes(b)); if (x) placed.push(x); render();
  });
  function render() {
    mount(slots, placed.map((x, i) => h('button', { class: 'tile on', type: 'button', disabled: over, onclick: () => { placed.splice(i, 1); render(); } }, x.t)),
      placed.length ? null : h('span', { class: 'muted small' }, `Chạm các ô bên dưới (${target.length} ô)`));
    mount(pool, bank.map(x => h('button', { class: 'tile', type: 'button', 'data-t': x.t, disabled: over || placed.includes(x), onclick: () => { placed.push(x); render(); } }, x.t)));
    check.disabled = over || !placed.length;
  }
  mount(stage, prompt(v, 'Ghép từ tiếng Nhật'), slots, pool);
  mount(foot, h('div', { class: 'row center' }, hint, check));
  stage.dataset.answer = target.join('|');
  render();
}

// ---------- ✏️ Điền vào câu ----------
function clozeQ(stage, foot, q, { done }) {
  const { v, c } = q, opts = shuffle([c.answer, ...clozeWrong(c, shuffle)]);
  let over = false;
  const blank = h('span', { class: 'blank' }, '＿＿');
  const grid = h('div', { class: 'opt-grid' }, opts.map(o => h('button', { class: 'opt', lang: 'ja', type: 'button', 'data-ok': o === c.answer ? '1' : '0', onclick: e => {
    if (over) return; over = true;
    const ok = o === c.answer;
    e.currentTarget.classList.add(ok ? 'ok' : 'bad');
    if (!ok) [...grid.children].find(b => b.dataset.ok === '1').classList.add('ok');
    blank.textContent = c.answer; blank.classList.add('filled');
    const form = c.answer !== bare(v.kana) ? h('div', { class: 'small', lang: 'ja' }, `${bare(v.kana)} → ${c.answer}`) : null;
    done(ok, v, { say: (c.before + c.answer + c.after).replace(/\s+/g, ''), detail: form, said: o, ans: c.answer, ask: `${c.before}＿${c.after}` });
  } }, o)));
  mount(stage, h('div', { class: 'card center drill-prompt' }, h('div', { class: 'muted small' }, 'Chọn từ hợp với câu'),
    h('div', { class: 'sent-jp', lang: 'ja' }, c.before, blank, c.after), h('div', { class: 'muted' }, c.vi)), grid);
}

// ---------- ⌨️ Gõ lại từ ----------
function type(stage, foot, q, { done }) {
  const { v } = q, word = bare(v.kana), count = [...word.replace(/[\s、]/g, '')].length;
  const listen = !q.retry && hasJapaneseVoice() && Math.random() < 0.34; // xen kẽ dạng nghe rồi gõ
  let hinted = false, over = false, composing = false;
  const input = h('input', { class: 'input big drill-input', type: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', maxlength: 40, 'aria-label': 'Gõ từ tiếng Nhật', placeholder: 'vd. gakkou hoặc がっこう' });
  const live = h('div', { class: 'drill-live', lang: 'ja', 'aria-hidden': 'true' });
  const tip = h('div', { class: 'muted small drill-tip' }, `${count} chữ kana. Gõ romaji cũng được, app tự đổi.`);
  const upd = () => { live.textContent = /[a-z]/i.test(input.value) ? romajiToKana(input.value) : ''; check.disabled = !input.value.trim(); };
  const submit = () => {
    if (over || composing || !input.value.trim()) return; over = true;
    // Từ khác trong bài có cùng nghĩa (hiếm) cũng được tính đúng.
    const same = VOCAB.filter(x => x.lesson === v.lesson && x.vi === v.vi && !isTemplate(x));
    const ok = same.some(x => typedOK(input.value, { ...x, kana: bare(x.kana), kanji: bare(x.kanji || '') }));
    input.disabled = true; input.classList.add(ok ? 'ok' : 'bad');
    const said = /[a-z]/i.test(input.value) ? romajiToKana(input.value) : input.value;
    done(ok, v, { hinted, said, ans: word, detail: ok ? null : diffLine(said, word) });
  };
  const check = h('button', { class: 'btn primary drill-check', type: 'submit' }, 'Kiểm tra');
  const hint = hintBtn(() => { hinted = true; tip.textContent = `Bắt đầu bằng 「${kanaTiles(word)[0]}」, ${count} chữ kana.${listen ? ' Nghĩa: ' + v.vi : ''}`; input.focus(); });
  input.addEventListener('input', upd);
  input.addEventListener('compositionstart', () => { composing = true; });
  input.addEventListener('compositionend', () => { composing = false; upd(); });
  // Enter để chốt chữ của bộ gõ Nhật (Safari bắn compositionend trước) không được tính là nộp bài.
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
  const form = h('form', { class: 'drill-type', onsubmit: e => { e.preventDefault(); submit(); } }, input, live, tip, h('div', { class: 'row center' }, hint, check));
  mount(stage, listen
    ? h('div', { class: 'card center drill-prompt' }, h('div', { class: 'muted small' }, 'Nghe rồi gõ lại'), h('button', { class: 'btn big', type: 'button', onclick: () => { speak(word); input.focus(); } }, '🔊 Nghe lại'))
    : prompt(v, 'Gõ từ tiếng Nhật'), form);
  stage.dataset.answer = word;
  mount(foot);
  upd();
  input.focus({ preventScroll: true });
  input.addEventListener('focus', () => setTimeout(() => form.scrollIntoView?.({ block: 'center' }), 250));
  if (listen) setTimeout(() => speak(word), 250);
}

const hintBtn = fn => h('button', { class: 'btn ghost drill-hint', type: 'button', onclick: fn }, '💡 Gợi ý');
// So từ đã gõ với đáp án: chữ thiếu / sai tô đỏ.
function diffLine(said, word) {
  const flags = diffChars(kanaKey(said), kanaKey(word)), chars = [...word];
  return h('div', { class: 'small' }, 'Bạn trả lời: ', h('span', { lang: 'ja' }, said),
    flags.length === chars.length ? h('div', { class: 'diff-line', lang: 'ja' }, chars.map((ch, i) => h('span', { class: flags[i].ok ? 'd-ok' : 'd-miss' }, ch))) : null);
}
