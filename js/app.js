import * as store from './storage.js';
import { switchCourse, startCourse } from './course.js';
import { viewAdmin } from './admin.js';
import { session, isAdmin, logout } from './session.js';
import { syncNow, onStatus as onSyncStatus } from './sync.js';
import { changePassword } from './auth.js';
import { LESSONS, COURSE, COURSES, KANA, TYPE_LABEL, itemById, speakTextOf, VOCAB_BY_ID } from './data.js';
import { PHOTOS } from '../data/photos.js';
import { h, lessonLabel, speakBtn, jpWord, toast, starsFor, itemLabel, mount, vocabPool, options } from './ui.js';
import { speak, ttsSupported, hasJapaneseVoice, slowRate } from './tts.js';
import { sfx } from './sfx.js';
import { sentenceToRomaji } from './romaji.js';

import kanaFall from './games/kana-fall.js';
import memory from './games/memory.js';
import flashcard from './games/flashcard.js';
import listen from './games/listen.js';
import particle from './games/particle.js';
import sentence from './games/sentence.js';
import conjugateGame from './games/conjugate.js';
import kaiwaGame from './games/kaiwa.js';
import roleplay from './games/roleplay.js';
import catchGame from './games/catch.js';
import { viewLesson, lessonStatus, firstOpenStep, starText } from './lesson.js';
import { reward, BADGES, popup } from './rewards.js';
import { bookDialogs, bookInfo, importBook, clearBook } from './dialogs.js';
import { NAME, chu, Chu, xung, ADDRESS, mochiEl, setPose, bubble, talk, moodPose, homeMessages, resultLine, setupMini, showMini, itemSVG, interact, dragBone, doCommand, confused, activeEvents } from './mochi.js';
import { roomEl, roomSVG } from './room.js';
import { MILESTONES, checkAlbum } from './album.js';
import { EVENT_BY_ID } from './events.js';
import { COMMANDS, matchCommand } from './commands.js';
import { startRecognition, recognitionSupported, recorderSupported, startRecording, watchSilence, micHelp, isAndroid, srTrackSupported, recWithSRDefault } from './speech.js';
import { whisperSupported, whisperReady, transcribe, whisperMB, MODELS, currentModel, dl as wspDl, onDownload, downloadWhisper, whisperDownloaded } from './whisper.js';
import { whisperCase, useWhisper } from './games/roleplay.js';
import { CATS, SHOP, ITEM, wallet, happyNow, feed, buy, equip, levelOf, titleOf, BONE_PRICE, FEED_PER_DAY, fedToday,
  quizToday, quizAnswer, quizDone, questState, claimQuest, questDayCount, QUEST_XP, learnCommand, commandCount, birthdayGift } from './pet.js';
import { photo } from './photo.js';

export const GAMES = [kanaFall, memory, flashcard, listen, particle, sentence, conjugateGame, kaiwaGame, roleplay, catchGame];
const GAME_BY_ID = Object.fromEntries(GAMES.map(g => [g.id, g]));

const app = document.getElementById('app');
const title = document.getElementById('page-title');
const backBtn = document.getElementById('back-btn');

