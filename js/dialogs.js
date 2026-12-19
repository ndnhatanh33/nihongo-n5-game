// Danh sách hội thoại: bản tự soạn (trong app) + bản sách (người dùng nhập file, lưu trên máy).
import { DIALOGS, makeDialog, EXTRA_ITEMS } from './data.js';
import * as store from './storage.js';

export const BOOK_FORMAT = 'n5game-dialogs';
const pad = n => String(n).padStart(2, '0');
const isStr = (x, max = 400) => typeof x === 'string' && x.length <= max;

// Kiểm tra file và trả về bản đã chuẩn hoá. Ném lỗi tiếng Việt nếu sai định dạng.
export function parseBookFile(text) {
  let data;
  try { data = typeof text === 'string' ? JSON.parse(text) : text; } catch { throw new Error('File không phải JSON hợp lệ.'); }
  if (!data || data.format !== BOOK_FORMAT) throw new Error(`File không đúng định dạng hội thoại (cần "format": "${BOOK_FORMAT}").`);
  if (!Array.isArray(data.dialogs) || !data.dialogs.length) throw new Error('File không có hội thoại nào.');
  if (data.dialogs.length > 200) throw new Error('File có quá nhiều hội thoại (tối đa 200).');
  const dialogs = data.dialogs.map((d, i) => {
    const where = `Hội thoại thứ ${i + 1}`;
    if (!Number.isInteger(d?.lesson) || d.lesson < 1 || d.lesson > 25) throw new Error(`${where}: "lesson" phải là số bài 1–25.`);
    if (!d.roles || typeof d.roles !== 'object' || !Object.keys(d.roles).length) throw new Error(`${where}: thiếu "roles".`);
    const roles = {};
    for (const [k, v] of Object.entries(d.roles)) { if (!isStr(k, 40) || !isStr(v, 60)) throw new Error(`${where}: tên vai không hợp lệ.`); roles[k] = v || k; }
    if (!Array.isArray(d.lines) || !d.lines.length || d.lines.length > 80) throw new Error(`${where}: "lines" phải có 1–80 câu.`);
    const lines = d.lines.map((l, j) => {
      const w = `${where}, câu ${j + 1}`;
      if (!l || !(l.role in roles)) throw new Error(`${w}: vai "${l?.role}" không có trong "roles".`);
      if (!isStr(l.kana) || !l.kana.trim()) throw new Error(`${w}: thiếu "kana".`);
      if (l.text != null && !isStr(l.text)) throw new Error(`${w}: "text" không hợp lệ.`);
      if (l.vi != null && !isStr(l.vi)) throw new Error(`${w}: "vi" không hợp lệ.`);
      return { role: l.role, kana: l.kana.trim(), text: (l.text || '').trim(), vi: (l.vi || '').trim(), ...(l.break ? { break: true } : {}) };
    });
    return { lesson: d.lesson, title: isStr(d.title, 120) ? d.title : '', titleVi: isStr(d.titleVi, 160) ? d.titleVi : '', roles, lines };
  });
  return { format: BOOK_FORMAT, version: 1, name: isStr(data.name, 160) ? data.name : '', dialogs };
}

function toDialogs(data) {
  const seen = {};
  return data.dialogs.map(d => {
    seen[d.lesson] = (seen[d.lesson] || 0) + 1;
    const id = `B${pad(d.lesson)}` + (seen[d.lesson] > 1 ? `x${seen[d.lesson]}` : '');
    return makeDialog({ id, source: 'book', lesson: d.lesson, title: d.titleVi || d.title, titleJa: d.title, scene: '', roles: d.roles,
      lines: d.lines.map(l => ({ role: l.role, kana: l.kana, text: l.text, vi: l.vi, brk: !!l.break })) });
  });
}

let cache = null;
let bookName = '';
export function bookDialogs() {
  if (cache) return cache;
  cache = [];
  const raw = store.getBookRaw();
  if (raw) {
    try { const data = parseBookFile(raw); bookName = data.name; cache = toDialogs(data); }
    catch { cache = []; }
  }
  EXTRA_ITEMS.clear();
  cache.forEach(d => d.lines.forEach(l => EXTRA_ITEMS.set(l.id, l)));
  return cache;
}
export const bookInfo = () => {
  const b = bookDialogs();
  return b.length ? { name: bookName, dialogs: b.length, lines: b.reduce((a, d) => a + d.lines.length, 0) } : null;
};

export function importBook(text) {
  const data = parseBookFile(text);
  try { store.setBookRaw(JSON.stringify(data)); }
  catch { throw new Error('Không lưu được: bộ nhớ trình duyệt đã đầy.'); }
  cache = null;
  return bookInfo();
}
export function clearBook() { store.clearBookRaw(); cache = null; bookDialogs(); }

export const allDialogs = () => [...DIALOGS, ...bookDialogs()];
export const dialogById = id => allDialogs().find(d => d.id === id) || null;
// Hội thoại của các bài đã chọn: theo bài, bản tự soạn trước, bản sách sau.
export function dialogsFor(lessons) {
  const set = new Set(lessons);
  return allDialogs().filter(d => set.has(d.lesson)).sort((a, b) => a.lesson - b.lesson || (a.source === 'self' ? -1 : 1));
}
