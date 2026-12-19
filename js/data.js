import { kanaToRomaji, toKatakana, sentenceToRomaji, dialogRomaji } from './romaji.js';
import { BASIC, DAKUTEN, YOON } from '../data/kana.js';
import { EMOJI } from '../data/emoji.js';
import l01 from '../data/lessons/l01.js'; import l02 from '../data/lessons/l02.js';
import l03 from '../data/lessons/l03.js'; import l04 from '../data/lessons/l04.js';
import l05 from '../data/lessons/l05.js'; import l06 from '../data/lessons/l06.js';
import l07 from '../data/lessons/l07.js'; import l08 from '../data/lessons/l08.js';
import l09 from '../data/lessons/l09.js'; import l10 from '../data/lessons/l10.js';
import l11 from '../data/lessons/l11.js'; import l12 from '../data/lessons/l12.js';
import l13 from '../data/lessons/l13.js'; import l14 from '../data/lessons/l14.js';
import l15 from '../data/lessons/l15.js'; import l16 from '../data/lessons/l16.js';
import l17 from '../data/lessons/l17.js'; import l18 from '../data/lessons/l18.js';
import l19 from '../data/lessons/l19.js'; import l20 from '../data/lessons/l20.js';
import l21 from '../data/lessons/l21.js'; import l22 from '../data/lessons/l22.js';
import l23 from '../data/lessons/l23.js'; import l24 from '../data/lessons/l24.js';
import l25 from '../data/lessons/l25.js';

const RAW = [l01,l02,l03,l04,l05,l06,l07,l08,l09,l10,l11,l12,l13,l14,l15,l16,l17,l18,l19,l20,l21,l22,l23,l24,l25];

export const TYPE_LABEL = { n: 'danh từ', v1: 'động từ nhóm I', v2: 'động từ nhóm II', v3: 'động từ nhóm III', i: 'tính từ い', na: 'tính từ な', x: 'từ khác / cụm từ' };
export const PARTICLES = ['は','が','を','に','で','へ','と','も','の','か','から','まで','より','や'];

const pad = n => String(n).padStart(2, '0');

function parseVocab(no, text, tag = '') {
  if (!text || !text.trim()) return [];
  return text.trim().split('\n').map((line, i) => {
    const [kana, kanji = '', vi, type = 'n', romaji = ''] = line.split('|').map(s => s.trim());
    // id theo thứ tự dòng: chỉ thêm từ mới vào CUỐI danh sách để giữ tiến độ đã lưu
    const id = `L${pad(no)}-${tag}${pad(i + 1)}`;
    return { id, lesson: no, ...(tag ? { kaiwa: true } : {}), kana, kanji, vi, type: type || 'n', romaji: romaji || kanaToRomaji(kana), emoji: EMOJI[id] || '' };
  });
}

// Token dạng "へ=に" nghĩa là đáp án へ, chấp nhận cả に.
function parseSentences(no, text) {
  return text.trim().split('\n').map((line, i) => {
    const [jp, vi] = line.split('|');
    const raw = jp.trim().split(/\s+/);
    const tokens = [], alts = [];
    raw.forEach(t => { const [main, ...rest] = t.split('='); tokens.push(main); alts.push(rest); });
    return { id: `S${pad(no)}-${pad(i + 1)}`, lesson: no, tokens, alts, vi: vi.trim(), romaji: sentenceToRomaji(tokens) };
  });
}

// Hội thoại: mỗi dòng "vai|kana có dấu cách|dạng chữ Hán|nghĩa"; dòng "---" là chuyển cảnh.
function parseDialog(no, d) {
  if (!d) return null;
  const lines = [];
  let brk = false;
  d.lines.trim().split('\n').forEach(raw => {
    const l = raw.trim();
    if (!l) return;
    if (l === '---') { brk = true; return; }
    const [role, kana, text, vi] = l.split('|').map(s => s.trim());
    lines.push({ role, kana, text: text || kana, vi, brk });
    brk = false;
  });
  return makeDialog({ id: `D${pad(no)}`, source: 'self', lesson: no, title: d.title, scene: d.scene || '', roles: d.roles, lines });
}

