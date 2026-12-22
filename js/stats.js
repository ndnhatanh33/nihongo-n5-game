// Trang Tiến độ: #/stats (Tổng quan) · #/stats/badges (Huy hiệu) · #/stats/history (Lịch sử).
import * as store from './storage.js';
import { h, glue, mount, starsFor, lessonLabel, speakBtn } from './ui.js';
import { LESSONS, itemById, speakTextOf } from './data.js';
import { bookDialogs } from './dialogs.js';
import { BADGES } from './rewards.js';
import { lessonStatus } from './lesson.js';

const HISTORY_MAX = 50, WORST_MAX = 10;
const KIND = { drill: '🎯 Luyện từ vựng', lesson: '📘 Kiểm tra' };
const stat = (icon, val, label) => h('div', { class: 'card stat' }, h('div', { class: 'stat-icon' }, icon), h('b', {}, val), h('small', {}, label));
const uniqSorted = a => [...new Set(a)].sort((x, y) => x - y);

// ctx: { setTitle, games: { mã: game } }
export function viewStats(app, tab, { setTitle, games }) {
  setTitle('Tiến độ', false);
  bookDialogs(); // nạp hội thoại sách trên máy này để đọc được mã câu
  const nameOf = id => KIND[id] || (games[id] ? `${games[id].icon} ${games[id].name}` : id);
  const got = store.badges(), nGot = BADGES.filter(b => got[b.id]).length;
  const cur = ['badges', 'history'].includes(tab) ? tab : 'overview';
  mount(app,
    h('div', { class: 'tabs learn-tabs stats-tabs', role: 'tablist' }, [['overview', 'Tổng quan', '#/stats'], ['badges', `Huy hiệu ${nGot}/${BADGES.length}`, '#/stats/badges'], ['history', 'Lịch sử', '#/stats/history']].map(([k, l, href]) =>
      h('a', { class: 'tab' + (k === cur ? ' on' : ''), role: 'tab', 'aria-selected': k === cur, href, 'data-t': k }, l))),
    cur === 'badges' ? badges(got) : cur === 'history' ? history(nameOf) : overview(nameOf));
}

// Lượt không phải trả lời đúng / sai: lật thẻ, chỉ nghe hội thoại (lượt nghe cũ: điểm thiếu mà không có câu sai).
export const isPassive = s => !!s.passive || s.game === 'memory' || (s.game === 'roleplay' && !s.v && !(s.wrong || []).length && s.score < s.total);

// Mã câu / từ → nội dung đọc được và chỗ nằm trong app. null: không còn trong giáo trình này.
export function describe(id) {
  const it = itemById(id);
  if (!it) return null;
  const no = +id.split('-').pop(); // số thứ tự câu trong bài
  if (it.script) return { text: it.kana, sub: it.romaji, where: `Bảng chữ ${it.script === 'h' ? 'Hiragana' : 'Katakana'}`, href: '#/kana', it };
  if (it.tokens) return { text: it.tokens.join(' '), sub: it.vi, where: `Bài ${it.lesson} · Câu mẫu, câu ${no}`, href: `#/lesson/${it.lesson}/sent`, it };
  if (it.dialogId) return { text: it.text, sub: it.vi, it, ...(it.dialogId.startsWith('B') ? { where: `Bài ${it.lesson} · Hội thoại sách, câu ${no}`, href: '#/game/roleplay' } : { where: `Bài ${it.lesson} · Hội thoại, câu ${no}`, href: `#/lesson/${it.lesson}/dialog` }) };
  return { text: it.kanji ? `${it.kanji}（${it.kana}）` : it.kana, sub: it.vi, it,
    ...(it.kaiwa ? { where: `Bài ${it.lesson} · Thẻ câu 会話`, href: `#/lesson/${it.lesson}/dialog` } : { where: `Bài ${it.lesson} · Từ vựng`, href: `#/lesson/${it.lesson}/vocab` }) };
}

// Một câu sai: câu gì, hỏi gì, đáp án, bạn trả lời gì. m = { q, y, a } lưu cùng lượt học (từ n5-v37).
const missBody = (d, m) => [
  h('div', { class: 'miss-t' }, h('b', { lang: 'ja', class: 'keep' }, glue(d.text)), speakBtn(speakTextOf(d.it))),
  h('div', { class: 'small muted' }, d.sub),
  m?.q ? h('div', { class: 'small miss-q' }, m.q) : null,
  m?.y ? h('div', { class: 'small miss-y' }, 'Đã trả lời: ', h('span', { class: 'bad-t' }, m.y), m.a ? [' → đáp án: ', h('b', { class: 'ok-t' }, m.a)] : null) : null,
];
const place = d => h('div', { class: 'small muted miss-where' }, '📍 ', h('a', { href: d.href }, d.where));

