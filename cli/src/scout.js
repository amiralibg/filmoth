import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { openBrowser, FriendlyError } from './browser.js'; import { digits } from './farsi.js';
import { clockScript, fontWatch } from './clock.js';
import { readPage, clearOverlays, hideBars, showBars, findSections } from './read-page.js';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const VW = 1440, VH = 900, S = 2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Visits a site and brings back its words, fonts, colours and pictures.
export async function scout(url, dir, say = () => {}, opt = {}) {
  await fs.rm(path.join(dir, 'shots'), { recursive: true, force: true });
  await fs.mkdir(path.join(dir, 'shots'), { recursive: true }); await fs.mkdir(path.join(dir, 'fonts'), { recursive: true });
  const browser = await openBrowser();
  try {
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: S, userAgent: UA, ignoreHTTPSErrors: true, locale: 'en-US', colorScheme: opt.dark ? 'dark' : 'light' });
    await ctx.addInitScript(clockScript); await ctx.addInitScript(fontWatch);
    const fonts = new Map();
    ctx.on('response', (r) => { if (r.request().resourceType() === 'font') fonts.set(r.url(), r.body().catch(() => null)); });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    p.on('dialog', (d) => d.dismiss().catch(() => {}));

    say('open'); const res = await visit(p, url, say);
    const lab = await makeLab(ctx);
    const shoot = async (clip, scale = 1, q = 90) => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: q, ...(clip && { clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h, scale } }) })).data, 'base64');
    const save = async (name, buf) => { await fs.writeFile(path.join(dir, 'shots', name), buf); return `shots/${name}`; };

    await p.evaluate(clearOverlays).catch(() => {}); await settle(shoot, lab, 3500);
    say('read'); const info = await p.evaluate(readPage);
    if (/just a moment|attention required|access denied|verify you are human|are you a robot|captcha/i.test(info.title) || (res && res.status() >= 400)) throw new FriendlyError(res && res.status() >= 400 ? `سایت خطای ${digits(res.status())} داد. آدرس رو چک کن:\n${url}` : `این سایت ربات‌ها رو راه نمی‌ده، برای همین نمی‌شه ازش فیلم گرفت:\n${new URL(url).host}`);

    // First screen: a sharp still, then live frames with the cursor doing something real.
    info.host = new URL(p.url()).host; say('hero'); const film = { url: p.url(), info, shots: {} };
    film.shots.hero = { src: await save('hero.jpg', await shoot(null, 1, 93)), w: VW, h: VH };
    const heroPic = await lab.look(await fs.readFile(path.join(dir, 'shots/hero.jpg')));
    film.shots.sharp = { src: await save('sharp.jpg', await shoot({ x: 0, y: 0, w: VW, h: VH }, 2, 88)), w: VW, h: VH };
    film.shots.hero.colors = heroPic.colors; info.pageBg = heroPic.edge;
    if (info.hasLogo) { try { const l = p.locator('[data-fm-logo]').first(); const b = await l.boundingBox(); if (b && b.height > 10 && b.width < 420) film.logo = { src: await save('logo.png', await hiRes(cdp, b)), w: b.width, h: b.height }; } catch {} }
    film.shots.live = await liveHero(p, cdp, save, info, lab);

    // Travel down the page once so lazy pictures load, then look for sections.
    say('walk'); await warm(p, info.height);
    info.height = await p.evaluate(() => document.documentElement.scrollHeight);
    const found = info.height > VH * 1.25 ? await p.evaluate(findSections, VH) : [];
    await p.evaluate(hideBars);
    const withPic = found.filter((s) => s.pic).slice(0, 14); const sections = [];
    for (const [i, s] of withPic.entries()) {
      say('section', `${i + 1}/${withPic.length}`);
      try {
        const l = p.locator(`[data-fm-pic="${s.id}"]`).first();
        await l.evaluate((e) => { const r = e.getBoundingClientRect(); window.scrollTo({ top: r.top + scrollY - (innerHeight - Math.min(r.height, innerHeight)) / 2, behavior: 'instant' }); });
        await sleep(500); let b = await l.boundingBox(); if (!b || b.width < 200 || b.height < 100) continue;
        const clipOf = (q) => { const y = Math.max(0, q.y), x = Math.max(0, q.x); return { x, y, w: Math.min(VW, q.x + q.width) - x, h: Math.min(VH, q.y + q.height) - y }; };
        const still = await settle(() => shoot(null, 0.35, 60), lab, 2600);
        b = await l.boundingBox(); let c = clipOf(b); if (c.h < 90 || c.w < 180) continue;
        const buf = await shoot({ ...c, y: c.y + await p.evaluate(() => scrollY) }, 1, 92);
        const a = await lab.look(buf, c.w, c.h); if (a.flat) continue;
        const wide = await shoot(null, 1, 90);
        s.scroll = await p.evaluate(() => scrollY);
        s.moving = !still; s.radius = await l.evaluate((e) => parseFloat(getComputedStyle(e).borderRadius) || 0);
        s.shot = { src: await save(`s${s.id}.jpg`, buf), w: c.w, h: c.h, crop: a.crop, bg: a.edge, even: a.even, colors: a.colors, rich: a.rich }; s.wide = { src: await save(`w${s.id}.jpg`, wide), w: VW, h: VH, clip: c };
        sections.push(s);
      } catch (e) { if (process.env.FILMOTH_DEBUG) console.error('section', s.title, e.message); }
    }
    film.sections = sections; film.headings = found.map((s) => ({ title: s.title, text: s.text, level: s.level }));

    // Film the liveliest sections, and a scroll through the real page.
    for (const s of [...sections].filter((x) => x.moving).sort((a, b) => b.shot.rich - a.shot.rich).slice(0, 4)) {
      say('live', s.title);
      try { await p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), s.scroll); await sleep(700); const c = s.wide.clip; s.live = await burst(p, cdp, save, `l${s.id}`, { x: c.x, y: s.scroll + c.y, w: c.w, h: c.h }, 66, 30, lab); } catch {}
    }
    await p.evaluate(showBars);
    if (info.height > VH * 1.9) { say('scroll'); film.shots.scroll = await scrollTake(p, cdp, save, info.height); }

    // The phone version.
    if (info.responsive) { say('phone'); film.shots.phone = await phone(ctx, browser, url, save, lab, opt, say).catch(() => null); }

    say('fonts'); film.fonts = await keepFonts(ctx, info, fonts, dir); delete info.faces;
    return film;
  } finally { await browser.close(); }
}

