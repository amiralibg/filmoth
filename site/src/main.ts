import { $, calm, clamp, subtitle } from './dom';
import { fly, mutter, otto, pointer, rest, setScene, wakeSheets } from './moth';
import { changeover, house, marks, onUnlock, spill, start } from './screen';
import './bar';
import './style-pick';
import { beam, isDark, lights, puppet, seat, still, stir } from './eggs';

seat(); start(); if (calm.matches) { rest(); addEventListener('load', rest); } else if ('requestIdleCallback' in window) requestIdleCallback(wakeSheets, { timeout: 1500 }); else setTimeout(wakeSheets, 600);
new ResizeObserver(() => { if (calm.matches) rest(); }).observe($('hero'));

/* rooms */
const vis = new Map<Element, number>(), io = new IntersectionObserver((es) => { for (const e of es) vis.set(e.target, e.intersectionRect.height); const top = [...vis].sort((a, b) => b[1] - a[1])[0]; if (top && top[1] > 0) setScene((top[0] as HTMLElement).dataset.scene!); house.visible((vis.get($('hero')) ?? 1) > 60); if (calm.matches) rest(); }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) }); for (const s of document.querySelectorAll('[data-scene]')) io.observe(s);

/* the page that comes apart as you scroll */
const how = $('how'), blow = $('blow'), parts = [...document.querySelectorAll('.parts li')]; let kWas = -1;
function explode() { const r = how.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return; const p = clamp(-r.top / (r.height - innerHeight)), q = clamp(p / 0.62), k = q * q * (3 - 2 * q); if (Math.abs(k - kWas) > 0.0008) { kWas = k; blow.style.setProperty('--k', k.toFixed(4)); } const n = p < 0.12 ? 0 : p < 0.42 ? 1 : p < 0.7 ? 2 : 3; parts.forEach((e, i) => e.classList.toggle('on', i < Math.max(1, n))); }

/* input */
addEventListener('pointermove', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); pointer.seen = true; stir(); if (isDark()) beam(); }, { passive: true }); addEventListener('pointerdown', (e) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.at = performance.now(); pointer.seen = true; beam(); }, { passive: true });
$('lights').onclick = () => lights(!isDark()); addEventListener('keydown', (e) => { if (e.code === 'KeyC' && !(e.metaKey || e.ctrlKey || e.altKey) && !(e.target as Element).closest?.('input') && scrollY < innerHeight * 0.6) changeover(); if (e.key === 'Escape' && isDark()) lights(false); });
$('backup').onclick = () => { scrollTo({ top: 0 }); $('url').focus({ preventScroll: true }); };
onUnlock(async () => { const { showLostReel } = await import('./lost'); house.visible(false); showLostReel(() => { house.visible(true); if (!document.getElementById('relost')) document.querySelector('.fin')!.insertAdjacentHTML('beforeend', ' <button type="button" id="relost">حلقه‌ی گمشده رو دوباره ببین</button>'); $('relost').onclick = () => showLostReel(() => {}); }); });

/* the one clock */
let last = performance.now(), said = last + 5200;
function tick(t: number) {
  requestAnimationFrame(tick); const dt = Math.min(0.034, (t - last) / 1000); last = t; marks(); subtitle(); if (document.hidden) return; const top = scrollY < innerHeight;
  if (!calm.matches) { fly(t, dt); still(t); explode(); } if (top) { spill(t); puppet(t); }
  if (t > said) { said = t + 12000 + Math.random() * 8000; if (scrollY < innerHeight * 0.7 && !otto.asleep && !document.activeElement?.closest('form')) mutter(); }
}
requestAnimationFrame(tick); calm.addEventListener('change', () => { if (calm.matches) rest(); });