// Dùng chung cho hội thoại tự soạn (D05) và hội thoại sách nhập từ file (B05).
export function makeDialog(d) {
  const roleKeys = Object.keys(d.roles);
  return {
    ...d, roleKeys,
    lines: d.lines.map((x, i) => ({
      id: `${d.id}-${pad(i + 1)}`, lesson: d.lesson, dialogId: d.id, role: x.role, part: Math.max(0, roleKeys.indexOf(x.role)),
      kana: x.kana, text: x.text || x.kana, kanji: x.text && x.text !== x.kana ? x.text : '', vi: x.vi || '', brk: !!x.brk,
      romaji: dialogRomaji(x.kana),
    })),
  };
}

export const LESSONS = RAW.map(l => ({
  no: l.no, topic: l.topic,
  vocab: parseVocab(l.no, l.vocab),
  kaiwa: parseVocab(l.no, l.kaiwa, 'K'),
  grammar: l.grammar,
  sentences: parseSentences(l.no, l.sentences),
  dialog: parseDialog(l.no, l.dialog),
}));

export const VOCAB = LESSONS.flatMap(l => l.vocab);
// Thẻ 会話 (hội thoại) là nhóm riêng: không trộn vào VOCAB của các game từ vựng.
export const KAIWA = LESSONS.flatMap(l => l.kaiwa);
export const VOCAB_BY_ID = Object.fromEntries([...VOCAB, ...KAIWA].map(v => [v.id, v]));
export const SENTENCES = LESSONS.flatMap(l => l.sentences);

// Minh hoạ câu: emoji của các từ trong câu (ưu tiên từ của cùng bài), tối đa 3.
{
  const byKana = new Map();
  for (const v of VOCAB) if (v.emoji) { const a = byKana.get(v.kana) || []; a.push(v); byKana.set(v.kana, a); }
  for (const s of SENTENCES) {
    const out = [];
    for (const t of s.tokens) {
      if (PARTICLES.includes(t)) continue;
      const c = byKana.get(t.replace(/さん$/, ''));
      if (!c) continue;
      const v = c.find(x => x.lesson === s.lesson) || c[0];
      if (!out.includes(v.emoji) && !['❓', '⭕', '❌', '👉', '🙏', '🙇', '🙋', '🧍'].includes(v.emoji)) out.push(v.emoji);
    }
    s.emoji = out.slice(0, 3);
  }
}
export const DIALOGS = LESSONS.map(l => l.dialog).filter(Boolean);
export const DIALOG_LINE_BY_ID = Object.fromEntries(DIALOGS.flatMap(d => d.lines).map(x => [x.id, x]));
// Mục thêm lúc chạy (dòng hội thoại sách đã nhập) để màn kết quả / thống kê hiện được.
export const EXTRA_ITEMS = new Map();

function splitRow(row) {
  // Tách hàng kana: âm ghép (2 ký tự) hoặc ký tự đơn, bỏ khoảng trắng.
  const out = [];
  const chars = [...row];
  for (let i = 0; i < chars.length; i++) {
    if (chars[i] === ' ') continue;
    if ('ゃゅょ'.includes(chars[i + 1])) { out.push(chars[i] + chars[i + 1]); i++; }
    else out.push(chars[i]);
  }
  return out;
}

function buildKana() {
  const list = [];
  const add = (rows, set) => rows.forEach(r => splitRow(r).forEach(h => {
    list.push({ id: `H-${h}`, kana: h, romaji: kanaToRomaji(h), script: 'h', set });
    const k = toKatakana(h);
    list.push({ id: `K-${k}`, kana: k, romaji: kanaToRomaji(k), script: 'k', set });
  }));
  add(BASIC, 'basic'); add(DAKUTEN, 'daku'); add(YOON, 'yoon');
  return list;
}
export const KANA = buildKana();
export const KANA_BY_ID = Object.fromEntries(KANA.map(k => [k.id, k]));

// Lấy item (từ vựng hoặc kana) theo id để hiển thị lịch sử.
export const SENTENCE_BY_ID = Object.fromEntries(SENTENCES.map(x => [x.id, x]));
export function itemById(id) { return VOCAB_BY_ID[id] || KANA_BY_ID[id] || SENTENCE_BY_ID[id] || DIALOG_LINE_BY_ID[id] || EXTRA_ITEMS.get(id) || null; }
export const speakTextOf = it => it ? (it.tokens ? it.tokens.join('') : it.kana.replace(/[～〜…]/g, ' ')) : '';

export function vocabFor(lessons, { types } = {}) {
  const set = new Set(lessons);
  return VOCAB.filter(v => set.has(v.lesson) && (!types || types.includes(v.type)));
}
export function sentencesFor(lessons) {
  const set = new Set(lessons);
  return SENTENCES.filter(s => set.has(s.lesson));
}
