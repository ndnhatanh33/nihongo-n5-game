// Luyện hội thoại nghe – nói: nghe cả bài, nói theo từng câu, nhập vai.
import { h, mount, progressBar, toast } from '../ui.js';
import { settings, setSetting } from '../storage.js';
import { speakAsync, stopSpeaking, ttsSupported, dialogVoiceCount } from '../tts.js';
import { sfx } from '../sfx.js';
import { dialogsFor, dialogById, bookInfo } from '../dialogs.js';
import {
  recognitionSupported, recorderSupported, startRecognition, startRecording,
  scoreSpeech, bestMatch, diffChars, normalizeJa, gradeOf, NEAR, micHelp,
  isIOS, isAndroid, srTrackSupported, recWithSRDefault, watchSilence,
} from '../speech.js';
import { whisperSupported, whisperReady, transcribe, whisperMB } from '../whisper.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

// Một dòng hội thoại dạng bong bóng tin nhắn. Vai thứ 1 bên trái, vai thứ 2 bên phải…
export function bubble(line, d, { jp = true, vi = true, onclick, mine = false } = {}) {
  const romaji = settings().romaji;
  return h('div', {
    class: `bubble ${line.part % 2 ? 'right' : 'left'} r${line.part % 4}${mine ? ' mine' : ''}${onclick ? ' tap' : ''}`,
    'data-id': line.id, onclick,
  },
    h('div', { class: 'who' }, d.roles[line.role] || line.role),
    jp ? h('div', { class: 'b-jp', lang: 'ja' }, line.text) : null,
    jp && line.kanji ? h('div', { class: 'b-kana', lang: 'ja' }, line.kana) : null,
    jp && romaji ? h('div', { class: 'romaji' }, line.romaji) : null,
    vi && line.vi ? h('div', { class: 'b-vi' }, line.vi) : null,
    !jp ? h('div', { class: 'b-hidden', lang: 'ja' }, '・・・') : null);
}
export const sceneBreak = () => h('div', { class: 'scene-break', 'aria-hidden': 'true' }, '・ ・ ・');
// Ghi trong lịch sử (được gửi lên server): không kèm tên hội thoại của sách.
const noteTitle = d => d.source === 'book' ? 'hội thoại sách' : d.title;
export const dialogLabel = d => `Bài ${d.lesson} · ${d.source === 'book' ? '📖 Sách' : '📝 Luyện tập'} — ${d.title}`;

// Nhận giọng TRONG MÁY (Whisper) khi người dùng bật "ghi âm để nghe lại" mà trình duyệt không cho vừa ghi âm
// vừa nhận giọng (Chrome Android), hoặc trình duyệt không có nhận giọng nói. (Cách làm của app tfl-basic.)
export const whisperCase = () => recorderSupported() && whisperSupported() && (!recognitionSupported() || (isAndroid() && !srTrackSupported()));
export const useWhisper = () => settings().recWithSR === true && whisperCase();

// Cách chấm phần nói trên máy này.
function engineFor(pref) {
  if (pref !== 'record' && useWhisper()) return 'wsp';
  if (pref !== 'record' && recognitionSupported()) return 'sr';
  if (recorderSupported()) return 'rec';
  return 'self';
}

