export const $ = <T extends Element = HTMLElement>(id: string) => document.getElementById(id) as unknown as T;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const pick = <T,>(l: readonly T[]) => l[Math.floor(Math.random() * l.length)] as T;

// The subtitle line at the bottom of the page. One voice: it describes what the moth does.
let off = 0, held = 0;
export function cc(text: string, ms = 2600, weight = 0) {
  const now = performance.now(); if (weight < 1 && now < held) return;
  const e = $('cc'); e.textContent = text ? `[${text}]` : ''; e.classList.remove('off'); held = weight ? now + ms : 0;
  clearTimeout(off); off = window.setTimeout(() => e.classList.add('off'), ms);
}
export const tell = (t: string) => { $('tell').textContent = t; };