// Many of the people who use this are on connections that drop now and then, so one dropped connection is not the end of the film.
const DROPPED = /ERR_(CONNECTION_(RESET|CLOSED|ABORTED|TIMED_OUT)|EMPTY_RESPONSE|SSL_PROTOCOL_ERROR|HTTP2_\w+|QUIC_\w+|NETWORK_CHANGED|TIMED_OUT|SOCKET_NOT_CONNECTED)/, TRIES = 7;
export async function visit(p, url, say = () => {}, wait = sleep) {
  const host = new URL(url).hostname; let res, lost = new Set(), before = '';
  // Without its own styles, scripts and pictures a site films badly. Fonts and styles count wherever they come from.
  const drop = (r) => { const type = r.resourceType(); if (DROPPED.test(r.failure()?.errorText || '') && (/^(stylesheet|font)$/.test(type) || (/^(script|image)$/.test(type) && new URL(r.url()).hostname === host))) lost.add(r.url()); }; p.on('requestfailed', drop);
  try {
    for (let n = 1, reloads = 0; ; n++) {
      lost = new Set(); let slow = false;
      try { res = await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); } catch (e) {
        if (/ERR_NAME_NOT_RESOLVED/.test(e.message)) throw new FriendlyError(`سایتی به این آدرس پیدا نشد. ببین درست نوشتیش یا نه:\n${url}`);
        slow = /Timeout/i.test(e.message); const nothing = slow && p.url() === 'about:blank';
        if ((DROPPED.test(e.message) && n < TRIES) || (nothing && n < 3)) { say('again'); await wait(Math.min(5000, 700 * n)); continue; }
        if (nothing || DROPPED.test(e.message)) throw new FriendlyError(`اینترنت هی قطع می‌شه و سایت باز نمی‌شه. یه کم دیگه دوباره امتحان کن:\n${url}`);
        if (/ERR_CONNECTION|ERR_ADDRESS|ERR_CERT|ERR_SSL/.test(e.message)) throw new FriendlyError(`شاپور نتونست به سایت وصل بشه. ببین سایت بالاست یا نه:\n${url}`);
        if (!slow) throw new FriendlyError(`سایت باز نشد:\n${url}\n${e.message.split('\n')[0]}`);
      }
      await Promise.race([p.waitForLoadState('load').catch(() => {}), wait(15000)]);
      await Promise.race([p.waitForLoadState('networkidle').catch(() => {}), wait(6000)]);
      const now = [...lost].sort().join('\n'); if (!now || now === before || reloads >= 3) break; // the same files twice in a row means they are blocked, not unlucky
      before = now; reloads++; say('again'); await wait(700);
    }
  } finally { p.off('requestfailed', drop); }
  await p.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 3000))])).catch(() => {}); await wait(1200);
  return res;
}

