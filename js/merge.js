// Gộp tiến độ giữa máy này và server (hàm thuần, không đụng DOM/localStorage → test được bằng node).
// Nguyên tắc: không bao giờ làm mất tiến độ — cộng dồn/lấy max/hợp, chỉ "chọn bản mới hơn" ở chỗ không gộp được.

// Cài đặt được đồng bộ giữa các máy (gồm tên và cách Hana gọi — giới tính). Còn lại (giao diện, giọng đọc,
// Whisper, sinh nhật…) chỉ ở máy này.
export const SYNC_SETTINGS = ['name', 'call', 'lessons', 'lessonsBy', 'course', 'dailyGoal', 'romaji'];
export const SESSIONS_MAX = 300;

const obj = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x : {};
const num = x => (typeof x === 'number' && isFinite(x)) ? x : 0;
const maxMap = (a, b) => { const o = { ...obj(a) }; for (const [k, v] of Object.entries(obj(b))) o[k] = Math.max(num(o[k]), num(v)); return o; };
const union = (a, b) => ({ ...obj(b), ...obj(a) });

// Bản gửi lên server: bỏ dữ liệu riêng tư/riêng máy.
export function toServer(state) {
  const s = obj(state);
  const settings = {};
  for (const k of SYNC_SETTINGS) if (k in obj(s.settings)) settings[k] = s.settings[k];
  const out = { ...s, settings };
  delete out.bookDialogs;
  return out;
}

function mergeSrs(a, b) {
  const o = { ...obj(a) };
  for (const [id, r] of Object.entries(obj(b))) {
    const l = o[id];
    if (!l || num(r?.due) > num(l.due) || (num(r?.due) === num(l.due) && num(r?.box) > num(l.box))) o[id] = r;
  }
  return o;
}
function mergeStats(a, b) {
  const o = { ...obj(a) };
  for (const [id, r] of Object.entries(obj(b))) {
    const l = obj(o[id]);
    o[id] = { c: Math.max(num(l.c), num(r?.c)), w: Math.max(num(l.w), num(r?.w)) };
  }
  return o;
}
function mergeSessions(a, b) {
  const seen = new Map();
  for (const x of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
    if (!x || typeof x.t !== 'number') continue;
    const key = `${x.t}|${x.game}`;
    if (!seen.has(key)) seen.set(key, x);
  }
  return [...seen.values()].sort((x, y) => y.t - x.t).slice(0, SESSIONS_MAX);
}
function mergeProgress(a, b) {
  const o = { ...obj(a) };
  for (const [no, r] of Object.entries(obj(b))) {
    const l = obj(o[no]);
    const steps = { ...obj(l.steps) };
    for (const [k, t] of Object.entries(obj(r?.steps))) steps[k] = steps[k] && t ? Math.min(num(steps[k]), num(t)) || steps[k] : (steps[k] || t);
    o[no] = { ...l, ...obj(r), steps, stars: Math.max(num(l.stars), num(r?.stars)) };
  }
  return o;
}
function mergeStreak(a, b) {
  const l = obj(a), r = obj(b);
  const day = x => { const m = /^(\d+)-(\d+)-(\d+)$/.exec(x || ''); return m ? +m[1] * 10000 + +m[2] * 100 + +m[3] : 0; };
  const lt = day(l.last), rt = day(r.last);
  if (rt > lt) return { ...r };
  if (lt > rt) return { ...l };
  return { ...l, count: Math.max(num(l.count), num(r.count)) };
}
function mergePet(a, b) {
  const l = obj(a), r = obj(b);
  const base = num(r.t) > num(l.t) ? { ...l, ...r } : { ...r, ...l };
  return {
    ...base,
    owned: union(l.owned, r.owned),
    cmds: union(l.cmds, r.cmds),
    questDays: union(l.questDays, r.questDays),
    fed: union(l.fed, r.fed),
    spent: Math.max(num(l.spent), num(r.spent)),
    fedTotal: Math.max(num(l.fedTotal), num(r.fedTotal)),
    bonus: Math.max(num(l.bonus), num(r.bonus)),
  };
}
function mergeSettings(local, remote, lt, rt) {
  const l = obj(local), r = obj(remote);
  const out = { ...l };
  // Cài đặt đồng bộ: lấy bên đổi gần nhất (settingsT). Máy mới (chưa đổi gì) nhận của server.
  if (num(rt) >= num(lt)) for (const k of SYNC_SETTINGS) if (k in r) out[k] = r[k];
  return out;
}

