import fs from 'node:fs/promises'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import os from 'node:os';
import { openBrowser, FriendlyError } from './browser.js'; import { serve } from './server.js'; import { score, wav } from './score.js'; import { SIZES, lengthOf } from '../stage/stage.js';

const hasFfmpeg = () => { try { return !process.env.FILMOTH_NO_FFMPEG && spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout?.includes('libx264'); } catch { return false; } };

// Photographs every frame of the stage, several browsers' pages at once, and packs them into one MP4 in order.
export async function render(dir, out, { film: given, format, fps, onProgress = () => {}, signal } = {}) {
  const film = structuredClone(given || JSON.parse(await fs.readFile(path.join(dir, 'film.json'), 'utf8'))); if (format) film.format = format; fps ||= film.fps || 60;
  if (!film.scenes.some((s) => s.on)) throw new FriendlyError('همه‌ی صحنه‌ها حذف شده و چیزی برای ساختن نمونده');
  const [W, H] = SIZES[film.format] || SIZES.wide, total = lengthOf(film), frames = Math.round(total * fps), workers = Math.max(1, Math.min(4, Math.floor(os.cpus().length / 2)));
  const music = film.music === 'none' ? null : wav(await score(film)); const body = JSON.stringify(film), srv = await serve(dir, { handle: (req, res, u) => { if (u.pathname !== '/film/film.json') return false; res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(body); return true; } }), browser = await openBrowser(['--disable-frame-rate-limit', '--disable-gpu-vsync']); let ff = null;
  try {
    const pages = await Promise.all([...Array(workers)].map(async () => { const c = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), p = await c.newPage(); let err = null; p.on('pageerror', (e) => (err = e)); await p.goto(`${srv.url}/stage/index.html?format=${film.format}`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 }).catch(() => { throw err || new Error('The stage did not load.'); }); const cdp = await c.newCDPSession(p); return { p, cdp }; }));
    // Chrome now and then sits on a screenshot request forever. Asking again wakes it up.
    const within = (p, ms, what) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('slow ' + what)), ms); })]).finally(() => clearTimeout(t)); };
    const once = async ({ p, cdp }, i, ms) => { await within(p.evaluate((t) => at(t).then(() => new Promise((r) => { requestAnimationFrame(() => r()); setTimeout(r, 250); })), (i + 0.001) / fps), ms, 'frame'); return Buffer.from((await within(cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true }), ms, 'screenshot')).data, 'base64'); };
    const grab = async (pg, i) => { for (let k = 0; ; k++) try { return await once(pg, i, 4000 * (k + 1)); } catch (e) { if (process.env.FILMOTH_DEBUG) console.error(`frame ${i}: ${e.message}`); if (k > 4 || !/^slow/.test(e.message)) throw e; } };
    // Each page films one long run of frames, so its pictures load in order. Finished frames wait their turn in a short queue.
    const sink = hasFfmpeg() ? await ffmpegSink(out, fps, music, dir) : await chromeSink(browser, srv, out, { W, H, fps, music }); ff = sink;
    const done = new Map(); let next = 0, taken = 0, wrote = 0, wake = []; const chunk = Math.max(15, Math.min(60, Math.ceil(frames / workers / 4)));
    const pump = async () => { while (wrote < frames) { while (!done.has(wrote)) await new Promise((r) => wake.push(r)); const b = done.get(wrote); done.delete(wrote); if (b instanceof Error) throw b; await sink.write(b, wrote); wrote++; if (wrote % 10 === 0 || wrote === frames) onProgress(wrote / frames); } };
    const work = pages.map(async (pg) => { while (next < frames) { const a = next; next = Math.min(frames, a + chunk); for (let i = a; i < Math.min(frames, a + chunk); i++) { if (signal?.aborted) throw new FriendlyError('ساخت فیلم متوقف شد'); while (i - wrote > chunk * (workers + 2)) await new Promise((r) => setTimeout(r, 20)); let b; try { b = await grab(pg, i); } catch (e) { b = e; } done.set(i, b); taken++; const w = wake; wake = []; w.forEach((f) => f()); if (b instanceof Error) throw b; } } });
    await Promise.all([pump(), ...work]); await sink.end(); void taken; return { out, seconds: total, W, H, fps, encoder: sink.name };
  } finally { await browser.close().catch(() => {}); srv.close(); ff?.dispose?.(); }
}

async function ffmpegSink(out, fps, music, dir) {
  const tmp = path.join(dir, '.music.wav'); if (music) await fs.writeFile(tmp, music); await fs.mkdir(path.dirname(path.resolve(out)), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', ...(music ? ['-i', tmp] : []), '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', ...(music ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []), '-movflags', '+faststart', out]); let err = ''; ff.stderr.on('data', (d) => (err += d)); const closed = new Promise((r) => ff.on('close', r)); ff.stdin.on('error', () => {}); ff.setMaxListeners(0);
  return { name: 'ffmpeg', write: async (b) => { if (ff.exitCode !== null) throw new Error('ffmpeg stopped: ' + err); if (!ff.stdin.write(b)) await new Promise((r) => { const ok = () => { ff.stdin.off('drain', ok); r(); }; ff.stdin.once('drain', ok); }); }, end: async () => { ff.stdin.end(); const c = await closed; await fs.rm(tmp, { force: true }); if (c) throw new Error('ffmpeg failed: ' + err); }, dispose: () => { if (ff.exitCode === null) ff.kill(); } };
}

// No ffmpeg on this computer: Chrome has its own video and sound encoders.
async function chromeSink(browser, srv, out, { W, H, fps, music }) {
  const p = await (await browser.newContext()).newPage(); await p.goto(srv.url + '/stage/encode.html'); await p.waitForFunction(() => window.start, null, { timeout: 20000 });
  const r = await p.evaluate((o) => window.start(o), { W, H, fps, music: music ? music.toString('base64') : null }); if (r !== 'ok') throw new FriendlyError(r);
  let batch = []; const flush = async () => { if (!batch.length) return; const b = batch; batch = []; await p.evaluate((x) => window.add(x), b); };
  return { name: 'chrome', write: async (b, i) => { batch.push([i, b.toString('base64')]); if (batch.length >= 6) await flush(); }, end: async () => { await flush(); const n = await p.evaluate(() => window.finish()); const parts = []; for (let o = 0; o < n; o += 3e6) parts.push(Buffer.from(await p.evaluate((q) => window.part(q, 3e6), o), 'base64')); await fs.mkdir(path.dirname(path.resolve(out)), { recursive: true }); await fs.writeFile(out, Buffer.concat(parts)); } };
}
