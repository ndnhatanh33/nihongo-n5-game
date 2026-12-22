import * as store from './storage.js';
import { switchCourse, startCourse } from './course.js';
import { viewAdmin } from './admin.js';
import { viewSettings, callPicker } from './settings.js';
import { session } from './session.js';
import { LESSONS, COURSE, COURSES, KANA, itemById, speakTextOf, VOCAB_BY_ID } from './data.js';
import { PHOTOS } from '../data/photos.js';
import { h, lessonLabel, speakBtn, jpWord, toast, starsFor, itemLabel, mount, vocabPool, options } from './ui.js';
import { speak } from './tts.js';
import { sfx } from './sfx.js';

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
import { bookDialogs } from './dialogs.js';
import { NAME, chu, Chu, xung, ADDRESS, mochiEl, setPose, bubble, talk, moodPose, homeMessages, resultLine, setupMini, showMini, itemSVG, interact, dragBone, doCommand, confused, activeEvents } from './mochi.js';
import { roomEl, roomSVG } from './room.js';
import { MILESTONES, checkAlbum } from './album.js';
import { EVENT_BY_ID } from './events.js';
import { COMMANDS, matchCommand } from './commands.js';
import { startRecognition, recognitionSupported, startRecording, watchSilence, micHelp } from './speech.js';
import { whisperReady, transcribe, whisperMB } from './whisper.js';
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