// XP: mỗi ngày lấy max của 2 máy; tổng = max(tổng mỗi bên, tổng các ngày đã gộp) để học offline trên
// 2 máy khác ngày vẫn được cộng đủ.
function mergeXp(a, b) {
  const days = maxMap(a?.days, b?.days);
  const sum = Object.values(days).reduce((x, y) => x + num(y), 0);
  return { total: Math.max(num(a?.total), num(b?.total), sum), days };
}

export function merge(local, remote) {
  const l = obj(local), r = obj(remote);
  if (!Object.keys(r).length) return structuredClone(l);
  const lt = num(l.meta?.settingsT), rt = num(r.meta?.settingsT);
  // Người học đã bấm "Xoá toàn bộ tiến độ": bên có lần xoá cũ hơn bị bỏ, không gộp lại (nếu gộp, tiến độ vừa xoá sẽ quay về).
  const lr = num(l.meta?.resetT), rr = num(r.meta?.resetT);
  if (lr !== rr) {
    const keep = lr > rr ? l : r;
    return { ...structuredClone(keep), version: 1, settings: mergeSettings(l.settings, r.settings, lt, rt), meta: { ...obj(keep.meta), settingsT: Math.max(lt, rt) } };
  }
  return {
    ...r, ...l,
    version: 1,
    settings: mergeSettings(l.settings, r.settings, lt, rt),
    srs: mergeSrs(l.srs, r.srs),
    stats: mergeStats(l.stats, r.stats),
    sessions: mergeSessions(l.sessions, r.sessions),
    best: maxMap(l.best, r.best),
    streak: mergeStreak(l.streak, r.streak),
    progress: mergeProgress(l.progress, r.progress),
    xp: mergeXp(l.xp, r.xp),
    goalDays: union(l.goalDays, r.goalDays),
    badges: union(l.badges, r.badges),
    pet: mergePet(l.pet, r.pet),
    meta: { ...obj(r.meta), ...obj(l.meta), settingsT: Math.max(lt, rt) },
  };
}

// Số liệu tóm tắt để trang quản trị tải nhanh (cột riêng trong bảng progress).
export function summary(state) {
  const s = obj(state);
  const lessonsDone = Object.values(obj(s.progress)).filter(p => ['vocab', 'grammar', 'sent', 'quiz', 'dialog'].every(k => obj(p?.steps)[k])).length;
  const lastT = Math.max(0, ...(Array.isArray(s.sessions) ? s.sessions.map(x => num(x?.t)) : [0]), num(s.meta?.activeT));
  return { xp_total: Math.round(num(s.xp?.total)), lessons_done: lessonsDone, streak: num(s.streak?.count), last_active: lastT ? new Date(lastT).toISOString() : null };
}

// So sánh nội dung (bỏ meta) để biết có cần ghi lại không.
// Postgres jsonb tự sắp lại thứ tự key, nên phải so theo key đã sắp xếp (không dùng JSON.stringify thẳng).
const canon = x => Array.isArray(x) ? '[' + x.map(canon).join(',') + ']'
  : (x && typeof x === 'object') ? '{' + Object.keys(x).sort().filter(k => x[k] !== undefined).map(k => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}'
  : JSON.stringify(x ?? null);
export function sameData(a, b) {
  const strip = x => { const o = { ...obj(x) }; delete o.meta; return canon(o); };
  return strip(a) === strip(b);
}
