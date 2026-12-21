// Nhận giọng nói tiếng Nhật NGAY TRONG MÁY bằng Whisper (transformers.js + onnxruntime-web, chạy WebAssembly).
// Cách làm theo app tfl-basic: dùng khi trình duyệt không cho vừa ghi âm vừa nhận giọng (Chrome Android)
// hoặc không có nhận giọng nói. Ghi âm một lần → nghe lại được → nhận dạng bản ghi.
// Mô hình và thư viện nằm trong /vendor (tải từ chính app, giọng nói không gửi đi đâu).
// Hai mô hình đa ngôn ngữ (bản tiếng Anh tiny.en của tfl-basic không nghe được tiếng Nhật):
//   tiny: nhẹ, nhanh; base: nặng hơn, nghe tiếng Nhật chính xác hơn.
import { settings } from './storage.js';

const BASE = new URL('../vendor/', import.meta.url).href;
const LIB = [
  ['ort/ort-wasm-simd-threaded.asyncify.mjs', 53057],
  ['ort/ort-wasm-simd-threaded.asyncify.wasm', 26861777],
  ['transformers/transformers.min.js', 587917],
];
const MODEL_SIZES = {
  tiny: [2243, 3772, 339, 2480466, 282683, 10124990, 30719241],
  base: [2243, 3832, 339, 2480466, 282682, 23201314, 53693315],
};
const MODEL_PARTS = ['config.json', 'generation_config.json', 'preprocessor_config.json', 'tokenizer.json', 'tokenizer_config.json',
  'onnx/encoder_model_quantized.onnx', 'onnx/decoder_model_merged_quantized.onnx'];
export const MODELS = {
  tiny: { id: 'onnx-community/whisper-tiny', name: 'Nhẹ (tiny)', note: 'tải nhanh, chấm nhanh; đôi khi nghe sai câu dài' },
  base: { id: 'onnx-community/whisper-base', name: 'Chính xác (base)', note: 'nghe tiếng Nhật tốt hơn; máy yếu mất 5–10 giây mỗi câu' },
};
export const currentModel = () => (settings().whisperModel === 'base' ? 'base' : 'tiny');
const filesOf = m => [...LIB.map(([f, s]) => [f, s]), ...MODEL_PARTS.map((p, i) => [`whisper/${MODELS[m].id}/${p}`, MODEL_SIZES[m][i]])];
const totalOf = m => filesOf(m).reduce((a, [, s]) => a + s, 0);
export const whisperMB = (m = currentModel()) => Math.round(totalOf(m) / 1048576);
const VENDOR_CACHE = 'n5-vendor-v1'; // trùng tên cache /vendor/ trong sw.js (khoá theo pathname)

export const whisperSupported = () => typeof WebAssembly === 'object' && typeof window !== 'undefined'
  && !!(window.AudioContext || window.webkitAudioContext) && typeof window.MediaRecorder !== 'undefined';

let pipe = null, pipeModel = null, loading = null;
export const whisperReady = () => !!pipe && pipeModel === currentModel();

// ---- Tải trước về máy (Cài đặt) ----
// Trạng thái giữ ở cấp module: sang trang khác vẫn tải tiếp. File nào đã có trong cache thì bỏ qua,
// nên đóng app giữa chừng thì lần sau bấm lại chỉ tải phần còn thiếu.
export const dl = { model: null, status: 'idle', pct: 0, done: 0, total: 0, error: '' };
const listeners = new Set();
export const onDownload = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach(fn => { try { fn(dl); } catch { /* */ } });
const keyOf = f => new URL(BASE + f).pathname;

export async function whisperDownloaded(m = currentModel()) {
  if (dl.model === m && dl.status === 'done') return true;
  if (typeof caches === 'undefined') return false;
  try {
    const c = await caches.open(VENDOR_CACHE);
    const hits = await Promise.all(filesOf(m).map(([f]) => c.match(keyOf(f))));
    const ok = hits.every(Boolean);
    if (ok && dl.status !== 'loading') Object.assign(dl, { model: m, status: 'done', pct: 100, done: totalOf(m), total: totalOf(m) });
    else if (!ok && dl.status !== 'loading' && dl.model !== m) Object.assign(dl, { model: m, status: 'idle', pct: 0, done: 0, total: totalOf(m) });
    return ok;
  } catch { return false; }
}

