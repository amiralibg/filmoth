export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)] as T;

// The subtitle line. One voice: it describes what the moth does. While a film is on screen it sits on the film, like a real subtitle.
export function subtitle() { const e = $('cc'); if (innerWidth > 900 && document.documentElement.classList.contains('rolled') && $<HTMLInputElement>('url').value.length < 27) { const b = $('bar').getBoundingClientRect(); if (b.bottom > 60) { e.style.left = `${b.left + b.width / 2}px`; e.style.bottom = `${innerHeight - b.bottom + 17}px`; e.style.maxWidth = `${b.width * 0.36}px`; return; } } const r = $('screen').getBoundingClientRect(), on = r.bottom > 160 && r.bottom < innerHeight + 40; const free = r.width < 600 ? 104 : 0; e.style.left = on ? `${r.left + (r.width + free) / 2}px` : ''; e.style.bottom = on ? `${Math.max(14, innerHeight - r.bottom + 18)}px` : ''; e.style.maxWidth = on ? `${r.width - (free || 140) - 20}px` : ''; }
let off = 0, held = 0;
export function cc(text: string, ms = 2600, weight = 0) {
  const now = performance.now(); if (weight < 1 && now < held) return;
  const e = $('cc'); e.textContent = text; e.classList.remove('off'); held = weight ? now + ms : 0;
  clearTimeout(off); off = window.setTimeout(() => e.classList.add('off'), ms);
}
export const fa = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]!);
export const tell = (t: string) => { $('tell').textContent = t; };