export default {
  id: 'roleplay', name: 'Luyện hội thoại', icon: '🗣️', color: '#0e9f6e',
  desc: 'Nghe cả bài, nói theo, nhập vai',
  run(root, api) {
    let session = 0;
    let stopper = null; // dừng nhận giọng / ghi âm đang chạy
    api.onCleanup(() => { session++; stopSpeaking(); stopper?.(); });

    const list = dialogsFor(api.lessons);
    const preset = api.param ? dialogById(api.param) : null;
    if (preset && !list.includes(preset)) list.unshift(preset);
    let d = preset || list[0];
    let mode = 'listen';
    let role = d.roleKeys[d.roleKeys.length - 1];
    setup();

    function seg(items, cur, onPick) {
      const el = h('div', { class: 'seg' }, items.map(([v, l]) =>
        h('button', { class: 'seg-btn' + (v === cur ? ' on' : ''), type: 'button', 'data-v': v, onclick: e => {
          el.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('on', b === e.currentTarget)); onPick(v);
        } }, l)));
      return el;
    }

    function setup() {
      session++; stopSpeaking();
      const roleBox = h('div');
      const info = h('div');
      const renderRole = () => mount(roleBox, mode === 'role'
        ? h('div', { class: 'field' }, h('div', { class: 'muted small' }, 'Bạn đóng vai'),
          seg(d.roleKeys.map(k => [k, d.roles[k]]), role, v => { role = v; }))
        : null);
      const renderInfo = () => {
        const eng = engineFor(settings().speechMode);
        mount(info,
          h('p', { class: 'muted small' }, d.scene || `${d.lines.length} câu · ${d.roleKeys.length} vai`),
          mode !== 'listen' ? h('p', { class: 'muted small speech-note' }, eng === 'wsp'
            ? `🎙️ Ghi âm rồi nhận giọng ngay trong máy (Whisper): nghe lại được giọng mình, không cần mạng sau khi tải. Lần đầu tải bộ nhận giọng ~${whisperMB()} MB (tải trước ở Cài đặt); mỗi lần chấm mất vài giây.`
            : eng === 'sr'
            ? '🎤 Máy này nhận được giọng nói: nói xong app chấm độ giống câu mẫu (chỉ tương đối). Cần có mạng; trình duyệt gửi giọng nói lên máy chủ (vd. Google) để nhận dạng.'
            : eng === 'rec' ? '🎙️ Ghi âm giọng bạn, nghe lại rồi tự chấm.'
            : '🗣️ Máy này không ghi âm được: nói to theo câu mẫu rồi tự chấm.') : null,
          mode !== 'listen' && recognitionSupported() ? h('div', { class: 'field' }, h('div', { class: 'muted small' }, 'Cách chấm'),
            seg([['auto', '🤖 Máy nhận giọng'], ['record', '🎙️ Ghi âm, tự chấm']], settings().speechMode === 'record' ? 'record' : 'auto',
              v => { setSetting('speechMode', v); renderInfo(); })) : null,
          mode !== 'listen' && recorderSupported() && settings().speechMode !== 'record' && (eng === 'sr' || eng === 'wsp' || whisperCase()) ? h('label', { class: 'check-row small' },
            h('input', { type: 'checkbox', class: 'rp-recwith', checked: settings().recWithSR ?? recWithSRDefault(), onchange: e => { setSetting('recWithSR', e.target.checked); renderInfo(); } }),
            whisperCase() ? ' Ghi âm để nghe lại giọng mình (máy này sẽ nhận giọng bằng Whisper trong máy)' : ' Ghi âm lại để nghe giọng mình sau khi chấm') : null);
      };
      const select = h('select', { class: 'input', 'aria-label': 'Chọn hội thoại', onchange: e => {
        d = list.find(x => x.id === e.target.value) || d;
        if (!d.roleKeys.includes(role)) role = d.roleKeys[d.roleKeys.length - 1];
        renderRole(); renderInfo();
      } }, list.map(x => h('option', { value: x.id, selected: x === d }, dialogLabel(x))));
      renderRole(); renderInfo();
      mount(root, h('div', { class: 'setup card' },
        h('p', {}, 'Luyện nghe – nói theo hội thoại của từng bài. Nghe cả bài trước, rồi nói theo từng câu, cuối cùng thử nhập vai.'),
        h('div', { class: 'field' }, h('div', { class: 'muted small' }, 'Hội thoại'), select),
        info,
        !bookInfo() ? h('p', { class: 'muted small' }, 'Có file hội thoại sách? Nhập ở Cài đặt → Hội thoại sách để luyện thêm.') : null,
        h('div', { class: 'field' }, h('div', { class: 'muted small' }, 'Chế độ'),
          seg([['listen', '🎧 Nghe cả bài'], ['shadow', '🔁 Nói theo'], ['role', '🎭 Nhập vai']], mode, v => { mode = v; renderRole(); renderInfo(); })),
        roleBox,
        !ttsSupported() ? h('p', { class: 'pill bad' }, 'Trình duyệt này không phát âm được.') : null,
        h('button', { class: 'btn primary big rp-start', onclick: () => mode === 'listen' ? listen() : practice() }, 'Bắt đầu ▶')));
    }

    // ---------- 1. Nghe cả bài ----------
    function listen() {
      const my = ++session;
      let showJp = true, showVi = true, slow = false, playing = false;
      const heard = new Set();
      const chat = h('div', { class: 'chat' });
      const playBtn = h('button', { class: 'btn primary rp-play', onclick: () => playing ? stop() : playFrom(0) });
      const render = () => mount(chat, d.lines.flatMap(l => [
        l.brk ? sceneBreak() : null,
        bubble(l, d, { jp: showJp, vi: showVi, onclick: () => { stop(); playOne(l); } })]));
      const toggle = (label, get, set) => {
        const b = h('button', { class: 'btn ghost small' + (get() ? ' on' : ''), type: 'button', 'aria-pressed': String(get()), onclick: () => {
          set(!get()); b.classList.toggle('on', get()); b.setAttribute('aria-pressed', String(get())); render();
        } }, label);
        return b;
      };
      const updateBtn = () => { playBtn.textContent = playing ? '⏸ Dừng' : '▶ Nghe cả bài'; };
      const mark = id => chat.querySelectorAll('.bubble').forEach(b => {
        const on = b.dataset.id === id;
        b.classList.toggle('now', on);
        if (on) b.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      });
      async function playOne(l) {
        mark(l.id); heard.add(l.id);
        await speakAsync(l.kana, { part: l.part, slow });
        if (my === session && !playing) mark(null);
      }
      async function playFrom(start) {
        playing = true; updateBtn();
        for (let i = start; i < d.lines.length; i++) {
          if (my !== session || !playing) return;
          const l = d.lines[i];
          mark(l.id); heard.add(l.id);
          await speakAsync(l.kana, { part: l.part, slow });
          await sleep(l.brk || d.lines[i + 1]?.brk ? 700 : 300);
        }
        if (my !== session) return;
        playing = false; updateBtn(); mark(null);
        doneNote.hidden = false;
      }
      function stop() { playing = false; stopSpeaking(); updateBtn(); mark(null); }
      const doneNote = h('p', { class: 'pill ok', hidden: true }, 'Đã nghe hết bài 👏 Thử chế độ Nói theo nhé!');
      updateBtn(); render();
      mount(root,
        h('div', { class: 'hud' }, h('span', {}, dialogLabel(d)), voiceNote()),
        h('div', { class: 'row wrap rp-tools' }, playBtn,
          toggle('🐢 Chậm', () => slow, v => { slow = v; }),
          toggle('文 Chữ Nhật', () => showJp, v => { showJp = v; }),
          toggle('VI Nghĩa', () => showVi, v => { showVi = v; })),
        h('p', { class: 'muted small' }, 'Chạm vào một câu để nghe lại câu đó.'),
        chat, doneNote,
        h('div', { class: 'row center' },
          h('button', { class: 'btn', onclick: setup }, '↩ Đổi chế độ'),
          h('button', { class: 'btn primary rp-finish', onclick: () => { stop(); api.finish({ lessons: [d.lesson], note: `chỉ nghe · ${noteTitle(d)}`, passive: true, score: heard.size, total: d.lines.length, extra: `Đã nghe ${heard.size}/${d.lines.length} câu — ${d.title}` }); } }, '✓ Xong')));
    }

    // ---------- 2. Nói theo & 3. Nhập vai ----------
    function practice() {
      const my = ++session;
      const roleMode = mode === 'role';
      const steps = d.lines.map(l => ({ line: l, mine: !roleMode || l.role === role }));
      const total = steps.filter(s => s.mine).length;
      let engine = engineFor(settings().speechMode);
      let noHear = 0;
      let recConflict = false;
      const shared = srTrackSupported(); // nhận giọng nghe chung luồng micro với ghi âm (Chrome mới)
      const withRec = () => recorderSupported() && (settings().recWithSR ?? recWithSRDefault()) && (shared || !isAndroid()) && !recConflict;
      let i = 0, score = 0, done = 0;
      const correct = [], wrong = [], miss = {};
      const chat = h('div', { class: 'chat' });
      const panel = h('div', { class: 'card rp-panel' });
      const bar = h('div');
      const hud = h('div', { class: 'hud' });
      mount(root, bar, hud, chat, panel,
        h('div', { class: 'row center' }, h('button', { class: 'btn ghost small', onclick: setup }, '↩ Đổi chế độ')));
      next();

      function updateHud() {
        mount(bar, progressBar(done, total));
        mount(hud, h('span', {}, roleMode ? `Bạn là ${d.roles[role]} · câu ${Math.min(done + 1, total)}/${total}` : `Câu ${Math.min(done + 1, total)}/${total}`), h('b', {}, `Đạt: ${score}`));
      }
      function alive() { return my === session; }
      function scroll(el) { el.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }

      async function next() {
        if (!alive()) return;
        updateHud();
        if (i >= steps.length) {
          return api.finish({ score, total, correct, wrong, miss, lessons: [d.lesson], note: `${roleMode ? 'nhập vai' : 'nói theo'} · ${noteTitle(d)}`,
            extra: `${roleMode ? 'Nhập vai ' + d.roles[role] : 'Nói theo'} — ${d.title}${engine === 'sr' ? ' (máy chấm, chỉ tương đối)' : ''}` });
        }
        const { line, mine } = steps[i];
        if (line.brk) chat.append(sceneBreak());
        if (!mine) {
          const b = bubble(line, d, { onclick: () => speakAsync(line.kana, { part: line.part }) });
          b.classList.add('now'); chat.append(b); scroll(b);
          mount(panel, h('p', { class: 'muted center' }, `🔊 ${d.roles[line.role]} đang nói…`),
            h('div', { class: 'row center' }, h('button', { class: 'btn ghost small rp-skip-other', onclick: () => { stopSpeaking(); } }, 'Bỏ qua ⏭')));
          await speakAsync(line.kana, { part: line.part });
          if (!alive()) return;
          await sleep(350);
          if (!alive()) return;
          b.classList.remove('now'); i++;
          return next();
        }
        myTurn(line);
      }

      function myTurn(line) {
        let revealed = !roleMode;
        let best = 0, selfOk = null, tries = 0, heardText = '';
        let b = bubble(line, d, { jp: revealed, mine: true });
        b.classList.add('now'); chat.append(b); scroll(b);
        const reveal = () => {
          if (revealed) return; revealed = true;
          const nb = bubble(line, d, { jp: true, mine: true }); nb.classList.add('now'); b.replaceWith(nb); b = nb;
        };
        const playModel = (slow = false) => speakAsync(line.kana, { part: line.part, slow });
        const result = h('div', { class: 'rp-result', 'aria-live': 'polite' });
        const micBtn = h('button', { class: 'btn primary big mic', type: 'button', onclick: () => attempt() });
        const nextBtn = h('button', { class: 'btn primary rp-next', hidden: true, onclick: () => finishLine() }, 'Tiếp ▶');
        const skipBtn = h('button', { class: 'btn ghost small rp-skip', onclick: () => finishLine() }, 'Bỏ qua');
        const micLabel = () => { micBtn.textContent = engine === 'sr' || engine === 'wsp' ? '🎤 Nói' : engine === 'rec' ? '🎙️ Ghi âm' : '🗣️ Đã nói xong'; };
        micLabel();
        mount(panel,
          h('p', { class: 'center rp-prompt' }, roleMode ? h('span', {}, 'Đến lượt bạn: nói câu ', h('b', {}, `“${line.vi}”`), ' bằng tiếng Nhật') : 'Nghe mẫu rồi nói theo'),
          h('div', { class: 'row center wrap' },
            roleMode ? h('button', { class: 'btn ghost small rp-hint', onclick: e => { reveal(); e.currentTarget.remove(); } }, '💡 Gợi ý') : null,
            h('button', { class: 'btn ghost small rp-model', onclick: () => { reveal(); playModel(); } }, '🔊 Nghe mẫu'),
            h('button', { class: 'btn ghost small', onclick: () => { reveal(); playModel(true); } }, '🐢 Chậm')),
          h('div', { class: 'row center' }, micBtn),
          result,
          h('div', { class: 'row center' }, skipBtn, nextBtn));
        scroll(panel);
        if (!roleMode) playModel();

        function showScore(m, prevBest) {
          heardText = m.heard;
          const s = m.score, g = gradeOf(s);
          const pct = Math.round(s * 100);
          const diff = diffChars(m.kana || m.heard, line.kana);
          const missed = s >= 0.3 ? diff.filter(x => !x.ok).length : 0; // nói khác hẳn thì tô màu không có ích
          mount(result,
            h('div', { class: 'pill big ' + (g === 'good' ? 'ok' : g === 'near' ? 'warn' : 'bad') },
              g === 'good' ? `Tốt lắm! ${pct}%` : g === 'near' ? `Gần đúng ${pct}%` : `Thử lại nhé ${pct}%`),
            h('div', { class: 'muted small' }, 'Máy nghe được: ', h('span', { lang: 'ja' }, `「${m.heard}」`),
              m.kana && normalizeJa(m.kana) !== normalizeJa(m.heard) ? h('span', { lang: 'ja' }, ` → ${m.kana}`) : null),
            missed ? h('div', { class: 'diff-line', lang: 'ja', 'aria-label': 'Câu mẫu, phần đỏ là chỗ máy chưa nghe khớp' },
              diff.map(x => h('span', { class: x.ok ? 'd-ok' : 'd-miss' }, x.ch))) : null,
            missed ? h('div', { class: 'muted small' }, 'Chữ đỏ: chỗ máy chưa nghe khớp, nghe mẫu và nói lại phần đó.') : null,
            prevBest > s ? h('div', { class: 'muted small' }, `Lần tốt nhất: ${Math.round(prevBest * 100)}%`) : null);
          if (g === 'good') sfx.ok(); else if (g === 'retry') sfx.bad();
        }

        // Nút nghe lại bản ghi song song, gắn dưới kết quả chấm.
        async function addPlayback(side) {
          if (!side) return;
          let url;
          try { url = await side.stop(); } catch { return; }
          if (!alive() || !url) return;
          const audio = new Audio(url);
          result.append(h('div', { class: 'row center wrap rp-playback-row' },
            h('button', { class: 'btn ghost small rp-playback', onclick: () => { stopSpeaking(); audio.currentTime = 0; audio.play().catch(() => toast('Không phát được bản ghi')); } }, '▶ Nghe lại mình nói'),
            h('button', { class: 'btn ghost small', onclick: () => { audio.pause(); playModel(); } }, '🔊 Nghe mẫu')));
        }

        function selfGrade(extraButtons = []) {
          skipBtn.hidden = true;
          mount(result,
            h('div', { class: 'row center wrap' }, ...extraButtons,
              h('button', { class: 'btn ok rp-self-ok', onclick: () => { selfOk = true; sfx.ok(); finishLine(); } }, '✓ Nói được'),
              h('button', { class: 'btn bad rp-self-bad', onclick: () => { selfOk = false; finishLine(); } }, '✗ Chưa được')));
        }

        async function attempt() {
          stopSpeaking();
          if (stopper) { stopper(); return; } // bấm lần nữa = dừng
          tries++;
          if (engine === 'sr') {
            // Ghi âm song song để nghe lại giọng mình (nếu máy cho phép dùng micro cho cả hai cùng lúc).
            let side = null;
            stopper = () => {}; // đang bật micro: chặn bấm đúp tạo hai lượt nghe
            micBtn.classList.add('listening'); micBtn.textContent = '👂 Đang bật micro…';
            if (withRec()) { try { side = await startRecording(); } catch { side = null; } }
            if (!alive()) { side?.cancel(); return; }
            const srTrack = shared && side ? side.track.clone() : null;
            const r = startRecognition({ delay: isIOS() ? 400 : 0, track: srTrack }); // iPhone: chờ loa nhả audio sau giọng đọc
            stopper = () => { stopper = () => {}; micBtn.textContent = '⏳ Đang chấm…'; r.stop(); };
            micBtn.classList.add('listening'); micBtn.textContent = '👂 Đang nghe… (chạm để dừng)';
            mount(result, h('p', { class: 'muted small' }, 'Nói câu tiếng Nhật ngay bây giờ…'));
            try {
              const heard = await r.result;
              if (!alive()) return;
              const m = bestMatch(heard, line);
              showScore(m, best);
              best = Math.max(best, m.score);
              await addPlayback(side); side = null;
              reveal();
              if (best >= NEAR) { nextBtn.hidden = false; skipBtn.hidden = true; }
            } catch (e) {
              if (!alive()) return;
              if (e.code === 'no-speech' || e.code === 'aborted') {
                noHear++;
                // Có ghi âm song song mà máy không nhận được tiếng: có thể micro không chia được cho hai việc.
                if (side && e.stage === 'no-audio') { side.cancel(); side = null; recConflict = true; }
                const toRec = () => { engine = recorderSupported() ? 'rec' : 'self'; setSetting('speechMode', 'record'); micLabel(); mount(result, h('p', { class: 'muted small' }, 'Đã chuyển sang ghi âm, tự chấm. Bấm 🎤 để nói.')); };
                mount(result,
                  h('p', { class: 'pill warn' }, e.stage === 'no-audio'
                    ? 'Máy chưa nhận được tiếng từ micro.'
                    : e.stage === 'sound' ? 'Máy nghe có tiếng nhưng chưa nhận ra chữ. Nói to, rõ, sát micro hơn nhé.'
                    : 'Không nghe thấy gì. Bấm 🎤 rồi nói to, rõ hơn nhé.'),
                  recConflict ? h('p', { class: 'muted small' }, 'Có thể máy không cho vừa ghi âm vừa nhận giọng: đã tắt ghi âm để nghe lại trong lượt này. Bấm 🎤 thử lại nhé.') : null,
                  noHear >= 2 && isIOS() ? h('p', { class: 'muted small' }, iosSrHelp()) : null,
                  noHear >= 2 ? h('div', { class: 'row center' }, h('button', { class: 'btn small rp-to-rec', onclick: toRec }, '🎙️ Chuyển sang ghi âm, tự chấm')) : null);
              } else {
                engine = recorderSupported() ? 'rec' : 'self';
                mount(result, h('p', { class: 'pill warn' }, e.code === 'network'
                  ? 'Nhận giọng nói cần mạng. Chuyển sang ghi âm và tự chấm.'
                  : (e.code === 'not-allowed' || e.code === 'service-not-allowed')
                    ? 'Không dùng được nhận giọng nói (chưa cho phép micro hoặc trình duyệt chặn). Chuyển sang ghi âm và tự chấm.'
                    : `Nhận giọng nói lỗi (${e.code}). Chuyển sang ghi âm và tự chấm.`),
                  h('p', { class: 'muted small' }, micHelp()));
              }
            } finally {
              srTrack?.stop();
              stopper = null; micBtn.classList.remove('listening'); micLabel();
              if (side) { const sd = side; side = null; addPlayback(sd); }
            }
            return;
          }
          if (engine === 'wsp') {
            // Ghi âm → nhận dạng bản ghi trong máy (Whisper), nghe lại được.
            let rec, unwatch = () => {};
            try { rec = await startRecording(); } catch (e) {
              if (!alive()) return;
              engine = recognitionSupported() ? 'sr' : 'self'; micLabel();
              mount(result, h('p', { class: 'pill warn' }, e?.name === 'NotAllowedError' ? 'Chưa được phép dùng micro.' : 'Không ghi âm được trên máy này.'), h('p', { class: 'muted small' }, micHelp()));
              return;
            }
            if (!alive()) { rec.cancel(); return; }
            let finished = false;
            const finish = async () => {
              if (finished) return; finished = true;
              unwatch(); stopper = () => {};
              micBtn.textContent = '⏳ Đang chấm…';
              const url = await rec.stop();
              if (!alive()) return;
              mount(result, h('p', { class: 'muted small wsp-status' }, whisperReady() ? 'Đang nhận dạng trong máy…' : `Đang tải bộ nhận giọng (~${whisperMB()} MB, chỉ lần đầu)…`));
              const audio = new Audio(url);
              const extra = () => h('div', { class: 'row center wrap rp-playback-row' },
                h('button', { class: 'btn ghost small rp-playback', onclick: () => { stopSpeaking(); audio.currentTime = 0; audio.play().catch(() => toast('Không phát được bản ghi')); } }, '▶ Nghe lại mình nói'),
                h('button', { class: 'btn ghost small', onclick: () => { audio.pause(); playModel(); } }, '🔊 Nghe mẫu'));
              try {
                const text = await transcribe(rec.blob, pct => { const st = result.querySelector('.wsp-status'); if (st) st.textContent = pct < 100 ? `Đang tải bộ nhận giọng… ${pct}% (chỉ lần đầu)` : 'Đang nhận dạng trong máy…'; });
                if (!alive()) return;
                if (!normalizeJa(text)) {
                  noHear++;
                  mount(result, h('p', { class: 'pill warn' }, 'Máy chưa nghe ra chữ nào. Nghe lại bản ghi xem micro có thu tiếng không, rồi nói to, rõ hơn.'), extra());
                } else {
                  const m = bestMatch([text], line);
                  showScore(m, best); best = Math.max(best, m.score);
                  result.append(extra());
                  reveal();
                  if (best >= NEAR) { nextBtn.hidden = false; skipBtn.hidden = true; }
                }
              } catch (e) {
                if (!alive()) return;
                console.warn('whisper', e);
                engine = recognitionSupported() ? 'sr' : 'rec';
                mount(result, h('p', { class: 'pill warn' }, `Bộ nhận giọng trong máy lỗi (${e?.message || e}). Tạm chuyển sang ${engine === 'sr' ? 'nhận giọng của trình duyệt (không nghe lại được)' : 'ghi âm, tự chấm'}.`), extra());
              } finally {
                stopper = null; micBtn.classList.remove('listening'); micLabel();
              }
            };
            stopper = () => finish();
            unwatch = watchSilence(rec.stream, () => finish(), { idle: 9000 });
            setTimeout(() => finish(), 12000); // giới hạn thời gian ghi (finish() chỉ chạy một lần)
            micBtn.classList.add('listening'); micBtn.textContent = '👂 Đang nghe… (chạm khi nói xong)';
            mount(result, h('p', { class: 'muted small' }, 'Nói câu tiếng Nhật ngay bây giờ… (im lặng một chút là tự dừng)'));
            return;
          }
          if (engine === 'rec') {
            let rec;
            try { rec = await startRecording(); }
            catch (e) {
              if (!alive()) return;
              engine = 'self'; micLabel();
              mount(result, h('p', { class: 'pill warn' }, e?.name === 'NotAllowedError' ? 'Chưa được phép dùng micro.' : 'Không ghi âm được trên máy này.'),
                h('p', { class: 'muted small' }, micHelp()), h('p', { class: 'muted small' }, 'Bạn vẫn có thể nói to theo mẫu rồi tự chấm.'));
              selfGradeAfter();
              return;
            }
            if (!alive()) { rec.cancel(); return; }
            let auto;
            const stopRec = async () => {
              clearTimeout(auto); stopper = null; micBtn.classList.remove('listening'); micLabel();
              const url = await rec.stop();
              if (!alive()) return;
              reveal();
              const audio = new Audio(url);
              selfGrade([
                h('button', { class: 'btn ghost small rp-playback', onclick: () => { stopSpeaking(); audio.currentTime = 0; audio.play().catch(() => toast('Không phát được bản ghi')); } }, '▶ Nghe mình nói')]);
              micBtn.textContent = '🎙️ Ghi lại';
            };
            stopper = () => { stopRec(); };
            micBtn.classList.add('listening'); micBtn.textContent = '⏹ Dừng ghi';
            mount(result, h('p', { class: 'muted small' }, 'Đang ghi âm… nói xong thì bấm Dừng.'));
            auto = setTimeout(() => stopper?.(), Math.min(15000, 3000 + line.kana.length * 250));
            return;
          }
          // Không có micro: tự chấm.
          reveal();
          selfGradeAfter();
        }
        function selfGradeAfter() {
          selfGrade();
        }

        function finishLine() {
          stopSpeaking(); stopper?.(); stopper = null;
          const ok = selfOk ?? (best >= NEAR);
          if (ok) { score++; correct.push(line.id); } else {
            wrong.push(line.id);
            // Hội thoại sách: không lưu câu nói (lịch sử được gửi lên server, nội dung sách chỉ ở trên máy).
            miss[line.id] = { y: selfOk === false ? 'tự chấm: chưa nói được' : !tries ? 'bỏ qua, chưa nói' : d.source !== 'book' && heardText ? `máy nghe được 「${heardText}」` : 'máy nghe chưa khớp' };
          }
          reveal();
          b.classList.remove('now');
          b.classList.add(ok ? 'passed' : 'missed');
          void tries;
          done++; i++;
          next();
        }
      }
    }

    function voiceNote() {
      const n = dialogVoiceCount();
      return h('span', { class: 'muted small' }, n >= 2 ? `🔊 ${n} giọng` : n === 1 ? '🔊 1 giọng (đổi cao độ theo vai)' : '');
    }
  },
};

function iosSrHelp() {
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  return (standalone ? 'Bạn đang mở app từ màn hình chính: nhận giọng nói trên iPhone ở chế độ này hay lỗi, hãy thử mở trang trong Safari. ' : '')
    + 'Kiểm tra iPhone: Cài đặt → Cài đặt chung → Bàn phím → bật "Đọc chính tả" (Dictation); có mạng; không đang gọi điện hay dùng micro ở app khác. Vẫn không được thì dùng chế độ ghi âm, tự chấm.';
}
