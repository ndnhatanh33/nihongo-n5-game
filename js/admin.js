// Trang quản trị theo mã lớp (#/admin). Chỉ role admin; dữ liệu đọc qua RLS (is_admin), thao tác đặc quyền qua /api.
import { h, mount, toast, itemLabel } from './ui.js';
import { client, api } from './auth.js';
import { isAdmin, session } from './session.js';
import { LESSONS, COURSES } from './data.js';
import { dayKey } from './storage.js';

const STEPS = [['vocab', 'Từ'], ['grammar', 'NP'], ['sent', 'Câu'], ['quiz', 'KT'], ['dialog', 'HT']];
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

export async function viewAdmin(app, parts, setTitle) {
  setTitle('Quản trị lớp', true);
  if (!isAdmin()) return mount(app, h('div', { class: 'card' }, h('h2', {}, '🔒 Không có quyền'), h('p', { class: 'muted' }, 'Trang này chỉ dành cho giáo viên / quản trị viên.')));
  mount(app, h('p', { class: 'muted center' }, 'Đang tải…'));
  try {
    if (parts[1] === 'u' && parts[2]) return await viewStudent(app, parts[2], setTitle);
    return await viewClasses(app, decodeURIComponent(parts[2] || ''), setTitle);
  } catch (e) {
    mount(app, h('div', { class: 'card' }, h('h2', {}, 'Không tải được dữ liệu'), h('p', { class: 'muted' }, e.message), h('button', { class: 'btn', onclick: () => viewAdmin(app, parts, setTitle) }, '↻ Thử lại')));
  }
}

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
  setTitle('Quản trị lớp', false);

  // --- Danh sách lớp ---
  const classRows = classes.map(c => h('div', { class: 'adm-class' + (c.code === cur ? ' on' : ''), 'data-code': c.code },
    h('a', { href: `#/admin/c/${encodeURIComponent(c.code)}`, class: 'grow adm-class-link' },
      h('b', {}, c.code), h('span', { class: 'muted small' }, ` ${c.name || ''} · ${courseName(c.course)} · ${count(c.code)} học viên`)),
    h('span', { class: 'pill small ' + (c.active ? 'ok' : '') }, c.active ? 'Mở đăng ký' : 'Đã đóng'),
    h('button', { class: 'btn small', type: 'button', onclick: async () => {
      try { await q(client().from('classes').update({ active: !c.active }).eq('code', c.code)); toast(c.active ? 'Đã đóng mã lớp' : 'Đã mở mã lớp'); viewClasses(app, cur, setTitle); } catch (e) { toast(e.message); }
    } }, c.active ? 'Đóng' : 'Mở'),
    h('button', { class: 'btn small ghost', type: 'button', 'aria-label': 'Đổi tên lớp', onclick: async () => {
      const name = prompt('Tên lớp mới:', c.name || ''); if (name == null) return;
      try { await q(client().from('classes').update({ name: name.trim().slice(0, 60) }).eq('code', c.code)); viewClasses(app, cur, setTitle); } catch (e) { toast(e.message); }
    } }, '✏️')));

  const newCode = h('input', { class: 'input', placeholder: 'Mã lớp, vd. N5-2026', maxlength: 24, autocapitalize: 'characters', 'aria-label': 'Mã lớp mới' });
  const newName = h('input', { class: 'input', placeholder: 'Tên lớp, vd. N5 tối T3–T5', maxlength: 60, 'aria-label': 'Tên lớp' });
  const newCourse = h('select', { class: 'input', 'aria-label': 'Giáo trình' }, COURSES.map(c => h('option', { value: c.id }, `${c.level} — ${c.name}`)));
  const createForm = h('form', { class: 'col adm-new', onsubmit: async e => {
    e.preventDefault();
    const code = newCode.value.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9-]{2,23}$/.test(code)) return toast('Mã lớp 3–24 ký tự: chữ in hoa, số, dấu -');
    try { await q(client().from('classes').insert({ code, name: newName.value.trim(), course: newCourse.value })); toast('Đã tạo lớp ' + code); viewClasses(app, code, setTitle); }
    catch (ex) { toast(/duplicate|unique/i.test(ex.message) ? 'Mã lớp này đã có' : ex.message); }
  } }, h('b', {}, '➕ Tạo lớp mới'), newCode, newName, newCourse, h('button', { class: 'btn primary', type: 'submit' }, 'Tạo lớp'));

  // --- Bảng học viên của lớp đang chọn ---
  const list = students.filter(s => cur === 'ALL' || s.class_code === cur).map(s => {
    const p = P[s.id] || {};
    return { ...s, xp: p.xp_total || 0, xp7: sumDays(p.xp_days, 7), lessons: p.lessons_done || 0, streak: p.streak || 0, last: p.last_active || p.updated_at || null, synced: p.updated_at };
  });
  let sortKey = 'last', asc = false, filter = '';
  const tbody = h('tbody');
  const paint = () => {
    const f = filter.toLowerCase();
    const rows = list.filter(s => !f || s.username.includes(f) || (s.display_name || '').toLowerCase().includes(f))
      .sort((a, b) => { const x = a[sortKey] ?? '', y = b[sortKey] ?? ''; return (x > y ? 1 : x < y ? -1 : 0) * (asc ? 1 : -1); });
    mount(tbody, rows.length ? rows.map(s => {
      const idle = !s.last || Date.now() - new Date(s.last).getTime() > 7 * DAY;
      return h('tr', { class: idle ? 'idle' : '' },
        h('td', {}, h('a', { href: `#/admin/u/${s.id}` }, h('b', {}, s.display_name || s.username)), h('div', { class: 'muted small' }, '@' + s.username, s.locked ? h('span', { class: 'pill bad small adm-locked' }, '🔒 Đã khoá') : null)),
        h('td', { class: 'num' }, s.xp), h('td', { class: 'num' }, s.xp7), h('td', { class: 'num' }, `${s.lessons}/${LESSONS.length}`), h('td', { class: 'num' }, s.streak ? `🔥${s.streak}` : '—'),
        h('td', {}, idle ? h('span', { class: 'pill bad small', title: 'Hơn 7 ngày chưa học' }, '⚠ ' + ago(s.last)) : ago(s.last)));
    }) : h('tr', {}, h('td', { colspan: 6, class: 'muted center' }, cur === 'ALL' ? 'Chưa có học viên.' : 'Lớp này chưa có học viên. Gửi mã lớp để học viên tự đăng ký.')));
  };
  const th = (k, label) => h('th', { scope: 'col' }, h('button', { type: 'button', class: 'th-sort', onclick: () => { asc = sortKey === k ? !asc : false; sortKey = k; paint(); } }, label));
  paint();

  const active7 = list.filter(s => s.last && Date.now() - new Date(s.last).getTime() <= 7 * DAY).length;
  const avgXp = list.length ? Math.round(list.reduce((a, s) => a + s.xp, 0) / list.length) : 0;
  const curCls = classes.find(c => c.code === cur);
  const exportBtn = h('button', { class: 'btn small', type: 'button', onclick: async () => {
    try {
      const ids = list.map(s => s.id);
      const rows = ids.length ? await q(client().from('progress').select('user_id, data, updated_at').in('user_id', ids)) : [];
      download(`hana-${cur}-${new Date().toISOString().slice(0, 10)}.json`, { exported: new Date().toISOString(), class: cur, students: list.map(s => ({ ...s, progress: rows.find(r => r.user_id === s.id) || null })) });
    } catch (e) { toast(e.message); }
  } }, '⬇ Xuất JSON (sao lưu)');

  // --- Thêm học viên (admin tạo sẵn tài khoản, app sinh mật khẩu tạm) ---
  const addUser = h('input', { class: 'input', placeholder: 'Tên đăng nhập, vd. lan.nguyen', maxlength: 20, autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Tên đăng nhập' });
  const addName = h('input', { class: 'input', placeholder: 'Tên hiển thị, vd. Lan', maxlength: 40, 'aria-label': 'Tên hiển thị' });
  const addClass = h('select', { class: 'input', 'aria-label': 'Lớp' }, classes.map(c => h('option', { value: c.code, selected: c.code === cur }, `${c.code}${c.name ? ' · ' + c.name : ''}`)));
  const addOut = h('div', { class: 'col adm-add-out', hidden: true });
  const addBtn = h('button', { class: 'btn primary', type: 'submit' }, 'Thêm');
  const addForm = h('form', { class: 'col adm-add', onsubmit: async e => {
    e.preventDefault();
    const username = addUser.value.trim().toLowerCase(), display_name = addName.value.trim();
    if (!USER_RE.test(username)) return toast('Tên đăng nhập 3–20 ký tự: chữ thường không dấu, số, _ hoặc .');
    if (!display_name) return toast('Hãy nhập tên hiển thị');
    if (!addClass.value) return toast('Hãy tạo lớp trước');
    addBtn.disabled = true;
    try {
      const r = await api('admin/student', { action: 'create', username, display_name, class_code: addClass.value }, { auth: true });
      const keep = addClass.value;
      await viewClasses(app, cur, setTitle);
      const box = app.querySelector('.adm-add-out');
      if (box) { mount(box, tempPwBox(`Đã tạo @${r.username} (lớp ${keep}). Mật khẩu tạm — gửi riêng cho học viên, học viên nên đổi lại trong Cài đặt:`, r.password)); box.hidden = false; }
      toast('Đã thêm học viên');
    } catch (ex) { toast(ex.message); addBtn.disabled = false; }
  } }, h('b', {}, '➕ Thêm học viên'),
    h('div', { class: 'adm-add-row' }, addUser, addName, addClass, addBtn));

  const adminCard = h('section', { class: 'card col adm-admins' },
    h('b', {}, `🛡 Quản trị viên (${admins.length})`),
    h('p', { class: 'muted small' }, 'Không tính vào danh sách và số liệu học viên ở trên.'),
    h('ul', { class: 'plain' }, admins.map(a => {
      const p = P[a.id] || {};
      return h('li', {}, h('a', { href: `#/admin/u/${a.id}` }, h('b', {}, a.display_name || a.username)),
        h('span', { class: 'muted small' }, ` @${a.username} · lớp ${a.class_code || '—'} · học ${ago(p.last_active || p.updated_at)}`), isMe(a.id) ? h('span', { class: 'pill small' }, 'Bạn') : null);
    })));

  mount(app,
    h('section', { class: 'card col' }, h('b', {}, '🏫 Lớp học'),
      classes.length ? h('div', { class: 'col adm-classes' }, classRows) : h('p', { class: 'muted' }, 'Chưa có lớp nào. Tạo lớp rồi gửi mã cho học viên đăng ký.'),
      h('a', { class: 'adm-class-link small', href: '#/admin/c/ALL' }, `Xem tất cả học viên (${students.length})`),
      createForm),
    h('section', { class: 'card col adm-overview' },
      h('div', { class: 'row', style: 'justify-content:space-between;gap:8px;flex-wrap:wrap' },
        h('b', {}, cur === 'ALL' ? '👥 Tất cả học viên' : `👥 ${curCls?.code} ${curCls?.name ? '· ' + curCls.name : ''}`), exportBtn),
      h('div', { class: 'stat-row adm-stats' },
        h('div', { class: 'stat' }, h('b', {}, list.length), h('small', {}, 'học viên')),
        h('div', { class: 'stat' }, h('b', {}, active7), h('small', {}, 'học trong 7 ngày')),
        h('div', { class: 'stat' }, h('b', {}, avgXp), h('small', {}, 'XP trung bình'))),
      h('input', { class: 'input', type: 'search', placeholder: 'Tìm theo tên…', 'aria-label': 'Tìm học viên', oninput: e => { filter = e.target.value; paint(); } }),
      h('div', { class: 'table-wrap' }, h('table', { class: 'adm-table' },
        h('thead', {}, h('tr', {}, th('display_name', 'Học viên'), th('xp', 'XP'), th('xp7', '7 ngày'), th('lessons', 'Bài'), th('streak', 'Chuỗi'), th('last', 'Học gần nhất'))),
        tbody)),
      h('p', { class: 'muted small' }, 'Danh sách và số liệu chỉ tính tài khoản học viên. Chạm tiêu đề cột để sắp xếp. ⚠ = hơn 7 ngày chưa học. Số liệu cập nhật mỗi khi máy học viên đồng bộ.'),
      classes.length ? addForm : null, addOut),
    adminCard,
  );
}

async function viewStudent(app, id, setTitle) {
  const [prof, row, classes] = await Promise.all([
    q(client().from('profiles').select('*').eq('id', id).maybeSingle()),
    q(client().from('progress').select('*').eq('user_id', id).maybeSingle()),
    q(client().from('classes').select('code, name').order('created_at')),
  ]);
  if (!prof) throw new Error('Không tìm thấy học viên');
  const d = row?.data || {};
  setTitle(prof.display_name || prof.username, true);
  const sessions = Array.isArray(d.sessions) ? d.sessions : [];
  const srs = Object.values(d.srs || {});
  const due = srs.filter(x => x.due <= Date.now()).length;
  const learned = srs.filter(x => x.box >= 4).length;
  const worst = Object.entries(d.stats || {}).filter(([, s]) => s.w > 0).sort((a, b) => (b[1].w - b[1].c * 0.5) - (a[1].w - a[1].c * 0.5)).slice(0, 10);

  // XP 30 ngày: một chuỗi → không cần chú thích; mỗi cột có tooltip (title) và bảng số liệu tóm tắt bên dưới.
  const days = lastDays(30), xpd = d.xp?.days || {};
  const max = Math.max(1, ...days.map(k => xpd[k] || 0));
  const chart = h('div', { class: 'xp-chart', role: 'img', 'aria-label': `XP 30 ngày gần nhất, tổng ${sumDays(xpd, 30)} XP` },
    days.map(k => { const v = xpd[k] || 0; const [, m, dd] = k.split('-'); return h('div', { class: 'xp-col', title: `${dd}/${m}: ${v} XP` }, h('div', { class: 'xp-bar', style: `height:${v ? Math.max(4, v / max * 100) : 0}%` })); }));

  const pwOut = h('div', { class: 'col', hidden: true });
  const resetBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    if (!confirm(`Đặt lại mật khẩu cho @${prof.username}? Mật khẩu cũ sẽ không dùng được nữa.`)) return;
    resetBtn.disabled = true;
    try {
      const { password } = await api('admin/reset-password', { user_id: id }, { auth: true });
      mount(pwOut, tempPwBox('Mật khẩu tạm mới (gửi riêng cho học viên, học viên nên đổi lại trong Cài đặt):', password));
      pwOut.hidden = false;
    } catch (e) { toast(e.message); }
    resetBtn.disabled = false;
  } }, '🔑 Đặt lại mật khẩu');
  const moveSel = h('select', { class: 'input', 'aria-label': 'Chuyển sang lớp' }, classes.map(c => h('option', { value: c.code, selected: c.code === prof.class_code }, `${c.code} ${c.name ? '· ' + c.name : ''}`)));
  const moveBtn = h('button', { class: 'btn small', type: 'button', onclick: async () => {
    if (moveSel.value === prof.class_code) return;
    try { await api('admin/move-student', { user_id: id, class_code: moveSel.value }, { auth: true }); toast('Đã chuyển lớp'); prof.class_code = moveSel.value; } catch (e) { toast(e.message); }
  } }, 'Chuyển lớp');

  const me = isMe(id), locked = !!prof.locked;
  const reload = () => viewStudent(app, id, setTitle);
  const act = async (body, msg) => { await api('admin/student', { ...body, user_id: id }, { auth: true }); toast(msg); };

  // --- Sửa thông tin ---
  const eName = h('input', { class: 'input', value: prof.display_name || '', maxlength: 40, 'aria-label': 'Tên hiển thị' });
  const eUser = h('input', { class: 'input', value: prof.username, maxlength: 20, autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Tên đăng nhập' });
  const eRole = h('select', { class: 'input', 'aria-label': 'Vai trò', disabled: me }, [['student', 'Học viên'], ['admin', 'Quản trị viên']].map(([v, l]) => h('option', { value: v, selected: prof.role === v }, l)));
  const editForm = h('form', { class: 'col adm-edit', onsubmit: async e => {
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
  } },
    h('b', {}, '✏️ Sửa thông tin'),
    h('label', { class: 'auth-field' }, h('span', {}, 'Tên hiển thị'), eName),
    h('label', { class: 'auth-field' }, h('span', {}, 'Tên đăng nhập'), eUser),
    h('label', { class: 'auth-field' }, h('span', {}, 'Vai trò'), eRole, me ? h('small', { class: 'muted' }, 'Không tự đổi vai trò của chính mình.') : null),
    h('button', { class: 'btn primary', type: 'submit' }, 'Lưu thay đổi'));

  // --- Khoá / xoá ---
  const lockBtn = h('button', { class: 'btn', type: 'button', onclick: async () => {
    if (!confirm(locked ? `Mở khoá @${prof.username}? Học viên đăng nhập lại được.` : `Khoá @${prof.username}? Học viên sẽ không vào được app (tiến độ vẫn giữ). Mở khoá lại bất cứ lúc nào.`)) return;
    try { await act({ action: locked ? 'unlock' : 'lock' }, locked ? 'Đã mở khoá' : 'Đã khoá tài khoản'); reload(); } catch (ex) { toast(ex.message); }
  } }, locked ? '🔓 Mở khoá' : '🔒 Khoá tài khoản');
  const delBtn = h('button', { class: 'btn danger', type: 'button', onclick: async () => {
    if (!confirm(`Xoá hẳn @${prof.username}? Tài khoản, hồ sơ và toàn bộ tiến độ sẽ bị xoá, không khôi phục được.\n\nApp sẽ tải về một file sao lưu JSON trước.`)) return;
    download(`hana-backup-${prof.username}-${new Date().toISOString().slice(0, 10)}.json`, { exported: new Date().toISOString(), profile: prof, progress: row || null });
    const typed = prompt(`Gõ lại tên đăng nhập "${prof.username}" để xác nhận xoá:`);
    if (typed == null) return;
    if (typed.trim().toLowerCase() !== prof.username) return toast('Tên không khớp, chưa xoá');
    try { await act({ action: 'delete' }, `Đã xoá @${prof.username}`); location.hash = `#/admin/c/${encodeURIComponent(prof.class_code || 'ALL')}`; } catch (ex) { toast(ex.message); }
  } }, '🗑 Xoá học viên');
  const manage = h('section', { class: 'card col' }, editForm,
    me ? h('p', { class: 'muted small' }, 'Đây là tài khoản của bạn: không tự khoá hoặc xoá được.')
      : h('div', { class: 'col adm-danger' }, h('b', {}, '⚠️ Khoá hoặc xoá'),
        h('p', { class: 'muted small' }, 'Khoá: học viên không đăng nhập được, tiến độ vẫn giữ. Xoá: mất hẳn tài khoản và tiến độ (app tải file sao lưu trước).'),
        h('div', { class: 'row wrap' }, lockBtn, delBtn)));

  // --- Thông tin thêm ---
  const st = d.settings || {};
  const info = [
    ['Vai trò', prof.role === 'admin' ? '🛡 Quản trị viên' : 'Học viên'],
    ['Trạng thái', locked ? '🔒 Đã khoá' : '✅ Đang hoạt động'],
    ['Giới tính', 'call' in st ? CALL_LABEL[st.call] ?? '—' : 'Chưa chọn'],
    ['Giáo trình đang học', (c => `${courseName(c)} — ${COURSES.find(x => x.id === c)?.name || ''}`)(st.course || 'n5')],
    ['Bài trò chơi đang ôn', Array.isArray(st.lessons) && st.lessons.length ? st.lessons.join(', ') : '—'],
    ['Huy hiệu', Object.keys(d.badges || {}).length],
    ['Số ngày đạt mục tiêu', Object.keys(d.goalDays || {}).length],
    ['Tổng lượt chơi (gần nhất)', sessions.length],
  ];
  const infoCard = h('section', { class: 'card col' }, h('b', {}, 'ℹ️ Thông tin'),
    h('dl', { class: 'adm-info' }, info.flatMap(([k, v]) => [h('dt', {}, k), h('dd', {}, String(v))])));

  const progress = d.progress || {};
  mount(app,
    h('section', { class: 'card col' },
      h('div', { class: 'row', style: 'justify-content:space-between;flex-wrap:wrap;gap:8px' },
        h('div', {}, h('h2', {}, prof.display_name || prof.username, locked ? h('span', { class: 'pill bad small adm-locked' }, '🔒 Đã khoá') : null), h('div', { class: 'muted small' }, `@${prof.username} · lớp ${prof.class_code || '—'} · tạo ${fmtTime(prof.created_at)}`)),
        h('a', { class: 'btn small ghost', href: `#/admin/c/${encodeURIComponent(prof.class_code || 'ALL')}` }, '◀ Về lớp')),
      h('div', { class: 'stat-row adm-stats' },
        h('div', { class: 'stat' }, h('b', {}, row?.xp_total ?? 0), h('small', {}, 'XP')),
        h('div', { class: 'stat' }, h('b', {}, sumDays(xpd, 7)), h('small', {}, 'XP 7 ngày')),
        h('div', { class: 'stat' }, h('b', {}, row?.streak ? '🔥' + row.streak : '—'), h('small', {}, 'chuỗi ngày')),
        h('div', { class: 'stat' }, h('b', {}, `${row?.lessons_done ?? 0}/${LESSONS.length}`), h('small', {}, 'bài xong'))),
      h('div', { class: 'muted small' }, `Học gần nhất: ${ago(row?.last_active)} · đồng bộ lần cuối ${fmtTime(row?.updated_at)}`),
      h('div', { class: 'row wrap' }, resetBtn, moveSel, moveBtn), pwOut),
    infoCard, manage,
    h('section', { class: 'card col' }, h('b', {}, '📈 XP 30 ngày'), chart,
      h('div', { class: 'muted small' }, `Tổng 30 ngày: ${sumDays(xpd, 30)} XP · số ngày có học: ${days.filter(k => xpd[k]).length}/30 · cao nhất ${max === 1 && !days.some(k => xpd[k]) ? 0 : max} XP/ngày`)),
    h('section', { class: 'card col' }, h('b', {}, '📘 Tiến độ từng bài'),
      h('div', { class: 'table-wrap' }, h('table', { class: 'adm-table adm-lessons' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Bài'), STEPS.map(([, l]) => h('th', {}, l)), h('th', {}, 'Sao'))),
        h('tbody', {}, LESSONS.map(l => { const p = progress[l.no] || {}; return h('tr', {}, h('td', { title: l.topic }, l.no), STEPS.map(([k]) => h('td', { class: 'center' }, p.steps?.[k] ? '✅' : '·')), h('td', {}, p.stars ? '⭐'.repeat(p.stars) : '')); }))))),
    h('section', { class: 'card col' }, h('b', {}, `🕹️ Lịch sử học (${sessions.length} lượt gần nhất)`),
      sessions.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'adm-table' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Thời gian'), h('th', {}, 'Hoạt động'), h('th', {}, 'Bài'), h('th', { class: 'num' }, 'Điểm'))),
        h('tbody', {}, sessions.slice(0, 60).map(s => h('tr', {}, h('td', {}, fmtTime(s.t)), h('td', {}, s.game === 'lesson' ? 'Kiểm tra bài' : s.game === 'drill' ? 'Luyện từ vựng' : s.game), h('td', {}, (s.lessons || []).join(', ')), h('td', { class: 'num' }, `${s.score}/${s.total}`)))))) : h('p', { class: 'muted' }, 'Chưa có lượt chơi nào.')),
    h('section', { class: 'card col' }, h('b', {}, '🧠 Ôn tập & chỗ hay sai'),
      h('div', { class: 'muted small' }, `Thẻ ôn đến hạn: ${due} · đã thuộc (hộp 4–5): ${learned} / ${srs.length}`),
      worst.length ? h('ul', { class: 'plain' }, worst.map(([iid, s]) => h('li', {}, h('span', { lang: 'ja' }, itemLabel(iid)), h('span', { class: 'muted small' }, ` — sai ${s.w}, đúng ${s.c}`)))) : h('p', { class: 'muted' }, 'Chưa có mục nào hay sai.')),
    h('section', { class: 'card col' }, h('b', {}, '🐶 Hana của học viên'),
      h('div', { class: 'muted small' }, `Độ vui ${Math.round(d.pet?.happy ?? 0)} · đã cho ăn ${d.pet?.fedTotal || 0} lần · phụ kiện ${Object.keys(d.pet?.owned || {}).length} · lệnh đã dạy ${Object.keys(d.pet?.cmds || {}).length}`)),
  );
}
