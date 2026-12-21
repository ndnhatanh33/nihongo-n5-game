import { kanaToRomaji, toKatakana, sentenceToRomaji, dialogRomaji } from './romaji.js';
import { BASIC, DAKUTEN, YOON } from '../data/kana.js';
import { COURSES, DEFAULT_COURSE, courseById } from '../data/courses.js';

export const TYPE_LABEL = { n: 'danh từ', v1: 'động từ nhóm I', v2: 'động từ nhóm II', v3: 'động từ nhóm III', i: 'tính từ い', na: 'tính từ な', x: 'từ khác / cụm từ' };
export const PARTICLES = ['は','が','を','に','で','へ','と','も','の','か','から','まで','より','や'];

const pad = n => String(n).padStart(2, '0');

function parseVocab(no, text, tag = '') {
  if (!text || !text.trim()) return [];
  return text.trim().split('\n').map((line, i) => {
    const [kana, kanji = '', vi, type = 'n', romaji = ''] = line.split('|').map(s => s.trim());
    // id theo thứ tự dòng: chỉ thêm từ mới vào CUỐI danh sách để giữ tiến độ đã lưu
    const id = `L${pad(no)}-${tag}${pad(i + 1)}`;
    return { id, lesson: no, ...(tag ? { kaiwa: true } : {}), kana, kanji, vi, type: type || 'n', romaji: romaji || kanaToRomaji(kana) };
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

// Dữ liệu của giáo trình đang chọn. Dùng `export let` (live binding): đổi giáo trình bằng useCourse()
// thì mọi module đang import LESSONS/VOCAB… thấy ngay giá trị mới, không cần tải lại trang.
export let COURSE = null;
export let LESSONS = [];
export let VOCAB = [];
// Thẻ 会話 (hội thoại) là nhóm riêng: không trộn vào VOCAB của các game từ vựng.
export let KAIWA = [];
export let VOCAB_BY_ID = {};
export let SENTENCES = [];
export let DIALOGS = [];
export let DIALOG_LINE_BY_ID = {};
export let SENTENCE_BY_ID = {};
// Mục thêm lúc chạy (dòng hội thoại sách đã nhập) để màn kết quả / thống kê hiện được.
export const EXTRA_ITEMS = new Map();

export function setCourseData(course, raw) {
  LESSONS = raw.map(l => ({
    no: l.no, topic: l.topic,
    vocab: parseVocab(l.no, l.vocab),
    kaiwa: parseVocab(l.no, l.kaiwa, 'K'),
    grammar: l.grammar,
    sentences: parseSentences(l.no, l.sentences),
    dialog: parseDialog(l.no, l.dialog),
  }));
  VOCAB = LESSONS.flatMap(l => l.vocab);
  KAIWA = LESSONS.flatMap(l => l.kaiwa);
  VOCAB_BY_ID = Object.fromEntries([...VOCAB, ...KAIWA].map(v => [v.id, v]));
  SENTENCES = LESSONS.flatMap(l => l.sentences);
  DIALOGS = LESSONS.map(l => l.dialog).filter(Boolean);
  DIALOG_LINE_BY_ID = Object.fromEntries(DIALOGS.flatMap(d => d.lines).map(x => [x.id, x]));
  SENTENCE_BY_ID = Object.fromEntries(SENTENCES.map(x => [x.id, x]));
  COURSE = course;
  courseListeners.forEach(f => { try { f(course); } catch (e) { console.error(e); } });
}

const courseListeners = new Set();
export const onCourseChange = f => { courseListeners.add(f); return () => courseListeners.delete(f); };

// Nạp giáo trình (lần sau lấy từ bộ nhớ đệm của trình duyệt / service worker nên gần như tức thì).
const loaded = new Map();
export async function useCourse(id) {
  const c = courseById(id)?.ready ? courseById(id) : courseById(DEFAULT_COURSE);
  if (COURSE?.id === c.id) return c;
  if (!loaded.has(c.id)) loaded.set(c.id, import(`../data/courses/${c.id}/index.js`).then(m => m.default));
  setCourseData(c, await loaded.get(c.id));
  return c;
}
export { COURSES };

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