// Wait until two looks in a row match. Returns false if the page never sits still, which means it is moving.
async function settle(shoot, lab, max) {
  const t = Date.now(); let last = null;
  while (Date.now() - t < max) { const now = await lab.tiny(await shoot(null, 0.35, 60)); if (last && diff(last, now) < 0.35) return true; last = now; await sleep(260); }
  return false;
}
const diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };

async function warm(p, height) {
  await p.evaluate(async (h) => { const top = Math.min(h, 24000); for (let y = 0; y < top; y += innerHeight * 0.7) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo({ top: 0, behavior: 'instant' }); }, height); await sleep(500);
}

// Step the page's own clock and photograph each step.
async function burst(p, cdp, save, name, clip, n, fps, lab, each, near) {
  await p.evaluate(() => window.__clock.freeze()); const src = [], close = []; let first = null, moved = 0;
  try {
    for (let i = 0; i < n; i++) {
      if (each) await each(i);
      await p.evaluate((d) => window.__clock.step(d), 1000 / fps);
      const b = Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, ...(clip && { clip: { x: clip.x, y: clip.y, width: clip.w, height: clip.h, scale: 1 } }) })).data, 'base64');
      src.push(await save(`${name}-${String(i).padStart(3, '0')}.jpg`, b));
      if (near && i >= near.from) close.push(await save(`${name}-x${String(i).padStart(3, '0')}.jpg`, Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 86, clip: { x: near.x, y: near.y, width: near.w, height: near.h, scale: 2 } })).data, 'base64')));
      if (lab && i % 8 === 0) { const t = await lab.tiny(b); if (first) moved = Math.max(moved, diff(first, t)); else first = t; }
      if (lab && !each && i === 32 && moved < 0.15) return null; // nothing happens here
    }
  } finally { await p.evaluate(() => window.__clock.thaw()).catch(() => {}); }
  return { src, fps, w: clip?.w || VW, h: clip?.h || VH, moved, ...(near && { close: { ...near, src: close } }) };
}

