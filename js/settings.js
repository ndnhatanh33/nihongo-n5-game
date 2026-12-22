// Trang Cài đặt: #/settings và #/settings/<nhóm>.
// PC: danh sách nhóm bên trái, nội dung bên phải. Điện thoại / máy tính bảng: danh sách nhóm trước, bấm vào mở trang riêng (css/settings.css).
import * as store from './storage.js';
import { session, isAdmin, logout } from './session.js';
import { syncNow, onStatus as onSyncStatus } from './sync.js';
import { changePassword } from './auth.js';
import { COURSE } from './data.js';
import { PHOTOS } from '../data/photos.js';
import { h, mount, toast } from './ui.js';
import { formDialog, field, ask } from './form-dialog.js';
import { speak, ttsSupported, hasJapaneseVoice, slowRate } from './tts.js';
import { bookInfo, importBook, clearBook } from './dialogs.js';
import { NAME, ADDRESS } from './mochi.js';
import { recognitionSupported, recorderSupported, srTrackSupported, recWithSRDefault } from './speech.js';
import { whisperMB, MODELS, currentModel, dl as wspDl, onDownload, downloadWhisper, whisperDownloaded } from './whisper.js';
import { whisperCase } from './games/roleplay.js';

export const WIDE = matchMedia('(min-width: 900px)');
const GROUPS = [
  ['account', '👤', 'Tài khoản', 'Tên, đồng bộ, mật khẩu'],
  ['study', '📚', 'Học tập', 'Mục tiêu, romaji, hội thoại sách'],
  ['sound', '🔊', 'Âm thanh & giọng nói', 'Hiệu ứng, tốc độ đọc, ghi âm'],
  ['hana', '🐶', NAME, 'Cách gọi, mùa lễ, sinh nhật'],
  ['app', '🎨', 'Giao diện & ứng dụng', 'Sáng / tối, cài app, ảnh offline'],
  ['data', '💾', 'Dữ liệu', 'Sao lưu, xoá tiến độ'],
];

// ---------- Thành phần ----------
const text = (label, hint) => h('div', { class: 'set-text' }, h('b', {}, label), hint ? h('div', { class: 'muted small' }, hint) : null);
// Một dòng cài đặt: tên + mô tả bên trái, nút điều khiển bên phải. wide: điều khiển rộng, trên điện thoại xuống dòng dưới.
const row = (label, hint, control, { wide = false, tag = 'div', cls = '' } = {}) =>
  h(tag, { class: `set-row${wide ? ' wide' : ''} ${cls}` }, text(label, hint), control ? h('div', { class: 'set-ctl' }, control) : null);
const box = (title, ...rows) => h('section', { class: 'set-box' }, title ? h('h3', { class: 'set-h' }, title) : null, h('div', { class: 'card set-card' }, rows));
const toggle = (key, label, hint) => row(label, hint,
  h('input', { type: 'checkbox', class: 'switch', 'data-key': key, checked: store.settings()[key] !== false, onchange: e => store.setSetting(key, e.target.checked) }), { tag: 'label' });
