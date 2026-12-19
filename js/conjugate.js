// Chia động từ từ thể ます (dạng trong sách Minna) sang các thể khác.
// type: 'v1' (nhóm I), 'v2' (nhóm II), 'v3' (nhóm III)

export const FORMS = {
  te:   { label: 'Thể て',        lesson: 14 },
  nai:  { label: 'Thể ない',      lesson: 17 },
  dict: { label: 'Thể từ điển',   lesson: 18 },
  ta:   { label: 'Thể た',        lesson: 19 },
};

export const GROUP_LABEL = { v1: 'Nhóm I', v2: 'Nhóm II', v3: 'Nhóm III' };

const TO_A = { い:'わ', き:'か', ぎ:'が', し:'さ', ち:'た', に:'な', び:'ば', み:'ま', り:'ら' };
const TO_U = { い:'う', き:'く', ぎ:'ぐ', し:'す', ち:'つ', に:'ぬ', び:'ぶ', み:'む', り:'る' };
const TE1  = { い:'って', ち:'って', り:'って', み:'んで', び:'んで', に:'んで', き:'いて', ぎ:'いで', し:'して' };

function stemOf(masu) {
  if (!masu.endsWith('ます')) throw new Error('Không phải thể ます: ' + masu);
  return masu.slice(0, -2);
}

export function conjugate(masu, type, form) {
  const stem = stemOf(masu);
  if (type === 'v2') {
    return { te: stem + 'て', ta: stem + 'た', nai: stem + 'ない', dict: stem + 'る' }[form];
  }
  if (type === 'v3') {
    if (stem.endsWith('し')) {
      const p = stem.slice(0, -1);
      return { te: p + 'して', ta: p + 'した', nai: p + 'しない', dict: p + 'する' }[form];
    }
    if (stem.endsWith('き')) {
      const p = stem.slice(0, -1);
      return { te: p + 'きて', ta: p + 'きた', nai: p + 'こない', dict: p + 'くる' }[form];
    }
    throw new Error('Nhóm III không rõ: ' + masu);
  }
  if (type === 'v1') {
    const head = stem.slice(0, -1);
    const last = stem.slice(-1);
    // Âm cuối không thuộc cột い (vd. かんがえ) thì không chia theo nhóm I được
    if (!(last in TO_U)) throw new Error('Không chia nhóm I được: ' + masu);
    if (form === 'dict') return head + TO_U[last];
    if (form === 'nai') return masu === 'あります' ? 'ない' : head + TO_A[last] + 'ない';
    let te = stem.endsWith('いき') ? head + 'って' : head + TE1[last]; // 行きます → 行って
    if (form === 'te') return te;
    if (form === 'ta') return te.replace(/て$/, 'た').replace(/で$/, 'だ');
  }
  throw new Error(`Không chia được: ${masu} ${type} ${form}`);
}

export function ruleHint(masu, type, form) {
  const stem = stemOf(masu);
  const last = stem.slice(-1);
  if (type === 'v3') return 'Nhóm III bất quy tắc: します→する/して/しない/した; きます→くる/きて/こない/きた.';
  if (type === 'v2') return 'Nhóm II: bỏ ます rồi thêm る / て / ない / た.';
  if (form === 'dict') return `Nhóm I: đổi âm cuối cột い→う (${last}→${TO_U[last]}).`;
  if (form === 'nai') return masu === 'あります' ? 'Ngoại lệ: あります → ない.' : `Nhóm I: đổi âm cuối cột い→あ (${last}→${TO_A[last]}) rồi thêm ない (い→わ).`;
  if (stem.endsWith('いき')) return 'Ngoại lệ: いきます → いって / いった.';
  const t = TE1[last];
  const ta = form === 'ta' ? ` (thể た: ${t.replace(/て$/, 'た').replace(/で$/, 'だ')})` : '';
  return `Nhóm I: âm cuối ${last} → ${t}${ta}. Nhớ: い・ち・り→って, み・び・に→んで, き→いて, ぎ→いで, し→して.`;
}

// Tạo đáp án sai hợp lý: chia nhầm nhóm, nhầm thể.
export function distractors(masu, type, form) {
  const correct = conjugate(masu, type, form);
  const set = new Set();
  const tryAdd = fn => { try { const v = fn(); if (v && !/undefined|null/.test(v) && v !== correct) set.add(v); } catch { /* bỏ qua */ } };
  for (const g of ['v1', 'v2']) if (g !== type) tryAdd(() => conjugate(masu, g, form));
  for (const f of Object.keys(FORMS)) if (f !== form) tryAdd(() => conjugate(masu, type, f));
  const stem = stemOf(masu);
  if (type === 'v1' && (form === 'te' || form === 'ta')) {
    const head = stem.slice(0, -1);
    const e = form === 'te' ? ['って', 'んで', 'いて', 'して'] : ['った', 'んだ', 'いた', 'した'];
    e.forEach(x => tryAdd(() => head + x));
  }
  if (form === 'nai') tryAdd(() => stem + 'ない');
  return [...set];
}