const themeBtn = document.getElementById('theme-btn');
const isDark = () => document.documentElement.dataset.theme === 'dark' ||
  (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
function applyTheme() {
  const t = store.settings().theme;
  document.documentElement.dataset.theme = t === 'auto' ? '' : t;
  if (themeBtn) {
    const dark = isDark();
    themeBtn.textContent = dark ? '☀️' : '🌙';
    themeBtn.setAttribute('aria-label', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark() ? '#8f2f55' : '#e85d8a');
}
themeBtn?.addEventListener('click', () => {
  store.setSetting('theme', isDark() ? 'light' : 'dark');
  applyTheme();
  if (location.hash.startsWith('#/settings')) route();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

function setTitle(text, showBack) {
  title.textContent = text;
  backBtn.hidden = !showBack;
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', location.hash.startsWith(a.getAttribute('href')) || (a.getAttribute('href') === '#/home' && (location.hash === '' || location.hash === '#/'))));
}

// Chọn cách Hana gọi người học (lưu settings.call: 'co' | 'cau' | '').
const CALL_OPTS = [['co', '👩 Nữ'], ['cau', '👨 Nam'], ['', '🙂 Không muốn nói']];
function callPicker(onPick) {
  const cur = store.settings().call;
  const seg = h('div', { class: 'seg call-seg', role: 'radiogroup', 'aria-label': 'Giới tính' }, CALL_OPTS.map(([v, l]) =>
    h('button', { class: 'seg-btn' + (cur === v ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': cur === v, 'data-call': v, onclick: () => {
      seg.querySelectorAll('.seg-btn').forEach(b => { const on = b.dataset.call === v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      onPick(v);
    } }, l)));
  return seg;
}

// ---------- Lần đầu mở app: nhập tên ----------
function viewWelcome() {
  setTitle('Chào mừng', false);
  document.body.classList.add('no-tabbar');
  const st0 = store.settings();
  const input = h('input', { type: 'text', class: 'input big', maxlength: 20, placeholder: 'Ví dụ: Lan', autocomplete: 'given-name', 'aria-label': 'Tên của bạn', value: String(st0.name || '').trim() || session.profile?.display_name || '' });
  const err = h('p', { class: 'pill bad', hidden: true }, 'Hãy nhập tên của bạn nhé');
  let call = st0.call === undefined ? null : st0.call;
  const err2 = h('p', { class: 'pill bad', hidden: true }, 'Chọn một ô để Hana biết gọi bạn là gì nhé');
  const hint = h('p', { class: 'muted small' }, 'Hana sẽ gọi bạn là “cô chủ”, “cậu chủ” hoặc “chủ nhân”.');
  const picker = callPicker(v => { call = v; err2.hidden = true; hint.textContent = `Hana sẽ gọi bạn là “${ADDRESS[v]}” 🐾`; });
  const submit = e => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) { err.hidden = false; input.focus(); return; }
    if (call === null) { err2.hidden = false; return; }
    store.setSetting('name', name);
    store.setSetting('call', call);
    document.body.classList.remove('no-tabbar');
    location.hash = '#/home'; route();
  };
  mount(app, h('form', { class: 'card welcome', onsubmit: submit },
    mochiEl('wave', { size: 120, cls: 'welcome-mochi' }),
    h('h2', {}, 'はじめまして！'),
    h('p', {}, `Gâu gâu! Em là ${NAME} 🐶, chú corgi sẽ ngoan ngoãn học tiếng Nhật cùng ${chu()} mỗi ngày. ${Chu()} tên là gì ạ? (Đổi lại được trong Cài đặt.)`),
    input, err,
    h('b', {}, 'Bạn là…'), picker, hint, err2,
    h('button', { class: 'btn primary big', type: 'submit' }, 'Bắt đầu học ▶'),
    h('p', { class: 'muted small' }, 'Tên và cách gọi đổi lại được trong Cài đặt.')));
  setTimeout(() => input.focus(), 50);
}

// ---------- Trang chủ ----------
function viewHome() {
  setTitle('Học JLPT cùng Hana', false);
  const s = store.settings();
  const streak = store.currentStreak();
  const sessions = store.sessions();
  const today = new Date().toDateString();
  const todayCount = sessions.filter(x => new Date(x.t).toDateString() === today).length;
  const due = Object.values(store.srsAll()).filter(x => x.due <= Date.now()).length;
  const goal = s.dailyGoal || 20, xp = store.xpToday();
  // Học tiếp: bài đang học dở → bài đang chọn chưa xong → bài đầu tiên chưa xong.
  const open = LESSONS.filter(l => !lessonStatus(l.no).complete);
  const nextLesson = open.find(l => lessonStatus(l.no).done > 0) || open.find(l => s.lessons.includes(l.no)) || open[0] || LESSONS[LESSONS.length - 1];
  const ns = lessonStatus(nextLesson.no);

  mount(app, 
    h('section', { class: 'hero' },
      h('div', {},
        h('h2', {}, `こんにちは, ${s.name}! 👋`),
        h('p', { class: 'muted' }, todayCount ? `Hôm nay đã chơi ${todayCount} lượt. Giỏi lắm!` : 'Hôm nay mình học gì nhỉ?')),
      h('div', { class: 'streak', title: 'Chuỗi ngày học liên tiếp' }, '🔥', h('b', {}, streak), h('small', {}, 'ngày'))),
    courseCard(),
    mochiHome({ name: s.name, streak, todayCount, due, xp, goal }),
    questCard(),
    quizCard(),
    h('section', { class: 'card goal' },
      h('div', { class: 'goal-top' }, h('b', {}, '🎯 Mục tiêu hôm nay'), h('span', { class: 'goal-num' }, `${Math.min(xp, goal)}/${goal} XP`)),
      h('div', { class: 'mini-bar big' }, h('div', { style: `width:${Math.min(100, xp / goal * 100)}%` })),
      h('div', { class: 'muted small' }, xp >= goal ? 'Đã đạt mục tiêu 🎉 Học thêm để lên huy hiệu nhé!' : 'Trả lời đúng và hoàn thành các bước học để nhận XP.')),
    h('a', { class: 'card continue', href: `#/lesson/${nextLesson.no}/${firstOpenStep(nextLesson.no)}` },
      h('span', { class: 'badge' }, nextLesson.no),
      h('div', { class: 'grow' }, h('div', { class: 'muted small' }, ns.done ? 'Học tiếp' : 'Bắt đầu học'), h('b', {}, nextLesson.topic),
        h('div', { class: 'mini-bar' }, h('div', { style: `width:${ns.done / ns.total * 100}%` }))),
      h('span', { class: 'go' }, '▶')),
    due ? h('a', { class: 'banner', href: '#/game/flashcard/due' }, `📚 Có ${due} thẻ đến hạn ôn tập — ôn ngay!`) : null,
    h('a', { class: 'btn primary big home-games', href: '#/learn/games' }, '🎮 Chơi trò chơi ôn bài'),
  );
  albumCheck();
}

// ---------- Chọn giáo trình ----------
function courseCard() {
  const c = COURSE;
  return h('button', { type: 'button', class: 'card course-card', onclick: openCoursePicker, 'aria-label': 'Đổi giáo trình' },
    h('span', { class: 'course-lv' }, c.level),
    h('div', { class: 'grow' }, h('div', { class: 'muted small' }, '📚 Giáo trình'), h('b', {}, c.name), h('div', { class: 'muted small' }, c.range)),
    h('span', { class: 'go' }, '▾'));
}
function openCoursePicker() {
  const dlg = h('dialog', { class: 'modal course-modal' },
    h('h3', {}, 'Chọn giáo trình'),
    h('p', { class: 'muted small' }, 'Nội dung bài học và trò chơi trong mục Học sẽ đổi theo giáo trình bạn chọn. Tiến độ, XP và Hana vẫn giữ nguyên.'),
    h('div', { class: 'col course-list' }, COURSES.map(c => h('button', {
      type: 'button', class: 'card course-opt' + (c.id === COURSE.id ? ' on' : ''), 'data-c': c.id, disabled: !c.ready,
      onclick: async () => {
        if (c.id === COURSE.id) { dlg.close(); dlg.remove(); return; }
        try { await switchCourse(c.id); } catch (e) { return toast('Chưa tải được giáo trình. Thử lại khi có mạng nhé.'); }
        dlg.close(); dlg.remove(); route();
        toast(`Đã chuyển sang ${c.name} · ${c.level}`);
      } },
      h('span', { class: 'course-lv' }, c.level),
      h('div', { class: 'grow' }, h('b', {}, c.name), h('div', { class: 'muted small' }, c.ready ? c.range : 'Sắp có'),
        c.id === COURSE.id ? h('span', { class: 'pill ok small' }, '✓ Đang học') : null)))),
    h('div', { class: 'row' }, h('button', { class: 'btn ghost', onclick: () => { dlg.close(); dlg.remove(); } }, 'Đóng')));
  document.body.append(dlg);
  dlg.showModal();
  dlg.addEventListener('cancel', () => dlg.remove());
}

// ---------- Hana ở Trang chủ ----------
function petBar(p) {
  const hap = happyNow(p);
  return h('div', { class: 'pet-stats' },
    h('span', { class: 'pet-lv' }, `Lv.${levelOf(p)} · ${titleOf(p)}`),
    h('span', { class: 'pet-happy', title: 'Độ vui của Hana' }, '❤️', h('span', { class: 'mini-bar heart' }, h('span', { style: `width:${hap}%` })), h('small', {}, `${hap}%`)),
    h('span', { class: 'pet-wallet', title: 'XP dùng được ở cửa hàng' }, `💰 ${wallet(store.xpTotal(), p)} XP`));
}
// Cho ăn: dùng chung cho Trang chủ và trang Hana.
function doFeed(el, bub, after) {
  const p = store.pet();
  const r = feed(p, store.xpTotal());
  if (r.ok) {
    store.savePet(); sfx.win();
    setPose(el, 'eat'); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop');
    bub.textContent = pick1([`Ngon quá! Cảm ơn ${chu()} ạ 🦴`, `おいしい！ ワン！ Ngon tuyệt, ${chu()} ơi!`, `${NAME} có sức rồi, mình học tiếp nha ${chu()}! 🐾`]);
    setTimeout(() => { if (el.isConnected) setPose(el, moodPose()); after?.(); }, 1800);
  } else if (r.reason === 'money') {
    setPose(el, 'sad'); bub.textContent = `Hết XP mua xương rồi ${chu()} ơi (cần ${BONE_PRICE} XP). Mình chơi một lượt kiếm XP nha, ${NAME} chờ được mà 🥺`;
  } else { setPose(el, 'happy'); bub.textContent = `${NAME} ăn đủ ${FEED_PER_DAY} cục hôm nay rồi, no căng bụng ạ! Mai ${chu()} cho ${NAME} ăn tiếp nha 😋`; }
}
const pick1 = a => a[Math.floor(Math.random() * a.length)];

// ---------- Album & sinh nhật ----------
function albumCtx() {
  const p = store.pet();
  const bought = Object.keys(p.owned || {}).filter(id => ITEM[id] && !ITEM[id].quest && !ITEM[id].gift).length;
  return {
    streak: store.currentStreak(),
    best3: store.sessions().some(x => x.total && x.score / x.total >= 0.9) || LESSONS.some(l => store.lessonProgress(l.no).stars >= 3),
    level: levelOf(p), bought, cmds: commandCount(p), cmdTotal: COMMANDS.length,
    questDays: questDayCount(p), bday: activeEvents().some(e => e.id === 'bday'),
    lessonsDone: LESSONS.filter(l => store.isLessonDone(l.no)).length, quizPerfect: (p.bonus || 0) > 0,
  };
}
function albumCheck() {
  try {
    const p = store.pet();
    if (activeEvents().some(e => e.id === 'bday') && birthdayGift(p, new Date().getFullYear())) {
      store.savePet();
      popup(mochiEl('wave', { size: 44, equip: { ...p.equip, head: 'hd-party' } }), 'Chúc mừng sinh nhật! 🎂', `${NAME} tặng ${chu()} ${store.settings().name} Nón sinh nhật — vào Tủ đồ đội thử nha ạ`);
    }
    const fresh = checkAlbum(p, albumCtx());
    if (!fresh.length) return;
    store.savePet();
    const byId = Object.fromEntries(MILESTONES.map(m => [m.id, m]));
    fresh.slice(0, 3).forEach(id => popup(mochiEl(byId[id].pose, { size: 44, noEvent: true }), '📸 Ảnh mới trong album', byId[id].title));
  } catch (e) { console.warn(e); }
}
const roomEquip = eq => ({ bg: eq.bg, floor: eq.floor, left: eq.left, right: eq.right, top: eq.top });
const eventDeco = () => activeEvents()[0]?.deco || [];

function viewAlbum() {
  setTitle('📸 Album của Hana', true);
  const p = store.pet(), al = p.album || {};
  const got = MILESTONES.filter(m => al[m.id]).length;
  mount(app,
    h('section', { class: 'card' }, h('b', {}, `Đã có ${got}/${MILESTONES.length} tấm ảnh`),
      h('p', { class: 'muted small' }, `Mỗi khi đạt một mốc, ${NAME} chụp lại một tấm kèm bộ đồ đang mặc lúc đó. Chạm vào ảnh để nghe câu tiếng Nhật.`)),
    h('div', { class: 'album-grid' }, MILESTONES.map(m => {
      const a = al[m.id];
      if (!a) return h('div', { class: 'sticker locked', 'data-m': m.id }, h('div', { class: 'sticker-q' }, '?'), h('b', {}, m.title));
      return h('button', { class: 'sticker', type: 'button', 'data-m': m.id, onclick: () => speak(m.jp) },
        mochiEl(m.pose, { size: 92, equip: a.equip || {}, noEvent: true }),
        h('b', {}, m.title), h('div', { class: 'small', lang: 'ja' }, m.jp), h('div', { class: 'small muted' }, xung(m.vi)),
        h('div', { class: 'small muted' }, new Date(a.t).toLocaleDateString('vi-VN')));
    })));
}

function mochiHome(ctx) {
  const p = store.pet();
  const msgs = homeMessages(ctx);
  let mi = 0;
  const el = mochiEl(moodPose(), { size: 112, cls: 'tappable' });
  const bub = bubble(msgs[0], 'home-bub');
  const stats = h('div', {}, petBar(p));
  const refresh = () => stats.replaceChildren(petBar(store.pet()));
  let idle = 0;
  const wake = () => { clearTimeout(idle); idle = setTimeout(() => { if (el.isConnected) { setPose(el, 'sleep'); bub.textContent = `zZz… ${NAME} ngủ quên mất rồi. ${Chu()} chạm để gọi ${NAME} dậy nha!`; } }, 30000); };
  interact(el, bub, { onChange: refresh, after: wake });
  bub.addEventListener('click', () => { mi = (mi + 1) % msgs.length; bub.textContent = msgs[mi]; wake(); });
  const onAny = () => { if (el._pose === 'sleep') { setPose(el, moodPose()); bub.textContent = msgs[mi]; } wake(); };
  document.addEventListener('pointerdown', onAny);
  activeCleanup = () => { clearTimeout(idle); document.removeEventListener('pointerdown', onAny); };
  wake();
  const bone = h('button', { class: 'btn small-btn feed-btn', type: 'button', title: `${BONE_PRICE} XP một cục xương — kéo vào miệng ${NAME} hoặc chạm` }, '🦴 Cho ăn');
  dragBone(bone, el, () => doFeed(el, bub, refresh));
  return h('section', { class: 'card mochi-home' },
    h('div', { class: 'mh-stage' }, roomEl(el, roomEquip(p.equip), eventDeco(), 'room-mini')),
    h('div', { class: 'mh-side' }, bub, stats,
      h('div', { class: 'row mh-actions' }, bone,
        h('a', { class: 'btn small-btn', href: '#/hana' }, '🛍️ Tủ đồ'))));
}

// ---------- Hana đố từ mỗi ngày ----------
function quizCard() {
  const p = store.pet();
  const pool = vocabPool(store.settings().lessons, 8);
  const now = Date.now();
  const due = new Set(Object.entries(store.srsAll()).filter(([, x]) => x.due <= now).map(([id]) => id));
  const q = quizToday(p, pool.map(v => v.id), due);
  store.savePet();
  const card = h('section', { class: 'card quiz-card' });
  const head = (extra) => h('div', { class: 'qc-head' }, h('b', {}, `❓ ${NAME} đố bạn`), h('span', { class: 'muted small' }, extra));
  const done = () => {
    const n = q.ans.filter(Boolean).length;
    mount(card, head(`${n}/${q.ids.length} đúng`),
      h('p', { class: 'muted small' }, n === q.ids.length ? `✓ Hôm nay xong rồi! Cảm ơn ${chu()} cho ${NAME} 🦴 nha.` : `✓ Hôm nay xong rồi. Mai ${NAME} đố ${chu()} tiếp nha!`));
  };
  const ask = () => {
    const i = q.ans.length;
    if (i >= q.ids.length) return done();
    const v = VOCAB_BY_ID[q.ids[i]];
    if (!v) { quizAnswer(p, true); store.savePet(); return ask(); }
    const opts = options(v, pool, 4, x => x.vi);
    const reveal = h('div', { class: 'qc-reveal' });
    let answered = false;
    const grid = h('div', { class: 'opt-grid qc-opts' }, opts.map(o => h('button', { class: 'opt', type: 'button', onclick: e => {
      if (answered) return; answered = true;
      const ok = o.id === v.id || o.vi === v.vi;
      e.currentTarget.classList.add(ok ? 'ok' : 'bad');
      [...grid.children].forEach((b, k) => { if (opts[k].id === v.id) b.classList.add('ok'); });
      ok ? sfx.ok() : sfx.bad();
      store.srsAnswer(v.id, ok);
      const r = quizAnswer(p, ok); store.savePet();
      mount(reveal, photo(v.id, 'ph-thumb'), jpWord(v), h('div', { class: 'small' }, v.vi));
      if (r.done && r.perfect) { sfx.win(); toast(`${Chu()} đúng hết 3 câu! ${NAME} được thưởng 🦴 rồi, ワン！`); }
      setTimeout(() => { if (card.isConnected) ask(); }, ok ? 1300 : 2300);
    } }, o.vi)));
    mount(card, head(`Câu ${i + 1}/${q.ids.length} · đúng hết được 🦴`),
      h('div', { class: 'row center' },
        h('button', { class: 'btn listen-btn small', type: 'button', 'aria-label': 'Nghe từ', onclick: () => speak(v.kana) }, '🔊'),
        h('button', { class: 'btn ghost small-btn', type: 'button', onclick: () => speak(v.kana, 'slow') }, '🐢')),
      reveal, grid);
    setTimeout(() => speak(v.kana), 200);
  };
  if (quizDone(p)) done();
  else if (q.ans.length) ask();
  else mount(card, head(`${q.ids.length} từ mỗi ngày`),
    h('p', { class: 'muted small' }, `Nghe ${NAME} đọc rồi chọn nghĩa. Đúng hết ${q.ids.length} câu được thưởng 1 cục xương miễn phí 🦴`),
    h('button', { class: 'btn primary quiz-start', type: 'button', onclick: ask }, 'Đố đi ▶'));
  return card;
}

// ---------- Nhiệm vụ ngày ----------
function questCtx() {
  const today = new Date().toDateString();
  const isToday = t => t && new Date(t).toDateString() === today;
  const sessions = store.sessions().filter(x => isToday(x.t));
  const prog = store.load().progress;
  const steps = Object.values(prog).reduce((n, l) => n + Object.values(l.steps || {}).filter(isToday).length, 0);
  return { sessions, xp: store.xpToday(), steps, quiz: quizDone(store.pet()) };
}
function questCard() {
  const card = h('section', { class: 'card quest-card' });
  const render = () => {
    const p = store.pet();
    const qs = questState(p, questCtx());
    const days = questDayCount(p);
    const nextRare = SHOP.filter(it => it.quest && !p.owned[it.id]).sort((a, b) => a.quest - b.quest)[0];
    mount(card,
      h('div', { class: 'qc-head' }, h('b', {}, `📋 Nhiệm vụ của ${NAME}`), h('span', { class: 'muted small' }, `${qs.filter(q => q.claimed).length}/${qs.length}`)),
      h('ul', { class: 'quest-list' }, qs.map(q => h('li', { class: 'quest' + (q.claimed ? ' claimed' : q.done ? ' done' : ''), 'data-q': q.id },
        h('div', { class: 'grow' }, h('div', {}, q.text),
          h('div', { class: 'mini-bar' }, h('div', { style: `width:${q.n / q.goal * 100}%` }))),
        q.claimed ? h('span', { class: 'quest-ok' }, '✓')
          : q.done ? h('button', { class: 'btn primary small-btn claim-btn', type: 'button', onclick: () => {
              const r = claimQuest(store.pet(), questCtx(), q.id);
              if (!r.ok) return;
              store.savePet(); reward(r.xp); sfx.win();
              if (r.allDone) toast(`Xong hết nhiệm vụ hôm nay! (${questDayCount(store.pet())} ngày)`);
              r.unlocked.forEach(id => popup(mochiEl('happy', { size: 44, equip: { ...store.pet().equip, [ITEM[id].cat]: id } }), 'Mở khoá đồ hiếm!', `${ITEM[id].name} — vào Tủ đồ để mặc nhé`));
              render();
            } }, `Nhận +${QUEST_XP} XP`)
            : h('span', { class: 'small muted' }, `${q.n}/${q.goal}`)))),
      nextRare ? h('p', { class: 'muted small' }, `🎁 Xong đủ nhiệm vụ ${nextRare.quest} ngày → ${nextRare.name} (đã ${days}/${nextRare.quest} ngày)`) : h('p', { class: 'muted small' }, `🏆 Đã mở hết đồ hiếm! Đã xong nhiệm vụ ${days} ngày.`));
  };
  render();
  return card;
}

// ---------- Trang Hana: tủ đồ & cửa hàng ----------
function viewMochi() {
  setTitle(`${NAME} 🐶`, false);
  const p = store.pet();
  let tryOn = null;   // { cat, id } đang thử
  const el = mochiEl(moodPose(), { size: 190, cls: 'tappable stage-mochi' });
  const bub = bubble(`Chào ${store.settings().name}! Chạm vào đồ bên dưới để thử, thích thì mua nhé 🛍️`, 'stage-bub');
  const stats = h('div', {});
  interact(el, bub, { onChange: () => stats.replaceChildren(petBar(p)) });
  const shop = h('div', {});
  const evs = activeEvents(), open = evs.map(e => e.id);
  let tab = 'wear';
  const curEquip = () => tryOn ? { ...p.equip, [tryOn.cat]: tryOn.id } : p.equip;
  const room = roomEl(el, roomEquip(p.equip), eventDeco(), 'room-stage');
  const redraw = () => { el._equip = curEquip(); setPose(el, el._pose === 'wave' || el._pose === 'eat' ? moodPose() : el._pose); room.setRoom(roomEquip(curEquip()), eventDeco()); stats.replaceChildren(petBar(p)); renderShop(); };
  const visible = it => !it.season || open.includes(it.season) || p.owned[it.id];
  const thumb = it => CATS.find(c => c.id === it.cat)?.room ? h('span', { class: 'shop-svg room-thumb', html: roomSVG(it.id) }) : it.cat === 'hp'
    ? h('span', { class: 'swatch', style: `background:${it.hue === 'black' ? '#2b2b33' : it.hue === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : `hsl(${it.hue} 75% 55%)`}` })
    : h('span', { class: 'shop-svg', html: itemSVG(it.id) });
  function renderShop() {
    const money = wallet(store.xpTotal(), p);
    const tabs = h('div', { class: 'seg shop-tabs' }, [['wear', '👕 Đồ mặc'], ['room', '🏠 Phòng']].map(([v, l]) =>
      h('button', { class: 'seg-btn' + (tab === v ? ' on' : ''), type: 'button', 'data-tab': v, onclick: () => { tab = v; renderShop(); } }, l)));
    shop.replaceChildren(tabs, ...CATS.filter(c => !!c.room === (tab === 'room')).map(c => h('section', { class: 'shop-cat' },
      h('h3', { class: 'section-title' }, c.name),
      h('div', { class: 'shop-grid' }, SHOP.filter(it => it.cat === c.id && visible(it)).map(it => {
        const own = !!p.owned[it.id], on = p.equip[c.id] === it.id, trying = tryOn?.id === it.id;
        const btn = own
          ? h('button', { class: 'btn small-btn' + (on ? ' primary' : ''), onclick: e => { e.stopPropagation(); equip(p, it.id); store.savePet(); tryOn = null; bub.textContent = on ? `${NAME} cởi ${it.name} ra rồi ạ.` : `${NAME} mặc ${it.name} có đẹp không ${chu()}? ✨`; redraw(); } }, CATS.find(x => x.id === it.cat)?.room ? (on ? '✓ Đang dùng' : 'Dùng') : (on ? '✓ Đang mặc' : 'Mặc'))
          : it.quest ? h('button', { class: 'btn small-btn', disabled: true, title: 'Đồ hiếm: chỉ nhận qua nhiệm vụ' }, `🔒 ${Math.min(questDayCount(p), it.quest)}/${it.quest} ngày`)
          : it.gift ? h('button', { class: 'btn small-btn', disabled: true }, '🎁 Quà sinh nhật')
          : h('button', { class: 'btn small-btn buy-btn', disabled: money < it.price, onclick: e => {
              e.stopPropagation();
              const r = buy(p, store.xpTotal(), it.id, open);
              if (r.ok) { store.savePet(); sfx.win(); tryOn = null; setPose(el, 'happy'); bub.textContent = `Cảm ơn ${chu()}! ${NAME} thích ${it.name} lắm lắm 💖`; redraw(); }
            } }, money < it.price ? `Thiếu ${it.price - money} XP` : `Mua ${it.price} XP`);
        return h('div', { class: 'shop-item' + (on ? ' on' : '') + (trying ? ' trying' : ''), 'data-id': it.id, role: 'button', tabindex: 0,
          onclick: () => { tryOn = trying ? null : { cat: c.id, id: it.id }; bub.textContent = tryOn ? `Thử ${it.name}…${own ? '' : it.quest ? ` (xong nhiệm vụ ${it.quest} ngày để nhận)` : ` (${it.price} XP)`}` : 'Bỏ thử đồ.'; redraw(); } },
          it.season ? h('span', { class: 'season-tag' }, `${EVENT_BY_ID[it.season]?.deco[0] || '🎉'} theo mùa`) : null,
          thumb(it), h('div', { class: 'shop-name' }, it.name), btn);
      })))));
  }
  redraw();
  mount(app,
    evs.length ? h('section', { class: 'card event-card' }, h('b', {}, evs.map(e => `${e.deco[0]} ${e.name}`).join(' · ')),
      h('div', { class: 'small' }, h('span', { lang: 'ja' }, evs[0].jp), evs[0].vi ? ` — ${evs[0].vi}` : ''),
      SHOP.some(it => it.season && open.includes(it.season) && !it.gift) ? h('div', { class: 'small muted' }, 'Có đồ theo mùa trong cửa hàng, chỉ bán trong dịp này!') : null) : null,
    h('section', { class: 'card mochi-stage' }, room, bub, stats,
      h('div', { class: 'row center' },
        (() => { const b = h('button', { class: 'btn primary feed-btn', type: 'button' }, `🦴 Cho ăn (${BONE_PRICE} XP)`); dragBone(b, el, () => doFeed(el, bub, redraw)); return b; })(),
        h('button', { class: 'btn', onclick: () => talk(el, bub) }, '💬 Nói chuyện'),
        h('a', { class: 'btn album-btn', href: '#/hana/album' }, '📸 Album')),
      h('p', { class: 'muted small' }, `Ví = XP bạn kiếm được − XP đã tiêu ở đây. Tiêu XP không làm giảm XP tổng, huy hiệu hay mục tiêu ngày. Vuốt qua lại trên đầu ${NAME} để xoa đầu, kéo cục xương vào miệng để cho ăn. ${NAME} vui lên khi bạn học và khi được cho ăn (tối đa ${FEED_PER_DAY} cục/ngày, hôm nay đã ăn ${fedToday(p)}); bỏ học lâu thì ${NAME} buồn.`)),
    commandSection(el, bub, () => stats.replaceChildren(petBar(p))),
    shop);
  albumCheck();
}

// ---------- Dạy Hana nghe lệnh tiếng Nhật ----------
function commandSection(el, bub, onChange) {
  const sec = h('section', { class: 'card cmd-card' });
  const wsp = !recognitionSupported() && useWhisper(); // trình duyệt không nhận giọng: dùng Whisper trong máy (nếu đã bật)
  const canMic = recognitionSupported() || wsp;
  let rec = null;
  const say = (...kids) => { bub.replaceChildren(...kids); el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); };
  const perform = (cmd, byVoice, heard) => {
    doCommand(el, cmd);
    const r = learnCommand(store.pet(), cmd.id); store.savePet(); onChange?.();
    if (r.fresh) sfx.win(); else sfx.ok();
    say(h('b', { lang: 'ja' }, `${cmd.jp}！`), ' — ', `${NAME} ${cmd.vi.toLowerCase()} `,
      byVoice ? `(nghe được: 「${heard}」) ` : '',
      r.fresh ? `🎉 ${NAME} học được lệnh mới rồi, ${chu()} khen ${NAME} đi!` : `ワン！ ${NAME} ngoan chưa ạ?`);
    render();
  };
  const done = btn => { rec = null; btn.classList.remove('listening'); btn.textContent = '🎤 Nói lệnh'; };
  const heardThen = heard => {
    const m = matchCommand(heard);
    if (m.cmd) perform(m.cmd, true, m.heard);
    else { confused(el); sfx.bad(); say(`Ẳng? ${NAME} chưa hiểu「${heard[0] || '…'}」… ${Chu()} chạm thẻ lệnh nghe mẫu rồi nói lại cho ${NAME} nha!`); }
  };
  // Whisper: ghi âm đến khi im lặng → nhận dạng trong máy.
  const listenWsp = async btn => {
    if (rec) { rec.stop(); return; }
    let r;
    try { r = await startRecording(); } catch { confused(el); say(`Chưa có quyền micro. ${micHelp()}`); return; }
    let finished = false, unwatch = () => {};
    const finish = async () => {
      if (finished) return; finished = true; unwatch();
      btn.textContent = '⏳ Đang nghe lại…';
      await r.stop();
      if (!el.isConnected) return;
      say(whisperReady() ? `${NAME} đang nghĩ… 🤔` : `${NAME} đang tải bộ nhận giọng (~${whisperMB()} MB, chỉ lần đầu)…`);
      try {
        const text = await transcribe(r.blob, pct => { if (pct < 100) say(`${NAME} đang tải bộ nhận giọng… ${pct}%`); });
        if (!el.isConnected) return;
        if (text) heardThen([text]); else { confused(el); say(`${NAME} chưa nghe thấy gì hết… ${Chu()} bấm 🎤 rồi nói to, rõ lệnh nha.`); }
      } catch (e) { confused(el); say(`Bộ nhận giọng trong máy lỗi (${e?.message || e}). ${Chu()} chạm thẻ lệnh nha.`); }
      finally { done(btn); }
    };
    rec = { stop: finish };
    unwatch = watchSilence(r.stream, () => finish(), { quiet: 900, idle: 6000 });
    setTimeout(() => finish(), 7000);
    btn.classList.add('listening'); btn.textContent = '⏹ Đang nghe… nói lệnh đi';
    say(`${NAME} vểnh tai nghe ${chu()} nè… 👂`);
  };
  const listen = btn => {
    if (wsp) return listenWsp(btn);
    if (rec) { rec.stop(); return; }
    btn.classList.add('listening'); btn.textContent = '⏹ Đang nghe… nói lệnh đi';
    say(`${NAME} vểnh tai nghe ${chu()} nè… 👂`);
    rec = startRecognition({ timeout: 6000 });
    rec.result.then(heardThen, e => {
      confused(el);
      say(e.code === 'not-allowed' || e.code === 'service-not-allowed' ? `Chưa có quyền micro. ${micHelp()}`
        : e.code === 'network' ? 'Nhận giọng nói cần có mạng. Kiểm tra kết nối rồi thử lại nhé.'
          : `${NAME} chưa nghe thấy gì hết… ${Chu()} bấm 🎤 rồi nói to, rõ lệnh nha.`);
    }).finally(() => done(btn));
  };
  function render() {
    const learned = store.pet().cmds || {};
    mount(sec,
      h('div', { class: 'qc-head' }, h('b', {}, `🗣️ Dạy ${NAME} nghe lệnh`), h('span', { class: 'muted small' }, `${commandCount(store.pet())}/${COMMANDS.length} lệnh`)),
      h('p', { class: 'muted small' }, wsp
        ? `Bấm 🎤 rồi nói một lệnh tiếng Nhật, ${NAME} sẽ làm theo. Máy này dùng bộ nhận giọng trong máy (Whisper): lần đầu tải ~${whisperMB()} MB, mỗi lần nghe mất vài giây.`
        : canMic
        ? `Bấm 🎤 rồi nói một lệnh tiếng Nhật, ${NAME} sẽ làm theo. Chạm vào thẻ để nghe mẫu và xem ${NAME} làm. Nhận giọng nói cần có mạng.`
        : whisperCase()
        ? `Trình duyệt này không có nhận giọng nói. Bật "Nhận giọng trong máy (Whisper)" ở Cài đặt để nói lệnh; giờ thì chạm vào thẻ để ${NAME} làm theo.`
        : `Máy này chưa nhận được giọng nói, nên chạm vào thẻ để ${NAME} làm theo. Nhớ đọc to lệnh theo mẫu nhé!`),
      canMic ? h('button', { class: 'btn primary mic-btn', type: 'button', onclick: e => listen(e.currentTarget) }, '🎤 Nói lệnh') : null,
      h('div', { class: 'cmd-grid' }, COMMANDS.map(c => h('button', { class: 'cmd' + (learned[c.id] ? ' learned' : ''), type: 'button', 'data-cmd': c.id,
        onclick: () => { speak(c.jp); perform(c, false); } },
        h('b', { lang: 'ja' }, c.jp), h('small', {}, c.romaji), h('span', {}, c.vi), learned[c.id] ? h('i', { class: 'cmd-ok' }, '✓') : null))));
  }
  render();
  return sec;
}

function openLessonPicker() {
  const sel = new Set(store.settings().lessons);
  const chips = LESSONS.map(l => {
    const b = h('button', { class: 'chip' + (sel.has(l.no) ? ' on' : ''), type: 'button', title: l.topic,
      onclick: () => { sel.has(l.no) ? sel.delete(l.no) : sel.add(l.no); b.classList.toggle('on'); } }, l.no);
    return b;
  });
  const dlg = h('dialog', { class: 'modal' },
    h('h3', {}, 'Chọn bài để ôn'),
    h('p', { class: 'muted small' }, 'Chạm để chọn một hoặc nhiều bài. Trò chơi sẽ lấy từ vựng và câu từ các bài đã chọn. Mở một bài ở tab Học cũng tự chuyển trò chơi sang bài đó.'),
    h('div', { class: 'chips' }, chips),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', onclick: () => { LESSONS.forEach(l => sel.add(l.no)); chips.forEach(c => c.classList.add('on')); } }, 'Chọn hết'),
      h('button', { class: 'btn ghost', onclick: () => { sel.clear(); chips.forEach(c => c.classList.remove('on')); } }, 'Bỏ hết'),
      h('button', { class: 'btn primary', onclick: () => {
        if (!sel.size) return toast('Hãy chọn ít nhất 1 bài');
        store.setSetting('lessons', [...sel].sort((a, b) => a - b));
        dlg.close(); dlg.remove(); route();
      } }, 'Xong')));
  document.body.append(dlg);
  dlg.showModal();
  dlg.addEventListener('cancel', () => dlg.remove());
}

// ---------- Học: danh sách bài ----------
function lessonPickCard() {
  const s = store.settings();
  const one = s.lessons.length === 1 ? LESSONS.find(l => l.no === s.lessons[0]) : null;
  return h('section', { class: 'card lesson-pick' },
    h('div', {}, h('div', { class: 'muted small' }, 'Trò chơi đang ôn'), h('b', {}, lessonLabel(s.lessons)),
      one ? h('div', { class: 'muted small' }, one.topic) : null),
    h('button', { class: 'btn primary', onclick: openLessonPicker }, '📚 Đổi bài'));
}
function gameGrid() {
  return h('div', { class: 'game-grid' }, GAMES.map(g =>
    h('a', { class: 'game-card', href: `#/game/${g.id}`, style: `--c:${g.color}` },
      h('div', { class: 'game-icon' }, g.icon),
      h('div', { class: 'game-name' }, g.name),
      h('div', { class: 'game-desc' }, g.desc),
      store.best()[g.id] != null ? h('div', { class: 'game-best' }, `🏆 ${store.best()[g.id]}`) : null)));
}

function viewLearn(tab) {
  setTitle('Học', false);
  const games = tab === 'games';
  const tabs = h('div', { class: 'tabs learn-tabs', role: 'tablist' },
    h('a', { class: 'tab' + (games ? '' : ' on'), role: 'tab', 'aria-selected': !games, href: '#/learn', 'data-t': 'learn' }, '📖 Học'),
    h('a', { class: 'tab' + (games ? ' on' : ''), role: 'tab', 'aria-selected': games, href: '#/learn/games', 'data-t': 'games' }, '🎮 Trò chơi'));
  if (games) {
    return mount(app, tabs,
      h('p', { class: 'muted small' }, `${COURSE.name} · ${COURSE.level}. Trò chơi lấy từ vựng và câu từ các bài đang ôn.`),
      lessonPickCard(), gameGrid());
  }
  mount(app, tabs,
    h('a', { class: 'card list-item', href: '#/kana' }, h('span', { class: 'badge' }, 'あ'), h('div', {}, h('b', {}, 'Bảng chữ cái'), h('div', { class: 'muted small' }, 'Hiragana · Katakana — chạm để nghe'))),
    h('h3', { class: 'section-title' }, `${COURSE.name} — ${COURSE.range}`),
    LESSONS.map(l => {
      const st = lessonStatus(l.no);
      return h('a', { class: 'card list-item' + (st.complete ? ' complete' : ''), href: `#/lesson/${l.no}` },
        h('span', { class: 'badge' }, st.complete ? '✓' : l.no),
        h('div', { class: 'grow' }, h('b', {}, `${l.no}. ${l.topic}`),
          h('div', { class: 'muted small' }, `${l.vocab.length} từ · ${l.grammar.length} mẫu · hội thoại`),
          h('div', { class: 'lesson-meta' }, h('div', { class: 'mini-bar' }, h('div', { style: `width:${st.done / st.total * 100}%` })),
            h('span', { class: 'small' }, `${st.done}/5`), h('span', { class: 'stars-inline small' }, starText(st.stars)))));
    }),
  );
}

function viewKana() {
  setTitle('Bảng chữ cái', true);
  let script = 'h';
  const grid = h('div');
  const render = () => {
    const sets = [['basic', 'Âm cơ bản'], ['daku', 'Âm đục (゛゜)'], ['yoon', 'Âm ghép (ゃゅょ)']];
    mount(grid, ...sets.map(([set, label]) => h('section', {},
      h('h3', { class: 'section-title' }, label),
      h('div', { class: 'kana-grid ' + set }, KANA.filter(k => k.script === script && k.set === set).map(k =>
        h('button', { class: 'kana-cell', onclick: () => speak(k.kana) }, h('span', { lang: 'ja' }, k.kana), h('small', {}, k.romaji)))))));
  };
  const seg = h('div', { class: 'tabs' }, [['h', 'Hiragana'], ['k', 'Katakana']].map(([k, label]) =>
    h('button', { class: 'tab' + (k === script ? ' on' : ''), 'data-k': k, onclick: () => { script = k; seg.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.k === k)); render(); } }, label)));
  render();
  mount(app, seg, grid);
}