const segPick = (cls, label, opts, cur, onPick) => {
  const seg = h('div', { class: 'seg ' + cls, role: 'radiogroup', 'aria-label': label }, opts.map(([v, l]) =>
    h('button', { class: 'seg-btn' + (cur === v ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(cur === v), 'data-v': v, onclick: () => {
      seg.querySelectorAll('.seg-btn').forEach(b => { const on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
      onPick(v);
    } }, l)));
  return seg;
};
const rate = (cls, label, val, min, max, onInput, btn) => {
  const fmt = v => (+v).toFixed(2).replace('.', ',') + '×', out = h('output', { class: 'set-val' }, fmt(val));
  return [h('input', { type: 'range', class: cls, 'aria-label': label, min, max, step: 0.05, value: val, oninput: e => { out.textContent = fmt(e.target.value); onInput(+e.target.value); } }), out, btn];
};

// Chọn cách Hana gọi người học (lưu settings.call: 'co' | 'cau' | '').
const CALL_OPTS = [['co', '👩 Nữ'], ['cau', '👨 Nam'], ['', '🙂 Không muốn nói']];
export function callPicker(onPick) {
  const cur = store.settings().call;
  const seg = h('div', { class: 'seg call-seg', role: 'radiogroup', 'aria-label': 'Giới tính' }, CALL_OPTS.map(([v, l]) =>
    h('button', { class: 'seg-btn' + (cur === v ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': cur === v, 'data-call': v, onclick: () => {
      seg.querySelectorAll('.seg-btn').forEach(b => { const on = b.dataset.call === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      onPick(v);
    } }, l)));
  return seg;
}

function exportData() {
  const blob = new Blob([store.exportJSON()], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `nihongo-n5-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Tài khoản & đồng bộ ----------
const TXT = { ok: '☁️ Đã đồng bộ', syncing: '🔄 Đang đồng bộ…', pending: '⏳ Có thay đổi, sẽ tự gửi', offline: '📴 Đang mất mạng, sẽ tự đồng bộ khi có mạng', error: '⚠️ Đồng bộ lỗi, sẽ thử lại', idle: '☁️ Đồng bộ' };
function syncText() {
  const st = h('span', { class: 'sync-st' }, '');
  const off = onSyncStatus((s, at) => {
    if (!st.isConnected && st.dataset.init) return off();
    st.dataset.init = 1;
    st.textContent = `${TXT[s] || ''}${at ? ' · lần cuối ' + new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}`;
  });
  return st;
}
function passwordDialog() {
  const inp = (label, ac) => h('input', { class: 'input', type: 'password', autocomplete: ac, required: true, 'aria-label': label });
  const cur = inp('Mật khẩu hiện tại', 'current-password'), a = inp('Mật khẩu mới', 'new-password'), b = inp('Nhập lại mật khẩu mới', 'new-password');
  formDialog('pw-dlg', 'Đổi mật khẩu', [field('Mật khẩu hiện tại', cur), field('Mật khẩu mới', a, 'Ít nhất 8 ký tự'), field('Nhập lại mật khẩu mới', b)], 'Lưu mật khẩu', async () => {
    if (a.value.length < 8) throw new Error('Mật khẩu mới cần ít nhất 8 ký tự');
    if (a.value !== b.value) throw new Error('Hai lần nhập mật khẩu mới chưa khớp');
    try { await changePassword(cur.value, a.value); }
    catch (ex) { if (/hiện tại/.test(ex.message)) { cur.value = ''; cur.focus(); } throw ex; }
    toast('Đã đổi mật khẩu');
  });
}
function accountGroup() {
  const p = session.profile || {};
  return [
    box(null,
      row('Tên người học', 'Tên Hana và giáo viên thấy.',
        h('input', { type: 'text', value: store.settings().name, maxlength: 20, class: 'input set-name', 'aria-label': 'Tên người học', onchange: e => { const v = e.target.value.trim(); if (v) { store.setSetting('name', v); toast('Đã lưu tên'); } else e.target.value = store.settings().name; } }), { wide: true }),
      row('Tên đăng nhập', null, h('span', { class: 'muted set-user' }, '@' + (p.username || ''))),
      row('Lớp', null, h('span', { class: 'muted' }, `${p.class_code || '—'}${p.class_name ? ' · ' + p.class_name : ''}`)),
      isAdmin() ? row('Quản trị viên', 'Xem tiến độ và quản lý tài khoản học viên.', h('a', { class: 'btn small primary admin-link', href: '#/admin' }, '🏫 Quản trị lớp')) : null),
    box('Đồng bộ',
      row('Đồng bộ tiến độ', syncText(), h('button', { class: 'btn small', type: 'button', onclick: () => syncNow(true) }, 'Đồng bộ ngay')),
      h('p', { class: 'set-note muted small' }, `Tự đồng bộ giữa các máy: tiến độ, tên, cách ${NAME} gọi bạn, mục tiêu mỗi ngày và hiện romaji. Các cài đặt khác chỉ lưu trên máy này.`)),
    box('Bảo mật',
      row('Mật khẩu', null, h('button', { class: 'btn small pw-open', type: 'button', onclick: passwordDialog }, 'Đổi mật khẩu')),
      row('Đăng xuất', 'Tiến độ đã đồng bộ vẫn giữ trên máy chủ.', h('button', { class: 'btn small logout-btn', type: 'button', onclick: async () => { if (await ask({ title: 'Đăng xuất?', text: 'Dữ liệu học trên máy này sẽ được xoá. Tiến độ đã đồng bộ vẫn giữ, đăng nhập lại là có.', ok: 'Đăng xuất' })) logout(); } }, 'Đăng xuất'))),
  ];
}

// ---------- Học tập ----------
function studyGroup({ refresh }) {
  const s = store.settings(), info = bookInfo();
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, class: 'book-file', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const r = importBook(await f.text()); toast(`Đã nhập ${r.dialogs} hội thoại, ${r.lines} câu ✔`, 2500); refresh(); }
    catch (err) { toast('Lỗi: ' + err.message, 3500); }
    e.target.value = '';
  } });
  return [
    box(null,
      row('Giáo trình đang học', 'Nội dung tự biên soạn theo phạm vi bài.', h('span', { class: 'muted' }, `${COURSE.name} (${COURSE.range}) · JLPT ${COURSE.level}`), { wide: true }),
      row('Mục tiêu mỗi ngày', '1 câu đúng ≈ 1 XP, xong 1 bước học = 5 XP.',
        h('select', { class: 'input goal-select', onchange: e => store.setSetting('dailyGoal', +e.target.value) },
          [10, 20, 30, 50, 80].map(v => h('option', { value: v, selected: (s.dailyGoal || 20) === v }, `${v} XP`))), { tag: 'label' }),
      toggle('romaji', 'Hiện romaji', 'Phiên âm La-tinh dưới chữ kana. Tắt đi khi đã thuộc kana.')),
    box('Hội thoại sách',
      row(info ? 'Đã nhập hội thoại' : 'Nhập file hội thoại', info
        ? `Đã nhập: ${info.name ? info.name + ' — ' : ''}${info.dialogs} hội thoại, ${info.lines} câu. Hiện thành mục riêng trong tab 会話 của từng bài và trong trò chơi Luyện hội thoại.`
        : 'File JSON, định dạng n5game-dialogs. Chỉ lưu trong trình duyệt của máy này, không nằm trong file sao lưu tiến độ.',
      [h('button', { class: 'btn small book-import', type: 'button', onclick: () => fileInput.click() }, info ? 'Nhập file khác' : 'Chọn file'), fileInput,
        info ? h('button', { class: 'btn small bad book-clear', type: 'button', onclick: async () => { if (await ask({ title: 'Xoá hội thoại sách?', text: 'Chỉ xoá khỏi máy này. Hội thoại luyện tập và tiến độ không bị ảnh hưởng.', ok: 'Xoá', danger: true })) { clearBook(); toast('Đã xoá hội thoại sách'); refresh(); } } }, 'Xoá') : null], { wide: !!info, cls: 'book-settings' })),
  ];
}

// ---------- Âm thanh & giọng nói ----------
function soundGroup() {
  const s = store.settings();
  const voiceNote = !ttsSupported() ? 'Trình duyệt này không hỗ trợ phát âm.'
    : hasJapaneseVoice() ? '✔ Đã tìm thấy giọng tiếng Nhật trên máy.'
    : 'Chưa thấy giọng tiếng Nhật. Android: Cài đặt → Quản lý chung → Chuyển văn bản thành giọng nói → tải gói tiếng Nhật. Windows 11: Settings → Time & language → Speech → Add voices. iPhone: thường có sẵn.';
  return [
    box(null, toggle('sfx', 'Âm thanh hiệu ứng', 'Tiếng báo đúng, sai, hoàn thành.')),
    box('Giọng đọc tiếng Nhật',
      row('Tốc độ phát âm', 'Dùng cho các nút 🔊.', rate('tts-rate', 'Tốc độ phát âm', s.ttsRate, 0.5, 1.2, v => store.setSetting('ttsRate', v),
        h('button', { class: 'btn small', type: 'button', onclick: () => speak('こんにちは。よろしく おねがいします。') }, '🔊 Thử')), { wide: true }),
      row('Tốc độ nghe chậm', 'Dùng cho các nút 🐢. Câu dài được ngắt hơi sau mỗi cụm từ.', rate('slow-rate', 'Tốc độ nghe chậm', slowRate(), 0.25, 0.8, v => store.setSetting('ttsSlow', v),
        h('button', { class: 'btn small', type: 'button', onclick: () => speak('わたし は にほんご を べんきょう して います。', 'slow') }, '🐢 Thử')), { wide: true }),
      h('p', { class: 'set-note muted small' }, voiceNote)),
    recorderSupported() ? h('section', { class: 'set-box' }, h('h3', { class: 'set-h' }, 'Luyện nói'), speechSetting()) : null,
  ];
}
// Nhận giọng nói: ghi âm để nghe lại + bộ nhận giọng trong máy (Whisper), theo cách của app tfl-basic.
function speechSetting() {
  const s = store.settings(), wc = whisperCase();
  const card = h('div', { class: 'card set-card speech-setting' });
  const paintAll = () => {
    const on = s.recWithSR ?? recWithSRDefault();
    const items = [row('Ghi âm để nghe lại giọng mình',
      srTrackSupported() ? 'Trình duyệt này cho nhận giọng và ghi âm dùng chung micro.'
        : wc ? `Trình duyệt này ${recognitionSupported() ? 'không cho vừa ghi âm vừa nhận giọng' : 'không có nhận giọng nói'}, nên khi BẬT app sẽ ghi âm rồi nhận giọng ngay trong máy (Whisper): nghe lại được, chạy cả khi không có mạng, nhưng mỗi lần chấm mất vài giây và lần đầu phải tải bộ nhận giọng.${recognitionSupported() ? ' TẮT: dùng nhận giọng của Google (nhanh hơn, không nghe lại được).' : ''}`
        : 'Ghi âm giọng bạn trong lúc máy nhận giọng để nghe lại.',
      h('input', { type: 'checkbox', class: 'switch rec-with', checked: on, onchange: e => { store.setSetting('recWithSR', e.target.checked); s.recWithSR = e.target.checked; paintAll(); } }), { tag: 'label' })];
    if (wc && on) {
      const m = currentModel();
      const seg = segPick('wsp-model', 'Bộ nhận giọng', Object.entries(MODELS).map(([k, v]) => [k, `${v.name} ~${whisperMB(k)} MB`]), m, k => { store.setSetting('whisperModel', k); s.whisperModel = k; paintAll(); });
      seg.querySelectorAll('.seg-btn').forEach(b => { b.dataset.m = b.dataset.v; });
      const st = h('span', { class: 'muted small wsp-st' }, '');
      const bar = h('progress', { class: 'wsp-bar', max: 100, value: 0, hidden: true });
      const b = h('button', { class: 'btn small wsp-dl', type: 'button', onclick: () => downloadWhisper(m).catch(() => {}) }, '');
      const paint = d => {
        const mine = d.model === m;
        const status = mine ? d.status : 'idle';
        bar.hidden = status !== 'loading'; bar.value = mine ? d.pct : 0;
        b.hidden = status === 'done'; b.disabled = d.status === 'loading';
        b.textContent = status === 'error' ? '↻ Tải tiếp' : `⬇ Tải trước bộ nhận giọng (~${whisperMB(m)} MB)`;
        st.textContent = status === 'loading' ? `Đang tải ${d.pct}% · ${(d.done / 1048576).toFixed(0)}/${(d.total / 1048576).toFixed(0)} MB — có thể chuyển sang mục khác, app vẫn tải tiếp`
          : status === 'done' ? '✔ Đã tải về máy — dùng được cả khi không có mạng'
          : status === 'error' ? `Tải lỗi: ${d.error}. Bấm để tải tiếp phần còn thiếu.`
          : d.status === 'loading' ? `Đang tải bộ ${MODELS[d.model]?.name}…` : 'Chưa tải. Nếu không tải trước, app sẽ tự tải ở lần chấm giọng đầu tiên.';
      };
      paint(wspDl);
      whisperDownloaded(m).then(() => paint(wspDl));
      const off = onDownload(d => { if (!b.isConnected) return off(); paint(d); });
      items.push(h('div', { class: 'wsp-box' }, h('b', { class: 'small' }, 'Bộ nhận giọng trong máy (Whisper)'), seg,
        h('div', { class: 'muted small' }, MODELS[m].note), h('div', { class: 'set-ctl' }, b, st), bar));
    }
    mount(card, ...items);
  };
  paintAll();
  return card;
}

// ---------- Hana ----------
function hanaGroup() {
  const [m0, d0] = String(store.settings().birthday || '').split('-').map(Number);
  const mSel = h('select', { class: 'input bday-m', 'aria-label': 'Tháng sinh' }, h('option', { value: '' }, 'Tháng'), Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: m0 === i + 1 }, `Tháng ${i + 1}`)));
  const dSel = h('select', { class: 'input bday-d', 'aria-label': 'Ngày sinh' }, h('option', { value: '' }, 'Ngày'), Array.from({ length: 31 }, (_, i) => h('option', { value: i + 1, selected: d0 === i + 1 }, i + 1)));
  const save = () => { const m = +mSel.value, d = +dSel.value; store.setSetting('birthday', m && d ? `${m}-${d}` : ''); if (m && d) toast(`Đã lưu sinh nhật ${d}/${m} 🎂`); };
  mSel.addEventListener('change', save); dSel.addEventListener('change', save);
  return [
    box('Về bạn',
      row(`${NAME} gọi bạn là`, 'Nữ → cô chủ · Nam → cậu chủ · Không muốn nói → chủ nhân.', callPicker(v => { store.setSetting('call', v); toast(`${NAME} sẽ gọi bạn là “${ADDRESS[v]}”`); }), { wide: true, cls: 'full' }),
      row('Sinh nhật', `Để ${NAME} chúc mừng. Chỉ lưu ngày và tháng trên máy này. Bỏ trống nếu không muốn.`, [dSel, mSel], { wide: true })),
    box(`${NAME} làm gì`,
      toggle('mochiGame', 'Hiện trong trò chơi', `${NAME} nhỏ ở góc trên, vui khi bạn đúng, động viên khi sai.`),
      toggle('mochiVoice', 'Nói tiếng Nhật khi chạm', 'Dùng giọng đọc của máy để đọc câu ngắn như がんばって！'),
      toggle('mochiEvents', 'Theo mùa và dịp lễ', `Tết, お正月, hoa anh đào, 七夕, Trung thu, Halloween, Giáng sinh, sinh nhật: ${NAME} đội mũ, trang trí phòng và bán đồ theo mùa.`)),
  ];
}

// ---------- Giao diện & ứng dụng ----------
function appGroup({ applyTheme }) {
  const n = new Set(Object.values(PHOTOS).map(p => p.f)).size;
  const btn = h('button', { class: 'btn small photo-cache', type: 'button', onclick: async () => {
    const reg = await navigator.serviceWorker?.ready.catch(() => null);
    if (!reg?.active) { toast('Máy này chưa hỗ trợ lưu offline'); return; }
    btn.disabled = true; btn.textContent = '⏳ Đang tải ảnh…';
    const onMsg = e => {
      const d = e.data || {};
      if (d.type === 'photos-progress') btn.textContent = `⏳ Đang tải ảnh… ${d.done}/${d.total}`;
      if (d.type !== 'photos-cached') return;
      navigator.serviceWorker.removeEventListener('message', onMsg);
      btn.disabled = false;
      if (d.total && !d.fail) { btn.textContent = '✔ Đã tải xong'; toast(`Đã lưu ${d.total} ảnh để học offline`); }
      else { btn.textContent = '↻ Tải tiếp phần còn thiếu'; toast(d.total ? `Còn ${d.fail}/${d.total} ảnh chưa tải được (mạng yếu?). Bấm lại để tải tiếp.` : 'Không tải được danh sách ảnh. Kiểm tra mạng rồi thử lại.', 3500); }
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    reg.active.postMessage('precache-photos');
  } }, 'Tải ảnh');
  return [
    box(null, row('Giao diện', 'Đổi nhanh bằng nút ☀️/🌙 ở góc trên.', segPick('theme-seg', 'Giao diện', [['auto', 'Theo máy'], ['light', 'Sáng'], ['dark', 'Tối']], store.settings().theme, v => { store.setSetting('theme', v); applyTheme(); }), { wide: true, cls: 'full' })),
    box('Học không cần mạng',
      row('Tải ảnh minh hoạ', `${n} ảnh, khoảng ${Math.max(1, Math.round(n * 0.02))} MB. Không tải trước thì ảnh được tải khi xem lần đầu.`, btn),
      row('Nguồn ảnh & giấy phép', 'Ảnh chụp thật từ Pixabay và Open Images/Flickr.', h('a', { class: 'btn small', href: '#/credits' }, 'Xem'))),
    box('Cài như ứng dụng',
      h('dl', { class: 'set-how' },
        h('dt', {}, 'iPhone (Safari)'), h('dd', {}, 'Nút Chia sẻ → ', h('b', {}, 'Thêm vào MH chính')),
        h('dt', {}, 'Android (Chrome)'), h('dd', {}, 'Menu ⋮ → ', h('b', {}, 'Thêm vào màn hình chính'), ' hoặc ', h('b', {}, 'Cài đặt ứng dụng')),
        h('dt', {}, 'Máy tính (Chrome, Edge)'), h('dd', {}, 'Biểu tượng cài đặt ở cuối thanh địa chỉ')),
      h('p', { class: 'set-note muted small' }, 'Sau khi cài có thể học cả khi không có mạng.')),
  ];
}

// ---------- Dữ liệu ----------
function dataGroup({ refresh }) {
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, class: 'data-file', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { store.importJSON(await f.text()); toast('Đã nhập dữ liệu ✔'); refresh(); }
    catch (err) { toast('Lỗi: ' + err.message, 3000); }
    e.target.value = '';
  } });
  const wipe = () => {
    const inp = h('input', { class: 'input', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', required: true, 'aria-label': 'Gõ XOA để xác nhận' });
    formDialog('wipe-dlg', 'Xoá toàn bộ tiến độ?', [
      h('p', {}, `Sẽ xoá ${store.xpTotal()} XP, tiến độ các bài, huy hiệu, lịch sử, thẻ ghi nhớ và đồ của ${NAME}, trên máy này và trên máy chủ. Các máy khác cũng mất theo khi đồng bộ.`),
      h('p', {}, h('b', {}, 'Không hoàn tác được.'), ' Tên và cài đặt vẫn giữ. Nên xuất file sao lưu trước.'),
      h('button', { class: 'btn small', type: 'button', onclick: exportData }, 'Xuất file sao lưu'),
      field('Gõ XOA để xác nhận', inp),
    ], 'Xoá tiến độ', async () => {
      if (inp.value.trim().toUpperCase().replace('Á', 'A') !== 'XOA') throw new Error('Gõ đúng chữ XOA để xác nhận');
      store.resetAll();
      await syncNow(true);
      toast(navigator.onLine ? 'Đã xoá tiến độ' : 'Đã xoá trên máy này. Máy chủ sẽ xoá khi có mạng.', 3000);
      refresh();
    }, { danger: true });
  };
  return [
    box('Sao lưu',
      row('Xuất file', 'Tiến độ đã tự lưu trên máy chủ. File này để giữ thêm một bản riêng.', h('button', { class: 'btn small', type: 'button', onclick: exportData }, 'Xuất file')),
      row('Nhập file', 'Khôi phục từ file đã xuất trước đó.', [h('button', { class: 'btn small', type: 'button', onclick: () => fileInput.click() }, 'Chọn file'), fileInput])),
    h('section', { class: 'set-box danger' }, h('h3', { class: 'set-h' }, 'Vùng nguy hiểm'), h('div', { class: 'card set-card' },
      row('Xoá toàn bộ tiến độ', 'Xoá trên cả máy chủ. Không hoàn tác được.', h('button', { class: 'btn small danger wipe-open', type: 'button', onclick: wipe }, 'Xoá…')))),
  ];
}

// ---------- Khung trang ----------
const RENDER = { account: accountGroup, study: studyGroup, sound: soundGroup, hana: hanaGroup, app: appGroup, data: dataGroup };
let lastCtx = null;
WIDE.addEventListener?.('change', () => { if (location.hash.startsWith('#/settings') && !document.querySelector('dialog[open]')) lastCtx?.refresh(); });

export function viewSettings(app, group, ctx) {
  lastCtx = ctx;
  const picked = !!RENDER[group], cur = picked ? group : 'account', p = session.profile || {};
  const [, , name] = GROUPS.find(g => g[0] === cur);
  ctx.setTitle(picked && !WIDE.matches ? name : 'Cài đặt', picked && !WIDE.matches);
  const display = store.settings().name || p.display_name || p.username || '';
  const link = (k, cls, ...kids) => h('a', { class: cls + (k === cur ? ' on' : ''), href: '#/settings/' + k, 'data-g': k, 'aria-current': k === cur && WIDE.matches ? 'page' : null }, ...kids, h('span', { class: 'set-go', 'aria-hidden': 'true' }, '›'));
  mount(app, h('div', { class: 'settings' + (picked ? ' picked' : '') },
    h('nav', { class: 'set-nav', 'aria-label': 'Nhóm cài đặt' },
      link('account', 'card set-me',
        h('span', { class: 'set-ava', 'aria-hidden': 'true' }, (display.trim()[0] || '?').toUpperCase()),
        h('span', { class: 'set-nav-t' }, h('b', { class: 'acc-name' }, display), h('small', { class: 'muted' }, `@${p.username || ''}${p.class_code ? ' · ' + p.class_code : ''}`))),
      h('div', { class: 'card set-list' }, GROUPS.map(([k, icon, label, sub]) => link(k, 'set-item', h('span', { class: 'set-ico', 'aria-hidden': 'true' }, icon), h('span', { class: 'set-nav-t' }, h('b', {}, label), h('small', { class: 'muted' }, sub)))))),
    h('div', { class: `set-panel ${cur}-card`, 'data-group': cur }, h('h2', { class: 'set-title' }, name), RENDER[cur](ctx))));
}
