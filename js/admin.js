// Trang quản trị theo mã lớp (#/admin). Chỉ role admin; dữ liệu đọc qua RLS (is_admin), thao tác đặc quyền qua /api.
import { h, mount, toast, itemLabel } from './ui.js';
import { client, api } from './auth.js';
import { isAdmin, session } from './session.js';
import { LESSONS, COURSES } from './data.js';
import { dayKey } from './storage.js';

const STEPS = [['vocab', 'Từ vựng'], ['grammar', 'Ngữ pháp'], ['sent', 'Câu mẫu'], ['quiz', 'Kiểm tra'], ['dialog', 'Hội thoại']];
const DAY = 86400000;
const fmtTime = t => t ? new Date(t).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';
const ago = t => {
  if (!t) return 'chưa học';
  const d = Math.floor((Date.now() - new Date(t).getTime()) / DAY);
  return d <= 0 ? 'hôm nay' : d === 1 ? 'hôm qua' : `${d} ngày trước`;
};
const lastDays = n => Array.from({ length: n }, (_, i) => dayKey(new Date(Date.now() - (n - 1 - i) * DAY)));
const sumDays = (days, n) => lastDays(n).reduce((a, k) => a + (days?.[k] || 0), 0);
const courseName = id => COURSES.find(c => c.id === id)?.level || id;

const CALL_LABEL = { co: '👩 Nữ (Hana gọi "cô")', cau: '👨 Nam (Hana gọi "chú")', '': '🙂 Không muốn nói' };
const USER_RE = /^[a-z0-9_.]{3,20}$/;
const isMe = id => session.user?.id === id;

// Khối hiện mật khẩu tạm + nút chép (dùng cho Thêm học viên và Đặt lại mật khẩu).
function tempPwBox(text, password) {
  return [h('p', {}, text),
    h('div', { class: 'row' }, h('code', { class: 'temp-pw' }, password), h('button', { class: 'btn small', type: 'button', onclick: () => navigator.clipboard?.writeText(password).then(() => toast('Đã chép')) }, '📋 Chép'))];
}

async function q(p) { const { data, error } = await p; if (error) throw new Error(error.message); return data; }

function download(name, obj) {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })), download: name });
  document.body.append(a); a.click(); a.remove();
}

// ---------- Khối giao diện dùng chung ----------
const initials = name => (String(name || '?').trim().split(/\s+/).map(w => w[0]).filter(Boolean).slice(-2).join('') || '?').toUpperCase();
const avatar = (name, big) => h('span', { class: 'adm-avatar' + (big ? ' big' : ''), 'aria-hidden': 'true' }, initials(name));
const kpi = (label, value, sub) => h('div', { class: 'adm-kpi' }, h('span', { class: 'adm-kpi-label' }, label), h('b', {}, value), sub ? h('small', {}, sub) : null);
const panel = (cls, title, action, ...kids) => h('section', { class: 'adm-panel ' + cls }, h('div', { class: 'adm-panel-head' }, h('h3', {}, title), action), kids.flat());
const empty = text => h('p', { class: 'adm-empty' }, text);
const menu = (...items) => h('details', { class: 'adm-menu' }, h('summary', { class: 'btn small', 'aria-label': 'Thao tác khác' }, '⋯'), h('div', { class: 'adm-menu-list' }, items));
const menuItem = (cls, label, fn) => h('button', { type: 'button', class: cls, onclick: e => { e.currentTarget.closest('details').open = false; fn(); } }, label);
document.addEventListener('click', e => document.querySelectorAll('.adm-menu[open]').forEach(m => { if (!m.contains(e.target)) m.open = false; }));

// Trạng thái học: khoá > chưa học > lâu chưa học (hơn 7 ngày) > đang học.
const statusOf = s => s.locked ? 'locked' : !s.last ? 'never' : Date.now() - new Date(s.last).getTime() > 7 * DAY ? 'idle' : 'active';
const STATUS = { locked: ['bad', '🔒 Đã khoá'], never: ['', 'Chưa học'], idle: ['warn', '⚠ Lâu chưa học'], active: ['ok', 'Đang học'] };
const statusPill = st => h('span', { class: `pill small ${STATUS[st][0]}${st === 'locked' ? ' adm-locked' : ''}` }, STATUS[st][1]);

