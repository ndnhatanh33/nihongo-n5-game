// Đổi câu máy nghe được (có chữ Hán, chữ số) về kana để so với câu mẫu chính xác hơn.
// Không dùng từ điển ngoài: lấy cách đọc từ chính danh sách từ vựng của app + luật đọc số.
import { VOCAB, DIALOGS, onCourseChange } from './data.js';
import { toHiragana } from './romaji.js';

const KANJI = /[\u3400-\u9fff\u3005]/;
let DICT = null; // [[chữ Hán, kana]] sắp theo độ dài giảm dần

function addPair(map, k, r) {
  k = k.replace(/[〜～\s]/g, ''); r = r.replace(/[〜～\s]/g, '');
  if (!k || !r || !KANJI.test(k) || map.has(k)) return;
  map.set(k, toHiragana(r));
}

// Bỏ phần kana chung ở đầu/cuối để lấy "lõi" chữ Hán: 食べます/たべます → 食/た.
function core(k, r) {
  let a = [...k], b = [...r];
  while (a.length && b.length && a[a.length - 1] === b[b.length - 1] && !KANJI.test(a[a.length - 1])) { a.pop(); b.pop(); }
  while (a.length && b.length && a[0] === b[0] && !KANJI.test(a[0])) { a.shift(); b.shift(); }
  return [a.join(''), b.join('')];
}

function buildDict() {
  const map = new Map();
  const pairs = [];
  for (const v of VOCAB) {
    if (!v.kanji) continue;
    const ks = v.kanji.split(/[・／/、]/), rs = v.kana.split(/[・／/、]/);
    ks.forEach((k, i) => pairs.push([k, rs[i] || rs[0]]));
  }
  for (const [k, r] of pairs) addPair(map, k, r);
  for (const [k, r] of pairs) { const [ck, cr] = core(k.replace(/[〜～]/g, ''), toHiragana(r.replace(/[〜～]/g, ''))); if ([...ck].every(c => KANJI.test(c))) addPair(map, ck, cr); }
  // Từ trong hội thoại: tách theo dấu cách của dòng kana, khớp từng đoạn với dạng chữ Hán.
  for (const d of DIALOGS) for (const l of d.lines) if (l.kanji) alignLine(map, l.kanji, l.kana);
  DICT = [...map.entries()].sort((a, b) => b[0].length - a[0].length);
}

// Khớp dạng chữ Hán với kana có dấu cách: đoạn kana nào xuất hiện nguyên trong câu chữ Hán thì là mốc,
// phần chữ Hán nằm giữa hai mốc ứng với các đoạn kana nằm giữa.
function alignLine(map, kanji, kana) {
  const P = /[\s、。？！?!,.「」]+/g;
  const segs = toHiragana(kana).split(P).filter(Boolean);
  const text = toHiragana(kanji).replace(P, '');
  let pos = 0, pend = [];
  const flush = end => { const k = text.slice(pos, end); if (k && pend.length) addPair(map, k, pend.join('')); pend = []; };
  for (const seg of segs) {
    const at = text.indexOf(seg, pos);
    if (at >= 0 && (pend.length ? at > pos : at === pos)) { flush(at); pos = at + seg.length; }
    else pend.push(seg);
  }
  flush(text.length);
}