// ---------- Tiến độ ----------
function viewStats() {
  setTitle('Tiến độ', false);
  const sessions = store.sessions();
  const stats = store.stats();
  const srs = store.srsAll();
  const boxes = [1, 2, 3, 4, 5].map(b => Object.values(srs).filter(x => x.box === b).length);
  const learned = boxes[3] + boxes[4];
  const worst = Object.entries(stats).filter(([, s]) => s.w > 0)
    .sort((a, b) => (b[1].w - b[1].c * 0.5) - (a[1].w - a[1].c * 0.5)).slice(0, 10);
  const totalQ = sessions.reduce((a, s) => a + s.total, 0);
  const totalOk = sessions.reduce((a, s) => a + s.score, 0);

  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { store.importJSON(await f.text()); toast('Đã nhập dữ liệu ✔'); route(); }
    catch (err) { toast('Lỗi: ' + err.message, 3000); }
  } });

  mount(app, 
    h('div', { class: 'stat-grid' },
      stat('🔥', store.currentStreak(), 'ngày liên tiếp'),
      stat('🎮', sessions.length, 'lượt chơi'),
      stat('✅', totalQ ? Math.round(totalOk / totalQ * 100) + '%' : '–', 'tỉ lệ đúng'),
      stat('🧠', learned, 'từ đã thuộc (hộp 4–5)'),
      stat('⭐', store.xpTotal(), 'XP tổng'),
      stat('📘', LESSONS.filter(l => lessonStatus(l.no).complete).length + '/' + LESSONS.length, 'bài hoàn thành')),
    h('section', { class: 'card' },
      h('h3', {}, `Huy hiệu (${BADGES.filter(b => store.badges()[b.id]).length}/${BADGES.length})`),
      h('div', { class: 'badge-grid' }, BADGES.map(b => {
        const got = store.badges()[b.id];
        return h('div', { class: 'badge-item' + (got ? ' got' : ''), title: b.desc },
          h('div', { class: 'badge-icon' }, got ? b.icon : '🔒'), h('b', { class: 'small' }, b.name), h('div', { class: 'muted tiny' }, b.desc));
      }))),
    h('section', { class: 'card' },
      h('h3', {}, 'Flashcard SRS — số thẻ theo hộp'),
      h('div', { class: 'boxes' }, boxes.map((n, i) => h('div', { class: 'box' },
        h('div', { class: 'box-bar', style: `height:${Math.max(4, (n / Math.max(1, ...boxes)) * 80)}px` }),
        h('b', {}, n), h('small', {}, `Hộp ${i + 1}`)))),
      h('p', { class: 'muted small' }, 'Hộp 1: mới / hay quên · Hộp 5: nhớ chắc. Trả lời đúng thì thẻ lên hộp, sai thì về hộp 1.')),
    h('section', { class: 'card' },
      h('h3', {}, 'Từ hay sai'),
      worst.length ? h('ul', { class: 'plain' }, worst.map(([id, s]) => h('li', {}, h('span', { lang: 'ja' }, itemLabel(id)), h('span', { class: 'pill bad' }, `sai ${s.w}`), h('span', { class: 'pill ok' }, `đúng ${s.c}`))))
        : h('p', { class: 'muted' }, 'Chưa có dữ liệu. Chơi vài lượt nhé!')),
    h('section', { class: 'card' },
      h('h3', {}, 'Lịch sử gần đây'),
      sessions.length ? h('ul', { class: 'plain history' }, sessions.slice(0, 20).map(s => {
        const g = s.game === 'drill' ? { icon: '🎯', name: `Luyện từ vựng Bài ${s.lessons?.[0] ?? ''}` } : s.game === 'lesson' ? { icon: '📘', name: `Kiểm tra Bài ${s.lessons?.[0] ?? ''}` } : GAME_BY_ID[s.game];
        return h('li', {}, h('span', {}, `${g?.icon ?? ''} ${g?.name ?? s.game}`),
          h('span', { class: 'muted small' }, new Date(s.t).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })),
          h('b', {}, `${s.score}/${s.total}`), h('span', {}, '⭐'.repeat(starsFor(s.score, s.total))));
      })) : h('p', { class: 'muted' }, 'Chưa có lượt chơi nào.')),
    h('section', { class: 'card' },
      h('h3', {}, 'Sao lưu dữ liệu'),
      h('p', { class: 'muted small' }, 'Tiến độ lưu trong trình duyệt của máy này. Xoá dữ liệu duyệt web sẽ mất tiến độ — hãy xuất file để sao lưu hoặc chuyển sang máy khác.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: exportData }, '⬇️ Xuất file'),
        h('button', { class: 'btn', onclick: () => fileInput.click() }, '⬆️ Nhập file'), fileInput)),
  );
}
const stat = (icon, val, label) => h('div', { class: 'card stat' }, h('div', { class: 'stat-icon' }, icon), h('b', {}, val), h('small', {}, label));