// Danh sách từ / câu hay sai kèm chỗ đã sai. Trang quản trị cũng dùng. nameOf(mã) → tên bài học / trò chơi.
export function worstList(stats, sessions, nameOf) {
  const rank = s => s.w - s.c * 0.5;
  const from = new Map(); // mã → sai ở đâu; sessions xếp mới nhất trước
  for (const s of sessions) for (const id of s.wrong || []) {
    const x = from.get(id) || from.set(id, { games: new Map(), t: s.t, m: null }).get(id);
    x.games.set(s.game, (x.games.get(s.game) || 0) + 1);
    x.m ||= s.miss?.[id];
  }
  const rows = Object.entries(stats).filter(([, s]) => s.w > 0 && rank(s) > 0)
    .sort((a, b) => rank(b[1]) - rank(a[1]) || (from.get(b[0])?.t || 0) - (from.get(a[0])?.t || 0))
    .map(([id, s]) => [id, s, describe(id)]).filter(([, , d]) => d);
  if (!rows.length) return h('p', { class: 'muted' }, Object.keys(stats).length ? 'Không có từ hay câu nào sai nhiều. Giỏi lắm!' : 'Chưa có dữ liệu. Chơi vài lượt nhé!');
  const item = ([id, s, d]) => {
    const f = from.get(id);
    return h('li', { 'data-id': id },
      h('div', { class: 'grow' }, missBody(d, f?.m), place(d),
        h('div', { class: 'small muted miss-game' }, f ? `Sai ở: ${[...f.games].map(([g, n]) => nameOf(g) + (n > 1 ? ` (${n} lượt)` : '')).join(', ')} · gần nhất ${new Date(f.t).toLocaleDateString('vi-VN')}` : 'Sai ở lượt cũ, không còn trong lịch sử')),
      h('div', { class: 'miss-n' }, h('span', { class: 'pill bad' }, `sai ${s.w}`), s.c ? h('span', { class: 'pill ok' }, `đúng ${s.c}`) : null));
  };
  const ul = h('ul', { class: 'plain miss-list' }, rows.slice(0, WORST_MAX).map(item));
  let shown = WORST_MAX;
  const label = () => `Xem thêm (còn ${rows.length - shown})`;
  const more = rows.length > shown ? h('button', { class: 'btn small worst-more', type: 'button', onclick: () => {
    ul.append(...rows.slice(shown, shown + 20).map(item)); shown += 20;
    if (shown >= rows.length) more.remove(); else more.textContent = label();
  } }, label()) : null;
  return [h('p', { class: 'muted small' }, 'Sai nhiều xếp trước. Làm đúng lại nhiều lần thì câu tự rời danh sách.'), ul, more];
}

function overview(nameOf) {
  const sessions = store.sessions();
  const boxes = [1, 2, 3, 4, 5].map(b => Object.values(store.srsAll()).filter(x => x.box === b).length);
  const answered = sessions.filter(s => !isPassive(s));
  const totalQ = answered.reduce((a, s) => a + s.total, 0), totalOk = answered.reduce((a, s) => a + s.score, 0);
  return [
    h('div', { class: 'stat-grid' },
      stat('🔥', store.currentStreak(), 'ngày liên tiếp'),
      stat('⭐', store.xpTotal(), 'XP tổng'),
      stat('📘', LESSONS.filter(l => lessonStatus(l.no).complete).length + '/' + LESSONS.length, 'bài hoàn thành'),
      stat('🧠', boxes[3] + boxes[4], 'từ đã thuộc'),
      stat('✅', totalQ ? Math.round(totalOk / totalQ * 100) + '%' : '–', 'tỉ lệ đúng'),
      stat('🎮', sessions.length >= 300 ? '300+' : sessions.length, 'lượt chơi')),
    h('div', { class: 'stats-cols' },
      h('section', { class: 'card stats-worst' }, h('h3', {}, 'Từ và câu hay sai'), worstList(store.stats(), sessions, nameOf)),
      h('section', { class: 'card stats-srs' },
        h('h3', {}, 'Flashcard SRS — số thẻ theo hộp'),
        h('div', { class: 'boxes' }, boxes.map((n, i) => h('div', { class: 'box' },
          h('div', { class: 'box-bar', style: `height:${Math.max(4, (n / Math.max(1, ...boxes)) * 80)}px` }),
          h('b', {}, n), h('small', {}, `Hộp ${i + 1}`)))),
        h('p', { class: 'muted small' }, 'Hộp 1: mới / hay quên · Hộp 5: nhớ chắc. Trả lời đúng thì thẻ lên hộp, sai thì về hộp 1. "Từ đã thuộc" là thẻ ở hộp 4–5.'))),
    h('p', { class: 'center' }, h('a', { class: 'btn ghost', href: '#/settings/data' }, '💾 Sao lưu, chuyển máy')),
  ];
}

