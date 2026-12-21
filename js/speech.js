// Luyện nói: nhận giọng nói (nếu trình duyệt có), ghi âm, và chấm độ giống câu mẫu.
import { toHiragana } from './romaji.js';
import { readingsOf, lineDict } from './reading.js';

// ---------- Chấm điểm (hàm thuần, test được bằng Node) ----------
// Chuẩn hoá: katakana → hiragana, chữ/số toàn góc → bán góc, bỏ dấu câu, dấu cách, dấu kéo dài.
export function normalizeJa(s) {
  return toHiragana(String(s ?? '').normalize('NFKC'))
    .toLowerCase()
    .replace(/[\s、。,.?!？！「」『』…・~～〜ー\-"'()（）:;：；]/g, '');
}

export function levenshtein(a, b) {
  const x = [...a], y = [...b];
  if (!x.length) return y.length;
  if (!y.length) return x.length;
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[y.length];
}

// 0..1: 1 là giống hệt.
export function similarity(a, b) {
  const x = normalizeJa(a), y = normalizeJa(b);
  if (!x && !y) return 1;
  if (!x || !y) return 0;
  return 1 - levenshtein(x, y) / Math.max([...x].length, [...y].length);
}

// So các câu máy nghe được với câu mẫu. Mỗi câu nghe được đổi về kana (số, chữ Hán theo chính câu mẫu
// và từ vựng của app) rồi so với dạng kana; cũng so trực tiếp với dạng chữ Hán. Lấy điểm cao nhất.
export function scoreSpeech(heard, line) {
  return bestMatch(heard, line).score;
}
export function bestMatch(heard, line) {
  const local = lineDict(line);
  const targets = [line.kana, line.text].filter(Boolean);
  let best = { score: 0, heard: '', kana: '' };
  for (const h of [].concat(heard || [])) {
    for (const t of targets) { const sc = similarity(h, t); if (sc > best.score) best = { score: sc, heard: h, kana: '' }; }
    for (const r of readingsOf(h, local)) {
      const sc = similarity(r, line.kana);
      if (sc > best.score || (sc === best.score && !best.kana)) best = { score: sc, heard: h, kana: r };
    }
  }
  return best;
}

// Tô màu câu mẫu theo phần đã nói khớp: trả về [{ ch, ok }] trên chuỗi kana chuẩn hoá của câu mẫu.
export function diffChars(said, target) {
  const a = [...normalizeJa(said)], b = [...normalizeJa(target)];
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0;
  while (j < b.length) {
    if (i < a.length && a[i] === b[j]) { out.push({ ch: b[j], ok: true }); i++; j++; }
    else if (i < a.length && dp[i + 1][j] >= dp[i][j + 1]) i++;
    else { out.push({ ch: b[j], ok: false }); j++; }
  }
  return out;
}

export const GOOD = 0.8, NEAR = 0.5;
export const gradeOf = s => s >= GOOD ? 'good' : s >= NEAR ? 'near' : 'retry';

// ---------- Nhận giọng nói ----------
const getSR = () => typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
export const recognitionSupported = () => !!getSR();

export const isIOS = () => typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const isAndroid = () => typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

// Chrome mới cho máy nhận giọng nghe từ một MediaStreamTrack (start(track)): mở micro MỘT lần, vừa ghi âm
// vừa nhận giọng trên cùng luồng → hết tranh micro trên Android. Dò bằng cách gọi start('x'):
// trình duyệt có hỗ trợ sẽ báo TypeError (sai kiểu tham số) mà không bật micro. (Theo app tfl-basic.)
let trackOK = null;
export function srTrackSupported() {
  if (trackOK !== null) return trackOK;
  const SR = getSR();
  if (!SR) return (trackOK = false);
  const r = new SR();
  try { r.start('x'); trackOK = false; try { r.abort(); } catch { /* */ } } // không báo lỗi → bản cũ, đã bật micro: tắt ngay
  catch (e) { trackOK = e instanceof TypeError || e?.name === 'TypeError'; }
  return trackOK;
}
// Mặc định có ghi âm để nghe lại không: Android chỉ bật khi dùng chung được micro.
export const recWithSRDefault = () => !isAndroid() || srTrackSupported();

const err = (code, msg) => Object.assign(new Error(msg || code), { code });

// Trả về { result: Promise<string[]>, stop() }. Lỗi có .code: no-speech, not-allowed, network, ...
// Lỗi no-speech có thêm .stage: 'no-audio' (không nhận được tiếng từ micro), 'sound' (có âm thanh
// nhưng không ra chữ), để báo người dùng cụ thể hơn.
// Xử lý riêng cho iPhone (Safari), nơi nhận giọng lúc được lúc không:
// - Kết quả cuối đôi khi không về trước onend: bật interimResults, giữ kết quả tạm làm dự phòng.
// - Hết giờ hay bấm dừng thì stop() (không abort) để còn nhận kết quả cuối.
// - Lượt nghe mới bật quá sát lượt trước (hoặc sát giọng đọc mẫu) hay bị tắt ngay mà không thu tiếng:
//   giữ khoảng nghỉ tối thiểu giữa hai lượt, và nếu lượt nghe tắt ngay không nhận được âm thanh
//   thì tự bật lại một lần.
let lastEndAt = 0;
export function startRecognition({ lang = 'ja-JP', timeout = 12000, delay = 0, minGap = 700, retries = 1, track = null } = {}) {
  let rec = null, timer, grace, startTimer, done = false, userStopped = false, active = false;
  let finish, softStop;
  const stage = { audio: false, sound: false };
  const result = new Promise((resolve, reject) => {
    let finals = [], interim = [];
    finish = e => {
      if (done) return;
      done = true;
      clearTimeout(timer); clearTimeout(grace); clearTimeout(startTimer);
      if (active) { try { rec.abort(); } catch { /* */ } active = false; lastEndAt = Date.now(); }
      const heard = finals.length ? finals : interim;
      if (e && !heard.length) reject(e);
      else if (heard.length) resolve(heard);
      else reject(Object.assign(err('no-speech'), { stage: stage.sound ? 'sound' : stage.audio ? 'audio' : 'no-audio' }));
    };
    softStop = () => {
      if (active) { try { rec.stop(); } catch { /* */ } }
      clearTimeout(grace);
      grace = setTimeout(() => finish(), active ? 1500 : 0); // chờ kết quả cuối sau stop()
    };
    const SR = getSR();
    if (!SR) { finish(err('start-failed', 'no SpeechRecognition')); return; }
    const begin = left => {
      if (done) return;
      const startedAt = Date.now();
      try {
        rec = new SR();
        rec.lang = lang;
        rec.interimResults = true;
        rec.continuous = false;
        rec.maxAlternatives = 5;
        rec.onaudiostart = () => { stage.audio = true; };
        rec.onsoundstart = rec.onspeechstart = () => { stage.audio = stage.sound = true; };
        rec.onresult = e => {
          const f = [], t = [];
          for (let i = 0; i < e.results.length; i++) {
            const r = e.results[i];
            for (let k = 0; k < r.length; k++) {
              const tr = r[k]?.transcript?.trim();
              if (tr) (r.isFinal ? f : t).push(tr);
            }
          }
          stage.audio = stage.sound = true;
          if (t.length) interim = t;
          if (f.length) { finals = f; finish(); }
        };
        let lastErr = null;
        rec.onerror = e => {
          lastErr = err(e.error || 'error');
          // Lỗi không thử lại được (chặn micro, mất mạng…): báo ngay, không chờ onend.
          if (!['no-speech', 'aborted', 'audio-capture'].includes(lastErr.code)) finish(lastErr);
        };
        rec.onend = () => {
          active = false; lastEndAt = Date.now();
          const quick = Date.now() - startedAt < 2500;
          const silent = !stage.audio && !finals.length && !interim.length;
          const retryable = !lastErr || ['no-speech', 'aborted', 'audio-capture'].includes(lastErr.code);
          if (!done && !userStopped && left > 0 && quick && silent && retryable) {
            clearTimeout(timer); startTimer = setTimeout(() => begin(left - 1), minGap); // tắt ngay mà chưa thu tiếng: bật lại
            return;
          }
          finish(finals.length || interim.length ? null : lastErr && lastErr.code !== 'no-speech' ? lastErr : null);
        };
        if (track && track.readyState === 'live') rec.start(track); else rec.start();
        active = true;
        clearTimeout(timer); timer = setTimeout(() => { userStopped = true; softStop(); }, timeout); // tính từ lúc thật sự bật micro
      } catch (e) {
        finish(err('start-failed', e.message));
      }
    };
    const wait = Math.max(delay, lastEndAt + minGap - Date.now(), 0);
    if (wait) startTimer = setTimeout(() => begin(retries), wait); else begin(retries);
  });
  return {
    result,
    stop: () => { if (done) return; userStopped = true; clearTimeout(startTimer); if (!active) return finish(); softStop(); },
  };
}

// ---------- Ghi âm ----------
export const recorderSupported = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined';

// Trả về { blob, stream, track, stop(): Promise<url>, cancel() }; blob có sau khi stop().
// Ném lỗi NotAllowedError nếu không được dùng micro.
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(t => window.MediaRecorder.isTypeSupported?.(t));
  const rec = new window.MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const release = () => stream.getTracks().forEach(t => t.stop());
  const out = { blob: null };
  const done = new Promise(resolve => {
    rec.onstop = () => { release(); out.blob = new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }); resolve(URL.createObjectURL(out.blob)); };
  });
  rec.start();
  return Object.assign(out, {
    stream,
    track: stream.getAudioTracks()[0],
    stop: () => { if (rec.state !== 'inactive') rec.stop(); return done; },
    cancel: () => { try { if (rec.state !== 'inactive') rec.stop(); } catch { /* */ } release(); },
  });
}