function exportData() {
  const blob = new Blob([store.exportJSON()], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `nihongo-n5-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- Cài đặt ----------
// Cài đặt nhận giọng nói: ghi âm để nghe lại + bộ nhận giọng trong máy (Whisper), theo cách của app tfl-basic.
function speechSetting() {
  if (!recorderSupported()) return null;
  const s = store.settings(), wc = whisperCase();
  const card = h('div', { class: 'card setting col speech-setting' });
  const paintAll = () => {
    const on = s.recWithSR ?? recWithSRDefault();
    const items = [
      h('label', { class: 'row', style: 'justify-content:space-between;gap:8px' },
        h('div', {}, h('b', {}, '🎙️ Ghi âm để nghe lại giọng mình'), h('div', { class: 'muted small' },
          srTrackSupported() ? 'Trình duyệt này cho nhận giọng và ghi âm dùng chung micro.'
            : wc ? `Trình duyệt này ${recognitionSupported() ? 'không cho vừa ghi âm vừa nhận giọng' : 'không có nhận giọng nói'}, nên khi BẬT app sẽ ghi âm rồi nhận giọng ngay trong máy (Whisper): nghe lại được, chạy cả khi không có mạng, nhưng mỗi lần chấm mất vài giây và lần đầu phải tải bộ nhận giọng.${recognitionSupported() ? ' TẮT: dùng nhận giọng của Google (nhanh hơn, không nghe lại được).' : ''}`
            : 'Ghi âm giọng bạn trong lúc máy nhận giọng để nghe lại.')),
        h('input', { type: 'checkbox', class: 'switch rec-with', checked: on, onchange: e => { store.setSetting('recWithSR', e.target.checked); s.recWithSR = e.target.checked; paintAll(); } })),
    ];
    if (wc && on) {
      const m = currentModel();
      const seg = h('div', { class: 'seg wsp-model' }, Object.entries(MODELS).map(([k, v]) =>
        h('button', { type: 'button', class: 'seg-btn' + (k === m ? ' on' : ''), 'data-m': k, onclick: () => { store.setSetting('whisperModel', k); s.whisperModel = k; paintAll(); } }, `${v.name} ~${whisperMB(k)} MB`)));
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
      items.push(h('div', { class: 'col wsp-box' },
        h('div', { class: 'muted small' }, 'Bộ nhận giọng trong máy (Whisper):'), seg,
        h('div', { class: 'muted small' }, MODELS[m].note),
        h('div', { class: 'row wrap' }, b, st), bar));
    }
    mount(card, ...items);
  };
  paintAll();
  return card;
}

// ---------- Tài khoản & đồng bộ ----------
function accountCard() {
  const p = session.profile || {};
  const st = h('span', { class: 'muted small sync-st' }, '');
  const TXT = { ok: '☁️ Đã đồng bộ', syncing: '🔄 Đang đồng bộ…', pending: '⏳ Có thay đổi, sẽ tự gửi', offline: '📴 Đang mất mạng — sẽ tự đồng bộ khi có mạng', error: '⚠️ Đồng bộ lỗi, sẽ thử lại', idle: '☁️ Đồng bộ' };
  const off = onSyncStatus((s, at) => {
    if (!st.isConnected && st.dataset.init) return off();
    st.dataset.init = 1;
    st.textContent = `${TXT[s] || ''}${at ? ' · lần cuối ' + new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : ''}`;
  });
  const pwBox = h('form', { class: 'col', hidden: true, onsubmit: async e => {
    e.preventDefault();
    const [cur, a, b] = pwBox.querySelectorAll('input');
    if (!cur.value) { cur.focus(); return toast('Nhập mật khẩu hiện tại'); }
    if (a.value.length < 8) return toast('Mật khẩu mới cần ít nhất 8 ký tự');
    if (a.value !== b.value) return toast('Hai lần nhập mật khẩu mới chưa khớp');
    const btn = pwBox.querySelector('button[type=submit]'); btn.disabled = true;
    try { await changePassword(cur.value, a.value); toast('Đã đổi mật khẩu'); pwBox.hidden = true; cur.value = a.value = b.value = ''; }
    catch (ex) { toast(ex.message, 3000); if (/hiện tại/.test(ex.message)) { cur.value = ''; cur.focus(); } }
    finally { btn.disabled = false; }
  } },
    h('input', { class: 'input', type: 'password', autocomplete: 'current-password', placeholder: 'Mật khẩu hiện tại', 'aria-label': 'Mật khẩu hiện tại' }),
    h('input', { class: 'input', type: 'password', autocomplete: 'new-password', placeholder: 'Mật khẩu mới (≥ 8 ký tự)', 'aria-label': 'Mật khẩu mới' }),
    h('input', { class: 'input', type: 'password', autocomplete: 'new-password', placeholder: 'Nhập lại mật khẩu mới', 'aria-label': 'Nhập lại mật khẩu mới' }),
    h('button', { class: 'btn primary', type: 'submit' }, 'Lưu mật khẩu'));
  return h('section', { class: 'card setting col account-card' },
    h('b', {}, '👤 Tài khoản'),
    h('div', {}, h('b', { class: 'acc-name' }, p.display_name || p.username || ''), h('span', { class: 'muted small' }, ` @${p.username || ''}`)),
    h('div', { class: 'muted small' }, `Lớp: ${p.class_code || '—'}${p.class_name ? ' · ' + p.class_name : ''}${p.role === 'admin' ? ' · Quản trị viên' : ''}`),
    st,
    h('div', { class: 'row' },
      h('button', { class: 'btn small', type: 'button', onclick: () => syncNow(true) }, '🔄 Đồng bộ ngay'),
      h('button', { class: 'btn small', type: 'button', onclick: () => { pwBox.hidden = !pwBox.hidden; } }, '🔑 Đổi mật khẩu'),
      isAdmin() ? h('a', { class: 'btn small primary admin-link', href: '#/admin' }, '🏫 Quản trị lớp') : null,
      h('button', { class: 'btn small ghost logout-btn', type: 'button', onclick: () => { if (confirm('Đăng xuất khỏi máy này?')) logout(); } }, 'Đăng xuất')),
    pwBox,
    h('p', { class: 'muted small' }, 'Tiến độ, tên và cách Hana gọi bạn tự đồng bộ khi có mạng. Sinh nhật, giao diện và giọng đọc chỉ lưu trên máy này.'));
}

function viewSettings() {
  setTitle('Cài đặt', false);
  const s = store.settings();
  const toggle = (key, label, hint) => h('label', { class: 'card setting' },
    h('div', {}, h('b', {}, label), hint ? h('div', { class: 'muted small' }, hint) : null),
    h('input', { type: 'checkbox', class: 'switch', checked: s[key], onchange: e => store.setSetting(key, e.target.checked) }));
  // Mặc định bật (chưa lưu = bật).
  const toggleOn = (key, label, hint) => h('label', { class: 'card setting' },
    h('div', {}, h('b', {}, label), hint ? h('div', { class: 'muted small' }, hint) : null),
    h('input', { type: 'checkbox', class: 'switch', checked: s[key] !== false, onchange: e => store.setSetting(key, e.target.checked) }));
  const voiceNote = !ttsSupported() ? 'Trình duyệt này không hỗ trợ phát âm.'
    : hasJapaneseVoice() ? 'Đã tìm thấy giọng tiếng Nhật trên máy ✔'
    : 'Chưa thấy giọng tiếng Nhật. Android: Cài đặt → Quản lý chung → Chuyển văn bản thành giọng nói → tải gói tiếng Nhật. iPhone: thường có sẵn.';
  mount(app, 
    accountCard(),
    h('label', { class: 'card setting' }, h('b', {}, 'Tên người học'),
      h('input', { type: 'text', value: s.name, maxlength: 20, class: 'input', onchange: e => { const v = e.target.value.trim(); if (v) { store.setSetting('name', v); toast('Đã lưu tên'); } else e.target.value = store.settings().name; } })),
    h('div', { class: 'card setting col' }, h('b', {}, `🐶 ${NAME} gọi bạn là`),
      callPicker(v => { store.setSetting('call', v); toast(`${NAME} sẽ gọi bạn là “${ADDRESS[v]}”`); }),
      h('p', { class: 'muted small' }, 'Nữ → cô chủ · Nam → cậu chủ · Không muốn nói → chủ nhân. Chỉ lưu trên máy này.')),
    toggle('romaji', 'Hiện romaji', 'Phiên âm La-tinh dưới chữ kana. Tắt đi khi đã thuộc kana.'),
    toggle('sfx', 'Âm thanh hiệu ứng'),
    toggleOn('mochiGame', `🐶 ${NAME} trong trò chơi`, `${NAME} nhỏ ở góc trên, vui khi bạn đúng, động viên khi sai.`),
    toggleOn('mochiVoice', `🐶 ${NAME} nói tiếng Nhật khi chạm`, 'Dùng giọng đọc của máy để đọc câu ngắn như がんばって！'),
    toggleOn('mochiEvents', `🎉 ${NAME} theo mùa & dịp lễ`, 'Tết, お正月, hoa anh đào, 七夕, Trung thu, Halloween, Giáng sinh, sinh nhật: Hana đội mũ, trang trí phòng và bán đồ theo mùa.'),
    birthdaySetting(),
    speechSetting(),
    h('div', { class: 'card setting col' },
      h('b', {}, 'Tốc độ phát âm'),
      h('div', { class: 'row' },
        h('input', { type: 'range', min: 0.5, max: 1.2, step: 0.05, value: s.ttsRate, oninput: e => store.setSetting('ttsRate', +e.target.value) }),
        h('button', { class: 'btn', onclick: () => speak('こんにちは。よろしく おねがいします。') }, '🔊 Thử')),
      h('div', { class: 'muted small' }, voiceNote)),
    h('div', { class: 'card setting col' },
      h('b', {}, '🐢 Tốc độ nghe chậm'),
      h('div', { class: 'row' },
        h('input', { type: 'range', class: 'slow-rate', min: 0.25, max: 0.8, step: 0.05, value: slowRate(), oninput: e => store.setSetting('ttsSlow', +e.target.value) }),
        h('button', { class: 'btn', onclick: () => speak('わたし は にほんご を べんきょう して います。', 'slow') }, '🐢 Thử')),
      h('div', { class: 'muted small' }, 'Dùng cho các nút 🐢. Kéo sang trái để chậm hơn; câu dài được ngắt hơi sau mỗi cụm từ.')),
    h('label', { class: 'card setting' }, h('div', {}, h('b', {}, 'Mục tiêu mỗi ngày'), h('div', { class: 'muted small' }, 'Số XP cần đạt mỗi ngày (1 câu đúng ≈ 1 XP, xong 1 bước học = 5 XP).')),
      h('select', { class: 'input goal-select', onchange: e => store.setSetting('dailyGoal', +e.target.value) },
        ...[10, 20, 30, 50, 80].map(v => h('option', { value: v, selected: (s.dailyGoal || 20) === v }, `${v} XP`)))),
    h('label', { class: 'card setting' }, h('div', {}, h('b', {}, 'Giao diện'), h('div', { class: 'muted small' }, 'Đổi nhanh bằng nút ☀️/🌙 ở góc trên.')),
      h('select', { class: 'input', onchange: e => { store.setSetting('theme', e.target.value); applyTheme(); } },
        ...[['auto', 'Theo hệ thống'], ['light', 'Sáng'], ['dark', 'Tối']].map(([v, l]) => h('option', { value: v, selected: s.theme === v }, l)))),
    h('div', { class: 'card setting col' },
      h('b', {}, 'Cài như ứng dụng'),
      h('div', { class: 'muted small', html: 'iPhone (Safari): nút Chia sẻ → <b>Thêm vào MH chính</b>.<br>Android (Chrome): menu ⋮ → <b>Thêm vào màn hình chính</b> / <b>Cài đặt ứng dụng</b>.<br>Sau khi cài có thể chơi cả khi không có mạng.' })),
    bookSettings(),
    photoSettings(),
    h('div', { class: 'card setting col danger' },
      h('b', {}, 'Xoá toàn bộ tiến độ'),
      h('div', { class: 'muted small' }, 'Không hoàn tác được. Nên xuất file sao lưu ở trang Tiến độ trước.'),
      h('button', { class: 'btn bad', onclick: () => { if (confirm('Xoá toàn bộ lịch sử và tiến độ? Không thể hoàn tác.')) { store.resetAll(); applyTheme(); toast('Đã xoá'); route(); } } }, 'Xoá dữ liệu')),
    h('p', { class: 'muted small center' }, `Giáo trình đang học: ${COURSE.name} (${COURSE.range}), trình độ JLPT ${COURSE.level}. Nội dung tự biên soạn theo phạm vi bài.`),
  );
}

// Ảnh minh hoạ: tải sẵn để học offline + link trang nguồn ảnh.
function photoSettings() {
  const n = new Set(Object.values(PHOTOS).map(p => p.f)).size;
  const status = h('div', { class: 'muted small photo-status' }, `${n} ảnh chụp thật (Pixabay, Open Images/Flickr). Ảnh được tải khi xem lần đầu; muốn học offline đầy đủ thì tải sẵn (khoảng ${Math.max(1, Math.round(n * 0.02))} MB).`);
  const btn = h('button', { class: 'btn photo-cache', onclick: async () => {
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
  } }, '⬇️ Tải ảnh để học offline');
  return h('div', { class: 'card setting col' }, h('b', {}, '🖼️ Ảnh minh hoạ'), status,
    h('div', { class: 'row wrap' }, btn, h('a', { class: 'btn ghost', href: '#/credits' }, 'Nguồn ảnh & giấy phép')));
}

// Trang ghi công tác giả ảnh (bắt buộc với ảnh CC BY / CC BY-SA).
function viewCredits() {
  setTitle('Nguồn ảnh', true);
  const label = k => VOCAB_BY_ID[k] ? `${VOCAB_BY_ID[k].kanji || VOCAB_BY_ID[k].kana} — ${VOCAB_BY_ID[k].vi}` : k.startsWith('B') ? `Bài ${+k.slice(1)} (ảnh đầu bài)` : `Câu mẫu ${k}`;
  mount(app,
    h('div', { class: 'card left' }, h('p', { class: 'small' }, 'Ảnh chụp thật lấy từ Pixabay (giấy phép Pixabay Content License) và bộ dữ liệu Google Open Images (ảnh gốc đăng trên Flickr, giấy phép CC BY 2.0). Nguồn và giấy phép ghi bên dưới mỗi ảnh. Ảnh đã được thu nhỏ và cắt khung để hiển thị trong app; bấm vào tên ảnh để xem trang gốc.')),
    h('div', { class: 'credits' }, Object.entries(PHOTOS).map(([k, p]) => h('div', { class: 'credit-row' },
      h('img', { src: 'img/ph/' + p.f, alt: '', loading: 'lazy', class: 'credit-img' }),
      h('div', { class: 'small' }, h('b', {}, label(k)), h('br'),
        h('a', { href: p.u, target: '_blank', rel: 'noopener' }, p.t || decodeURIComponent(p.u.split('/File:')[1] || 'Trang gốc').replace(/_/g, ' ')), h('br'),
        h('span', { class: 'muted' }, `${p.a || 'Không rõ tác giả'} · `), p.lu ? h('a', { href: p.lu, target: '_blank', rel: 'noopener' }, p.l) : p.l)))));
}

// Hội thoại sách: nhập file JSON riêng, lưu trên máy, không nằm trong file sao lưu.
function bookSettings() {
  const info = bookInfo();
  const fileInput = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, class: 'book-file', onchange: async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const r = importBook(await f.text()); toast(`Đã nhập ${r.dialogs} hội thoại, ${r.lines} câu ✔`, 2500); route(); }
    catch (err) { toast('Lỗi: ' + err.message, 3500); }
    e.target.value = '';
  } });
  return h('div', { class: 'card setting col book-settings' },
    h('b', {}, '📖 Hội thoại sách'),
    h('div', { class: 'muted small' }, info
      ? `Đã nhập: ${info.name ? info.name + ' — ' : ''}${info.dialogs} hội thoại, ${info.lines} câu. Hiện thành mục riêng trong tab 会話 của từng bài và trong game Luyện hội thoại; hội thoại luyện tập vẫn giữ nguyên.`
      : 'Nhập file hội thoại (JSON, định dạng n5game-dialogs) để luyện thêm. Nội dung chỉ lưu trong trình duyệt của máy này và không nằm trong file sao lưu tiến độ.'),
    h('div', { class: 'row' },
      h('button', { class: 'btn book-import', onclick: () => fileInput.click() }, info ? '⬆️ Nhập file khác' : '⬆️ Nhập file hội thoại'), fileInput,
      info ? h('button', { class: 'btn bad book-clear', onclick: () => { if (confirm('Xoá hội thoại sách khỏi máy này? (Hội thoại luyện tập và tiến độ không bị ảnh hưởng.)')) { clearBook(); toast('Đã xoá hội thoại sách'); route(); } } }, 'Xoá hội thoại sách') : null));
}

// ---------- Chơi game ----------
let activeCleanup = null;
function viewGame(id, param) {
  const g = GAME_BY_ID[id];
  if (!g) return viewHome();
  setTitle(g.name, true);
  const root = h('div', { class: 'game' });
  mount(app, root);
  const api = {
    lessons: store.settings().lessons,
    param,
    finish: result => showResult(g, result),
    onCleanup: fn => { activeCleanup = fn; },
  };
  g.run(root, api);
}

function showResult(g, { score, total, correct = [], wrong = [], extra }) {
  const { isBest } = store.recordSession({ game: g.id, lessons: store.settings().lessons, score, total, correct, wrong });
  const gained = score + 2;
  reward(gained);
  albumCheck();
  const stars = starsFor(score, total);
  if (stars >= 2) sfx.win();
  const uniqWrong = [...new Set(wrong)];
  const [rp, rl] = resultLine(stars, store.settings().name);
  const rm = mochiEl(rp, { size: 120, cls: 'tappable result-mochi hop' });
  const rb = bubble(rl, 'result-bub');
  rm.addEventListener('click', () => talk(rm, rb));
  mount(app, h('div', { class: 'result' },
    h('div', { class: 'result-mochi-wrap' }, rm, rb),
    h('div', { class: 'result-stars' }, [0, 1, 2].map(i => h('span', { class: i < stars ? 'on' : '' }, '★'))),
    h('h2', {}, ['Cố lên nhé!', 'Khá lắm!', 'Giỏi quá!', 'Xuất sắc! すごい！'][stars]),
    h('div', { class: 'result-score' }, h('b', {}, score), ` / ${total}`),
    extra ? h('p', { class: 'muted' }, extra) : null,
    h('p', { class: 'pill ok' }, `+${gained} XP · hôm nay ${store.xpToday()}/${store.settings().dailyGoal || 20} · 💰 ví ${wallet(store.xpTotal(), store.pet())} XP`),
    isBest && score > 0 ? h('p', { class: 'pill ok big' }, '🏆 Kỷ lục mới!') : null,
    uniqWrong.length ? h('section', { class: 'card left' }, h('h3', {}, 'Cần ôn lại'),
      h('ul', { class: 'plain' }, uniqWrong.map(id => {
        const it = itemById(id);
        return h('li', {}, h('span', { lang: 'ja' }, itemLabel(id)), it ? speakBtn(speakTextOf(it)) : null);
      }))) : null,
    h('div', { class: 'row center' },
      h('button', { class: 'btn primary', onclick: () => viewGame(g.id, location.hash.split('/')[3]) }, '↻ Chơi lại'),
      h('a', { class: 'btn', href: '#/learn/games' }, '🎮 Trò chơi khác'))));
}

function birthdaySetting() {
  const [m0, d0] = String(store.settings().birthday || '').split('-').map(Number);
  const mSel = h('select', { class: 'input bday-m', 'aria-label': 'Tháng sinh' }, h('option', { value: '' }, 'Tháng'), ...Array.from({ length: 12 }, (_, i) => h('option', { value: i + 1, selected: m0 === i + 1 }, `Tháng ${i + 1}`)));
  const dSel = h('select', { class: 'input bday-d', 'aria-label': 'Ngày sinh' }, h('option', { value: '' }, 'Ngày'), ...Array.from({ length: 31 }, (_, i) => h('option', { value: i + 1, selected: d0 === i + 1 }, i + 1)));
  const save = () => { const m = +mSel.value, d = +dSel.value; store.setSetting('birthday', m && d ? `${m}-${d}` : ''); if (m && d) toast(`Đã lưu sinh nhật ${d}/${m} 🎂`); };
  mSel.addEventListener('change', save); dSel.addEventListener('change', save);
  return h('div', { class: 'card setting col' },
    h('b', {}, `🎂 Sinh nhật (để ${NAME} chúc mừng)`),
    h('div', { class: 'row' }, dSel, mSel),
    h('div', { class: 'muted small' }, 'Chỉ lưu ngày và tháng trên máy này, không gửi đi đâu. Bỏ trống nếu không muốn.'));
}

// ---------- Router ----------
function route() {
  if (session.leaving) return; // đang đăng xuất
  if (activeCleanup) { try { activeCleanup(); } catch { /* */ } activeCleanup = null; }
  window.speechSynthesis?.cancel();
  const parts = (location.hash.replace(/^#\/?/, '') || 'home').split('/');
  window.scrollTo(0, 0);
  // Tài khoản chưa có tên / giới tính (đồng bộ qua server): hỏi một lần ở màn chào.
  { const st = store.settings(); if (!String(st.name || '').trim() || st.call === undefined) return viewWelcome(); }
  document.body.classList.remove('no-tabbar');
  document.body.dataset.page = parts[0]; // CSS chỉnh bề rộng nội dung trên PC theo trang
  showMini(parts[0] === 'game' || parts[0] === 'lesson');
  switch (parts[0]) {
    case 'learn': return viewLearn(parts[1]);
    case 'lesson': return viewLesson(app, +parts[1], parts[2], setTitle) === false ? viewLearn() : undefined;
    case 'kana': return viewKana();
    case 'stats': return viewStats();
    case 'settings': return viewSettings();
    case 'credits': return viewCredits();
    case 'mochi': case 'hana': return parts[1] === 'album' ? viewAlbum() : viewMochi();
    case 'game': return viewGame(parts[1], parts[2]);
    case 'admin': return viewAdmin(app, parts, setTitle, id => GAME_BY_ID[id]?.name || id);
    default: return viewHome();
  }
}

backBtn.addEventListener('click', () => {
  if (history.length > 1) history.back(); else location.hash = '#/home';
});
applyTheme();
await startCourse();
window.addEventListener('hashchange', route); // sau khi đã nạp giáo trình
// Phím tắt trên máy tính: 1–9 chọn đáp án; Space lật thẻ; ← chưa nhớ / → nhớ rồi (thẻ ghi nhớ).
const visible = el => el && el.offsetParent !== null && !el.disabled;
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable="true"]') || document.querySelector('dialog[open]')) return;
  const page = document.body.dataset.page;
  if (!['game', 'lesson', 'home'].includes(page)) return;
  if (/^[1-9]$/.test(e.key)) {
    const grid = [...document.querySelectorAll('.opt-grid')].find(g => g.offsetParent !== null);
    const btn = grid && [...grid.querySelectorAll('.opt')].filter(b => b.offsetParent !== null)[+e.key - 1];
    if (visible(btn)) { e.preventDefault(); btn.click(); }
    return;
  }
  // Luyện từ vựng: Enter = Kiểm tra / Tiếp, Backspace = gỡ ô chữ cuối (Xếp chữ).
  if (e.key === 'Enter' && !e.repeat && !e.target.closest?.('button, a')) {
    const b = document.querySelector('.drill-foot .drill-next, .drill-foot .drill-check');
    if (visible(b)) { e.preventDefault(); b.click(); }
    return;
  }
  if (e.key === 'Backspace') {
    const b = [...document.querySelectorAll('.tile-slots .tile')].pop();
    if (visible(b)) { e.preventDefault(); b.click(); }
    return;
  }
  const card = document.querySelector('.flashcard, .flip-card');
  if (e.key === ' ' && visible(card) && !e.target.closest?.('button, a, .flip-card')) { e.preventDefault(); card.click(); return; }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && visible(card)) {
    const b = document.querySelector(e.key === 'ArrowLeft' ? '.flashcard ~ * .btn.bad, .deck-no' : '.flashcard ~ * .btn.ok, .deck-yes');
    if (visible(b)) { e.preventDefault(); b.click(); }
  }
});
// Đồng bộ kéo về dữ liệu mới (học ở máy khác) → vẽ lại nếu đang ở trang tổng quan.
window.addEventListener('hana-sync', async () => {
  await startCourse(); // máy khác có thể đã đổi giáo trình
  const p = (location.hash.replace(/^#\/?/, '') || 'home').split('/')[0];
  if (['home', 'learn', 'stats', 'hana', 'mochi', 'settings'].includes(p) && !document.querySelector('dialog[open]')) route();
});
bookDialogs();
setupMini();
route();

