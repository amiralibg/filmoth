// Things nobody asked for.
import { $, calm, cc, pick } from './dom';
import { dust, otto, pointer, send, setDark, wake, wear } from './moth';

/* ---- the crowd ---- */
const crowd = $('crowd');
export function seat() {
  const order = ['c', 'a', 'e', 'b', 'd', 'corn', 'a', 'c', 'b', 'e'], n = innerWidth < 900 ? 5 : 10, row = innerWidth < 900 ? ['c', 'a', 'corn', 'd', 'e'] : order.slice(0, n);
  crowd.innerHTML = row.map((k) => (k === 'corn' ? '<button class="seat corn" type="button" aria-label="پاپ‌کورن"><img src="/otto/corn.webp" alt="" loading="lazy"></button>' : `<button class="seat" type="button" aria-label="یکی از تماشاچی‌ها"><img src="/otto/c${k}_back.webp" alt="" loading="lazy"><img src="/otto/c${k}_front.webp" alt="" loading="lazy"></button>`)).join('');
  let shush = 0; crowd.addEventListener('click', (ev) => { const b = (ev.target as Element).closest('.seat'); if (!b) return; if (b.classList.contains('corn')) { popcorn(b); return; } shush++; if (!calm.matches) b.animate([{ transform: 'none' }, { transform: 'translateY(-9%) rotate(-4deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,0,0,1)' }); cc(shush % 5 === 0 ? 'کل ردیف برگشت نگاهت کرد' : pick(['هیس', 'ببخشید، مردم دارن فیلم می‌بینن', 'شاخک‌هاشون رفت تو هم', 'یکی داره با سروصدا شکلات باز می‌کنه']), 2200, 1); if (shush % 5 === 0) { crowd.classList.add('stare'); setTimeout(() => crowd.classList.remove('stare'), 2800); } });
}
let ate = 0; function popcorn(b: Element) {
  const r = b.getBoundingClientRect(), f = $('fly'); if (!calm.matches) for (let i = 0; i < 24; i++) { const s = document.createElement('i'); s.className = 'bit3'; s.style.width = s.style.height = `${14 + Math.random() * 12}px`; f.append(s); const x = r.left + r.width / 2, y = r.top + 14, vx = (Math.random() - 0.5) * 460, up = 190 + Math.random() * 330; s.animate(Array.from({ length: 9 }, (_, k) => { const q = k / 8; return { transform: `translate(${x + vx * q}px,${y - up * 4 * q * (1 - q) + 160 * q * q}px) rotate(${vx * q * 2}deg)` }; }), { duration: 1300 + Math.random() * 400, easing: 'linear' }).onfinish = () => s.remove(); }
  ate++; send(() => ({ x: r.left + r.width / 2, y: r.top + r.height * 0.34 - otto.w * 0.8 * 0.27, land: true, fast: 1.6 }), 2600); setTimeout(() => cc(ate < 4 ? pick(['خرچ خرچ', 'پاپ‌کورن همه‌جا ریخت', 'شاپور می‌گه واسه خودش نمی‌خواد. دروغ می‌گه']) : 'شاپور دیگه نصفش پاپ‌کورنه', 2600, 1), 500); if (ate >= 4) wear(true);
}

/* ---- lights ---- */
let dark = false; export const isDark = () => dark; const torch = $('torch'), wall = document.querySelector<HTMLElement>('.writing')!;
export function lights(off: boolean) { dark = off; setDark(off); document.documentElement.classList.toggle('lightsout', off); document.querySelector('meta[name=theme-color]')!.setAttribute('content', off ? '#0c0d10' : '#f3f4f7'); $('lights').setAttribute('aria-checked', String(off)); wake(); beam(); if (off) cc('تاریک شد. شاپور رفت سراغ روشن‌ترین چیز سالن', 3000, 1); else cc('چراغ‌ها روشن شد. همه صاف نشستن سر جاشون', 2600, 1); }
export const beam = () => { if (!dark) return; torch.style.setProperty('--x', `${pointer.x}px`); torch.style.setProperty('--y', `${pointer.y}px`); const r = wall.getBoundingClientRect(); wall.style.setProperty('--lx', `${pointer.x - r.left}px`); wall.style.setProperty('--ly', `${pointer.y - r.top}px`); };

/* ---- shadow puppets ---- */
const HANDS = [
  { say: 'یه دست جلوی پروژکتوره', art: () => 'M-30 120L-34 40L-72 8L-64 -6L-34 8L-40 -60L-26 -64L-16 -10L-10 -84L6 -84L8 -10L22 -72L36 -66L28 -2L46 -42L58 -34L44 24L34 60L32 120Z' },
  { say: 'این خرگوشه', art: (t: number) => { const w = Math.sin(t / 260) * 6; return `M-30 120L-32 44L-46 22L-42 -4L-24 -18L${-36 + w} -70L${-30 + w} -106L${-14 + w} -102L-8 -58L-1 -24L9 -25L${15 - w} -66L${28 - w} -102L${41 - w} -96L38 -54L25 -15L42 4L46 26L31 46L30 120ZM4 -2L-3 6L4 14L12 6Z`; } },
  { say: 'این سگه. سگ خوبیه', art: (t: number) => { const j = 8 + 10 * Math.max(0, Math.sin(t / 170)); return `M44 120L38 52L54 12L48 -28L34 -62L20 -40L-8 -36L-62 -24L-88 -14L-86 0L-34 8L-30 ${14 + j * 0.3}L-74 ${16 + j}L-70 ${30 + j}L-20 ${36 + j * 0.6}L-2 52L0 120ZM10 -22L2 -15L10 -8L18 -15Z`; } },
  { say: 'این پرنده‌ست. شاپور داره یادداشت برمی‌داره', art: (t: number) => { const f = Math.sin(t / 150) * 34, w = (d: number) => `M0 6L${d * 34} ${-22 - f * 0.4}L${d * 74} ${-34 - f}L${d * 124} ${-30 - f * 1.5}L${d * 106} ${-16 - f * 1.2}L${d * 122} ${-4 - f * 1.2}L${d * 98} ${2 - f}L${d * 104} ${16 - f * 0.8}L${d * 60} ${20 - f * 0.4}L${d * 16} 34Z`; return w(1) + w(-1) + 'M-14 40L-10 -14L-22 -30L0 -26L10 -12L14 40L0 74Z'; } },
];
let hand = 0, saw = false, on = false; const hsh = $<SVGSVGElement>('hand'), hp = hsh.firstElementChild!, scr = $('screen');
/** With the lights off, your hand gets in front of the film. */
export function puppet(t: number) { const r = scr.getBoundingClientRect(); on = dark && pointer.seen && pointer.x > r.left && pointer.x < r.right && pointer.y > r.top && pointer.y < r.bottom; hsh.style.display = on ? 'block' : 'none'; if (!on) return; const k = r.width / 560; hsh.style.transform = `translate(${pointer.x - r.left + 20}px,${pointer.y - r.top + 10}px) scale(${k.toFixed(2)})`; hp.setAttribute('d', HANDS[hand]!.art(t)); if (!saw) { saw = true; cc(`${HANDS[0]!.say}. بزن روش`, 3200, 1); } }
scr.addEventListener('click', (e) => { if (!on || (e.target as Element).closest('button')) return; hand = (hand + 1) % HANDS.length; cc(HANDS[hand]!.say, 2600, 1); });

/* ---- the word, on an English keyboard or a Persian one ---- */
let typed = '', keys = '', hanging: HTMLElement | null = null;
export function lamp() {
  if (hanging) return; const e = document.createElement('div'); hanging = e; e.className = 'hanging'; e.style.left = `${innerWidth / 2 - 75}px`; e.style.top = `${scrollY - 10}px`; e.innerHTML = '<img src="/otto/lamp.webp" alt="" width="150">'; document.body.append(e);
  if (!calm.matches) { e.animate([{ transform: 'translateY(-110%) rotate(16deg)' }, { transform: 'translateY(0) rotate(-12deg)', offset: 0.14 }, { transform: 'rotate(9deg)', offset: 0.3 }, { transform: 'rotate(-6deg)', offset: 0.48 }, { transform: 'rotate(4deg)', offset: 0.66 }, { transform: 'rotate(0)', offset: 0.88 }, { transform: 'translateY(-110%)' }], { duration: 9000, easing: 'ease-in-out', fill: 'forwards' }); } cc('لامپ', 1800, 1); setTimeout(() => cc('لامپ لامپ لامپ لامپ لامپ', 5000, 1), 1900);
  send(() => { const r = e.firstElementChild!.getBoundingClientRect(), a = performance.now() / 190; return { x: r.left + r.width / 2 + Math.cos(a) * 190, y: r.top + r.height * 0.84 + Math.sin(a) * 100, fast: 2.6 }; }, 8600); setTimeout(() => { e.remove(); hanging = null; cc('شاپور یه دقیقه وقت می‌خواد', 2800, 1); dust(20); }, 9000);
}
addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey || (e.target as Element).closest?.('input,textarea')) return; if (e.key.length !== 1) return; keys = (keys + (e.code.startsWith('Key') ? e.code[3] : '')).slice(-6); typed = (typed + e.key).slice(-6); if (keys.endsWith('LAMP') || typed.endsWith('لامپ')) { keys = typed = ''; lamp(); } if (keys.endsWith('MAMA')) { keys = ''; cc('موترا؟', 2000, 1); } });
$('thanks').onclick = lamp;

/* ---- odds and ends ---- */
const title = document.title; document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'فیلم وایستاد. اینجا تاریکه' : title; });
export const still = (t: number) => { if (otto.asleep || otto.goal || !otto.landed || t - Math.max(pointer.at, lastKey) < 17000 || dark) return; const x = otto.x, y0 = otto.y + scrollY; otto.asleep = true; otto.goal = () => ({ x, y: y0 - scrollY, land: true }); otto.until = Infinity; cc('شاپور خیلی ریز خروپف می‌کنه', 5200, 1); };
let lastKey = performance.now(); for (const n of ['keydown', 'scroll', 'pointerdown'] as const) addEventListener(n, () => { lastKey = performance.now(); if (otto.asleep) wake(); }, { passive: true });
export const stir = () => { if (otto.asleep) wake(); };
console.log('%cپشت دستگاه آپارات رو باز کردی. مواظب باش، داغه.\nراهنمایی: اسم چیزی که شاپور عاشقشه رو تایپ کن.', 'font:14px/1.8 sans-serif');