// Tự dừng khi người nói im lặng: gọi onSilence() sau `quiet` ms yên lặng tiếp sau lúc đã có tiếng nói,
// hoặc sau `idle` ms nếu chưa nói gì. Trả về hàm huỷ.
export function watchSilence(stream, onSilence, { quiet = 1300, idle = 7000, level = 0.02 } = {}) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return () => {};
  const ac = new AC();
  const an = ac.createAnalyser(); an.fftSize = 1024;
  ac.createMediaStreamSource(stream).connect(an);
  const data = new Float32Array(an.fftSize);
  let spoke = false, lastLoud = performance.now(); const t0 = lastLoud;
  const iv = setInterval(() => {
    an.getFloatTimeDomainData(data);
    let sum = 0; for (const v of data) sum += v * v;
    const rms = Math.sqrt(sum / data.length), now = performance.now();
    if (rms > level) { spoke = true; lastLoud = now; }
    if ((spoke && now - lastLoud > quiet) || (!spoke && now - t0 > idle)) { stop(); onSilence(spoke); }
  }, 100);
  let closed = false;
  const stop = () => { clearInterval(iv); if (!closed) { closed = true; ac.close?.().catch?.(() => {}); } };
  return stop;
}

export function micHelp() {
  return 'Cấp lại quyền micro — iPhone: Cài đặt → (Ứng dụng →) Safari → Micro → Cho phép. Android Chrome: chạm biểu tượng bên trái thanh địa chỉ → Quyền → Micro.';
}
