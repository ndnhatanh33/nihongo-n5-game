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

const err = (code, msg) => Object.assign(new Error(msg || code), { code });

// Trả về { result: Promise<string[]>, stop() }. Lỗi có .code: no-speech, not-allowed, network, ...
// Lỗi no-speech có thêm .stage: 'no-audio' (không nhận được tiếng từ micro), 'sound' (có âm thanh
// nhưng không ra chữ), để báo người dùng cụ thể hơn.
// iPhone (Safari): kết quả cuối đôi khi không về trước onend, nên bật interimResults và giữ kết
// quả tạm làm dự phòng; khi hết giờ thì stop() (không abort) để còn nhận kết quả cuối.
export function startRecognition({ lang = 'ja-JP', timeout = 12000, delay = 0 } = {}) {
  let rec, timer, grace, startTimer, done = false;
  let finish, softStop;
  const stage = { audio: false, sound: false };
  const result = new Promise((resolve, reject) => {
    let finals = [], interim = [];
    finish = e => {
      if (done) return;
      done = true;
      clearTimeout(timer); clearTimeout(grace); clearTimeout(startTimer);
      try { rec?.abort(); } catch { /* */ }
      const heard = finals.length ? finals : interim;
      if (e && !heard.length) reject(e);
      else if (heard.length) resolve(heard);
      else reject(Object.assign(err('no-speech'), { stage: stage.sound ? 'sound' : stage.audio ? 'audio' : 'no-audio' }));
    };
    softStop = () => {
      try { rec?.stop(); } catch { /* */ }
      clearTimeout(grace);
      grace = setTimeout(() => finish(), 1500); // chờ kết quả cuối sau stop()
    };
    try {
      const SR = getSR();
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
      rec.onerror = e => finish(err(e.error || 'error'));
      rec.onend = () => finish();
      timer = setTimeout(softStop, timeout);
      const go = () => { if (done) return; try { rec.start(); } catch (e) { finish(err('start-failed', e.message)); } };
      if (delay) startTimer = setTimeout(go, delay); else go();
    } catch (e) {
      finish(err('start-failed', e.message));
    }
  });
  return { result, stop: () => { if (done) return; clearTimeout(startTimer); if (!rec) return finish(); softStop(); } };
}

// ---------- Ghi âm ----------
export const recorderSupported = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof window.MediaRecorder !== 'undefined';

// Trả về { stop(): Promise<url>, cancel() }. Ném lỗi NotAllowedError nếu không được dùng micro.
export async function startRecording() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const mime = ['audio/webm', 'audio/mp4', 'audio/ogg'].find(t => window.MediaRecorder.isTypeSupported?.(t));
  const rec = new window.MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks = [];
  rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  const release = () => stream.getTracks().forEach(t => t.stop());
  const done = new Promise(resolve => {
    rec.onstop = () => { release(); resolve(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || mime || 'audio/webm' }))); };
  });
  rec.start();
  return {
    stop: () => { if (rec.state !== 'inactive') rec.stop(); return done; },
    cancel: () => { try { if (rec.state !== 'inactive') rec.stop(); } catch { /* */ } release(); },
  };
}

export function micHelp() {
  return 'Cấp lại quyền micro — iPhone: Cài đặt → (Ứng dụng →) Safari → Micro → Cho phép. Android Chrome: chạm biểu tượng bên trái thanh địa chỉ → Quyền → Micro.';
}