// Two seconds of the page alone, then the cursor travels to the thing you would click or type in.
async function liveHero(p, cdp, save, info, lab) {
  const from = { x: 1040, y: 760 }, goal = info.field && info.field.b.y < VH - 30 ? info.field : info.cta;
  const b = goal && goal.b; const to = b && b.y < VH - 20 ? { x: b.x + b.w * (goal === info.field ? 0.3 : 0.5), y: b.y + b.h * 0.55 } : null;
  if (info.dir === 'rtl' && goal === info.field && to) to.x = b.x + b.w * 0.75;
  await p.mouse.move(from.x, from.y); const fps = 30, still = 40, travel = 26, rest = to ? 44 : 0, n = still + (to ? travel : 20) + rest; const path = [];
  const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
  const typed = goal === info.field && goal ? typing(info) : ''; let done = 0;
  if (goal === info.field && to) await p.locator('[data-fm-field]').first().evaluate((e) => { e.addEventListener('keydown', (k) => { if (k.key === 'Enter') { k.preventDefault(); k.stopPropagation(); } }, true); }).catch(() => {});
  const nw = 760, nh = 470, near = to && { from: still, w: nw, h: nh, x: Math.max(0, Math.min(VW - nw, b.x + b.w / 2 - nw / 2)), y: Math.max(0, Math.min(VH - nh, b.y + b.h / 2 - nh / 2)) };
  const take = await burst(p, cdp, save, 'live', null, n, fps, lab, async (i) => {
    const k = to ? ease(Math.max(0, Math.min(1, (i - still) / travel))) : 0; const x = from.x + ((to?.x ?? from.x) - from.x) * k, y = from.y + ((to?.y ?? from.y) - from.y) * k - Math.sin(k * Math.PI) * 40;
    path.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    if (to && i > still && i <= still + travel) await p.mouse.move(x, y);
    if (typed && i === still + travel + 2) await p.locator('[data-fm-field]').first().evaluate((e) => e.focus({ preventScroll: true })).catch(() => {});
    if (typed && i > still + travel + 5 && i % 2 === 0 && done < typed.length) { const step = Math.max(1, Math.ceil(typed.length / 18)); await p.locator('[data-fm-field]').first().evaluate((e, v) => { const set = Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set; set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }, typed.slice(0, done += step)).catch(() => {}); }
  }, near);
  await p.evaluate(() => { const e = document.querySelector('[data-fm-field]'); if (e) { const set = Object.getOwnPropertyDescriptor(e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set; set.call(e, ''); e.dispatchEvent(new Event('input', { bubbles: true })); e.blur(); } }).catch(() => {});
  await p.mouse.move(from.x, 2); await sleep(200);
  return { ...take, path, arrive: still + travel, target: to && { ...b }, kind: to ? (goal === info.field ? 'type' : 'press') : null };
}
// Types the site's own example, so the film never puts words in its mouth.
function typing(info) {
  const f = info.field, hint = f.hint || '', h = hint.toLowerCase(), url = hint.match(/https?:\/\/[^\s…،,]+/);
  if (f.type === 'email' || /e-?mail|ایمیل/.test(h)) return 'you@example.com';
  if (url) return url[0];
  if (f.type === 'url') return 'https://' + info.host;
  const eg = hint.match(/(?:e\.g\.|try|for example|مثلاً|مثلا)\s*[“"«:]?\s*([^”"».…]{3,40})/i); if (eg) return eg[1].trim();
  return hint.split(/\s[—–|-]\s|[….(]|\bor\b/)[0].replace(/\s*(جستجو کن|جستجو|search)\s*$/i, '').trim().slice(0, 36);
}

async function scrollTake(p, cdp, save, height) {
  const fps = 30, n = 84, dist = Math.min(height - VH, VH * 3.4), ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  await p.evaluate(() => { window.scrollTo({ top: 0, behavior: 'instant' }); document.documentElement.style.scrollBehavior = 'auto'; });
  return burst(p, cdp, save, 'scroll', null, n, fps, null, async (i) => p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), ease(i / (n - 1)) * dist));
}

async function phone(ctx, browser, url, save, lab, opt, say) {
  const m = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 3, colorScheme: opt.dark ? 'dark' : 'light', isMobile: true, hasTouch: true, ignoreHTTPSErrors: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' });
  await m.addInitScript(clockScript); const p = await m.newPage(); await visit(p, url, say); await p.evaluate(clearOverlays).catch(() => {}); await sleep(600);
  const wide = await p.evaluate(() => document.documentElement.scrollWidth); if (wide > 440) { await m.close(); return null; }
  const cdp = await m.newCDPSession(p); const h = await p.evaluate(() => document.documentElement.scrollHeight); const clip = null;
  const grab = async () => Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64');
  const still = await save('phone.jpg', await grab()); await warm(p, h);
  const dist = Math.min(h - 874, 2400); let live = null;
  if (dist > 300) { const n = 80, ease = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2); live = await burst(p, cdp, save, 'phone', clip, n, 30, null, async (i) => p.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), ease(Math.max(0, i - 14) / (n - 15)) * dist)); live.w = 402; live.h = 874; }
  await m.close(); return { src: still, w: 402, h: 874, live };
}

async function hiRes(cdp, b) { // a small element, four times larger than life
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: b.x, y: b.y, width: b.width, height: b.height, scale: 4 } });
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', {}); return Buffer.from(r.data, 'base64');
}

