// Otto. A set of rendered frames, a few poses, and a simple idea of where he would rather be.
import { $, calm, cc, clamp, pick } from './dom';
export interface Pt { x: number; y: number }
type Aim = Pt & { land?: boolean; fast?: number }; type Goal = () => Aim;
const FW = 640, FH = 512, AW = 420, AH = 336, N = 12; // one pose, and one cell of the flight sheet
const FOOT = 0.27, box = $<HTMLButtonElement>('otto'), cv = box.querySelector('canvas')!, cx = cv.getContext('2d')!, hat = box.querySelector<HTMLImageElement>('.hat')!, shade = $<HTMLCanvasElement>('shade'), sx = shade.getContext('2d')!;
const load = (n: string) => { const i = new Image(); i.src = `/otto/${n}.webp`; return i; };
const pose = { p0: load('p0'), p1: load('p1'), b0: load('b0'), b1: load('b1') }; let flight: HTMLImageElement | null = null, sleep: HTMLImageElement | null = null;
export const wakeSheets = () => { flight ??= load('flight'); sleep ??= load('sleep'); };
const ok = (i: HTMLImageElement | null): i is HTMLImageElement => !!i && i.complete && i.naturalWidth > 0;

export const otto = { x: innerWidth * 0.3, y: -200, vx: 0, vy: 0, w: 300, look: null as Pt | null, goal: null as Goal | null, until: 0, landed: false, away: false, asleep: false };
export const pointer = { x: 0, y: 0, at: -1e9, seen: false };
export const wear = (on: boolean) => { hat.hidden = !on; };
export function send(goal: Goal, ms: number) { otto.goal = goal; otto.until = performance.now() + ms; wake(); }
export function wake() { if (!otto.asleep) return; otto.asleep = false; otto.goal = null; otto.vy -= 500; cc('شاپور بیدار شد. می‌گه خواب نبوده', 2600, 1); }

const size = () => { const w = clamp(Math.min(innerWidth * 0.235, innerHeight * 0.38), 170, 360); if (w !== otto.w || !box.style.getPropertyValue('--hw')) { otto.w = w; const h = w * 0.8; Object.assign(cv.style, { width: `${w}px`, height: `${h}px`, left: `${-w / 2}px`, top: `${-h * 0.55}px` }); Object.assign(hat.style, { width: `${w * 0.24}px`, left: `${-w * 0.135}px`, top: `${-h * 0.62}px` }); for (const [k, v] of [['--hx', -w * 0.3], ['--hy', -h * 0.32], ['--hw', w * 0.6], ['--hh', h * 0.6]] as const) box.style.setProperty(k, `${v}px`); } };
/** How far his feet are below the middle of his body. */
const foot = () => otto.w * 0.8 * FOOT;
const screen = $('screen'), win = $('win'); let scene = 'hero', perch: HTMLElement | null = null; export const setScene = (s: string) => { scene = s; perch = document.querySelector(`[data-scene="${s}"] [data-perch], [data-scene="${s}"][data-perch]`); };
const sit = (e: Element, a = 0.9, b = 0): Aim => { const r = e.getBoundingClientRect(); return { x: clamp(r.left + r.width * a, otto.w * 0.36, innerWidth - otto.w * 0.4), y: r.top + r.height * b - foot() + 4, land: true }; };
/** On the edge of the window, clear of the headline on one side and the button on the other. */
const line = document.querySelector('h1 span')!; export const SPOT = () => { if (innerWidth <= 900) return 0.5; const w = win.getBoundingClientRect(); return Math.min(0.27, (line.getBoundingClientRect().left - otto.w * 0.47 - 6 - w.left) / w.width); }; let dark = false; export const setDark = (d: boolean) => { dark = d; };

function home(t: number): Aim {
  if (scene !== 'hero') { if (perch) { const [a, b] = perch.dataset.perch!.split(' ').map(Number); return sit(perch, a, b); } return { x: innerWidth * 0.14, y: innerHeight * (innerWidth > 900 ? 0.2 : 0.11) + Math.sin(t / 700) * 14 }; }
  if (dark && pointer.seen && t - pointer.at < 1800 && matchMedia('(pointer: fine)').matches) { const a = t / 420; return { x: pointer.x + Math.cos(a) * 110, y: pointer.y - 60 + Math.sin(a) * 50, fast: 1.5 }; } // in the dark, the pointer is a light
  const lap = (t / 1000) % 15; if (lap > 10.4 && !screen.hidden) { const r = screen.getBoundingClientRect(), k = (lap - 10.4) / 4.6; return { x: r.left + r.width * (0.14 + 0.62 * Math.sin(k * Math.PI)), y: r.top + r.height * (0.36 + 0.2 * Math.sin(k * 9)) }; } // he can't help it
  return sit(win, SPOT());
}

