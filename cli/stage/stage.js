import { TRACKS } from './tracks.js';
// The stage. Builds every scene of a film once, then at(t) puts the whole picture where it should be at second t.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const out = (x, p = 4) => 1 - (1 - clamp(x)) ** p, into = (x, p = 3) => clamp(x) ** p;
const inout = (x) => ((x = clamp(x)), x < 0.5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2);
const soft = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)), mix = (a, b, k) => a + (b - a) * k;
const spring = (x) => (x <= 0 ? 0 : 1 - Math.exp(-7.5 * x) * Math.cos(9 * x) * 1);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), css = (c) => `rgb(${c.slice(0, 3).map(Math.round).join(',')})`;
const lum = (c) => { const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
const el = (cls, parent, style = {}) => { const e = document.createElement('div'); if (cls) e.className = cls; Object.assign(e.style, style); parent?.append(e); return e; };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const RTL = /[֐-ࣿיִ-ﻼ]/;

const bitmaps = new Map();
const bitmap = (u) => { if (!bitmaps.has(u)) bitmaps.set(u, fetch(u).then((r) => r.blob()).then((b) => createImageBitmap(b, { resizeWidth: 1100, resizeQuality: 'medium' }))); return bitmaps.get(u); };
export const forget = () => bitmaps.clear();
export const SIZES = { wide: [1920, 1080], tall: [1080, 1920], square: [1080, 1080] };
const OLD = { day: 'funk', toy: 'brass', night: 'jazz', soft: 'piano' }; // films saved by 0.1
// Scenes are counted in beats, and the recording sets the tempo. Most music keeps strict time. A pianist does not, so their recording brings its own list of beats and the cuts follow it.
export const trackOf = (film) => TRACKS[OLD[film.music] || film.music], tempoOf = (film) => trackOf(film)?.bpm || film.bpm;
const clockOf = (film) => { const b = 60 / tempoOf(film), own = trackOf(film)?.beats; return (k) => (!own ? k * b : k < own.length ? own[k] : own.at(-1) + (k - own.length + 1) * b); };
export const timeline = (film) => { const at = clockOf(film); let k = 0; return film.scenes.filter((s) => s.on).map((s) => { const r = { ...s, start: at(k), len: at(k + s.beats) - at(k) }; k += s.beats; return r; }); };
export const lengthOf = (film) => timeline(film).reduce((a, s) => a + s.len, 0);

const MOTH = '<svg viewBox="0 0 64 44" fill="currentColor"><path d="M30 14C24 6 12 1 2 2c-1 8 2 17 9 21-3 5-1 13 6 17 6-1 10-6 12-12zM34 14C40 6 52 1 62 2c1 8-2 17-9 21 3 5 1 13-6 17-6-1-10-6-12-12z"/><path d="M29 13c0-4 6-4 6 0l1 20c0 5-8 5-8 0zM29 9 22 1l-2 1 7 9zM35 9l7-8 2 1-7 9z"/></svg>';

export async function build(film, { base = '', preview = false, root = document.getElementById('stage') } = {}) {
  const [W, H] = SIZES[film.format] || SIZES.wide, wide = W > H, tall = H > W, U = Math.min(W, H) / 1080, beat = 60 / tempoOf(film);
  const mine = (root.build = {}); root.innerHTML = ''; root.dataset.style = film.style || 'bold'; Object.assign(root.style, { width: W + 'px', height: H + 'px' });
  const C = Object.fromEntries(Object.entries(film.colors).map(([k, v]) => [k, rgb(v)])), url = (s) => base + s;
  const ink = (bg) => (far(bg, C.accent) < 12 && ratio(C.onAccent, bg) > 2.6 ? C.onAccent : ratio(bg, C.fg) > 5 ? C.fg : ratio(bg, [255, 255, 255]) > ratio(bg, [17, 17, 19]) ? [255, 255, 255] : [17, 17, 19]);
  let st = document.getElementById('faces'); if (!st) { st = document.createElement('style'); st.id = 'faces'; document.head.append(st); }
  st.textContent = film.faces.join('\n').replaceAll('url("fonts/', `url("${base}fonts/`);
  let svg = document.getElementById('mb'); if (!svg) { document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute"><filter id="mb" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur id="mbg" stdDeviation="0 0"/></filter></svg>'); svg = document.getElementById('mb'); }
  const mbg = document.getElementById('mbg');

  // ---------- the director's taste
  const Y = film.style || 'bold', bold = Y === 'bold', calm = Y === 'calm', comic = Y === 'comic', night = Y === 'night', tilt = bold ? 1 : night ? 0.9 : 0, INK = [22, 17, 26], step = (t) => Math.floor(t * 12 + 1e-6) / 12;
  const vivid = Math.max(...C.accent) - Math.min(...C.accent) > 40, glow = vivid ? C.accent : [214, 220, 235], dusk = blend([8, 8, 12], glow, 0.055);
  const turn = (c, deg, l) => { const [r, g, b] = c.map((v) => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1, h = ((mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + deg) % 360, a = 0.92 * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
  const POP = [vivid ? C.accent : [255, 92, 72], [255, 250, 236], vivid ? turn(C.accent, 165, 0.66) : [255, 212, 61]];
  let bright = POP[0]; while (ratio(bright, INK) < 3.4) bright = blend(bright, [255, 255, 255], 0.12);
  const ground = (type, i = 0) => (calm ? C.bg : night ? dusk : comic ? { title: POP[0], hero: POP[2], press: POP[2], statement: POP[1], end: POP[0], code: POP[2] }[type] || POP[(i + 1) % 3] : type === 'statement' || type === 'details' ? C.bg : C.accent);
  // what stands behind the scene
  const decor = (r, type) => {
    if (comic) { const b = type === 'title' || type === 'end' || type === 'statement', e = el('fill', r, b ? { inset: '-60%', background: `repeating-conic-gradient(${type === 'statement' ? 'rgba(22,17,26,.05)' : 'rgba(255,255,255,.17)'} 0 9deg,transparent 9deg 18deg)` } : { background: `radial-gradient(circle,rgba(22,17,26,.2) 30%,transparent 32%) 0 0/${30 * U}px ${30 * U}px`, maskImage: 'linear-gradient(200deg,transparent 42%,#000 115%)' }); return b ? (t) => { e.style.transform = `rotate(${step(t) * 9}deg)`; } : null; }
    if (night) { const a = el('fill', r, { inset: '-30%', background: `radial-gradient(ellipse 46% 42% at 50% 50%,rgba(${glow.map(Math.round).join()},.5),rgba(${glow.map(Math.round).join()},.16) 45%,transparent 72%)` }), f = el('fill', r, { top: '72%', background: `linear-gradient(rgba(${blend(glow, [0, 0, 0], 0.5).map(Math.round).join()},.0),rgba(0,0,0,.55))` }); void f; const s = type === 'title' || type === 'end' ? 0 : 1; return (t) => { a.style.transform = `translate(${(s ? Math.sin(t * 0.5 + 1) * 12 : 0)}%,${-14 + Math.sin(t * 0.7) * 4}%)`; a.style.opacity = mix(0.35, 1, out(t / 1.1, 3)); }; }
    return null;
  };
  const frame = (bg, r = 1) => (comic ? { border: `${7 * U * r}px solid ${css(INK)}`, boxShadow: `${16 * U * r}px ${18 * U * r}px 0 ${css(INK)}` } : night ? { boxShadow: `0 0 0 1px rgba(255,255,255,.2),0 0 ${170 * U}px rgba(${glow.map(Math.round).join()},.3),0 60px 120px rgba(0,0,0,.7)` } : calm ? { boxShadow: `0 0 0 1px ${lum(bg) < 0.2 ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.09)'},0 40px 90px rgba(0,0,0,${lum(bg) < 0.1 ? 0.45 : 0.1})` } : null);

  // ---------- pictures
  const waits = [], loads = [];
  const image = (src, parent, style = {}) => { const i = new Image(); i.src = url(src); Object.assign(i.style, style); parent.append(i); loads.push(i.decode().catch(() => {})); return i; };
  // a filmed clip: in the final render every frame is loaded and decoded when needed; the preview keeps small copies in memory
  const clip = (src, parent, style = {}) => {
    if (preview) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), fr = []; Object.assign(c.style, style); parent.append(c);
      loads.push((async () => { const one = async (i) => { fr[i] = await bitmap(url(src[i])); if (!c.dataset.i) { c.dataset.i = 'x'; c.width = fr[i].width; c.height = fr[i].height; x.drawImage(fr[i], 0, 0); } }; const q = src.map((_, i) => i); await Promise.all([1, 2, 3, 4, 5, 6].map(async () => { while (q.length) await one(q.shift()); })); })());
      return { el: c, show(i) { i = clamp(Math.floor(i), 0, src.length - 1); if (+c.dataset.i !== i && fr[i]) { x.drawImage(fr[i], 0, 0, c.width, c.height); c.dataset.i = i; } } };
    }
    const i0 = new Image(); Object.assign(i0.style, style); parent.append(i0); let cur = -1; i0.src = url(src[0]);
    return { el: i0, show(i) { i = clamp(Math.floor(i), 0, src.length - 1); if (i !== cur) { cur = i; i0.src = url(src[i]); waits.push(i0.decode().catch(() => {})); } } };
  };
  const pingpong = (i, n) => { if (n < 2) return 0; const m = 2 * (n - 1), k = Math.floor(i) % m; return k < n ? k : m - k; };

  // ---------- type
  const T = film.type, setType = (e, s, size) => { Object.assign(e.style, { fontFamily: !s?.family ? 'system-ui' : /sans-serif|serif|monospace|system-ui|cursive|fantasy/.test(s.family) ? s.family : s.family + ', system-ui, sans-serif', fontWeight: s?.weight || 600, fontStyle: s?.italic ? 'italic' : 'normal', letterSpacing: film.dir === 'rtl' ? 0 : clamp(s?.track || 0, -0.06, 0.02) + 'em', textTransform: s?.upper ? 'uppercase' : 'none', fontFeatureSettings: s?.features || 'normal', fontVariationSettings: s?.variation || 'normal', fontStretch: s?.stretch || 'normal' }); if (size) e.style.fontSize = size + 'px'; };
  const words = (text, em) => { let on = false; return text.trim().split(/\s+/).map((w) => { const a = w.startsWith('*'), z = /\*[^\p{L}\p{N}]*$/u.test(w); if (a) on = true; const r = `<span class="w"${on ? ' data-em' : ''}><i>${esc(w.replace(/\*/g, ''))}</i></span>`; if (z || (a && w.lastIndexOf('*') > 0)) on = false; void em; return r; }).join(' '); };
  // The coloured plate behind a word hugs the letters that are there. Some fonts leave far more room under them than over them.
  const pen = document.createElement('canvas').getContext('2d'), plate = (q) => {
    const st = getComputedStyle(q); pen.font = `${st.fontStyle} ${st.fontWeight} 200px ${st.fontFamily}`; const m = pen.measureText(q.textContent), z = 200, line = parseFloat(st.lineHeight) / parseFloat(st.fontSize) || 1.1, base = (line - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / z) / 2 + m.fontBoundingBoxAscent / z, top = base - m.actualBoundingBoxAscent / z, low = line - base - m.actualBoundingBoxDescent / z, pad = 0.15;
    const a = Math.max(0, pad - top), b = Math.max(0, pad - low); q.style.padding = `${a}em .12em ${b}em`; q.style.clipPath = `inset(${Math.max(0, top + a - pad)}em 0 ${Math.max(0, low + b - pad)}em round .08em)`;
  };
  // Set a headline as large as its box allows.
  const headline = (parent, text, { x, y, w, h, bg, max = 400, min = 30, align = 'start', valign = 'center', lines = 5, sty = T.head }) => {
    if (calm) max *= 0.62; if (night) max *= 0.8; if (comic) max *= 0.94;
    const rtl = RTL.test(text) || (film.dir === 'rtl' && !/[a-z]{3}/i.test(text)), box = el('', parent, { position: 'absolute', left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', display: 'flex', alignItems: { center: 'center', top: 'flex-start', bottom: 'flex-end' }[valign], justifyContent: align === 'center' ? 'center' : 'flex-start', color: css(comic ? (far(bg, POP[1]) < 12 ? bright : [255, 255, 255]) : ink(bg)), direction: rtl ? 'rtl' : 'ltr' });
    const e = el('head', box, { textAlign: align === 'center' ? 'center' : 'start', maxWidth: '100%', lineHeight: rtl ? 1.36 : 1.04 }); setType(e, sty); if (rtl) e.style.letterSpacing = '0'; const quiet = comic && text.length > 56; if (quiet) box.style.color = css(ink(bg) === C.onAccent ? C.onAccent : INK); if (comic && !quiet) Object.assign(e.style, { webkitTextStroke: `.115em ${css(INK)}`, paintOrder: 'stroke fill', textShadow: `.05em .06em 0 ${css(INK)}`, ...(!rtl && { letterSpacing: '.012em' }), wordSpacing: '.06em', lineHeight: rtl ? 1.4 : 1.14 }); e.innerHTML = words(text); if (!bold) for (const q of e.querySelectorAll('.w')) q.style.overflow = 'visible'; e.dir = rtl ? 'rtl' : 'ltr';
    for (const q of e.querySelectorAll('[data-em]')) { const s = T.em; if (!s) break; if (comic && !quiet) q.style.color = css(far(bg, POP[2]) < 12 ? [255, 255, 255] : POP[2]); if (s.italic || s.family !== T.head?.family) setType(q, s); q.style.fontSize = 'inherit'; if (rtl) q.style.letterSpacing = '0'; if (!comic && s.color && s.color[3] > 0.6 && ratio(s.color, bg) > 2.6 && far(s.color, ink(bg)) > 90) q.style.color = css(night ? blend(s.color.slice(0, 3), [255, 255, 255], 0.28) : s.color); }
    const fits = (m) => { e.style.fontSize = m + 'px'; const lh = m * (rtl ? 1.36 : 1.04); return e.offsetHeight <= h && e.scrollWidth <= w + 1 && ![...e.querySelectorAll('.w')].some((q) => q.offsetWidth > w * 1.01) && e.offsetHeight / lh <= lines + 0.6; };
    let lo = min, hi = max; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; } while (lo > 14 && !fits(lo)) lo *= 0.96;
    const refit = () => { while (lo > 14 && !fits(lo)) lo *= 0.97; }; return { box, e, refit, size: lo, ws: [...e.querySelectorAll('.w>i')] };
  };
  const rise = (ws, t, gap = 0.075, dur = 0.55, first = 0) => ws.forEach((w, i) => {
    if (calm) { const k = out((t - i * gap * 0.8 + first * 0.35) / Math.max(dur, 0.3) / 1.5, 3); w.style.opacity = k; w.style.filter = k < 0.98 ? `blur(${((1 - k) * 9).toFixed(1)}px)` : 'none'; w.style.transform = `translateY(${((1 - k) * 0.16).toFixed(3)}em)`; return; }
    if (night) { const k = out((t - i * gap * 1.2 + first * 0.4) / Math.max(dur, 0.3) / 1.25, 3); w.style.opacity = k; w.style.filter = k < 0.98 ? `blur(${((1 - k) * 22).toFixed(1)}px) brightness(${(1 + (1 - k) * 1.4).toFixed(2)})` : 'none'; w.style.transform = `scale(${(1 + (1 - k) * 0.22).toFixed(3)})`; return; }
    if (comic) { const u = step(t - i * gap + first * 0.6 + 0.04), k = u <= 0 ? 0 : spring(u / 0.62), a = [-4, 3, -2, 5, -3][i % 5]; w.style.transform = `translateY(${((1 - Math.min(1, k)) * 0.3).toFixed(3)}em) scale(${Math.max(0, k).toFixed(3)}) rotate(${(a * (1 - Math.min(1, k)) * 5 + a * 0.35).toFixed(2)}deg)`; return; }
 const k = out((t - i * gap + first) / dur, 5); w.style.transform = k >= 1 ? 'none' : `translateY(${(1 - k) * 118}%) rotate(${(1 - k) * 5}deg)`; });
  const leave = (ws, t, len, gap = 0.012) => { if (comic) return; if (!bold) { const k = clamp((t - (len - 0.3)) / 0.28); if (k > 0) for (const w of ws) w.style.opacity = 1 - k; return; } const a = t - (len - 0.24); if (a > 0) ws.forEach((w, i) => { const k = into((a - i * gap) / 0.2, 2.4); if (k > 0) w.style.transform = `translateY(${-k * 122}%)`; }); };

  // ---------- the browser window, and a camera that looks at a point on the page
  const pageC = C.bg, barC = blend(pageC, ink(pageC), lum(pageC) > 0.3 ? 0.055 : 0.1);
  const browser = (parent, bg) => {
    const p = el('persp', parent), w = el('win', p, { width: '1440px', height: '944px', borderRadius: '16px', background: css(pageC), boxShadow: `0 0 0 1px ${lum(pageC) < 0.2 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.1)'}, 0 70px 140px rgba(0,0,0,${lum(bg) < 0.1 ? 0.6 : 0.3}), 0 16px 40px rgba(0,0,0,.18)`, ...frame(bg, 1 / (full.fit || 1)), ...(night && { webkitBoxReflect: 'below 10px linear-gradient(transparent 72%,rgba(255,255,255,.22))' }) });
    const bar = el('bar', w, { background: css(barC), color: css(ink(barC)) }); bar.innerHTML = '<u></u>'; const u = el('', bar); u.outerHTML = `<span style="background:${css(blend(barC, pageC, 0.75))}">${esc(film.host)}</span>`;
    const page = el('page', w);
    // look at (fx, fy) in page pixels, s = scale
    const cam = (fx, fy, s, rx = 0, ry = 0, rz = 0, dx = 0, dy = 0) => { w.style.transform = `translate(${dx}px,${dy}px) rotateX(${rx * tilt}deg) rotateY(${ry * tilt}deg) rotateZ(${rz * tilt + (comic ? -1.6 : 0)}deg) scale(${s}) translate(${-fx}px,${-(fy + 44)}px)`; };
    return { p, w, page, cam };
  };
  const cursor = (parent) => { const c = el('cur', parent); c.innerHTML = '<svg viewBox="0 0 34 44" width="34" height="44"><path d="M4 3v31l8-7 5.5 13 6-2.600L18 25h11z" fill="#111" stroke="#fff" stroke-width="2.600" stroke-linejoin="round"/></svg>'; return c; };
  const live = film.shots.live, target = live?.target, cta = T.cta, filled = cta?.filled && cta.b.y < 870;
  const full = { fit: Math.min((W * (wide ? 0.86 : 0.9)) / 1440, (H * 0.88) / 944) }; if (!wide) full.fit = tall ? (H * 0.5) / 944 : (H * 0.8) / 944;
  // keep the camera from showing past the page when it is close
  const aim = (b, s) => { const hw = W / 2 / s, hh = H / 2 / s, x = b.x + b.w / 2, y = b.y + b.h / 2; return [hw * 2 > 1440 ? 720 : clamp(x, hw, 1440 - hw), hh * 2 > 900 ? 450 : clamp(y, hh, 900 - hh)]; };
  const closeScale = (b) => clamp((W * (wide ? 0.34 : 0.62)) / b.w, wide ? 1.55 : 1.9, wide ? 2.5 : 3.1);
  const patch = (page) => { if (!live?.close) return null; const c = live.close, q = clip(c.src, page, { left: c.x + 'px', top: c.y + 'px', width: c.w + 'px', height: c.h + 'px', opacity: 0 }); return { show(f) { const i = f - c.from; q.el.style.opacity = i >= 0 ? 1 : 0; if (i >= 0) q.show(i); } }; };

  // Where a picture and its heading go.
  const pictured = (sc, s, bg, opt = {}) => {
    const sh = s.shot, m = 0.05, cr = { x: Math.max(0, sh.crop.x - m), y: Math.max(0, sh.crop.y - m) }; cr.w = Math.min(1 - cr.x, sh.crop.w + 2 * m); cr.h = Math.min(1 - cr.y, sh.crop.h + 2 * m);
    if (s.live || !sh.even || cr.w * cr.h > 0.82) Object.assign(cr, { x: 0, y: 0, w: 1, h: 1 });
    const pw = sh.w * cr.w, ph = sh.h * cr.h, blendIn = sh.even && far(sh.bg, bg) < 14;
    const place = (x, y, w, h, o = {}) => { const k = w / pw; const b = el('pic', o.parent || sc.persp, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px', ...(!blendIn && !o.bare && frame(bg)), borderRadius: blendIn || o.bare ? 0 : Math.max(10, Math.min(30, (s.radius || 10) * k)) + 'px', ...(!blendIn && !o.bare && bold && { boxShadow: `0 0 0 1px ${lum(bg) < 0.2 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.08)'},0 50px 110px rgba(0,0,0,${lum(bg) < 0.1 ? 0.55 : 0.24})` }) }); const style = { left: -cr.x * sh.w * k + 'px', top: -cr.y * sh.h * k + 'px', width: sh.w * k + 'px', height: sh.h * k + 'px' }; return { b, c: s.live ? clip(s.live.src, b, style) : (image(sh.src, b, style), null), w, h, k }; };
    return { pw, ph, ar: pw / ph, place, blendIn, ...opt };
  };
  const bgFor = (s, i) => { if (!bold) return ground('feature', i); const sh = s.shot, e = sh.bg; if (sh.even && (far(e, C.bg) > 26 || i % 2 === 0)) return e; if (sh.even && far(e, C.bg) <= 26) return i % 2 ? C.accent : C.bg; return i % 2 ? C.accent : far(C.bg, [255, 255, 255]) < 20 ? blend(C.bg, C.accent, 0.08) : C.bg; };
  const drift = (i) => (i % 2 ? 1 : -1) * (film.dir === 'rtl' ? -1 : 1);

  const make = {
    title(s, sc) {
      const bg = ground('title'), px = W * (wide ? 0.075 : 0.085); sc.root.style.background = css(bg); const cam = el('fill', sc.root);
      const h = headline(cam, s.text, { x: px, y: H * 0.1, w: W - px * 2, h: H * (tall ? 0.6 : 0.8), bg, max: H * (wide ? 0.4 : 0.24), lines: tall ? 7 : 4, valign: 'center', align: bold ? 'start' : 'center' }); if (comic) h.box.style.rotate = '-3deg'; if (tall) h.box.style.top = H * 0.2 + 'px';
      const n = h.ws.length, gap = Math.min(0.13, (s.len * 0.42) / n);
      // a part set in its own colour or slant on the site gets a marker stroke when colour alone would not show
      const ems = [...h.e.querySelectorAll('[data-em]')]; if (bold && ems.length && T.em && !T.em.italic && T.em.family === T.head?.family && !ems[0].style.color) for (const q of ems) { q.style.color = css(bg); q.style.background = css(ink(bg)); q.style.borderRadius = '.08em'; q.style.margin = '0'; plate(q); } h.refit();
      return (t) => { rise(h.ws, t, gap, 0.6, 0.5); ems.forEach((q) => { if (q.style.background) { const i = h.ws.indexOf(q.firstChild), k = out((t - i * gap + 0.35) / 0.4, 4); q.style.clipPath = `inset(0 ${film.dir === 'rtl' ? 0 : (1 - k) * 100}% 0 ${film.dir === 'rtl' ? (1 - k) * 100 : 0}%)`; } }); leave(h.ws, t, s.len); const go = into((t - (s.len - 0.24)) / 0.2, 2); if (go > 0) for (const q of ems) if (q.style.background) q.style.clipPath = `inset(0 0 ${go * 100}% 0)`; cam.style.transform = `scale(${1 + 0.045 * (t / s.len)})`; };
    },
    hero(s, sc) {
      const bg = ground('hero'); sc.root.style.background = css(bg); if (tall && film.shots.phone) return make.pocket(s, sc);
      const b = browser(sc.root, bg), l = clip(live.src, b.page), near = calm ? full.fit * 0.93 : night ? full.fit * 1.5 : filled ? closeScale(cta.b) : 1.5, focus = filled ? cta.b : film.shots.head || { x: 220, y: 200, w: 1000, h: 400 };
      const a0 = calm ? [720, 428] : night ? [720, 330] : aim(focus, near), blob = el('fill', sc.root, { background: css(comic ? POP[0] : bg), transformOrigin: '0 0', ...(comic && { border: `${8 * U}px solid ${css(INK)}` }) }); if (calm || night) blob.style.display = 'none';
      return (t) => {
        l.show(pingpong(t * live.fps, Math.min(live.src.length, 40)));
        const k = calm ? soft(t / s.len) : inout((t - (night ? 0.1 : 0.42)) / (night ? 2.1 : 1.15)), d = t / s.len; if (calm) { const o = out(t / 0.9, 3); b.p.style.opacity = o; b.p.style.transform = `translateY(${(1 - o) * 46}px)`; } if (night) b.w.style.filter = t < 1.7 ? `brightness(${mix(0.06, 1, soft((t - 0.1) / 1.5)).toFixed(3)})` : 'none'; const sc0 = mix(near * (1 + 0.05 * clamp(t / 0.6)), full.fit * (0.97 + 0.07 * d), k), side = drift(0);
        b.cam(mix(a0[0], 720, k), mix(a0[1], 428, k), sc0, mix(0, 7, k) * (1 - 0.85 * soft((t - 1.2) / 2.2)), side * mix(0, 11, k) * (1 - 1.25 * soft((t - 1.1) / 2.6)), 0);
        if (calm || night) { /* the light does the work */ } else if (filled) { // the colour of the opening shrinks into the real button
          const g = inout(t / 0.62), q = cta.b, x = (q.x - a0[0]) * sc0 + W / 2, y = (q.y - a0[1]) * sc0 + H / 2, x1 = mix(0, x, g), y1 = mix(0, y, g), w1 = mix(W, q.w * sc0, g), h1 = mix(H, q.h * sc0, g);
          Object.assign(blob.style, { left: x1 + 'px', top: y1 + 'px', width: w1 + 'px', height: h1 + 'px', right: 'auto', bottom: 'auto', borderRadius: Math.min(cta.radius, 0.5) * h1 * g + 'px', opacity: t > 0.62 ? 0 : 1 - into((g - 0.86) / 0.14, 1), background: css(blend(comic ? POP[0] : C.accent, cta.bg, g)) });
        } else { const g = inout(t / 0.6); blob.style.transform = `translateY(${-g * H * 1.02}px)`; }
        whip(b.p, t, s.len, side, 0, { in: false });
      };
    },
    pocket(s, sc) { // the opening for tall films: the phone version, full frame
      const ph = film.shots.phone, bg = ground('hero'); sc.root.style.background = css(bg); const k = (W * 0.75) / 402, p = el('persp', sc.root), f = phoneBox(p, 402 * k, 874 * k, bg), c = clip(ph.live?.src || [ph.src], f.in); const blob = el('fill', sc.root, { background: css(comic ? POP[0] : bg), ...(!bold && !comic && { display: 'none' }) });
      return (t) => { if (calm) p.style.opacity = out(t / 0.9, 3); if (night) f.b.style.filter = t < 1.6 ? `brightness(${mix(0.06, 1, soft(t / 1.5)).toFixed(3)})` : 'none'; c.show(t < 1 ? 0 : (t - 1) * 30); const g = inout(t / 0.6), e = out((t - 0.1) / 1.1, 4), d = t / s.len; blob.style.transform = `translateY(${-g * H * 1.02}px)`; f.b.style.left = (W - f.w) / 2 + 'px'; f.b.style.top = (H - f.h) / 2 + 'px'; f.b.style.transform = `translateY(${(1 - e) * (calm ? 60 : 500)}px) rotateX(${((1 - e) * 24 + 3) * tilt}deg) rotateY(${mix(-12, 6, d) * tilt}deg) rotateZ(${comic ? -3 : 0}deg) scale(${mix(0.96, 1.05, d)})`; whip(p, t, s.len, 0, -1, { in: false }); };
    },
    feature(s, sc, i) {
      const bg = bgFor(s, i); sc.root.style.background = css(bg); sc.persp = el('persp', sc.root); const P = pictured(sc, s, bg), dir = drift(i), M = Math.min(W, H) * 0.085, title = s.title, two = film.dir === 'rtl';
      let pic, h, pan = 0; const sub = title;
      if (!sub) { const fit = Math.max(W / P.pw, H / P.ph), cont = Math.min((W * 0.88) / P.pw, (H * 0.86) / P.ph), k = wide ? cont : Math.min(fit, (H * 0.6) / P.ph); pic = P.place((W - P.pw * k) / 2, (H - P.ph * k) / 2, P.pw * k, P.ph * k); pan = Math.max(0, P.pw * k - W + M); }
      else if (wide && P.ar < 1.5) { // picture beside heading
        const bh = H * (P.blendIn ? 0.92 : 0.82), bw = W * 0.54, k = Math.min(bw / P.pw, bh / P.ph, 2.3), left = (i % 2 === 1) !== two, w = P.pw * k, hh = P.ph * k, x = left ? M + (bw - w) / 2 : W - M - w - (bw - w) / 2; pic = P.place(x, (H - hh) / 2, w, hh);
        const tw = W - bw - M * 3; h = headline(sc.root, title, { x: left ? W - M - tw : M, y: H * 0.12, w: tw, h: H * 0.76, bg, max: title.length < 14 ? 210 : 150, lines: 5 });
      } else if (wide) { // heading over a wide picture that runs off the bottom
        const th = title.length > 40 ? H * 0.23 : H * 0.17; h = headline(sc.root, title, { x: M, y: M * (calm ? 1 : 0.8), w: W - M * 2, h: th, bg, max: 132, lines: 2, valign: 'top', align: calm ? 'center' : 'start' }); const top = M * 0.8 + h.e.offsetHeight + H * 0.065, room = H - top, k = Math.min((W - M * 2) / P.pw, Math.max(room / P.ph, room / P.ph * 1.35), 2.5), w = P.pw * k; const over = P.ph * k > room - 20; pic = P.place((W - w) / 2, over ? top : top + (room - P.ph * k) / 2 - H * 0.03, w, P.ph * k);
      } else { // tall and square: heading above, picture below, sliding sideways if it is wide
        const th = H * (tall ? 0.2 : 0.22); h = headline(sc.root, title, { x: M, y: 0, w: W - M * 2, h: th, bg, max: tall ? 136 : 100, lines: 4, valign: 'top' }); const hh = h.e.offsetHeight, gapY = H * (tall ? 0.035 : 0.05), room = H * (tall ? 0.8 : 0.9) - hh - gapY, inW = W - M * 2, k = Math.min(Math.max(inW / P.pw, Math.min((H * (tall ? 0.46 : 0.6)) / P.ph, (inW * 2.3) / P.pw)), room / P.ph, 2.6), w = P.pw * k, ph = P.ph * k, top = (H - hh - gapY - ph) / 2; h.box.style.top = top + 'px'; pan = Math.max(0, w - inW); pic = P.place(pan ? (two ? M - pan : M) : (W - w) / 2, top + hh + gapY, w, ph);
      }
      // second half: cut close, on the beat
      const close = !calm && !comic && s.beats >= 5 && s.closeup !== false && wide && s.shot.w * P.pw / s.shot.w * 2 >= 1500 ? s.len - beat * 2 : Infinity; let near = null, B = null;
      if (close < Infinity) { B = el('fill', sc.root, { background: css(s.shot.bg), visibility: 'hidden', perspective: '2400px' }); const k = Math.max((W * 1.02) / P.pw, (H * 1.02) / P.ph) * 1.14; near = P.place((W - P.pw * k) / 2, (H - P.ph * k) / 2, P.pw * k, P.ph * k, { parent: B, bare: true }); near.x = (P.pw * k - W) / 2; near.y = (P.ph * k - H) / 2; }
      return (t) => {
        const f = pingpong(t * (s.live?.fps || 30), s.live?.src.length || 1); const e = out(t / 0.75, 5), d = t / s.len;
        if (B) { const on = t >= close; B.style.visibility = on ? 'inherit' : 'hidden'; if (on) { const u = (t - close) / (s.len - close); near.c?.show(f); near.b.style.transform = `translate(${dir * mix(near.x * 0.7, -near.x * 0.7, u)}px,${mix(near.y * 0.8, near.y * 0.1, u)}px) scale(${1.0 + 0.05 * u})`; whip(near.b.parentNode, t - close, s.len - close, dir, 0, { soft: true, len: s.len - close }); return; } }
        pic.c?.show(f); const px = pan ? mix(0, -pan, soft((t - 0.35) / (s.len - 0.6))) * (two ? -1 : 1) : 0;
        const po = comic ? spring((step(t) + 0.04) / 0.7) : 1; pic.b.style.transform = `translate(${dir * (1 - e) * W * (bold ? 0.22 : night ? 0.1 : 0) + px}px,${(1 - e) * (calm ? 26 : 40)}px) rotateX(${tilt * ((1 - e) * 8 + (P.blendIn ? 0 : 3 * (1 - d)))}deg) rotateY(${tilt * dir * ((1 - e) * -26 + (P.blendIn ? 0 : -5 + 6 * d))}deg) rotateZ(${comic ? dir * (1.8 + (1 - Math.min(1, po)) * 10) : 0}deg) scale(${(0.985 + 0.045 * d) * (comic ? 0.94 * Math.max(0.01, po) : 1)})`;
        pic.b.style.opacity = P.blendIn ? out(t / 0.25) : 1; if (h) { rise(h.ws, t - 0.05, 0.05, 0.5, 0.06); if (!B) leave(h.ws, t, s.len, 0.006); }
        whip(sc.persp, t, B ? 1e9 : s.len, dir, 0);
      };
    },
    montage(s, sc) {
      const each = s.len / s.pics.length, cuts = s.pics.map((q, i) => {
        const bg = bgFor(q, i + 1), r = el('fill', sc.root, { background: css(bg), visibility: 'hidden' }), dec = decor(r, 'montage'), o = { persp: el('persp', r) }, P = pictured(o, q, bg), k = Math.min((W * (wide ? 0.8 : 1.15)) / P.pw, (H * (wide ? 0.82 : 0.56)) / P.ph, 3), pic = P.place((W - P.pw * k) / 2, (H - P.ph * k) / 2, P.pw * k, P.ph * k); return { r, pic, dec, p: o.persp };
      });
      return (t) => { const i = clamp(Math.floor(t / each), 0, cuts.length - 1), u = t - i * each; cuts.forEach((c, j) => (c.r.style.visibility = j === i ? 'inherit' : 'hidden')); const c = cuts[i], e = out(u / 0.32, 4), d = i % 2 ? 1 : -1; c.dec?.(u); c.pic.c?.show(pingpong(u * 30 + 6, 60)); c.pic.b.style.transform = comic ? `rotateZ(${d * 2.4}deg) scale(${(0.92 * Math.max(0.01, spring((step(u) + 0.08) / 0.5))).toFixed(3)})` : calm || night ? `scale(${1 + 0.05 * (u / each)})` : i % 3 === 2 ? `scale(${mix(1.35, 1.02, e) - u * 0.03}) rotateZ(${(1 - e) * -4}deg)` : `translate(${i % 3 ? 0 : d * (1 - e) * W * 0.3}px,${i % 3 ? (1 - e) * H * 0.35 : 0}px) rotateY(${d * (4 - 10 * (u / each)) * -1}deg) scale(${1 + u * 0.06})`; whip(c.p, u, each, i % 3 ? 0 : d, i % 3 ? 1 : 0, { soft: true, len: each }); };
    },
    words(s, sc) {
      const each = s.len / s.lines.length, pal = comic ? POP : night ? [dusk] : calm ? [C.bg] : [C.bg, C.accent, ink(C.bg)], cuts = s.lines.map((l, i) => { const bg = pal[i % pal.length], r = el('fill', sc.root, { background: css(bg), visibility: 'hidden' }), dec = decor(r, 'title'), m = W * 0.06; return { r, dec, h: headline(r, l, { x: m, y: H * 0.1, w: W - m * 2, h: H * 0.8, bg, max: H * (wide ? 0.52 : 0.26), lines: wide ? 2 : 4, align: 'center' }) }; });
      return (t) => { const i = clamp(Math.floor(t / each), 0, cuts.length - 1), u = t - i * each; cuts.forEach((c, j) => (c.r.style.visibility = j === i ? 'inherit' : 'hidden')); cuts[i].dec?.(u); rise(cuts[i].h.ws, u, 0.02, 0.2, 0.1); cuts[i].h.box.style.transform = `scale(${0.96 + 0.07 * out(u / each, 2)})`; };
    },
    statement(s, sc) {
      const bg = ground('statement'), m = W * (wide ? (bold ? 0.09 : 0.13) : 0.08); sc.root.style.background = css(bg); const h = headline(sc.root, s.text, { x: m, y: H * 0.12, w: W - m * 2, h: H * 0.76, bg, max: (wide ? 128 : 104) * (calm ? 1.35 : 1), lines: wide ? 5 : 9, align: bold ? 'start' : 'center' }), n = h.ws.length, span = s.len - 1.15;
      return (t) => { if (comic) { rise(h.ws, t, Math.min(0.12, span / n * 0.8), 0.4, 0.1); return; } h.ws.forEach((w, i) => { const k = out((t + 0.12 - (i / n) * span) / 0.32, 3); w.style.opacity = 0.13 + 0.87 * k; w.style.transform = `translateY(${(1 - k) * 10}%)`; }); leave(h.ws, t, s.len, 0.004); h.box.style.transform = `scale(${1 + 0.03 * (t / s.len)})`; };
    },
    details(s, sc) { // very close, on three real parts of the first screen
      sc.root.style.background = css(C.bg); const each = s.len / s.boxes.length, r = el('fill', sc.root, { background: css(C.bg), overflow: 'hidden' }), pg = el('', r, { position: 'absolute', left: 0, top: 0, width: '1440px', height: '900px', transformOrigin: '0 0' }); image(film.shots.sharp.src, pg, { width: '1440px', height: '900px', display: 'block' });
      const views = s.boxes.map((b) => { const lim = b.k === 'art' ? 0.9 : b.k === 'head' ? 0.96 : 0.6, sMin = Math.max(W / 1440, H / 900), k = clamp(Math.min((W * lim) / b.w, (H * 0.8) / b.h), sMin * 1.12, 3.4); return { k, c: aim(b, k) }; });
      return (t) => { const i = clamp(Math.floor(t / each), 0, views.length - 1), u = (t - i * each) / each, v = views[i], k = v.k * (1.0 + 0.09 * u), d = i % 2 ? 1 : -1, x = v.c[0] + (d * (0.5 - u) * 60) / v.k * 2, y = v.c[1]; pg.style.transform = `translate(${W / 2}px,${H / 2}px) scale(${k}) translate(${-clamp(x, W / 2 / k, Math.max(W / 2 / k, 1440 - W / 2 / k))}px,${-clamp(y, H / 2 / k, Math.max(H / 2 / k, 900 - H / 2 / k))}px)`; whip(r, t - i * each, each, d, 0, { soft: true, len: each }); };
    },
    scroll(s, sc, i) {
      const sh = film.shots.scroll, bg = ground('scroll', i); sc.root.style.background = css(bg); const b = browser(sc.root, bg), c = clip(sh.src, b.page), side = drift(i), base = Math.max(W / 1440, H / 944);
      return (t) => { const d = t / s.len, k = soft(d); c.show((t / s.len) * (sh.src.length - 1)); b.cam(720, mix(500, 440, k), base * mix(1.42, 1.13, k), mix(30, 8, k), side * mix(-9, 3, k), side * mix(9, 0, k)); whip(b.p, t, s.len, 0, 1, { soft: true }); };
    },
    phone(s, sc, i) {
      const ph = film.shots.phone, bg = !bold ? ground('phone', i) : i % 2 && far(C.bg, C.accent) > 60 ? C.bg : C.accent; sc.root.style.background = css(bg); const p = el('persp', sc.root), n = wide ? 3 : 1, k = wide ? (H * 0.98) / 874 : (tall ? W * 0.75 : H * 0.42) / 402, boxes = [];
      for (const j of wide ? [0, 2, 1] : [1]) { const f = phoneBox(p, 402 * k, 874 * k, bg), src = ph.live?.src || [ph.src]; boxes[j] = { ...f, j: wide ? j - 1 : 0, c: clip(src, f.in) }; }
      return (t) => { for (const f of boxes) if (f) { const e = out((t - Math.abs(f.j) * 0.09) / 0.85, 5), d = t / s.len; f.c.show(8 + t * 30 + f.j * 16 + (f.j ? 14 : 0)); f.b.style.left = (W - f.w) / 2 + f.j * f.w * 1.17 + 'px'; f.b.style.top = (H - f.h) / 2 + (f.j ? H * 0.1 * f.j : H * (tall ? 0 : 0.03)) - (f.j * d + (f.j ? 0 : -d)) * 40 + 'px'; f.b.style.transform = `translateY(${(1 - e) * H * (calm ? 0.06 : 0.9)}px) rotateY(${tilt * (f.j * -10 + 4 - 8 * d)}deg) rotateX(${tilt * (1 - e) * 20}deg) rotateZ(${comic ? f.j * 5 - 2 : 0}deg) scale(${1 + 0.03 * d})`; } whip(p, t, s.len, 0, 1); void n; };
    },
    code(s, sc) {
      const bg = comic ? ground('code') : night ? dusk : lum(C.bg) < 0.08 ? C.accent : [14, 14, 17]; sc.root.style.background = css(bg); const m = W * 0.07, e = el('', sc.root, { position: 'absolute', left: m + 'px', right: m + 'px', top: '50%', color: css(ink(bg)), fontFamily: (T.mono ? T.mono + ',' : '') + 'ui-monospace,Menlo,monospace', fontWeight: 500, direction: 'ltr', transform: 'translateY(-50%)', lineHeight: 1.35, overflowWrap: 'anywhere' }), sz = Math.min(110, ((W - m * 2) / (s.text.length + 3)) * 1.62); e.style.fontSize = Math.max(sz, wide ? 44 : 58) + 'px';
      e.innerHTML = `<span style="color:${css(ratio(C.accent, bg) > 2.4 ? C.accent : blend(ink(bg), bg, 0.5))}">$ </span>` + [...s.text].map((c) => `<b style="font-weight:inherit">${esc(c)}</b>`).join('') + `<s style="display:inline-block;width:.55em;height:1.05em;background:currentColor;vertical-align:-.16em;margin-inline-start:.08em"></s>`; if (comic) { Object.assign(e.style, { background: '#fff', color: css(INK), border: `${8 * U}px solid ${css(INK)}`, boxShadow: `${18 * U}px ${20 * U}px 0 ${css(INK)}`, padding: '.7em .6em', rotate: '-1.6deg' }); let q = parseFloat(e.style.fontSize); while (e.scrollWidth > e.clientWidth + 1 && q > 20) e.style.fontSize = (q *= 0.94) + 'px'; } const cs = [...e.querySelectorAll('b')], cr = e.querySelector('s'), rate = Math.min(0.05, (s.len - 1.3) / cs.length);
      return (t) => { const n = Math.floor((t - 0.1) / rate) + 2; cs.forEach((c, i) => (c.style.visibility = i < n ? 'inherit' : 'hidden')); const last = cs[Math.min(cs.length - 1, Math.max(0, n - 1))]; cr.style.transform = `translate(${last.offsetLeft + last.offsetWidth - cs.at(-1).offsetLeft - cs.at(-1).offsetWidth}px,${last.offsetTop - cs.at(-1).offsetTop}px)`; cr.style.opacity = n < cs.length || t % 1 < 0.5 ? 1 : 0; e.style.transform = `translateY(-50%) scale(${1 + 0.03 * (t / s.len)})`; };
    },
    press(s, sc) {
      const bg = ground('press'), last = ground('end'); sc.root.style.background = css(bg); const b = browser(sc.root, bg), l = clip(live.src, b.page), near = patch(b.page), cur = cursor(b.page), hit = el('', b.page, { position: 'absolute', borderRadius: '50%', border: '3px solid ' + css(ink(cta?.filled ? cta.bg : C.bg)), pointerEvents: 'none' }), from = live.close?.from || 40, T0 = 0.05, press = s.len - 0.62, frames = live.src.length;
      const z = closeScale({ w: Math.max(target.w, 200) }), both = live.kind === 'type' && filled && Math.abs(cta.b.y - target.y) < 120 ? { x: Math.min(target.x, cta.b.x), y: target.y, w: Math.max(target.x + target.w, cta.b.x + cta.b.w) - Math.min(target.x, cta.b.x), h: target.h } : target, z1 = live.kind === 'type' ? clamp((W * 0.86) / both.w, tall ? 1.35 : 1.25, 2.4) : z, end = aim(both, z1), z0 = Math.max(W / 1440, H / 944) * 1.06, begin = aim({ x: mix(target.x, 720, 0.4), y: mix(target.y, 450, 0.4), w: 1, h: 1 }, z0), blob = el('fill', sc.root, { background: css(last), visibility: 'hidden', ...(comic && { border: `${8 * U}px solid ${css(INK)}` }) });
      const src = live.kind === 'type' && filled ? cta.b : target, rad = live.kind === 'type' && !filled ? 0.2 : cta?.radius || 0.2;
      return (t) => {
        const f = clamp(from - 4 + (t - T0) * live.fps * (live.kind === 'type' ? 1.6 : 1.55), 0, frames - 1); l.show(f); near?.show(Math.floor(f)); const k = inout((t + 0.25) / 1.35), sN = mix(z0, z1, k) * (1 + 0.03 * (t / s.len)), fx = mix(begin[0], end[0], k), fy = mix(begin[1], end[1], k); b.cam(fx, fy, sN);
        const p = live.path[Math.floor(f)] || live.path.at(-1), dn = t > press ? Math.max(0, 1 - Math.abs(t - press - 0.07) / 0.09) : 0, cs = 1.25 / Math.sqrt(sN / 1.4); cur.style.opacity = live.kind === 'type' && f > live.arrive + 5 ? 0 : 1; cur.style.transform = `translate(${p[0]}px,${p[1]}px) scale(${cs * (1 - 0.2 * dn)})`;
        const r = clamp((t - press - 0.05) / 0.35), R = 70 * out(r, 3); Object.assign(hit.style, { left: p[0] - R + 'px', top: p[1] - R + 'px', width: R * 2 + 'px', height: R * 2 + 'px', opacity: r > 0 && r < 1 ? 0.7 * (1 - r) : 0 });
        const g = into((t - press - 0.12) / (s.len - press - 0.14), 2.6); blob.style.visibility = g > 0 ? 'inherit' : 'hidden'; if (g > 0 && !bold && !comic) blob.style.opacity = clamp((t - press - 0.2) / (s.len - press - 0.24)); else if (g > 0) { const x = (src.x - fx) * sN + W / 2, y = (src.y - fy) * sN + H / 2; Object.assign(blob.style, { left: mix(x, -4, g) + 'px', top: mix(y, -4, g) + 'px', width: mix(src.w * sN, W + 8, g) + 'px', height: mix(src.h * sN, H + 8, g) + 'px', right: 'auto', bottom: 'auto', borderRadius: Math.min(rad, 0.5) * src.h * sN * (1 - g) + 'px', background: css(blend(cta?.filled ? cta.bg : last, last, g)) }); }
        whip(b.p, t, 1e9, 0, 0, { soft: true });
      };
    },
    end(s, sc) {
      const bg = ground('end'), on = comic ? INK : ink(bg); sc.root.style.background = css(bg); const cam = el('fill', sc.root, { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: H * (tall ? 0.03 : 0.045) + 'px', color: css(on) });
      const lg = film.logo, icon = lg && lg.w / lg.h < 1.7; let tile = null; if (icon) { const z = Math.min(W, H) * 0.17; tile = el('', cam, { width: z + 'px', height: z + 'px', borderRadius: z * 0.24 + 'px', background: css(C.bg), display: 'grid', placeItems: 'center', boxShadow: '0 24px 60px rgba(0,0,0,.22)' }); image(lg.src, tile, { maxWidth: '62%', maxHeight: '62%', width: lg.w >= lg.h ? '62%' : 'auto', height: lg.h > lg.w ? '62%' : 'auto' }); }
      const wrap = el('', cam, { position: 'relative', width: W * 0.86 + 'px', height: H * (tall ? 0.15 : 0.3) + 'px' }), h = headline(wrap, s.text, { x: 0, y: 0, w: W * 0.86, h: H * (tall ? 0.15 : 0.3), bg, max: H * (wide ? 0.27 : 0.13), lines: 1, align: 'center' }); if (!comic) h.box.style.color = css(on); wrap.style.height = h.e.offsetHeight + 'px'; h.box.style.height = '100%';
      const row = el('', cam, { direction: 'ltr' }); setType(row, { family: T.body?.family, weight: 500 }, 46 * U); row.textContent = s.line; if (comic) Object.assign(row.style, { background: '#fff', color: css(INK), border: `${6 * U}px solid ${css(INK)}`, boxShadow: `${8 * U}px ${9 * U}px 0 ${css(INK)}`, padding: '.22em .7em .28em', rotate: '-1.5deg' });
      const cr = film.credit ? el('credit', sc.root, { color: css(on), right: 44 * U + 'px', bottom: 40 * U + 'px', ...(tall && { right: 'auto', left: '50%', transform: 'translateX(-50%)', bottom: H * 0.1 + 'px', whiteSpace: 'nowrap' }) }) : null; if (cr) cr.innerHTML = MOTH + (film.lang?.startsWith('fa') ? '<span dir="rtl">با filmoth ساخته شده</span>' : '<span>made with filmoth</span>');
      const fly = film.otto ? el('', sc.root, { position: 'absolute', left: 0, top: 0, width: '420px', height: '336px', margin: '-168px 0 0 -210px', backgroundRepeat: 'no-repeat', filter: 'drop-shadow(0 24px 22px rgba(0,0,0,.28))' }) : null; if (fly) for (const n of ['otto', 'otto-flight']) { const i = new Image(); i.src = `/stage/${n}.webp`; loads.push(i.decode().catch(() => {})); }
      return (t) => { if (fly) { const k = out((t - 0.5) / 1.5, 3), g = h.e.getBoundingClientRect(), r0 = root.getBoundingClientRect(), z = r0.width / W, x = mix(-260, (g.right - r0.left) / z - 30 * U, k), y = mix(H * 0.2, (g.top - r0.top) / z - 40 * U, k) + Math.sin(t * 7) * 60 * (1 - k), sat = k > 0.985; fly.style.transform = `translate(${x}px,${y}px) rotate(${mix(20, -6, k)}deg) scale(${0.86 * U})`; Object.assign(fly.style, sat ? { backgroundImage: 'url(/stage/otto.webp)', backgroundSize: '420px 336px', backgroundPosition: '0 0' } : { backgroundImage: 'url(/stage/otto-flight.webp)', backgroundSize: '5040px 336px', backgroundPosition: `${-420 * (Math.floor(t * 72) % 12)}px 0` }); } rise(h.ws, t, 0.07, 0.6, 0.12); if (tile) { const k = spring((t - 0.02) / 0.8); tile.style.transform = `scale(${clamp(k, 0, 1.3)}) rotate(${(1 - clamp(k)) * -14}deg)`; } const a = out((t - 0.22) / 0.55); row.style.opacity = a; row.style.transform = `translateY(${(1 - a) * 40}px)`; if (cr) cr.style.opacity = 0.7 * out((t - 0.6) / 0.5); cam.style.transform = `scale(${1 + 0.03 * (t / s.len)})`; };
    },
  };
  // A current phone: thin even bezel, metal edge, side keys, the pill at the top, and a status bar in the page's own top colour.
  const phoneBox = (p, w, h, bg) => {
    const m = w * 0.027, bar = w * 0.134, rim = w * 0.011, b = el('phone', p, { width: w + m * 2 + 'px', height: h + m * 2 + 'px', borderRadius: w * 0.178 + 'px', overflow: 'visible', background: '#050506', boxShadow: comic ? `0 0 0 ${7 * U}px ${css(INK)},${18 * U}px ${20 * U}px 0 ${css(INK)}` : `0 0 0 ${rim}px #8e9096,0 0 0 ${rim * 1.35}px #4b4d53,inset 0 0 0 ${rim * 0.5}px #1b1c1f,0 50px 110px rgba(0,0,0,${lum(bg) < 0.1 ? 0.6 : 0.32})${night ? `,0 0 ${140 * U}px rgba(${glow.map(Math.round).join()},.28)` : ''}` });
    if (!comic) for (const [side, y, l] of [['left', 0.17, 0.035], ['left', 0.235, 0.07], ['left', 0.325, 0.07], ['right', 0.26, 0.11]]) el('', b, { position: 'absolute', [side]: -rim * 2.1 + 'px', top: y * h + 'px', width: rim * 1.6 + 'px', height: l * h + 'px', borderRadius: rim * 0.6 + 'px', background: '#6c6e74', zIndex: -1 });
    const scr = el('', b, { position: 'absolute', inset: m + 'px', borderRadius: w * 0.152 + 'px', overflow: 'hidden', background: css(C.bg) }), top = el('', scr, { position: 'absolute', left: 0, right: 0, top: 0, height: bar + 'px', zIndex: 2, background: css(C.bg), color: css(ink(C.bg)), direction: 'ltr' }), n = el('', scr, { position: 'absolute', left: 0, right: 0, top: bar + 'px', height: h + 'px' });
    el('', top, { position: 'absolute', left: '50%', top: bar * 0.21 + 'px', width: w * 0.305 + 'px', height: w * 0.088 + 'px', marginLeft: -w * 0.1525 + 'px', borderRadius: '99px', background: '#000' });
    const clock = el('', top, { position: 'absolute', left: w * 0.125 + 'px', top: bar * 0.31 + 'px', font: `600 ${w * 0.042}px/1.2 ui-sans-serif,-apple-system,"Segoe UI",sans-serif` }); clock.textContent = '9:41';
    const bits = el('', top, { position: 'absolute', right: w * 0.082 + 'px', top: bar * 0.35 + 'px', width: w * 0.165 + 'px' }); bits.innerHTML = '<svg viewBox="0 0 66 14" fill="currentColor" style="display:block;width:100%"><rect y="8" width="3" height="4" rx=".8"/><rect x="4.600" y="6" width="3" height="6" rx=".8"/><rect x="9.200" y="3.500" width="3" height="8.500" rx=".8"/><rect x="13.800" y="1" width="3" height="11" rx=".8"/><path d="M29 2.200c2.600 0 5 1 6.800 2.700l-1.500 1.600A7.700 7.700 0 0 0 29 4.400c-2 0-3.900.8-5.300 2.100l-1.500-1.600A9.900 9.900 0 0 1 29 2.200zm0 4.200c1.500 0 2.800.6 3.800 1.500l-1.500 1.600A3.400 3.400 0 0 0 29 8.600c-.9 0-1.700.3-2.300.9l-1.500-1.600A5.600 5.600 0 0 1 29 6.400zM29 10l1.300.9L29 12.300l-1.300-1.400z"/><rect x="42.500" y="1.500" width="19" height="10.500" rx="3.200" fill="none" stroke="currentColor" opacity=".45"/><rect x="44" y="3" width="16" height="7.500" rx="1.900"/><path d="M63 5v3.500c.8-.3 1.300-1 1.300-1.750S63.800 5.300 63 5z" opacity=".5"/></svg>';
    el('', scr, { position: 'absolute', left: '50%', bottom: w * 0.02 + 'px', width: w * 0.34 + 'px', height: w * 0.0125 + 'px', marginLeft: -w * 0.17 + 'px', borderRadius: '9px', background: '#000', mixBlendMode: 'difference', filter: 'invert(1)', opacity: 0.75, zIndex: 3 });
    loads.push(phoneTop().then((c) => { if (c) { top.style.background = css(c); top.style.color = css(ratio(c, [255, 255, 255]) > ratio(c, INK) ? [255, 255, 255] : INK); } })); return { b, in: n, w: w + m * 2, h: h + m * 2 };
  };
  let topColour; const phoneTop = () => (topColour ??= (async () => { const b = await createImageBitmap(await (await fetch(url(film.shots.phone.src))).blob()), x = new OffscreenCanvas(9, 1).getContext('2d'); x.drawImage(b, 0, 2, b.width, 4, 0, 0, 9, 1); const d = x.getImageData(0, 0, 9, 1).data, px = [...Array(9)].map((_, i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); return px.sort((a, c) => lum(a) - lum(c))[4]; })().catch(() => null));

  // Scenes start fast and leave fast, with blur in the direction of travel, so a hard cut lands between two moving pictures.
  let mv = [0, 0];
  const whip = (e, t, len, dx, dy, o = {}) => {
    const L0 = o.len || len; if (calm || night) { const inn = Math.min(calm ? 0.6 : 0.4, L0 * 0.4), outT = Math.min(calm ? 0.34 : 0.22, L0 * 0.25), a = o.in === false ? 1 : out(t / inn, 2), z = len > 1e8 ? 0 : clamp((t - (L0 - outT)) / outT); if (o.in !== false || z > 0) e.style.opacity = a * (1 - z); e.style.scale = night && o.in !== false ? mix(1.05, 1, a) : 1; return; }
    if (comic) { const u = step(t), k = o.in === false ? 1 : clamp(u / 0.17); e.style.translate = `${dx * (1 - k) * W * 0.05}px ${dy * (1 - k) * H * 0.05}px`; return; }
    const A = o.soft ? 0.5 : 1, i = o.in === false ? 1 : clamp(t / 0.3), q = 1 - i, enter = q ** 3, L = o.len || len, x = len > 1e8 ? 0 : into((t - (L - 0.15)) / 0.15, 2.2); const off = (enter * 0.16 - x * 0.2) * A; void L;
    const travel = [dx * off * W, dy * off * H]; e.style.translate = travel[0] || travel[1] ? `${travel[0]}px ${travel[1]}px` : 'none'; const v = (3 * q * q * 0.16 / 0.3 * 0.012 + (x > 0 ? 0.02 * x : 0)) * A; mv = [Math.abs(dx) * v * W, Math.abs(dy) * v * H]; const on = mv[0] + mv[1] > 0.9; if (on) mbg.setAttribute('stdDeviation', `${mv[0].toFixed(1)} ${mv[1].toFixed(1)}`); e.style.filter = on ? 'url(#mb)' : 'none';
  };

  // ---------- build
  if (film.credit && film.lang?.startsWith('fa')) await document.fonts.load('600 24px "Filmoth Farsi"', 'ساخته').catch(() => {});
  await document.fonts.ready; const need = [T.head, T.em, T.body].filter(Boolean); const sample = film.scenes.map((s) => [s.text, s.title, ...(s.lines || [])].join(' ')).join(' ') + film.brand + film.host;
  // Lay the words out off screen in every style first. That makes the browser fetch the right files, so headlines are measured in the real font.
  const probe = el('', document.body, { position: 'absolute', left: '-9999px', width: '900px', visibility: 'hidden' }); for (const n of [...need, T.mono && { family: T.mono, weight: 500 }].filter(Boolean)) { const d = el('', probe); setType(d, n, 40); d.textContent = sample.replace(/\*/g, ''); }
  probe.offsetHeight; await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); await document.fonts.ready; probe.remove();
  if (root.build !== mine) return null; // a newer build has taken the stage
  const scenes = timeline(film); if (scenes.length) scenes.at(-1).last = true;
  let fi = 0; const built = scenes.map((s, i) => { const r = el('sc', root), sc = { root: r }, dec = decor(r, s.type), go = (make[s.type] || make.words)(s, sc, s.type === 'feature' ? fi++ : i); return { s, r, run: dec ? (t) => { dec(t); go(t); } : go }; });
  for (const i of root.querySelectorAll('.phone img,.phone canvas')) Object.assign(i.style, { left: 0, top: 0, width: '100%', height: '100%', objectFit: 'cover' });
  const total = scenes.reduce((a, s) => a + s.len, 0); let now = -1;
  const at = (t) => { t = clamp(t, 0, total - 1e-4); let i = scenes.findIndex((s) => t < s.start + s.len - 1e-6); if (i < 0) i = scenes.length - 1; if (i !== now) { built.forEach((b, j) => b.r.classList.toggle('on', j === i)); now = i; } waits.length = 0; const b = built[i]; if (b) b.run(t - scenes[i].start); return waits.length ? Promise.all(waits) : null; };
  if (!preview) await Promise.all(loads);
  return { at, total, W, H, scenes, ready: Promise.all(loads) };
}