async function keepFonts(ctx, info, seen, dir) {
  const want = [info.main?.family, info.em?.family, info.body?.family, info.mono, info.cta?.family].filter(Boolean).join(',').split(',').map((f) => f.trim().replace(/^["']|["']$/g, '').toLowerCase());
  const famOf = (f) => f.match(/font-family:\s*([^;]+);/)?.[1].trim().replace(/^["']|["']$/g, '').toLowerCase(), order = (f) => { const i = want.indexOf(famOf(f)); return (i < 0 ? 99 : i) + (/U\+0-|U\+0000|U\+6|U\+06/i.test(f) || !/unicode-range/.test(f) ? 0 : 0.5); };
  const out = []; let n = 0;
  for (const face of [...info.faces].sort((a, b) => order(a) - order(b))) {
    const fam = face.match(/font-family:\s*([^;]+);/)?.[1].trim().replace(/^["']|["']$/g, ''); if (!fam || !want.includes(fam.toLowerCase())) continue;
    const urls = [...face.matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1]); const u = urls.find((x) => /woff2/.test(x)) || urls[0]; if (!u || n >= 40) continue;
    let body = u.startsWith('data:') ? Buffer.from(u.split(',')[1], 'base64') : await seen.get(u); const loaded = !!body;
    if (!body) { try { const r = await ctx.request.get(u, { timeout: 8000, maxRetries: 4, headers: { referer: info.url || '' } }); if (r.ok()) body = await r.body(); } catch {} }
    if (!body || !body.length) continue; n++;
    const name = crypto.createHash('sha1').update(u.slice(0, 4000)).digest('hex').slice(0, 10) + '.woff2'; await fs.writeFile(path.join(dir, 'fonts', name), body);
    out.push(face.replace(/src:\s*[^;]+;/, `src: url("fonts/${name}");`).replace(/font-display:[^;]+;/, '')); void loaded;
  }
  return out;
}

// A blank page used to look at pictures: colours, how much is going on, and where the content sits.
async function makeLab(ctx) {
  const p = await ctx.newPage(); await p.goto('about:blank');
  await p.evaluate(() => {
    const load = async (b64) => createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob());
    const px = (im, w, h) => { const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; };
    window.tiny = async (b) => { const d = px(await load(b), 48, 30), o = []; for (let i = 0; i < d.length; i += 4) o.push((d[i] + d[i + 1] + d[i + 2]) / 3); return o; };
    window.look = async (b, w0, h0) => {
      const im = await load(b), W = 160, H = Math.max(20, Math.round((160 * im.height) / im.width)), d = px(im, W, H); const at = (x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; }; const far = (a, c) => Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) + Math.abs(a[2] - c[2]);
      const count = (pts) => { const m = new Map(); for (const c of pts) { const k = c.map((v) => v >> 4).join(); const e = m.get(k) || { n: 0, s: [0, 0, 0] }; e.n++; c.forEach((v, i) => (e.s[i] += v)); m.set(k, e); } return [...m.values()].sort((a, c) => c.n - a.n).map((e) => ({ c: e.s.map((v) => Math.round(v / e.n)), n: e.n / pts.length })); };
      const rim = [], all = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); all.push(c); if (x < 3 || y < 3 || x > W - 4 || y > H - 4) rim.push(c); }
      const rc = count(rim), edge = rc[0].c, even = rim.filter((c) => far(c, edge) < 30).length / rim.length > 0.9, colors = count(all).slice(0, 14);
      let x0 = W, x1 = 0, y0 = H, y1 = 0, busy = 0, edges = 0; const cols = new Array(W).fill(0), rows = new Array(H).fill(0);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = at(x, y); if (far(c, edge) > 44) { busy++; cols[x]++; rows[y]++; } if (x && far(c, at(x - 1, y)) > 40) edges++; if (y && far(c, at(x, y - 1)) > 40) edges++; }
      for (let x = 0; x < W; x++) if (cols[x] > 1) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } for (let y = 0; y < H; y++) if (rows[y] > 1) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const crop = x1 > x0 && y1 > y0 ? { x: x0 / W, y: y0 / H, w: (x1 - x0 + 1) / W, h: (y1 - y0 + 1) / H } : { x: 0, y: 0, w: 1, h: 1 };
      const sat = colors.reduce((s, k) => s + (Math.max(...k.c) - Math.min(...k.c)) * k.n, 0) / 255, fill = busy / (W * H), edgy = edges / (W * H);
      const area = w0 ? Math.min(1, (w0 * h0) / 500000) : 1;
      return { edge, even, colors, crop, flat: edgy < 0.006 && fill < 0.02, rich: (Math.min(1, edgy * 2.2) + Math.min(1, fill * 1.2) + sat * 1.4 + Math.min(1, colors.length / 14) * 0.4) * (0.35 + area * 0.65) };
    };
  });
  return { tiny: (b) => p.evaluate((x) => window.tiny(x), b.toString('base64')), look: (b, w, h) => p.evaluate(([x, w1, h1]) => window.look(x, w1, h1), [b.toString('base64'), w, h]) };
}