// Biểu đồ cột theo ngày (một chuỗi số liệu): tooltip khi rê chuột + bảng số xem thay được.
function dayChart(keys, values, { unit, label }) {
  const max = Math.max(...values), dm = k => { const [, m, d] = k.split('-'); return `${d}/${m}`; };
  const step = Math.ceil(keys.length / 5);
  return [
    h('div', { class: 'day-chart', role: 'img', 'aria-label': `${label}, cao nhất ${max} ${unit}` },
      h('span', { class: 'day-max' }, `${max} ${unit}`),
      h('div', { class: 'day-cols' }, keys.map((k, i) => h('div', { class: 'day-col' + (i < 3 ? ' first' : i > keys.length - 4 ? ' last' : ''), 'data-tip': `${dm(k)}: ${values[i]} ${unit}` },
        h('div', { class: 'day-bar', style: `height:${values[i] ? Math.max(3, values[i] / max * 100) : 0}%` })))),
      h('div', { class: 'day-axis' }, keys.map((k, i) => h('span', {}, (keys.length - 1 - i) % step === 0 ? dm(k) : '')))),
    h('details', { class: 'adm-data' }, h('summary', {}, 'Xem dạng bảng'),
      h('div', { class: 'adm-scroll' }, h('table', { class: 'adm-table' }, h('thead', {}, h('tr', {}, h('th', {}, 'Ngày'), h('th', { class: 'num' }, unit))),
        h('tbody', {}, keys.map((k, i) => h('tr', {}, h('td', {}, dm(k)), h('td', { class: 'num' }, values[i])))))))];
}

// Hộp thoại có form. onSubmit trả về phần tử để hiện kết quả trong hộp thoại, hoặc không trả gì để đóng.
function formDialog(cls, title, fields, submitLabel, onSubmit) {
  const err = h('p', { class: 'adm-dlg-err', role: 'alert', hidden: true });
  const btn = h('button', { class: 'btn primary', type: 'submit' }, submitLabel);
  const body = h('div', { class: 'adm-dlg-body' });
  const form = h('form', { class: 'adm-form', onsubmit: async e => {
    e.preventDefault(); err.hidden = true; btn.disabled = true;
    try { const out = await onSubmit(); if (out) mount(body, out, h('div', { class: 'adm-actions end' }, h('button', { class: 'btn primary', type: 'button', onclick: () => dlg.close() }, 'Xong'))); else dlg.close(); }
    catch (ex) { err.textContent = ex.message; err.hidden = false; }
    btn.disabled = false;
  } }, fields, err, h('div', { class: 'adm-actions end' }, h('button', { class: 'btn', type: 'button', onclick: () => dlg.close() }, 'Huỷ'), btn));
  const dlg = h('dialog', { class: 'modal adm-dlg ' + cls, 'aria-label': title },
    h('div', { class: 'adm-panel-head' }, h('h3', {}, title), h('button', { class: 'icon-btn adm-dlg-x', type: 'button', 'aria-label': 'Đóng', onclick: () => dlg.close() }, '✕')), body);
  mount(body, form);
  const close = () => dlg.close();
  window.addEventListener('hashchange', close, { once: true });
  dlg.addEventListener('close', () => { window.removeEventListener('hashchange', close); dlg.remove(); });
  document.body.append(dlg); dlg.showModal();
}
const field = (label, input, hint) => h('label', { class: 'adm-field' }, h('span', {}, label), input, hint ? h('small', { class: 'muted' }, hint) : null);
const classLabel = c => `${c.code}${c.name ? ' · ' + c.name : ''}`;

export async function viewAdmin(app, parts, setTitle, gameName = id => id) {
  setTitle('Quản trị lớp', true);
  if (!isAdmin()) return mount(app, h('div', { class: 'card' }, h('h2', {}, '🔒 Không có quyền'), h('p', { class: 'muted' }, 'Trang này chỉ dành cho giáo viên / quản trị viên.')));
  mount(app, h('p', { class: 'muted center' }, 'Đang tải…'));
  try {
    if (parts[1] === 'u' && parts[2]) return await viewStudent(app, parts[2], setTitle, gameName);
    return await viewClasses(app, decodeURIComponent(parts[2] || ''), setTitle);
  } catch (e) {
    mount(app, h('div', { class: 'card' }, h('h2', {}, 'Không tải được dữ liệu'), h('p', { class: 'muted' }, e.message), h('button', { class: 'btn', onclick: () => viewAdmin(app, parts, setTitle, gameName) }, '↻ Thử lại')));
  }
}

