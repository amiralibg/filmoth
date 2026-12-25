import fs from 'node:fs/promises'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { serve } from './server.js'; import { scout } from './scout.js'; import { direct } from './direct.js'; import { render } from './render.js'; import { score, wav } from './score.js'; import { STYLES, STYLE_KEYS } from '../stage/styles.js'; import { caption } from './captions.js'; import { FriendlyError } from './browser.js';

export const cleanUrl = (s) => { s = String(s || '').trim(); if (!s) throw new FriendlyError('Give Otto a website address, like yoursite.com.'); if (!/^[a-z]+:\/\//i.test(s)) s = (/^(localhost|127\.|0\.0\.0\.0|\[?::1|[^/]*\.local\b|192\.168\.|10\.)/i.test(s) || /^[^/.]+:\d+/.test(s) ? 'http://' : 'https://') + s; let u; try { u = new URL(s); } catch { throw new FriendlyError(`"${s}" does not look like a website address.`); } if (!/^https?:$/.test(u.protocol)) throw new FriendlyError('Otto only films websites (http or https).'); if (!u.hostname.includes('.') && u.hostname !== 'localhost') throw new FriendlyError(`"${u.hostname}" is missing its ending. Did you mean ${u.hostname}.com?`); return u.href; };
export const folderFor = (url, base) => path.join(base, new URL(url).host.replace(/[^a-z0-9.-]/gi, '-') + (new URL(url).pathname.replace(/\/+$/, '').replace(/[^a-z0-9]+/gi, '-').slice(0, 30)));

export async function shoot(url, base, opt, say) {
  const dir = folderFor(url, base); await fs.mkdir(dir, { recursive: true }); const seen = await scout(url, dir, say, opt); const film = direct(seen, opt); if (opt.credit === false) film.credit = false; if (opt.otto) film.otto = true;
  await fs.writeFile(path.join(dir, 'scout.json'), JSON.stringify(seen)); await fs.writeFile(path.join(dir, 'film.json'), JSON.stringify(film, null, 2)); await fs.writeFile(path.join(dir, 'first-cut.json'), JSON.stringify(film, null, 2)); return { dir, film };
}
export const outName = (film, base) => path.join(base, `${film.host.replace(/[^a-z0-9.-]/gi, '-')}-${(STYLES[film.style] || STYLES.bold).name.toLowerCase()}-${film.format}.mp4`);
export const openThing = (t) => { const [c, a] = process.platform === 'darwin' ? ['open', [t]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', t]] : ['xdg-open', [t]]; try { spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); } catch {} };

// The cutting room: a page on this computer where the film can be changed before it is rendered.
export async function studio(base, opt = {}) {
  let dir = opt.dir || null, job = null, abort = null; const read = async (req) => { let s = ''; for await (const c of req) { s += c; if (s.length > 5e6) throw new Error('Too much data.'); } return s ? JSON.parse(s) : {}; };
  const start = (kind, fn) => { if (job && !job.done) throw new FriendlyError('Otto is still busy with the last job.'); const j = (job = { kind, text: '', k: 0, done: false, error: null, result: null }); fn(j).then((r) => (j.result = r), (e) => (j.error = e instanceof FriendlyError ? e.message : `Something went wrong: ${e.message}`)).finally(() => (j.done = true)); return j; };
  const steps = ['open', 'read', 'hero', 'walk', 'section', 'live', 'scroll', 'phone', 'fonts'];
  const shootJob = (raw, o = {}) => { const url = cleanUrl(raw); return start('shoot', async (j) => { j.text = caption('open'); const r = await shoot(url, base, { ...opt, ...o }, (k, v) => { j.text = caption(k, v); j.k = Math.max(j.k, (steps.indexOf(k) + 1) / 10); }); dir = r.dir; return { host: r.film.host }; }); };
  let me = ''; const srv = await serve(() => dir, { port: opt.port || 0, handle: async (req, res, u) => {
    if (u.pathname === '/') { res.writeHead(302, { location: '/studio/index.html' }).end(); return true; } if (!u.pathname.startsWith('/api/') && !u.pathname.startsWith('/out/')) return false;
    const json = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)); return true; };
    if (req.method === 'POST' && req.headers.origin !== me) return json({ error: 'Only the cutting room may ask for that.' }, 403);
    try {
      if (u.pathname === '/api/state') return json({ film: dir ? JSON.parse(await fs.readFile(path.join(dir, 'film.json'), 'utf8')) : null, job });
      if (u.pathname === '/api/job') return json(job || {});
      if (u.pathname === '/api/shoot') { const b = await read(req); return json(shootJob(b.url, { dark: !!b.dark, ...(STYLE_KEYS.includes(b.style) && { style: b.style }) })); }
      if (u.pathname === '/api/film') { const f = await read(req); if (f.made !== 'filmoth' || !dir) return json({ error: 'That is not a film.' }, 400); await fs.writeFile(path.join(dir, 'film.json'), JSON.stringify(f, null, 2)); return json({ ok: 1 }); }
      if (u.pathname === '/api/reset') { const f = JSON.parse(await fs.readFile(path.join(dir, 'first-cut.json'), 'utf8')); await fs.writeFile(path.join(dir, 'film.json'), JSON.stringify(f, null, 2)); return json({ film: f }); }
      if (u.pathname === '/api/music') { const f = JSON.parse(await fs.readFile(path.join(dir, 'film.json'), 'utf8')); const b = wav(score(f)); res.writeHead(200, { 'content-type': 'audio/wav', 'content-length': b.length, 'cache-control': 'no-store' }).end(b); return true; }
      if (u.pathname === '/api/render') { const f = JSON.parse(await fs.readFile(path.join(dir, 'film.json'), 'utf8')), out = outName(f, base); abort = new AbortController(); return json(start('render', async (j) => { const r = await render(dir, out, { signal: abort.signal, onProgress: (k) => { j.k = k; j.text = caption('render', Math.round(k * 100) + '%'); } }); return { ...r, name: path.basename(out), out: path.resolve(out) }; })); }
      if (u.pathname === '/api/stop') { abort?.abort(); return json({ ok: 1 }); }
      if (u.pathname === '/api/reveal') { openThing(base); return json({ ok: 1 }); }
      if (u.pathname.startsWith('/out/')) { const n = path.basename(decodeURIComponent(u.pathname)), f = path.join(base, n); if (!/\.mp4$/.test(n)) return json({}, 404); const st = await fs.stat(f).catch(() => null); if (!st) return json({}, 404); const r = /bytes=(\d+)-(\d*)/.exec(req.headers.range || ''), a = r ? +r[1] : 0, b = r && r[2] ? +r[2] : st.size - 1; res.writeHead(r ? 206 : 200, { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': b - a + 1, 'cache-control': 'no-store', ...(r && { 'content-range': `bytes ${a}-${b}/${st.size}` }) }); (await fs.open(f)).createReadStream({ start: a, end: b }).pipe(res); return true; }
      return json({ error: 'Nothing here.' }, 404);
    } catch (e) { return json({ error: e.message }, e instanceof FriendlyError ? 400 : 500); }
  } }); me = srv.url; if (opt.first) shootJob(opt.first); return srv;
}
