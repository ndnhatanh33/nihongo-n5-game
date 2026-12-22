// Câu điền từ (hàm thuần, chạy được bằng Node để kiểm tra dữ liệu).
// Nguồn câu: (1) câu mẫu có sẵn của bài; (2) câu soạn riêng ở data/courses/<id>/cloze — chỉ dùng sau khi giáo viên duyệt.
import { LESSONS, VOCAB, COURSE } from './data.js';
import { conjugate } from './conjugate.js';

// Bỏ ký hiệu "～" và dấu câu ở hai đầu: "～から" → "から", "もう～" → "もう".
export const bare = s => String(s).replace(/^[～〜\s]+|[～〜。？！\s]+$/g, '');
// Mục là khuôn mẫu, có chỗ trống ở giữa ("～と～", "こちらは～さんです"): không gõ / xếp chữ được.
export const isTemplate = v => /[～〜、]/.test(bare(v.kana)) || (v.kana.match(/[～〜]/g) || []).length > 1;

// ---------- Các dạng của một từ (để đáp án nhiễu cùng dạng với đáp án đúng) ----------
const MASU = { masu: 'ます', mashita: 'ました', masen: 'ません', masendeshita: 'ませんでした', mashou: 'ましょう' };
const VERB_FORMS = [...Object.keys(MASU), 'te', 'ta', 'nai', 'dict'];
const ADJ = { base: 'い', kunai: 'くない', katta: 'かった', kunakatta: 'くなかった', kute: 'くて', ku: 'く' };

export function applyForm(v, form) {
  if (v.type.startsWith('v')) return MASU[form] ? v.kana.replace(/ます$/, MASU[form]) : conjugate(v.kana, v.type, form);
  if (v.type === 'i') {
    if (form === 'base') return v.kana;
    return (v.kana.endsWith('いい') ? v.kana.slice(0, -2) + 'よ' : v.kana.slice(0, -1)) + ADJ[form];
  }
  return bare(v.kana);
}
export const formsOf = v => v.type.startsWith('v') ? VERB_FORMS : v.type === 'i' ? Object.keys(ADJ) : ['base'];
export const formOf = (v, surface) => formsOf(v).find(f => applyForm(v, f) === surface) ?? null;

// ---------- Đọc câu soạn riêng: "từ | câu có {đáp án} | nghĩa | nhiễu1,nhiễu2,nhiễu3 (tuỳ chọn)" ----------
export function parseCloze(no, text) {
  const vocab = LESSONS.find(l => l.no === no)?.vocab || [];
  return text.trim().split('\n').map(x => x.trim()).filter(Boolean).map(line => {
    const [key, jp, vi, opts = ''] = line.split('|').map(s => s.trim());
    const m = jp.match(/^([^{}]*)\{([^{}]+)\}([^{}]*)$/);
    // "います#2": mục thứ 2 trong bài viết giống nhau.
    const [kana, nth = 1] = key.split('#'), v = vocab.filter(x => x.kana === kana)[nth - 1];
    return { key, v, line, before: m?.[1] ?? '', answer: m?.[2] ?? '', after: m?.[3] ?? '', vi, wrong: opts ? opts.split(',').map(s => s.trim()) : null, ok: !!(m && v && vi) };
  });
}

function fromSentences(l) {
  const out = [];
  for (const s of l.sentences) for (const v of l.vocab) {
    if (isTemplate(v)) continue;
    const at = s.tokens.findIndex(t => formOf(v, t.replace(/[?？]$/, '')) != null);
    if (at < 0) continue;
    const tok = s.tokens[at], answer = tok.replace(/[?？]$/, '');
    out.push({
      v, answer, vi: s.vi, wrong: null, ok: true,
      before: s.tokens.slice(0, at).join(' ') + (at ? ' ' : ''),
      after: tok.slice(answer.length) + (at < s.tokens.length - 1 ? ' ' + s.tokens.slice(at + 1).join(' ') : ''),
    });
  }
  return out;
}

// Mọi câu điền từ của bài: Map id từ → [câu]. approved: câu soạn riêng đã được duyệt.
export function clozeOf(l, approved = []) {
  const map = new Map();
  for (const c of [...approved.filter(c => c.ok), ...fromSentences(l)]) {
    if (!map.has(c.v.id)) map.set(c.v.id, []);
    map.get(c.v.id).push(c);
  }
  return map;
}

// 3 đáp án nhiễu: cùng loại từ, cùng dạng; ưu tiên từ trong bài rồi tới bài trước. Bỏ từ cùng nghĩa hoặc đã có trong câu.
export function clozeWrong(c, shuffle, n = 3) {
  if (c.wrong) return shuffle(c.wrong).slice(0, n);
  const { v } = c, form = formOf(v, c.answer) ?? 'base', sentence = c.before + c.after;
  const kind = x => x.type[0] === 'v' ? 'v' : x.type;
  const affix = x => /[～〜]/.test(x.kana);
  const fits = x => x.id !== v.id && x.lesson <= v.lesson && kind(x) === kind(v) && affix(x) === affix(v) && !isTemplate(x) && x.vi !== v.vi;
  const pool = VOCAB.filter(fits);
  const out = [];
  for (const x of [...shuffle(pool.filter(x => x.lesson === v.lesson)), ...shuffle(pool.filter(x => x.lesson !== v.lesson))]) {
    if (out.length >= n) break;
    const s = applyForm(x, form);
    if (s !== c.answer && !out.includes(s) && !sentence.includes(s)) out.push(s);
  }
  return out;
}

// Nạp câu soạn riêng đã duyệt của một bài (giáo trình không có thì trả []).
export async function loadCloze(no) {
  try {
    const { APPROVED } = await import(`../data/courses/${COURSE.id}/cloze/index.js`);
    if (!APPROVED.includes(no)) return [];
    const m = await import(`../data/courses/${COURSE.id}/cloze/l${String(no).padStart(2, '0')}.js`);
    return parseCloze(no, m.default);
  } catch { return []; }
}