// ---------- Trang lớp ----------
async function viewClasses(app, code, setTitle) {
  const [classes, profiles, prog] = await Promise.all([
    q(client().from('classes').select('*').order('created_at')),
    q(client().from('profiles').select('*')),
    q(client().from('progress').select('user_id, xp_total, lessons_done, streak, last_active, updated_at, xp_days:data->xp->days')),
  ]);
  const P = Object.fromEntries(prog.map(p => [p.user_id, p]));
  // Số liệu lớp chỉ tính học viên; tài khoản quản trị hiện riêng ở thẻ "Quản trị viên".
  const students = profiles.filter(p => p.role !== 'admin');
  const admins = profiles.filter(p => p.role === 'admin');
  const count = c => students.filter(s => s.class_code === c).length;
  const cur = code === 'ALL' ? 'ALL' : (classes.find(c => c.code === code)?.code || classes[0]?.code || 'ALL');
  const curCls = classes.find(c => c.code === cur);
  setTitle('Quản trị lớp', false);
  const reload = () => viewClasses(app, cur, setTitle);
  const go = c => { const to = `#/admin/c/${encodeURIComponent(c)}`; if (location.hash === to) viewClasses(app, c, setTitle); else location.hash = to; };

  const list = students.filter(s => cur === 'ALL' || s.class_code === cur).map(s => {
    const p = P[s.id] || {};
    const r = { ...s, name: s.display_name || s.username, xp: p.xp_total || 0, xp7: sumDays(p.xp_days, 7), days: p.xp_days || {}, lessons: p.lessons_done || 0, streak: p.streak || 0, last: p.last_active || null, synced: p.updated_at };
    return { ...r, status: statusOf(r) };
  });

  // --- Hộp thoại ---
  const createClass = () => {
    const newCode = h('input', { class: 'input', placeholder: 'vd. N5-2026', maxlength: 24, autocapitalize: 'characters', 'aria-label': 'Mã lớp mới' });
    const newName = h('input', { class: 'input', placeholder: 'vd. N5 tối T3–T5', maxlength: 60, 'aria-label': 'Tên lớp' });
    const newCourse = h('select', { class: 'input', 'aria-label': 'Giáo trình' }, COURSES.map(c => h('option', { value: c.id }, `${c.level} — ${c.name}`)));
    formDialog('adm-new', 'Tạo lớp mới', [field('Mã lớp', newCode, '3–24 ký tự: chữ in hoa, số, dấu -. Học viên dùng mã này để đăng ký.'), field('Tên lớp', newName), field('Giáo trình', newCourse)], 'Tạo lớp', async () => {
      const c = newCode.value.trim().toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9-]{2,23}$/.test(c)) throw new Error('Mã lớp 3–24 ký tự: chữ in hoa, số, dấu -');
      try { await q(client().from('classes').insert({ code: c, name: newName.value.trim(), course: newCourse.value })); }
      catch (ex) { throw new Error(/duplicate|unique/i.test(ex.message) ? 'Mã lớp này đã có' : ex.message); }
      toast('Đã tạo lớp ' + c); go(c);
    });
  };
  const renameClass = c => {
    const name = h('input', { class: 'input', value: c.name || '', maxlength: 60, 'aria-label': 'Tên lớp' });
    formDialog('adm-rename', `Đổi tên lớp ${c.code}`, [field('Tên lớp', name)], 'Lưu', async () => {
      await q(client().from('classes').update({ name: name.value.trim().slice(0, 60) }).eq('code', c.code)); toast('Đã lưu'); reload();
    });
  };
  // Admin tạo sẵn tài khoản, app sinh mật khẩu tạm.
  const addStudent = () => {
    const user = h('input', { class: 'input', placeholder: 'vd. lan.nguyen', maxlength: 20, autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Tên đăng nhập' });
    const name = h('input', { class: 'input', placeholder: 'vd. Lan', maxlength: 40, 'aria-label': 'Tên hiển thị' });
    const cls = h('select', { class: 'input', 'aria-label': 'Lớp' }, classes.map(c => h('option', { value: c.code, selected: c.code === cur }, classLabel(c))));
    formDialog('adm-add', 'Thêm học viên', [field('Tên đăng nhập', user, '3–20 ký tự: chữ thường không dấu, số, _ hoặc .'), field('Tên hiển thị', name), field('Lớp', cls)], 'Thêm học viên', async () => {
      const username = user.value.trim().toLowerCase(), display_name = name.value.trim();
      if (!USER_RE.test(username)) throw new Error('Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, _ hoặc .');
      if (!display_name) throw new Error('Hãy nhập tên hiển thị');
      const r = await api('admin/student', { action: 'create', username, display_name, class_code: cls.value }, { auth: true });
      reload().catch(e => toast(e.message));
      return h('div', { class: 'adm-form adm-add-out' }, tempPwBox(`Đã tạo @${r.username} (lớp ${cls.value}). Mật khẩu tạm — gửi riêng cho học viên, học viên nên đổi lại trong Cài đặt:`, r.password));
    });
  };
  const exportJson = async () => {
    try {
      const ids = list.map(s => s.id);
      const rows = ids.length ? await q(client().from('progress').select('user_id, data, updated_at').in('user_id', ids)) : [];
      download(`hana-${cur}-${new Date().toISOString().slice(0, 10)}.json`, { exported: new Date().toISOString(), class: cur, students: list.map(({ name, days, status, ...s }) => ({ ...s, progress: rows.find(r => r.user_id === s.id) || null })) });
    } catch (e) { toast(e.message); }
  };

  // --- Đầu trang + số liệu ---
  const pickClass = h('select', { class: 'input adm-class-pick', 'aria-label': 'Chọn lớp', onchange: e => go(e.target.value) },
    classes.map(c => h('option', { value: c.code, selected: c.code === cur }, `${classLabel(c)} (${count(c.code)})`)),
    h('option', { value: 'ALL', selected: cur === 'ALL' }, `Tất cả học viên (${students.length})`));
  const header = h('div', { class: 'adm-head' }, pickClass,
    h('div', { class: 'adm-actions' }, classes.length ? h('button', { class: 'btn primary adm-add-open', type: 'button', onclick: addStudent }, '＋ Thêm học viên') : null,
      menu(menuItem('adm-export', '⬇ Xuất JSON (sao lưu)', exportJson))));
  const n = list.length, avg = k => n ? list.reduce((a, s) => a + s[k], 0) / n : 0;
  const active7 = list.filter(s => s.last && Date.now() - new Date(s.last).getTime() <= 7 * DAY).length;
  const kpis = h('div', { class: 'adm-kpis' },
    kpi('Học viên', n, curCls ? (curCls.active ? 'Đang mở đăng ký' : 'Đã đóng đăng ký') : `${classes.length} lớp`),
    kpi('Học trong 7 ngày', active7, n ? `${Math.round(active7 / n * 100)}% học viên` : '—'),
    kpi('XP trung bình', Math.round(avg('xp')), `${Math.round(avg('xp7'))} XP trong 7 ngày`),
    kpi('Bài xong trung bình', avg('lessons').toFixed(1).replace('.', ','), `trên ${LESSONS.length} bài`));

  const keys = lastDays(14), perDay = keys.map(k => list.filter(s => s.days[k] > 0).length);
  const chart = panel('adm-activity', 'Học viên có học, 14 ngày qua', null, perDay.some(Boolean) ? dayChart(keys, perDay, { unit: 'học viên', label: 'Số học viên có học mỗi ngày' }) : empty('Chưa có ai học trong 14 ngày qua.'));
  const need = list.filter(s => s.status === 'idle' || s.status === 'never').sort((a, b) => new Date(a.last || 0) - new Date(b.last || 0));
  const remind = panel('adm-remind', 'Cần nhắc học', need.length ? h('span', { class: 'pill warn small' }, need.length) : null,
    need.length ? h('ul', { class: 'adm-list' }, need.slice(0, 5).map(s => h('li', {}, avatar(s.name), h('a', { class: 'grow', href: `#/admin/u/${s.id}` }, s.name), h('span', { class: 'muted small' }, ago(s.last))))) : empty(n ? 'Ai cũng học trong 7 ngày qua 🎉' : 'Lớp chưa có học viên.'),
    need.length > 5 ? h('p', { class: 'muted small' }, `và ${need.length - 5} học viên khác, xem ở bộ lọc "Lâu chưa học" bên dưới.`) : null);

  // --- Bảng học viên: tìm, lọc, sắp xếp ---
  const COLS = [['name', 'Học viên'], ['status', 'Trạng thái'], ['lessons', 'Bài đã xong'], ['xp', 'XP', 1], ['xp7', 'XP 7 ngày', 1], ['streak', 'Chuỗi', 1], ['last', 'Học gần nhất']];
  let sortKey = 'last', asc = false, filter = '', group = 'all';
  const GROUPS = [['all', 'Tất cả', () => true], ['active', 'Đang học', s => s.status === 'active'], ['idle', 'Lâu chưa học', s => s.status === 'idle' || s.status === 'never'], ['locked', 'Đã khoá', s => s.status === 'locked']];
  const tbody = h('tbody');
  const chips = h('div', { class: 'adm-chips', role: 'group', 'aria-label': 'Lọc theo trạng thái' }, GROUPS.map(([k, label, f]) =>
    h('button', { type: 'button', class: 'adm-chip', 'data-g': k, onclick: () => { group = k; paint(); } }, label, h('span', {}, list.filter(f).length))));
  const heads = COLS.map(([k, label, num]) => h('th', { scope: 'col', class: num ? 'num' : '', 'data-k': k }, h('button', { type: 'button', class: 'th-sort', onclick: () => { asc = sortKey === k ? !asc : k === 'name' || k === 'status'; sortKey = k; paint(); } }, label)));
  const sortSel = h('select', { class: 'input adm-sort', 'aria-label': 'Sắp xếp', onchange: e => { sortKey = e.target.value; asc = sortKey === 'name' || sortKey === 'status'; paint(); } }, COLS.map(([k, l]) => h('option', { value: k, selected: k === sortKey }, 'Sắp xếp: ' + l)));
  function paint() {
    chips.querySelectorAll('.adm-chip').forEach(b => { b.classList.toggle('on', b.dataset.g === group); b.setAttribute('aria-pressed', String(b.dataset.g === group)); });
    heads.forEach(th => { if (th.dataset.k === sortKey) th.setAttribute('aria-sort', asc ? 'ascending' : 'descending'); else th.removeAttribute('aria-sort'); });
    sortSel.value = sortKey;
    const f = filter.trim().toLowerCase(), inGroup = GROUPS.find(g => g[0] === group)[2];
    const rows = list.filter(s => inGroup(s) && (!f || s.username.includes(f) || s.name.toLowerCase().includes(f)))
      .sort((a, b) => { const x = a[sortKey] ?? '', y = b[sortKey] ?? ''; return (typeof x === 'string' && typeof y === 'string' ? x.localeCompare(y, 'vi') : x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1); });
    mount(tbody, rows.length ? rows.map(s => h('tr', { class: 'adm-row', onclick: e => { if (!e.target.closest('a')) location.hash = `#/admin/u/${s.id}`; } },
      h('td', {}, h('div', { class: 'adm-who' }, avatar(s.name), h('div', {}, h('a', { href: `#/admin/u/${s.id}` }, s.name), h('div', { class: 'muted small' }, '@' + s.username, cur === 'ALL' ? ` · ${s.class_code || 'chưa có lớp'}` : '')))),
      h('td', { 'data-l': 'Trạng thái' }, statusPill(s.status)),
      h('td', { 'data-l': 'Bài đã xong' }, h('div', { class: 'adm-meter' }, h('i', { 'aria-hidden': 'true' }, h('i', { style: `width:${s.lessons / LESSONS.length * 100}%` })), `${s.lessons}/${LESSONS.length}`)),
      h('td', { class: 'num', 'data-l': 'XP' }, s.xp), h('td', { class: 'num', 'data-l': 'XP 7 ngày' }, s.xp7), h('td', { class: 'num', 'data-l': 'Chuỗi' }, s.streak ? `🔥 ${s.streak}` : '—'),
      h('td', { 'data-l': 'Học gần nhất' }, ago(s.last)))) : h('tr', {}, h('td', { colspan: COLS.length, class: 'adm-empty' }, list.length ? 'Không có học viên phù hợp.' : cur === 'ALL' ? 'Chưa có học viên.' : 'Lớp này chưa có học viên. Bấm "Thêm học viên", hoặc gửi mã lớp để học viên tự đăng ký.')));
  }
  paint();
  const table = panel('adm-students', cur === 'ALL' ? 'Tất cả học viên' : 'Học viên trong lớp', null,
    h('div', { class: 'adm-toolbar' }, h('input', { class: 'input', type: 'search', placeholder: 'Tìm theo tên…', 'aria-label': 'Tìm học viên', oninput: e => { filter = e.target.value; paint(); } }), chips, sortSel),
    h('div', { class: 'table-wrap' }, h('table', { class: 'adm-table adm-cards' }, h('thead', {}, h('tr', {}, heads)), tbody)),
    h('p', { class: 'muted small' }, 'Số liệu cập nhật mỗi khi máy học viên đồng bộ. "Lâu chưa học" là hơn 7 ngày, tính cả người chưa học lần nào.'));

  // --- Lớp + quản trị viên ---
  const classCard = panel('adm-classes', 'Lớp học', h('button', { class: 'btn small adm-new-open', type: 'button', onclick: createClass }, '＋ Tạo lớp'),
    classes.length ? h('ul', { class: 'adm-list' }, classes.map(c => h('li', { class: 'adm-class' + (c.code === cur ? ' on' : ''), 'data-code': c.code },
      h('a', { href: `#/admin/c/${encodeURIComponent(c.code)}`, class: 'grow adm-class-link' }, h('b', {}, c.code), h('div', { class: 'muted small' }, [c.name, courseName(c.course), `${count(c.code)} học viên`].filter(Boolean).join(' · '))),
      h('span', { class: 'pill small ' + (c.active ? 'ok' : '') }, c.active ? 'Mở đăng ký' : 'Đã đóng'),
      menu(menuItem('', c.active ? '🔒 Đóng đăng ký' : '🔓 Mở đăng ký', async () => {
        try { await q(client().from('classes').update({ active: !c.active }).eq('code', c.code)); toast(c.active ? 'Đã đóng mã lớp' : 'Đã mở mã lớp'); reload(); } catch (e) { toast(e.message); }
      }), menuItem('', '✏️ Đổi tên lớp', () => renameClass(c)))))) : empty('Chưa có lớp nào. Tạo lớp rồi gửi mã cho học viên đăng ký.'));
  const adminCard = panel('adm-admins', 'Quản trị viên', h('span', { class: 'pill small' }, admins.length),
    h('ul', { class: 'adm-list' }, admins.map(a => { const nm = a.display_name || a.username; return h('li', {}, avatar(nm),
      h('div', { class: 'grow' }, h('a', { href: `#/admin/u/${a.id}` }, nm), h('div', { class: 'muted small' }, `@${a.username} · ${P[a.id]?.last_active ? 'học ' : ''}${ago(P[a.id]?.last_active)}`)), isMe(a.id) ? h('span', { class: 'pill small' }, 'Bạn') : null); })),
    h('p', { class: 'muted small' }, 'Không tính vào danh sách và số liệu học viên.'));

  mount(app, h('div', { class: 'adm' }, header, kpis, h('div', { class: 'adm-grid wide-left' }, chart, remind), table, h('div', { class: 'adm-grid wide-left' }, classCard, adminCard)));
}

// ---------- Chi tiết tài khoản ----------
async function viewStudent(app, id, setTitle, gameName, tab = 'overview') {
  const [prof, row, classes] = await Promise.all([
    q(client().from('profiles').select('*').eq('id', id).maybeSingle()),
    q(client().from('progress').select('*').eq('user_id', id).maybeSingle()),
    q(client().from('classes').select('code, name').order('created_at')),
  ]);
  if (!prof) throw new Error('Không tìm thấy học viên');
  const d = row?.data || {}, name = prof.display_name || prof.username;
  setTitle(name, true);
  const sessions = Array.isArray(d.sessions) ? d.sessions : [];
  const srs = Object.values(d.srs || {});
  const due = srs.filter(x => x.due <= Date.now()).length;
  const learned = srs.filter(x => x.box >= 4).length;
  const worst = Object.entries(d.stats || {}).filter(([, s]) => s.w > 0).sort((a, b) => (b[1].w - b[1].c * 0.5) - (a[1].w - a[1].c * 0.5)).slice(0, 8);
  const me = isMe(id), locked = !!prof.locked, isAdm = prof.role === 'admin';
  const reload = () => viewStudent(app, id, setTitle, gameName, tab).catch(e => toast(e.message));
  const act = async (body, msg) => { await api('admin/student', { ...body, user_id: id }, { auth: true }); toast(msg); };

  // --- Thao tác ---
  const pwOut = h('div', { class: 'adm-panel adm-pw', hidden: true });
  const resetBtn = h('button', { class: 'btn adm-reset', type: 'button', onclick: async () => {
    if (!confirm(`Đặt lại mật khẩu cho @${prof.username}? Mật khẩu cũ sẽ không dùng được nữa.`)) return;
    resetBtn.disabled = true;
    try {
      const { password } = await api('admin/reset-password', { user_id: id }, { auth: true });
      mount(pwOut, tempPwBox('Mật khẩu tạm mới (gửi riêng cho học viên, học viên nên đổi lại trong Cài đặt):', password));
      pwOut.hidden = false;
    } catch (e) { toast(e.message); }
    resetBtn.disabled = false;
  } }, '🔑 Đặt lại mật khẩu');
  const backup = () => download(`hana-backup-${prof.username}-${new Date().toISOString().slice(0, 10)}.json`, { exported: new Date().toISOString(), profile: prof, progress: row || null });
  const toggleLock = async () => {
    if (!confirm(locked ? `Mở khoá @${prof.username}? Học viên đăng nhập lại được.` : `Khoá @${prof.username}? Học viên sẽ không vào được app (tiến độ vẫn giữ). Mở khoá lại bất cứ lúc nào.`)) return;
    try { await act({ action: locked ? 'unlock' : 'lock' }, locked ? 'Đã mở khoá' : 'Đã khoá tài khoản'); reload(); } catch (ex) { toast(ex.message); }
  };
  const remove = async () => {
    if (!confirm(`Xoá hẳn @${prof.username}? Tài khoản, hồ sơ và toàn bộ tiến độ sẽ bị xoá, không khôi phục được.\n\nApp sẽ tải về một file sao lưu JSON trước.`)) return;
    backup();
    const typed = prompt(`Gõ lại tên đăng nhập "${prof.username}" để xác nhận xoá:`);
    if (typed == null) return;
    if (typed.trim().toLowerCase() !== prof.username) return toast('Tên không khớp, chưa xoá');
    try { await act({ action: 'delete' }, `Đã xoá @${prof.username}`); location.hash = `#/admin/c/${encodeURIComponent(prof.class_code || 'ALL')}`; } catch (ex) { toast(ex.message); }
  };

  const header = h('div', { class: 'adm-profile adm-panel' }, avatar(name, true),
    h('div', { class: 'grow' }, h('h2', {}, name),
      h('div', { class: 'adm-tags' }, h('span', { class: 'pill small' }, isAdm ? '🛡 Quản trị viên' : 'Học viên'), locked ? statusPill('locked') : h('span', { class: 'pill small ok' }, 'Đang hoạt động')),
      h('div', { class: 'muted small' }, `@${prof.username} · lớp ${prof.class_code || '—'} · tạo ${fmtTime(prof.created_at)}`),
      h('div', { class: 'muted small' }, `Học gần nhất: ${ago(row?.last_active)} · đồng bộ lần cuối ${fmtTime(row?.updated_at)}`)),
    h('div', { class: 'adm-actions' }, resetBtn, h('button', { class: 'btn adm-edit-open', type: 'button', onclick: () => show('account') }, '✏️ Sửa'),
      menu(menuItem('', '⬇ Tải dữ liệu (JSON)', backup), me ? null : menuItem('', locked ? '🔓 Mở khoá tài khoản' : '🔒 Khoá tài khoản này', toggleLock))));

  const days = lastDays(30), xpd = d.xp?.days || {}, xps = days.map(k => xpd[k] || 0);
  const kpis = h('div', { class: 'adm-kpis five' },
    kpi('Tổng XP', row?.xp_total ?? 0, `${sumDays(xpd, 30)} XP trong 30 ngày`),
    kpi('XP 7 ngày', sumDays(xpd, 7), `${lastDays(7).filter(k => xpd[k]).length}/7 ngày có học`),
    kpi('Chuỗi ngày', row?.streak ? `🔥 ${row.streak}` : '—', 'ngày học liên tiếp'),
    kpi('Bài đã xong', `${row?.lessons_done ?? 0}/${LESSONS.length}`, `${Object.values(d.progress || {}).filter(p => Object.keys(p.steps || {}).length).length} bài đã bắt đầu`),
    kpi('Thẻ đã thuộc', learned, srs.length ? `trên ${srs.length} thẻ · ${due} đến hạn ôn` : 'chưa ôn thẻ nào'));

  // --- Tổng quan ---
  const st = d.settings || {};
  const info = [
    ['Giới tính', 'call' in st ? CALL_LABEL[st.call] ?? '—' : 'Chưa chọn'],
    ['Giáo trình đang học', (c => `${courseName(c)} — ${COURSES.find(x => x.id === c)?.name || ''}`)(st.course || 'n5')],
    ['Bài trò chơi đang ôn', Array.isArray(st.lessons) && st.lessons.length ? st.lessons.join(', ') : '—'],
    ['Huy hiệu', Object.keys(d.badges || {}).length],
    ['Số ngày đạt mục tiêu', Object.keys(d.goalDays || {}).length],
  ];
  const pet = [['Độ vui', Math.round(d.pet?.happy ?? 0)], ['Đã cho ăn', `${d.pet?.fedTotal || 0} lần`], ['Phụ kiện', Object.keys(d.pet?.owned || {}).length], ['Lệnh đã dạy', Object.keys(d.pet?.cmds || {}).length]];
  const dl = (rows, cls) => h('dl', { class: 'adm-info ' + cls }, rows.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, String(v)))));
  const overview = () => [
    h('div', { class: 'adm-grid wide-left' },
      panel('adm-xp', 'XP 30 ngày', null, xps.some(Boolean) ? dayChart(days, xps, { unit: 'XP', label: 'XP mỗi ngày trong 30 ngày' }) : empty('Chưa có XP trong 30 ngày qua.')),
      panel('', 'Thông tin', null, dl(info, 'main'))),
    h('div', { class: 'adm-grid wide-left' },
      panel('', 'Chỗ hay sai', null, worst.length ? h('ul', { class: 'adm-list' }, worst.map(([iid, s]) => h('li', {}, h('span', { class: 'grow', lang: 'ja' }, itemLabel(iid)), h('span', { class: 'pill small bad' }, `sai ${s.w}`), h('span', { class: 'pill small ok' }, `đúng ${s.c}`)))) : empty('Chưa có mục nào hay sai.')),
      panel('', 'Hana của học viên', null, dl(pet, 'pet')))];

  // --- Tiến độ bài ---
  const progress = d.progress || {};
  const lessons = () => panel('', 'Tiến độ 25 bài', null, h('div', { class: 'adm-lessons' }, LESSONS.map(l => {
    const p = progress[l.no] || {}, done = STEPS.filter(([k]) => p.steps?.[k]).length;
    return h('div', { class: 'adm-lesson' + (done === STEPS.length ? ' done' : done ? ' part' : '') },
      h('div', { class: 'adm-lesson-top' }, h('b', {}, `Bài ${l.no}`), h('span', { class: 'small' }, p.stars ? '⭐'.repeat(p.stars) : ''), h('span', { class: 'muted small' }, `${done}/${STEPS.length}`)),
      h('div', { class: 'muted small adm-lesson-topic' }, l.topic),
      h('div', { class: 'adm-steps' }, STEPS.map(([k, label]) => h('span', { class: p.steps?.[k] ? 'on' : '' }, (p.steps?.[k] ? '✓ ' : '') + label))));
  })));

  // --- Lịch sử ---
  const actName = s => s.game === 'lesson' ? 'Kiểm tra bài' : s.game === 'drill' ? 'Luyện từ vựng' : gameName(s.game);
  const history = () => panel('', 'Lịch sử học', sessions.length ? h('span', { class: 'muted small' }, `${Math.min(60, sessions.length)}/${sessions.length} lượt gần nhất`) : null,
    sessions.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'adm-table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Thời gian'), h('th', {}, 'Hoạt động'), h('th', {}, 'Bài'), h('th', { class: 'num' }, 'Điểm'))),
      h('tbody', {}, sessions.slice(0, 60).map(s => h('tr', {}, h('td', { class: 'adm-time' }, fmtTime(s.t)), h('td', {}, actName(s)), h('td', {}, (s.lessons || []).join(', ') || '—'), h('td', { class: 'num' }, `${s.score}/${s.total}`)))))) : empty('Chưa có lượt học nào.'));

  // --- Tài khoản ---
  const account = () => {
    const eName = h('input', { class: 'input', value: prof.display_name || '', maxlength: 40, 'aria-label': 'Tên hiển thị' });
    const eUser = h('input', { class: 'input', value: prof.username, maxlength: 20, autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Tên đăng nhập' });
    const eRole = h('select', { class: 'input', 'aria-label': 'Vai trò', disabled: me }, [['student', 'Học viên'], ['admin', 'Quản trị viên']].map(([v, l]) => h('option', { value: v, selected: prof.role === v }, l)));
    const editForm = h('form', { class: 'adm-form adm-edit', onsubmit: async e => {
      e.preventDefault();
      const body = { action: 'update' };
      const u = eUser.value.trim().toLowerCase();
      if (!eName.value.trim()) return toast('Tên hiển thị không được trống');
      if (!USER_RE.test(u)) return toast('Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, _ hoặc .');
      if (eName.value.trim() !== prof.display_name) body.display_name = eName.value.trim();
      if (u !== prof.username) {
        if (!confirm(`Đổi tên đăng nhập @${prof.username} → @${u}? Học viên phải đăng nhập bằng tên mới.`)) return;
        body.username = u;
      }
      if (!me && eRole.value !== prof.role) {
        if (!confirm(eRole.value === 'admin' ? `Cấp quyền quản trị cho @${prof.username}? Người này sẽ xem và sửa được mọi lớp.` : `Bỏ quyền quản trị của @${prof.username}?`)) return;
        body.role = eRole.value;
      }
      if (Object.keys(body).length === 1) return toast('Chưa có gì thay đổi');
      try { await act(body, 'Đã lưu'); reload(); } catch (ex) { toast(ex.message); }
    } }, field('Tên hiển thị', eName), field('Tên đăng nhập', eUser), field('Vai trò', eRole, me ? 'Không tự đổi vai trò của chính mình.' : null),
      h('div', { class: 'adm-actions' }, h('button', { class: 'btn primary', type: 'submit' }, 'Lưu thay đổi')));
    const moveSel = h('select', { class: 'input', 'aria-label': 'Chuyển sang lớp' }, classes.map(c => h('option', { value: c.code, selected: c.code === prof.class_code }, classLabel(c))));
    const moveForm = h('form', { class: 'adm-form adm-move', onsubmit: async e => {
      e.preventDefault();
      if (moveSel.value === prof.class_code) return toast('Học viên đang ở lớp này');
      try { await api('admin/move-student', { user_id: id, class_code: moveSel.value }, { auth: true }); toast('Đã chuyển lớp'); reload(); } catch (ex) { toast(ex.message); }
    } }, field('Lớp', moveSel), h('div', { class: 'adm-actions' }, h('button', { class: 'btn', type: 'submit' }, 'Chuyển lớp')));
    return h('div', { class: 'adm-grid' }, panel('', 'Sửa thông tin', null, editForm),
      h('div', { class: 'adm-stack' }, panel('', 'Chuyển lớp', null, moveForm),
        me ? panel('', 'Khoá hoặc xoá', null, empty('Đây là tài khoản của bạn: không tự khoá hoặc xoá được.'))
          : panel('adm-danger', 'Khoá hoặc xoá', null,
            h('div', { class: 'adm-danger-row' }, h('p', { class: 'muted small' }, 'Khoá: học viên không đăng nhập được, tiến độ vẫn giữ.'), h('button', { class: 'btn adm-lock', type: 'button', onclick: toggleLock }, locked ? '🔓 Mở khoá' : '🔒 Khoá tài khoản')),
            h('div', { class: 'adm-danger-row' }, h('p', { class: 'muted small' }, 'Xoá: mất hẳn tài khoản và tiến độ. App tải file sao lưu trước.'), h('button', { class: 'btn danger adm-delete', type: 'button', onclick: remove }, '🗑 Xoá học viên')))));
  };

  const TABS = [['overview', 'Tổng quan', overview], ['lessons', 'Tiến độ bài', lessons], ['history', 'Lịch sử', history], ['account', 'Tài khoản', account]];
  const view = h('div', { class: 'adm-stack', role: 'tabpanel' });
  const tabs = h('div', { class: 'adm-tabs', role: 'tablist' }, TABS.map(([k, label]) => h('button', { type: 'button', role: 'tab', 'data-tab': k, onclick: () => show(k) }, label)));
  function show(k) {
    tab = k;
    tabs.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
    mount(view, TABS.find(t => t[0] === k)[2]());
  }
  show(tab);
  mount(app, h('div', { class: 'adm' },
    h('a', { class: 'adm-back', href: `#/admin/c/${encodeURIComponent(prof.class_code || 'ALL')}` }, '‹ Về lớp'),
    header, pwOut, kpis, tabs, view));
}
