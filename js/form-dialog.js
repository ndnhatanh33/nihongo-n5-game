import { h, mount } from './ui.js';

// Hộp thoại có form. onSubmit trả về phần tử để hiện kết quả trong hộp thoại, hoặc không trả gì để đóng.
export function formDialog(cls, title, fields, submitLabel, onSubmit, { danger = false } = {}) {
  const err = h('p', { class: 'adm-dlg-err', role: 'alert', hidden: true });
  const btn = h('button', { class: danger ? 'btn danger' : 'btn primary', type: 'submit' }, submitLabel);
  const body = h('div', { class: 'adm-dlg-body' });
  const form = h('form', { class: 'adm-form', novalidate: true, onsubmit: async e => {
    e.preventDefault(); err.hidden = true;
    // Tự báo ô còn trống thay cho bong bóng mặc định của trình duyệt.
    const blank = [...form.querySelectorAll('[required]')].find(x => !x.value.trim());
    if (blank) { err.textContent = `Hãy nhập: ${blank.getAttribute('aria-label') || 'ô còn trống'}`; err.hidden = false; blank.focus(); return; }
    btn.disabled = true;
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
export const field = (label, input, hint) => h('label', { class: 'adm-field' }, h('span', {}, label), input, hint ? h('small', { class: 'muted' }, hint) : null);

// Hộp hỏi xác nhận, thay cho confirm() của trình duyệt. Trả về Promise<boolean>; bấm Huỷ, ✕, Esc hoặc chuyển trang = false.
export function ask({ title, text = '', ok = 'Đồng ý', cancel = 'Huỷ', danger = false }) {
  return new Promise(resolve => {
    let yes = false;
    const close = () => dlg.close();
    const no = h('button', { class: 'btn ask-no', type: 'button', onclick: close }, cancel);
    const go = h('button', { class: `btn ask-ok ${danger ? 'danger' : 'primary'}`, type: 'button', onclick: () => { yes = true; close(); } }, ok);
    const dlg = h('dialog', { class: 'modal adm-dlg ask-dlg', role: 'alertdialog', 'aria-label': title },
      h('div', { class: 'adm-panel-head' }, h('h3', {}, title), h('button', { class: 'icon-btn adm-dlg-x', type: 'button', 'aria-label': 'Đóng', onclick: close }, '✕')),
      h('div', { class: 'adm-dlg-body' }, [text].flat().filter(Boolean).map(t => h('p', {}, t)), h('div', { class: 'adm-actions end' }, no, go)));
    window.addEventListener('hashchange', close, { once: true });
    dlg.addEventListener('close', () => { window.removeEventListener('hashchange', close); dlg.remove(); resolve(yes); });
    document.body.append(dlg); dlg.showModal();
    (danger ? no : go).focus(); // việc nguy hiểm: Enter không vô tình xác nhận
  });
}