// ---------- Số ----------
const DIG = ['ぜろ', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
function under10000(n) {
  if (n === 0) return '';
  let s = '';
  const th = Math.floor(n / 1000), hu = Math.floor(n / 100) % 10, te = Math.floor(n / 10) % 10, on = n % 10;
  if (th) s += ({ 1: 'せん', 3: 'さんぜん', 8: 'はっせん' })[th] || DIG[th] + 'せん';
  if (hu) s += ({ 1: 'ひゃく', 3: 'さんびゃく', 6: 'ろっぴゃく', 8: 'はっぴゃく' })[hu] || DIG[hu] + 'ひゃく';
  if (te) s += (te === 1 ? '' : DIG[te]) + 'じゅう';
  if (on) s += DIG[on];
  return s;
}
export function numToKana(n) {
  if (n === 0) return 'ぜろ';
  if (n >= 1e8) return String(n);
  const man = Math.floor(n / 10000), rest = n % 10000;
  return (man ? under10000(man) + 'まん' : '') + under10000(rest);
}
const ONE = { 1: 'いっ', 6: 'ろっ', 8: 'はっ', 10: 'じゅっ' };
const HITO = { 1: 'ひとつ', 2: 'ふたつ', 3: 'みっつ', 4: 'よっつ', 5: 'いつつ', 6: 'むっつ', 7: 'ななつ', 8: 'やっつ', 9: 'ここのつ', 10: 'とお' };
const DAY = { 1: 'ついたち', 2: 'ふつか', 3: 'みっか', 4: 'よっか', 5: 'いつか', 6: 'むいか', 7: 'なのか', 8: 'ようか', 9: 'ここのか', 10: 'とおか', 14: 'じゅうよっか', 20: 'はつか', 24: 'にじゅうよっか' };
function lastDigitForm(n, map) { const l = n % 10, base = numToKana(n); if (n % 100 === 10 || (n >= 10 && l === 0)) return map[10] ? base.slice(0, -2) + map[10] : null; return map[l] ? base.slice(0, -DIG[l].length) + map[l] : null; }
function counter(n, c) {
  const base = numToKana(n), l = n % 10;
  switch (c) {
    case '時': return n === 4 ? 'よじ' : n === 7 ? 'しちじ' : n === 9 ? 'くじ' : base + 'じ';
    case '分': { const p = lastDigitForm(n, { 1: 'いっ', 3: 'さん', 4: 'よん', 6: 'ろっ', 8: 'はっ', 10: 'じゅっ' }); const s = [1, 3, 4, 6, 8, 0].includes(l) ? 'ぷん' : 'ふん'; return (p || base) + s; }
    case '月': return ({ 4: 'しがつ', 7: 'しちがつ', 9: 'くがつ' })[n] || base + 'がつ';
    case '日': return DAY[n] || base + 'にち';
    case '人': return ({ 1: 'ひとり', 2: 'ふたり', 4: 'よにん' })[n] || base + 'にん';
    case 'つ': return HITO[n] || base;
    case '歳': case '才': return n === 20 ? 'はたち' : (lastDigitForm(n, ONE) || base) + 'さい';
    case '階': return (n === 3 ? 'さんが' : lastDigitForm(n, ONE) || base) + (n === 3 ? 'い' : 'かい');
    case '本': { const p = lastDigitForm(n, ONE); return l === 3 ? base + 'ぼん' : p ? p + 'ぽん' : base + 'ほん'; }
    case '回': case '個': case 'か月': case 'ヶ月': case 'カ月': return (lastDigitForm(n, ONE) || base) + ({ 回: 'かい', 個: 'こ' }[c] || 'かげつ');
    case '冊': return (lastDigitForm(n, { ...ONE, 8: 'はっ' }) || base) + 'さつ';
    case '杯': { const p = lastDigitForm(n, ONE); return l === 3 ? base + 'ばい' : p ? p + 'ぱい' : base + 'はい'; }
    case '匹': { const p = lastDigitForm(n, ONE); return l === 3 ? base + 'びき' : p ? p + 'ぴき' : base + 'ひき'; }
    case '円': return (n === 4 ? 'よ' : base) + 'えん';
    case '年': return (n === 4 ? 'よ' : base) + 'ねん';
    case '時間': return (n === 4 ? 'よ' : n === 7 ? 'しち' : n === 9 ? 'く' : base) + 'じかん';
    case '週間': return (lastDigitForm(n, ONE) || base) + 'しゅうかん';
    case '枚': return base + 'まい';
    case '台': return base + 'だい';
    case '番': return base + 'ばん';
    default: return null;
  }
}
const COUNTERS = ['か月', 'ヶ月', 'カ月', '時間', '週間', '時', '分', '月', '日', '人', 'つ', '歳', '才', '階', '本', '回', '個', '冊', '杯', '匹', '円', '年', '枚', '台', '番'];
const NUM_RE = new RegExp(`(\\d+)(${COUNTERS.join('|')})?`, 'g');

// Trả về các cách đọc có thể (tối đa vài phương án): đọc số thường, đọc từng chữ số (số phòng, số điện thoại).
function numberVariants(s) {
  const a = s.replace(NUM_RE, (m, d, c) => { const n = +d; return (c && counter(n, c)) || numToKana(n) + (c || ''); });
  const b = s.replace(NUM_RE, (m, d, c) => [...d].map(x => x === '0' ? 'まる' : DIG[+x]).join('') + (c ? (c === '時' ? 'じ' : c) : ''));
  const c = s.replace(NUM_RE, (m, d, cc) => [...d].map(x => x === '0' ? 'ぜろ' : DIG[+x]).join('') + (cc || ''));
  return [...new Set([a, b, c])];
}

function index(list) {
  const idx = new Map();
  for (const e of list) { const c = e[0][0]; if (!idx.has(c)) idx.set(c, []); idx.get(c).push(e); }
  return idx;
}
let IDX = null;
onCourseChange(() => { DICT = null; IDX = null; });
function kanjiToKana(s, local) {
  if (!KANJI.test(s)) return s;
  if (!DICT) { buildDict(); IDX = index(DICT); }
  const lidx = local && local.length ? index(local) : null;
  let out = '', i = 0;
  while (i < s.length) {
    let hit = null;
    for (const src of [lidx, IDX]) {
      if (!src) continue;
      for (const [k, r] of src.get(s[i]) || []) if (s.startsWith(k, i)) { hit = [k, r]; break; }
      if (hit) break;
    }
    // Chỉ thay khi gặp chữ Hán (từ bắt đầu bằng kana thì chỉ nhận nếu có chữ Hán bên trong, vd. お願い).
    if (hit) { out += hit[1]; i += hit[0].length; } else out += s[i++];
  }
  return out;
}

// Cách đọc chữ Hán lấy từ chính câu mẫu (dạng chữ Hán ↔ kana có dấu cách), ưu tiên hơn từ điển chung.
export function lineDict(line) {
  if (!line?.text || !line?.kana || line.text === line.kana) return [];
  const m = new Map();
  alignLine(m, line.text, line.kana);
  return [...m.entries()].sort((a, b) => b[0].length - a[0].length);
}

// Câu → các phương án kana (đã đổi số và chữ Hán theo câu mẫu + từ vựng của app).
export function readingsOf(s, local) {
  const t = String(s ?? '').normalize('NFKC').replace(/(\d),(?=\d{3})/g, '$1');
  return [...new Set(numberVariants(t).map(x => toHiragana(kanjiToKana(x, local))))];
}
