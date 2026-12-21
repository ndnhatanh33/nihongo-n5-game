// Máy chủ thử trên máy: phục vụ app tĩnh + chạy các hàm /api giống Vercel.
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node tests/dev-server.mjs [cổng=8090]
// Tuỳ chọn GATEWAY=1: mở thêm cổng 54321 làm "cửa" Supabase (định tuyến /auth/v1 → GoTrue :9999,
// /rest/v1 → PostgREST :3000, có CORS) để test với GoTrue/PostgREST chạy bằng Docker.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = +(process.argv[2] || 8090);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.onnx': 'application/octet-stream', '.mp3': 'audio/mpeg' };

function vercelRes(res) {
  res.status = c => { res.statusCode = c; return res; };
  res.json = o => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
  return res;
}
const readBody = req => new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => r(b)); });

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) {
      const file = path.join(ROOT, url.pathname.replace(/\/$/, '') + '.js');
      if (!file.startsWith(path.join(ROOT, 'api')) || path.basename(file).startsWith('_')) { res.statusCode = 404; return res.end(); }
      const mod = await import(pathToFileURL(file).href);
      const raw = await readBody(req);
      req.body = raw ? (() => { try { return JSON.parse(raw); } catch { return raw; } })() : {};
      return mod.default(req, vercelRes(res));
    }
    let p = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!p.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
    if ((await stat(p).catch(() => null))?.isDirectory()) p = path.join(p, 'index.html');
    const data = await readFile(p);
    res.setHeader('Content-Type', TYPES[path.extname(p)] || 'application/octet-stream');
    res.end(data);
  } catch (e) {
    if (e.code === 'ENOENT') { res.statusCode = 404; return res.end('not found'); }
    console.error(e); res.statusCode = 500; res.end('error');
  }
}).listen(PORT, () => console.log(`App: http://localhost:${PORT}/`));

if (process.env.GATEWAY) {
  const route = p => p.startsWith('/auth/v1') ? { port: 9999, path: p.slice('/auth/v1'.length) || '/' } : p.startsWith('/rest/v1') ? { port: 3000, path: p.slice('/rest/v1'.length) || '/' } : null;
  http.createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Access-Control-Allow-Headers', req.headers['access-control-request-headers'] || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Content-Range, X-Total-Count');
    if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
    const t = route(req.url);
    if (!t) { res.statusCode = 404; return res.end(); }
    const up = http.request({ host: '127.0.0.1', port: t.port, path: t.path, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${t.port}` } }, r => {
      res.statusCode = r.statusCode;
      for (const [k, v] of Object.entries(r.headers)) if (!/^access-control/i.test(k)) res.setHeader(k, v);
      r.pipe(res);
    });
    up.on('error', () => { res.statusCode = 502; res.end(); });
    req.pipe(up);
  }).listen(54321, () => console.log('Gateway Supabase: http://localhost:54321'));
}
