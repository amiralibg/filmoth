import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const HERE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.wav': 'audio/wav' };

// Serves the stage and one film folder on this computer only.
export function serve(filmDir, { port = 0, handle } = {}) {
  const roots = { stage: path.join(HERE, 'stage'), studio: path.join(HERE, 'studio'), src: path.join(HERE, 'src'), lib: path.join(path.dirname(createRequire(import.meta.url).resolve('mediabunny'))) };
  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'); const host = (req.headers.host || '').split(':')[0];
    if (host !== '127.0.0.1' && host !== 'localhost') { res.writeHead(403).end(); return; } // a website cannot reach in through DNS tricks
    try { if (handle && (await handle(req, res, u))) return; } catch (e) { res.writeHead(500, { 'content-type': 'application/json' }).end(JSON.stringify({ error: e.message })); return; }
    const [, top, ...rest] = decodeURIComponent(u.pathname).split('/'); const root = top === 'film' ? (typeof filmDir === 'function' ? filmDir() : filmDir) : roots[top]; if (!root) { res.writeHead(404).end(); return; }
    let f = path.join(root, rest.join('/') || 'index.html'); if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
    fs.stat(f, (err, st) => {
      if (err || !st.isFile()) { res.writeHead(404).end(); return; } const h = { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' }; const r = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
      if (r) { const a = +r[1], b = r[2] ? +r[2] : st.size - 1; res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(res); } else { res.writeHead(200, { ...h, 'content-length': st.size }); fs.createReadStream(f).pipe(res); }
    });
  });
  return new Promise((ok) => srv.listen(port, '127.0.0.1', () => ok({ port: srv.address().port, url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() })));
}