// Bài nên học tiếp: bài đang học dở → bài đang chọn chưa xong → bài đầu tiên chưa xong (null khi đã xong hết).
function nextLesson() {
  const open = LESSONS.filter(l => !lessonStatus(l.no).complete);
  return open.find(l => lessonStatus(l.no).done > 0) || open.find(l => store.settings().lessons.includes(l.no)) || open[0] || null;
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
  const nl = nextLesson() || LESSONS[LESSONS.length - 1];
  const ns = lessonStatus(nl.no);

  mount(app, 
    h('section', { class: 'hero' },
      h('div', {},
        h('h2', {}, `こんにちは, ${s.name}! 👋`),
        h('p', { class: 'muted' }, todayCount ? `Hôm nay đã chơi ${todayCount} lượt. Giỏi lắm!` : 'Hôm nay mình học gì nhỉ?')),
      h('div', { class: 'streak', title: 'Chuỗi ngày học liên tiếp' }, '🔥', h('b', {}, streak), h('small', {}, 'ngày'))),
    // PC: 2 cột (việc học | Hana). Điện thoại: 1 cột, thứ tự theo CSS (.home-grid).
    h('div', { class: 'home-grid' },
      h('div', { class: 'home-main' },
        h('a', { class: 'card continue', href: `#/lesson/${nl.no}/${firstOpenStep(nl.no)}` },
          h('span', { class: 'badge' }, nl.no),
          h('div', { class: 'grow' }, h('div', { class: 'small' }, ns.complete ? 'Ôn lại' : ns.done ? 'Học tiếp' : 'Bắt đầu học', ` · ${ns.done}/${ns.total} bước`), h('b', {}, nl.topic),
            h('div', { class: 'mini-bar' }, h('div', { style: `width:${ns.done / ns.total * 100}%` }))),
          h('span', { class: 'go' }, '▶')),
        due ? h('a', { class: 'banner', href: '#/game/flashcard/due' }, `📚 Có ${due} thẻ đến hạn ôn tập — ôn ngay!`) : null,
        h('section', { class: 'card goal' },
          h('div', { class: 'goal-top' }, h('b', {}, '🎯 Mục tiêu hôm nay'), h('span', { class: 'goal-num' }, `${Math.min(xp, goal)}/${goal} XP`)),
          h('div', { class: 'mini-bar big' }, h('div', { style: `width:${Math.min(100, xp / goal * 100)}%` })),
          h('div', { class: 'muted small' }, xp >= goal ? 'Đã đạt mục tiêu 🎉 Học thêm để lên huy hiệu nhé!' : 'Trả lời đúng và hoàn thành các bước học để nhận XP.')),
        questCard(),
        h('a', { class: 'btn big home-games', href: '#/learn/games' }, '🎮 Chơi trò chơi ôn bài')),
      h('div', { class: 'home-side' },
        mochiHome({ name: s.name, streak, todayCount, due, xp, goal }),
        quizCard(),
        courseCard())),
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
      popup(mochiEl('wave', { size: 44, equip: { ...p.equip, head: 'hd-party' } }), 'Chúc mừng sinh nhật! 🎂', `${NAME} tặng ${chu()} ${store.settings().name} Nón sinh nhật — vào Tủ đồ đội thử nha ạ`, { low: true });
    }
    const fresh = checkAlbum(p, albumCtx());
    if (!fresh.length) return;
    store.savePet();
    const byId = Object.fromEntries(MILESTONES.map(m => [m.id, m]));
    fresh.slice(0, 3).forEach(id => popup(mochiEl(byId[id].pose, { size: 44, noEvent: true }), '📸 Ảnh mới trong album', byId[id].title, { low: true }));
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
        h('a', { class: 'btn small-btn', href: '#/hana', onclick: () => { hanaTab = 'wear'; } }, '🛍️ Tủ đồ'))));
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
let hanaTab = 'wear'; // tab đang mở, giữ lại khi trang vẽ lại (đồng bộ)
function viewMochi() {
  setTitle(`${NAME} 🐶`, false);
  const p = store.pet();
  let tryOn = null;   // { cat, id } đang thử
  const el = mochiEl(moodPose(), { size: 190, cls: 'tappable stage-mochi' });
  const bub = bubble(`Chào ${store.settings().name}! Chạm vào một món đồ để thử, thích thì mua nhé 🛍️`, 'stage-bub');
  const stats = h('div', {});
  interact(el, bub, { onChange: () => stats.replaceChildren(petBar(p)) });
  const shop = h('div', { class: 'shop-list' });
  // Điện thoại: Hana nhỏ dính trên cửa hàng, để cuộn xuống vẫn thấy đồ đang thử (PC: Hana lớn đứng yên bên trái).
  const mini = mochiEl('idle', { size: 40, cls: 'peek-mochi' });
  const miniRoom = roomEl(mini, roomEquip(p.equip), [], 'room-peek');
  const peekText = h('div', { class: 'grow' });
  const peek = h('div', { class: 'shop-peek' }, miniRoom, peekText);
  const evs = activeEvents(), open = evs.map(e => e.id);
  const curEquip = () => tryOn ? { ...p.equip, [tryOn.cat]: tryOn.id } : p.equip;
  const room = roomEl(el, roomEquip(p.equip), eventDeco(), 'room-stage');
  const redraw = () => { el._equip = curEquip(); setPose(el, el._pose === 'wave' || el._pose === 'eat' ? moodPose() : el._pose); room.setRoom(roomEquip(curEquip()), eventDeco()); stats.replaceChildren(petBar(p)); renderPeek(); renderShop(); };
  const renderPeek = () => {
    mini._equip = curEquip(); setPose(mini, 'idle'); miniRoom.setRoom(roomEquip(curEquip()), []);
    mount(peekText, h('b', {}, tryOn ? `Đang thử: ${ITEM[tryOn.id].name}` : `${NAME} đang mặc`), h('div', { class: 'muted small' }, `💰 Ví còn ${wallet(store.xpTotal(), p)} XP`));
  };
  const visible = it => !it.season || open.includes(it.season) || p.owned[it.id];
  const thumb = it => CATS.find(c => c.id === it.cat)?.room ? h('span', { class: 'shop-svg room-thumb', html: roomSVG(it.id) }) : it.cat === 'hp'
    ? h('span', { class: 'swatch', style: `background:${it.hue === 'black' ? '#2b2b33' : it.hue === 'rainbow' ? 'conic-gradient(red,orange,yellow,lime,cyan,blue,magenta,red)' : `hsl(${it.hue} 75% 55%)`}` })
    : h('span', { class: 'shop-svg', html: itemSVG(it.id) });
  function renderShop() {
    const money = wallet(store.xpTotal(), p);
    shop.replaceChildren(...CATS.filter(c => !!c.room === (hanaTab === 'room')).map(c => h('section', { class: 'shop-cat' },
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
  const cmds = commandSection(el, bub, () => { stats.replaceChildren(petBar(p)); renderPeek(); });
  const tabs = h('div', { class: 'seg shop-tabs' }, [['wear', '👕 Đồ mặc'], ['room', '🏠 Phòng'], ['cmd', '🗣️ Dạy lệnh']].map(([v, l]) =>
    h('button', { class: 'seg-btn', type: 'button', 'data-tab': v, onclick: () => { hanaTab = v; showTab(); if (side.getBoundingClientRect().top < document.querySelector('.topbar').offsetHeight + 4) side.scrollIntoView({ block: 'start', behavior: 'instant' }); } }, l)));
  const side = h('div', { class: 'hana-side' }, h('div', { class: 'shop-head' }, tabs, peek), shop, cmds);
  function showTab() {
    tabs.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b.dataset.tab === hanaTab));
    const isCmd = hanaTab === 'cmd';
    shop.hidden = peek.hidden = isCmd; cmds.hidden = !isCmd;
    if (!isCmd) renderShop();
  }
  redraw(); showTab();
  mount(app, h('div', { class: 'hana-grid' },
    evs.length ? h('section', { class: 'card event-card' }, h('b', {}, evs.map(e => `${e.deco[0]} ${e.name}`).join(' · ')),
      h('div', { class: 'small' }, h('span', { lang: 'ja' }, evs[0].jp), evs[0].vi ? ` — ${evs[0].vi}` : ''),
      SHOP.some(it => it.season && open.includes(it.season) && !it.gift) ? h('div', { class: 'small muted' }, 'Có đồ theo mùa trong cửa hàng, chỉ bán trong dịp này!') : null) : null,
    h('section', { class: 'card mochi-stage' }, room, bub, stats,
      h('div', { class: 'row center' },
        (() => { const b = h('button', { class: 'btn primary feed-btn', type: 'button' }, `🦴 Cho ăn (${BONE_PRICE} XP)`); dragBone(b, el, () => doFeed(el, bub, redraw)); return b; })(),
        h('button', { class: 'btn', onclick: () => talk(el, bub) }, '💬 Nói chuyện'),
        h('a', { class: 'btn album-btn', href: '#/hana/album' }, '📸 Album')),
      h('details', { class: 'hana-how' }, h('summary', {}, `ℹ️ Cách chơi với ${NAME}`), h('p', { class: 'muted small' }, `Ví = XP bạn kiếm được − XP đã tiêu ở đây. Tiêu XP không làm giảm XP tổng, huy hiệu hay mục tiêu ngày. Vuốt qua lại trên đầu ${NAME} để xoa đầu, kéo cục xương vào miệng để cho ăn. ${NAME} vui lên khi bạn học và khi được cho ăn (tối đa ${FEED_PER_DAY} cục/ngày, hôm nay đã ăn ${fedToday(p)}); bỏ học lâu thì ${NAME} buồn.`))),
    side));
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
  const cur = nextLesson();
  mount(app, tabs,
    h('a', { class: 'card list-item', href: '#/kana' }, h('span', { class: 'badge' }, 'あ'), h('div', {}, h('b', {}, 'Bảng chữ cái'), h('div', { class: 'muted small' }, 'Hiragana · Katakana — chạm để nghe'))),
    h('h3', { class: 'section-title' }, `${COURSE.name} — ${COURSE.range}`),
    h('div', { class: 'lesson-grid' }, LESSONS.map(l => {
      const st = lessonStatus(l.no), now = l === cur;
      return h('a', { class: 'card list-item' + (st.complete ? ' complete' : '') + (now ? ' current' : ''), href: `#/lesson/${l.no}` },
        h('span', { class: 'badge' }, st.complete ? '✓' : l.no),
        h('div', { class: 'grow' }, now ? h('span', { class: 'now-tag' }, st.done ? 'Đang học' : 'Học tiếp') : null,
          h('b', {}, `${l.no}. ${l.topic}`),
          h('div', { class: 'lesson-meta' }, h('span', { class: 'muted small' }, `${l.vocab.length} từ · ${l.grammar.length} mẫu`),
            h('div', { class: 'mini-bar' }, h('div', { style: `width:${st.done / st.total * 100}%` })),
            h('span', { class: 'small' }, `${st.done}/5`), h('span', { class: 'stars-inline small' }, starText(st.stars)))));
    })),
  );
  // Bài đang học nằm ngoài màn hình thì cuộn tới (thanh chức năng dưới che khoảng 80px).
  const el = app.querySelector('.list-item.current');
  if (el && el.getBoundingClientRect().bottom > innerHeight - 80) el.scrollIntoView({ block: 'center', behavior: 'instant' });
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
const HISTORY_MAX = 50;
function viewStats(tab) {
  setTitle('Tiến độ', false);
  const got = store.badges(), nGot = BADGES.filter(b => got[b.id]).length;
  const cur = ['badges', 'history'].includes(tab) ? tab : 'overview';
  mount(app,
    h('div', { class: 'tabs learn-tabs stats-tabs', role: 'tablist' }, [['overview', 'Tổng quan', '#/stats'], ['badges', `Huy hiệu ${nGot}/${BADGES.length}`, '#/stats/badges'], ['history', 'Lịch sử', '#/stats/history']].map(([k, l, href]) =>
      h('a', { class: 'tab' + (k === cur ? ' on' : ''), role: 'tab', 'aria-selected': k === cur, href, 'data-t': k }, l))),
    cur === 'badges' ? statsBadges(got) : cur === 'history' ? statsHistory() : statsOverview());
}
function statsOverview() {
  const sessions = store.sessions();
  const boxes = [1, 2, 3, 4, 5].map(b => Object.values(store.srsAll()).filter(x => x.box === b).length);
  const worst = Object.entries(store.stats()).filter(([, s]) => s.w > 0)
    .sort((a, b) => (b[1].w - b[1].c * 0.5) - (a[1].w - a[1].c * 0.5)).slice(0, 10);
  const totalQ = sessions.reduce((a, s) => a + s.total, 0), totalOk = sessions.reduce((a, s) => a + s.score, 0);
  return [
    h('div', { class: 'stat-grid' },
      stat('🔥', store.currentStreak(), 'ngày liên tiếp'),
      stat('⭐', store.xpTotal(), 'XP tổng'),
      stat('📘', LESSONS.filter(l => lessonStatus(l.no).complete).length + '/' + LESSONS.length, 'bài hoàn thành'),
      stat('🧠', boxes[3] + boxes[4], 'từ đã thuộc'),
      stat('✅', totalQ ? Math.round(totalOk / totalQ * 100) + '%' : '–', 'tỉ lệ đúng'),
      stat('🎮', sessions.length, 'lượt chơi')),
    h('div', { class: 'stats-cols' },
      h('section', { class: 'card stats-worst' },
        h('h3', {}, 'Từ hay sai'),
        worst.length ? h('ul', { class: 'plain' }, worst.map(([id, s]) => h('li', {}, h('span', { lang: 'ja' }, itemLabel(id)), h('span', { class: 'pill bad' }, `sai ${s.w}`), h('span', { class: 'pill ok' }, `đúng ${s.c}`))))
          : h('p', { class: 'muted' }, 'Chưa có dữ liệu. Chơi vài lượt nhé!')),
      h('section', { class: 'card stats-srs' },
        h('h3', {}, 'Flashcard SRS — số thẻ theo hộp'),
        h('div', { class: 'boxes' }, boxes.map((n, i) => h('div', { class: 'box' },
          h('div', { class: 'box-bar', style: `height:${Math.max(4, (n / Math.max(1, ...boxes)) * 80)}px` }),
          h('b', {}, n), h('small', {}, `Hộp ${i + 1}`)))),
        h('p', { class: 'muted small' }, 'Hộp 1: mới / hay quên · Hộp 5: nhớ chắc. Trả lời đúng thì thẻ lên hộp, sai thì về hộp 1. "Từ đã thuộc" là thẻ ở hộp 4–5.'))),
    h('p', { class: 'center' }, h('a', { class: 'btn ghost', href: '#/settings/data' }, '💾 Sao lưu, chuyển máy')),
  ];
}
function statsBadges(got) {
  const item = b => h('div', { class: 'badge-item' + (got[b.id] ? ' got' : ''), title: b.desc },
    h('div', { class: 'badge-icon' }, got[b.id] ? b.icon : '🔒'), h('b', { class: 'small' }, b.name), h('div', { class: 'muted tiny' }, b.desc));
  const part = (title, list) => list.length ? h('section', { class: 'card' }, h('h3', {}, `${title} (${list.length})`), h('div', { class: 'badge-grid' }, list.map(item))) : null;
  return [part('Đã đạt', BADGES.filter(b => got[b.id])), part('Chưa đạt', BADGES.filter(b => !got[b.id]))];
}
function statsHistory() {
  const all = store.sessions(), list = all.slice(0, HISTORY_MAX);
  if (!list.length) return h('section', { class: 'card' }, h('p', { class: 'muted' }, 'Chưa có lượt chơi nào.'));
  const today = new Date(), yest = new Date(today); yest.setDate(yest.getDate() - 1);
  const dayName = d => d.toDateString() === today.toDateString() ? 'Hôm nay' : d.toDateString() === yest.toDateString() ? 'Hôm qua'
    : d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const days = new Map(); // giữ thứ tự mới nhất trước
  for (const s of list) { const k = new Date(s.t).toDateString(); days.set(k, [...(days.get(k) || []), s]); }
  const row = s => {
    const g = s.game === 'drill' ? { icon: '🎯', name: `Luyện từ vựng Bài ${s.lessons?.[0] ?? ''}` } : s.game === 'lesson' ? { icon: '📘', name: `Kiểm tra Bài ${s.lessons?.[0] ?? ''}` } : GAME_BY_ID[s.game];
    return h('li', {}, h('span', {}, `${g?.icon ?? ''} ${g?.name ?? s.game}`),
      h('span', { class: 'muted small' }, new Date(s.t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })),
      h('b', {}, `${s.score}/${s.total}`), h('span', { class: 'h-stars' }, '⭐'.repeat(starsFor(s.score, s.total))));
  };
  return [...[...days.values()].map(d => h('section', { class: 'card history-day' },
    h('div', { class: 'qc-head' }, h('h3', {}, dayName(new Date(d[0].t))), h('span', { class: 'muted small' }, `${d.length} lượt`)),
    h('ul', { class: 'plain history' }, d.map(row)))),
  all.length > list.length ? h('p', { class: 'muted small center' }, `Hiện ${list.length} lượt gần nhất trong ${all.length} lượt đã lưu.`) : null];
}
const stat = (icon, val, label) => h('div', { class: 'card stat' }, h('div', { class: 'stat-icon' }, icon), h('b', {}, val), h('small', {}, label));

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
    case 'stats': return viewStats(parts[1]);
    case 'settings': return viewSettings(app, parts[1], { setTitle, applyTheme, refresh: route });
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
  if (['home', 'learn', 'stats', 'hana', 'mochi', 'settings'].includes(p) && !document.querySelector('dialog[open]')) { const y = scrollY; route(); window.scrollTo(0, y); } // vẽ lại tại chỗ, không nhảy trang
});
bookDialogs();
setupMini();
route();

