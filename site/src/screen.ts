// The window: plays the films, lends its colour to the page, and hides the projectionist's secret.
import { $, calm, cc, fa } from './dom';
import { films, poster, src } from './films';
const v = $<HTMLVideoElement>('feature'), scr = $('screen'), cue = $<HTMLButtonElement>('cue'), list = $('programme'), root = document.documentElement; let at = 0, count = 0, marked = 0, busy = false, wanted = !calm.matches; let unlock = () => {}; export const onUnlock = (f: () => void) => { unlock = f; };
list.innerHTML = films.map((f) => `<li><button type="button"><img src="/films/${f.id}-s.webp" width="88" height="50" alt="" decoding="async"><span><b><bdi>${f.name}</bdi></b><span>${f.style}، ${fa(f.seconds)} ثانیه</span></span></button></li>`).join(''); const rows = [...list.querySelectorAll('button')];
const label = () => { $('pause').setAttribute('aria-label', v.paused ? 'پخش' : 'مکث'); scr.classList.toggle('paused', v.paused); };
export function tint(a: string, on: string) { root.style.setProperty('--film', a); root.style.setProperty('--on', on); }
function load(i: number, go: boolean) { at = (i + films.length) % films.length; const f = films[at]!; v.poster = poster(f); v.src = src(f); v.setAttribute('aria-label', `فیلم ${fa(f.seconds)} ثانیه‌ای که از ${f.host} ساخته شده`); tint(f.accent, f.on); marked = 0; rows.forEach((b, k) => { b.setAttribute('aria-current', String(k === at)); if (k === at && innerWidth < 900) list.scrollBy({ left: b.getBoundingClientRect().right - list.getBoundingClientRect().right + 18, behavior: calm.matches ? 'instant' : 'smooth' }); }); label(); if (go) void v.play().catch(label); }
rows.forEach((b, i) => { b.onclick = () => { back(); wanted = true; load(i, true); cc(`الان روی پرده: ${films[i]!.name}`, 2400, 1); }; });
export function start() { load(0, false); if (wanted) void v.play().catch(label); }
export const house = { visible(on: boolean) { if (busy) return; if (on && wanted) void v.play().catch(() => {}); else if (!on) v.pause(); } };
const toggle = () => { wanted = v.paused; if (wanted) void v.play(); else v.pause(); }; $('pause').onclick = toggle; v.onplay = v.onpause = label; v.addEventListener('click', () => { if (!root.classList.contains('lightsout')) toggle(); });
$('sound').onclick = (e) => { v.muted = !v.muted; const b = e.currentTarget as HTMLElement; b.setAttribute('aria-label', v.muted ? 'صدا رو باز کن' : 'صدا رو ببند'); scr.classList.toggle('loud', !v.muted); if (!v.muted && v.paused) toggle(); };
v.onended = () => { if (count) { count = 0; cc('کسی حلقه رو عوض نکرد', 2600, 1); } load(at + 1, true); };

// The light the film throws on the page around it.
const a = $<HTMLCanvasElement>('spill').getContext('2d')!, b = $<HTMLCanvasElement>('fill').getContext('2d')!; let lit = 0;
export function spill(t: number) { if (t - lit < 110) return; lit = t; if (busy) { a.fillStyle = getComputedStyle(root).getPropertyValue('--film'); a.fillRect(0, 0, 32, 18); return; } if (v.readyState < 2) return; const k = v.videoWidth / v.videoHeight, w = k < 1.7 ? 32 : 32, h = w / k, y = (18 - h) / 2; for (const c of [a, b]) { c.globalAlpha = 0.3; c.drawImage(v, 0, y, w, h); c.globalAlpha = 1; } if (v.duration) rows[at]!.style.setProperty('--p', (v.currentTime / v.duration).toFixed(3)); }

// Real cinemas flash a dot in the corner twice at the end of a reel. The first means get ready. The second means change over, now.
export function marks() { if (v.paused || !v.duration) { cue.classList.remove('on'); return; } const left = v.duration - v.currentTime, m = left < 7.9 && left > 7.3 ? 1 : left < 1.5 ? 2 : 0; if (m !== marked) { marked = m; cue.classList.toggle('on', m > 0); if (m === 2 && !count && Math.random() < 0.34) cc('یه نقطه گوشه‌ی فیلم روشن شد. آپاراتچی‌ها می‌دونن چیه', 2200); } }
export function changeover() { if (busy || !marked) { if (count) { count = 0; cc('الان وقتش نبود. از اول', 2200, 1); } return; } if (marked === 1) { cc('این نقطه‌ی اول بود. یعنی آماده باش', 2800, 1); return; } count++; if (count < 3) { cc(`حلقه عوض شد، ${fa(count)} از ۳`, 3000, 1); load(at + 1, true); } else { count = 0; cc('حلقه عوض شد، ۳ از ۳. ته جعبه یه چیز دیگه هم هست', 4000, 1); load(at + 1, true); setTimeout(unlock, 900); } }
cue.onclick = (e) => { e.stopPropagation(); changeover(); };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), CARDS = [['#1f6b4a', '#ffffff'], ['#ffc53d', '#111216'], ['#3f3df0', '#ffffff'], ['#ff5c38', '#111216'], ['#e84393', '#111216'], ['#0f8f9c', '#ffffff']] as const; let run = 0;
export async function titleCard(name: string, line: string) {
  busy = true; const me = ++run; v.pause(); let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const [bg, fg] = CARDS[h % CARDS.length]!; tint(bg, fg); const l = $('leader'), sweep = l.querySelector('i')!, num = l.querySelector('b')!, card = $('card'); card.hidden = true;
  if (!calm.matches) { l.hidden = false; for (const n of ['3', '2', '1']) { num.textContent = fa(+n); const t0 = performance.now(); while (performance.now() - t0 < 430) { if (me !== run) return; sweep.style.setProperty('--a', `${(performance.now() - t0) / 430}turn`); await new Promise((r) => requestAnimationFrame(r)); } } l.hidden = true; }
  $('cardname').textContent = name; $('cardname').style.fontSize = `${Math.min(17, 142 / Math.max(6, name.length))}cqw`; $('cardline').textContent = line; card.hidden = false; await wait(10);
}
export function back() { if (!busy) return; run++; busy = false; $('card').hidden = true; $('leader').hidden = true; const f = films[at]!; tint(f.accent, f.on); if (wanted) void v.play().catch(() => {}); }