let phase = 0, blink = 2600, shown = '';
function draw(t: number, open: number) {
  const L = otto.look ?? (pointer.seen && t - pointer.at < 6000 ? pointer : null), ldx = L ? L.x - otto.x : 0, side = Math.abs(ldx) > otto.w * 0.45; const flying = !otto.landed && ok(flight); let flip = false, key: string, img: HTMLImageElement, sxx = 0, syy = 0, sw = FW, sh = FH;
  if (otto.asleep && ok(sleep)) { img = sleep; key = 's'; }
  else if (flying) { const v = Math.abs(otto.vx), yaw = v > 420 ? 2 : v > 130 ? 1 : 0, f = Math.floor(((phase % 1) + 1) % 1 * N); flip = otto.vx < 0 && yaw > 0; img = flight!; sxx = f * AW; syy = yaw * AH; sw = AW; sh = AH; key = `f${yaw}${f}${flip}`; void open; }
  else { const shut = t > blink && t < blink + 140; if (t > blink + 140) blink = t + 1800 + Math.random() * 4200; flip = side && ldx < 0; img = side ? (shut ? pose.b1 : pose.p1) : shut ? pose.b0 : pose.p0; key = `${side}${shut}${flip}`; }
  if (key !== shown && ok(img)) { shown = key; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, FW, FH); if (flip) cx.setTransform(-1, 0, 0, 1, FW, 0); cx.drawImage(img, sxx, syy, sw, sh, 0, 0, FW, FH); sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, 210, 168); sx.drawImage(cv, 0, 0, 210, 168); }
}
function shadow(tilt: number) { // his shadow falls on whatever is playing
  if (screen.hidden) return; const r = screen.getBoundingClientRect(); if (r.bottom < 0) return; const k = 1.5, w = otto.w * k, x = otto.x - r.left - otto.w * 0.2, y = otto.y - r.top + otto.w * 0.24; shade.style.width = `${w}px`; shade.style.height = `${w * 0.8}px`; shade.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${(y - w * 0.44).toFixed(1)}px) rotate(${tilt.toFixed(1)}deg)`;
}
function place(tilt: number) { box.style.transform = `translate(${otto.x.toFixed(1)}px,${otto.y.toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`; shadow(tilt); }
export function rest() { size(); otto.landed = true; const g = scene === 'hero' ? sit(win, SPOT()) : home(0); otto.x = g.x; otto.y = g.y; draw(performance.now(), 1); place(0); }

export function fly(t: number, dt: number) {
  size(); if (otto.goal && t > otto.until) otto.goal = null; const g = (otto.goal ?? (() => home(t)))(), dx = g.x - otto.x, dy = g.y - otto.y, d = Math.hypot(dx, dy), k = 24 * (g.fast ?? 1), damp = g.land && d < 110 ? 9 : 6; const was = otto.landed; otto.landed = !!g.land && d < 9 && Math.hypot(otto.vx, otto.vy) < 90;
  if (otto.landed) { if (!was) phase = 0; otto.x = g.x; otto.y = g.y; otto.vx = otto.vy = 0; } else { const max = 2500, wob = g.land && d < 80 ? 0 : 230; otto.vx += (clamp(dx * k, -max, max) - otto.vx * damp + Math.sin(t / 173) * wob) * dt; otto.vy += (clamp(dy * k, -max, max) - otto.vy * damp + Math.cos(t / 131) * wob) * dt; otto.x += otto.vx * dt; otto.y += otto.vy * dt; }
  phase += dt * (4.4 + Math.hypot(otto.vx, otto.vy) / 420); draw(t, 1); place(otto.landed ? (otto.asleep ? Math.sin(t / 900) * 1.5 : Math.sin(t / 1300)) : clamp(otto.vx / 40, -18, 18));
}

export function dust(n = 14) { if (calm.matches) return; const f = $('fly'); for (let i = 0; i < n; i++) { const e = document.createElement('i'); e.className = 'bit3'; const s = 4 + Math.random() * 8; e.style.width = e.style.height = `${s}px`; e.style.background = 'radial-gradient(circle at 35% 30%,#fff2cf,#ffab57)'; f.append(e); const a = Math.random() * 6.3, r = 60 + Math.random() * 150, x = otto.x, y = otto.y; e.animate([{ transform: `translate(${x}px,${y}px)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r * 0.7 + 120}px) scale(.3)`, opacity: 0 }], { duration: 800 + Math.random() * 800, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => e.remove(); } }
let pokes = 0; box.addEventListener('click', () => {
  if (otto.away) return; pokes++; wake(); dust(); otto.landed = false; otto.vx += (Math.random() - 0.5) * 1700; otto.vy -= 900; otto.y -= 12; const lines = ['گرد بال‌هاش ریخت', 'شاپور اعتراض داره', 'اون بال شاپور بود', 'شاپور این رو یادش می‌مونه', 'شاپور این رو توی تیتراژ می‌نویسه', 'یه بار دیگه بزنی، شاپور می‌ره'];
  if (pokes < 7) cc(lines[pokes - 1]!, 2400, 1); else { pokes = 0; otto.away = true; cc('شاپور قهر کرد و رفت', 2200, 1); send(() => ({ x: innerWidth * 0.2, y: -420, fast: 1.6 }), 2600); setTimeout(() => { otto.away = false; wear(true); cc('شاپور با کلاه ایمنی برگشت', 3200, 1); setTimeout(() => wear(false), 25000); }, 2600); }
});
export const mutter = () => cc(pick(['شاپور محو فیلم شده', 'شاپور این یکی رو قبلا دیده', 'شاپور دلش رو خوش کرده و بال می‌زنه', 'یکی توی ردیف دوم سرفه کرد', 'شاپور نشسته روی نوار آدرست', 'شاپور عمدا جلوی پرده وایستاده']), 2800);