let dlPromise = null;
export function downloadWhisper(m = currentModel()) {
  if (dlPromise) return dlPromise;
  dlPromise = (async () => {
    if (typeof caches === 'undefined') throw new Error('Trình duyệt không hỗ trợ lưu cache');
    const files = filesOf(m);
    Object.assign(dl, { model: m, status: 'loading', error: '', done: 0, pct: 0, total: totalOf(m) }); emit();
    const c = await caches.open(VENDOR_CACHE);
    for (const [f, size] of files) {
      const key = keyOf(f);
      if (await c.match(key)) { dl.done += size; dl.pct = Math.round(dl.done / dl.total * 100); emit(); continue; }
      const res = await fetch(BASE + f, { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status} (${f.split('/').pop()})`);
      const reader = res.body.getReader(), parts = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); got += value.length;
        dl.pct = Math.min(99, Math.round((dl.done + got) / dl.total * 100)); emit();
      }
      await c.put(key, new Response(new Blob(parts), { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } }));
      dl.done += size;
    }
    dl.status = 'done'; dl.pct = 100; emit();
  })().catch(e => { dl.status = 'error'; dl.error = e?.message || String(e); emit(); throw e; })
    .finally(() => { dlPromise = null; });
  return dlPromise;
}

// onProgress(pct 0–100)
export function loadWhisper(onProgress) {
  const m = currentModel();
  if (pipe && pipeModel === m) return Promise.resolve(pipe);
  if (loading && loading.model === m) return loading;
  const job = (async () => {
    const T = await import(BASE + 'transformers/transformers.min.js');
    T.env.allowRemoteModels = false;
    T.env.allowLocalModels = true;
    T.env.localModelPath = new URL(BASE).pathname + 'whisper/'; // phải là đường dẫn, không phải URL http(s)
    T.env.useBrowserCache = false; // service worker đã cache /vendor/
    T.env.backends.onnx.wasm.wasmPaths = { mjs: BASE + 'ort/ort-wasm-simd-threaded.asyncify.mjs', wasm: BASE + 'ort/ort-wasm-simd-threaded.asyncify.wasm' };
    T.env.backends.onnx.wasm.numThreads = 1; // không cần cross-origin isolation (GitHub Pages không đặt được header)
    const files = {};
    const progress_callback = p => {
      if (p.status === 'progress' && p.total) {
        files[p.file] = [p.loaded, p.total];
        const [l, t] = Object.values(files).reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
        onProgress?.(Math.round(l / t * 100));
      }
    };
    // Dựng từng phần (pipeline() tự dò file theo danh sách trên Hugging Face, không hợp khi chạy offline)
    const id = MODELS[m].id, opt = { progress_callback };
    const [tokenizer, processor, model] = await Promise.all([
      T.AutoTokenizer.from_pretrained(id, opt),
      T.AutoProcessor.from_pretrained(id, opt),
      T.WhisperForConditionalGeneration.from_pretrained(id, { ...opt, dtype: 'q8', device: 'wasm' }),
    ]);
    if (pipe && pipeModel !== m) try { await pipe.dispose?.(); } catch { /* */ }
    pipe = new T.AutomaticSpeechRecognitionPipeline({ task: 'automatic-speech-recognition', model, tokenizer, processor });
    pipeModel = m;
    onProgress?.(100);
    return pipe;
  })().catch(e => { loading = null; throw e; });
  job.model = m;
  loading = job;
  return job;
}

// Bản ghi (Blob webm/mp4/ogg) hoặc AudioBuffer → Float32Array 16 kHz mono
export async function toPCM16k(input) {
  let buf = input;
  if (!(typeof AudioBuffer !== 'undefined' && input instanceof AudioBuffer)) {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC();
    try { buf = await ac.decodeAudioData(await input.arrayBuffer()); } finally { ac.close?.(); }
  }
  const len = Math.max(1, Math.ceil(buf.duration * 16000));
  const off = new OfflineAudioContext(1, len, 16000);
  const src = off.createBufferSource(); src.buffer = buf; src.connect(off.destination); src.start();
  return (await off.startRendering()).getChannelData(0);
}

// Bỏ chú thích kiểu [音楽], (拍手), ♪ mà Whisper hay sinh ra khi không có tiếng nói.
export const cleanText = s => String(s || '').replace(/\[[^\]]*\]|\([^)]*\)|（[^）]*）|♪/g, ' ').replace(/\s+/g, ' ').trim();

// Nhận dạng tiếng Nhật → chuỗi chữ
export async function transcribe(input, onProgress) {
  const p = await loadWhisper(onProgress);
  const pcm = await toPCM16k(input);
  const out = await p(pcm, { language: 'japanese', task: 'transcribe' });
  return cleanText(out?.text);
}