function badges(got) {
  const item = b => h('div', { class: 'badge-item' + (got[b.id] ? ' got' : ''), title: b.desc },
    h('div', { class: 'badge-icon' }, got[b.id] ? b.icon : '🔒'), h('b', { class: 'small' }, b.name), h('div', { class: 'muted tiny' }, b.desc));
  const part = (title, list) => list.length ? h('section', { class: 'card' }, h('h3', {}, `${title} (${list.length})`), h('div', { class: 'badge-grid' }, list.map(item))) : null;
  return [part('Đã đạt', BADGES.filter(b => got[b.id])), part('Chưa đạt', BADGES.filter(b => !got[b.id]))];
}

function history(nameOf) {
  const all = store.sessions(), list = all.slice(0, HISTORY_MAX);
  if (!list.length) return h('section', { class: 'card' }, h('p', { class: 'muted' }, 'Chưa có lượt chơi nào.'));
  const today = new Date(), yest = new Date(today); yest.setDate(yest.getDate() - 1);
  const dayName = d => d.toDateString() === today.toDateString() ? 'Hôm nay' : d.toDateString() === yest.toDateString() ? 'Hôm qua'
    : d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const days = new Map(); // giữ thứ tự mới nhất trước
  for (const s of list) { const k = new Date(s.t).toDateString(); days.set(k, [...(days.get(k) || []), s]); }
  return [h('p', { class: 'muted small hist-tip' }, 'Bấm vào lượt có câu sai để xem sai câu nào và đáp án.'),
    ...[...days.values()].map(d => h('section', { class: 'card history-day' },
      h('div', { class: 'qc-head' }, h('h3', {}, dayName(new Date(d[0].t))), h('span', { class: 'muted small' }, `${d.length} lượt`)),
      h('ul', { class: 'plain history' }, d.map(s => h('li', {}, historyRow(s, nameOf)))))),
    all.length > list.length ? h('p', { class: 'muted small center' }, `Hiện ${list.length} lượt gần nhất trong ${all.length} lượt đã lưu.`) : null];
}

// Học bài nào. Lượt cũ của trò chơi chỉ lưu "đang chọn bài nào", nên lấy bài của các câu sai nếu có.
function sessionInfo(s) {
  if (KIND[s.game]) return s.note || '';
  if (s.game === 'kana') return s.note || 'Bảng chữ cái';
  let where = '';
  if (s.v) where = s.lessons?.length ? lessonLabel(s.lessons) : '';
  else {
    const ls = uniqSorted((s.wrong || []).map(id => itemById(id)?.lesson).filter(Boolean));
    where = ls.length ? `Câu sai thuộc ${lessonLabel(ls)}` : s.lessons?.length ? `lúc đó đang chọn ${lessonLabel(s.lessons)}` : '';
  }
  return [where, s.note].filter(Boolean).join(' · ');
}

function historyRow(s, nameOf) {
  const passive = isPassive(s), lost = passive ? 0 : s.total - s.score, wrong = s.wrong || [], info = sessionInfo(s);
  const head = [
    h('span', { class: 'grow' }, h('b', { class: 'h-name' }, nameOf(s.game) + (KIND[s.game] ? ` Bài ${s.lessons?.[0] ?? ''}` : '')),
      info ? h('span', { class: 'small muted h-info' }, info) : null,
      wrong.length ? h('span', { class: 'small bad-t' }, `Sai ${wrong.length} ${s.game === 'kana' ? 'chữ' : 'từ / câu'}, bấm để xem ▾`) : lost > 0 ? h('span', { class: 'small bad-t' }, `Sai ${lost} câu`) : null),
    h('span', { class: 'h-side' }, h('b', {}, `${s.score}/${s.total}`), passive ? null : h('span', { class: 'h-stars' }, '⭐'.repeat(starsFor(s.score, s.total))),
      h('span', { class: 'muted small' }, new Date(s.t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })))];
  return wrong.length ? missDetails(s, head) : h('div', { class: 'h-row' }, head);
}

// Dòng tóm tắt bấm vào thì mở danh sách câu sai của lượt đó.
export function missDetails(s, head) {
  const body = h('ul', { class: 'plain miss-list h-miss' });
  return h('details', { ontoggle: e => {
    if (!e.currentTarget.open || body.children.length) return;
    mount(body, s.wrong.map(id => { const d = describe(id); return h('li', { 'data-id': id }, h('div', { class: 'grow' }, d ? [...missBody(d, s.miss?.[id]), place(d)] : h('span', { class: 'muted small' }, 'Câu này không có trong giáo trình đang chọn trên máy này.'))); }));
  } }, h('summary', { class: 'h-row' }, head), body);
}
