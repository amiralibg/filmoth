// The address bar. It cannot film your site from here, so it writes the command that can.
import { $, calm, cc, pick, tell } from './dom';
import { back, titleCard } from './screen';
import { otto, send, wake } from './moth';
import { choice, STYLES, write } from './choice';
const form = $<HTMLFormElement>('bar'), url = $<HTMLInputElement>('url'), note = $('note'), HINT = note.textContent!;

const SPECIAL: [RegExp, string, string][] = [
  [/^(localhost|127\.0\.0\.1)/, 'moth respects a work in progress', 'opening night: soon'], [/^(www\.)?filmoth\./, 'moth is filming himself filming', 'a film about a film'], [/^(www\.)?example\.(com|org|net)$/, 'a brave choice. very little happens', 'an art house picture'],
  [/butterfl/, 'moth does not wish to discuss butterflies', 'a horror film'], [/(lamp|light|bulb|candle)/, 'moth is breathing heavily', 'a romance'], [/^(www\.)?google\./, 'moth finds the plot thin', 'one search box, one dream'], [/^(www\.)?(x|twitter)\.com/, 'moth has seen how this one ends', 'based on real arguments'],
  [/(sweater|wool|knit|cashmere)/, 'moth is suddenly very hungry', 'a culinary documentary'], [/^(www\.)?github\.com/, 'moth reads the comments', 'the director’s fork'], [/amiralibg\.xyz$/, 'moth knows this one', 'from the producer of this film'],
];
export function parse(raw: string): { url: URL; show: string } | string {
  let s = raw.trim().replace(/^npx\s+filmoth\s+/, ''); if (!s) return 'Type your site’s address first, like yoursite.com.'; if (/\s/.test(s)) return 'An address has no spaces in it.'; if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = (/^(localhost|127\.|192\.168\.|10\.|\[::1)/.test(s) ? 'http://' : 'https://') + s;
  let u: URL; try { u = new URL(s); } catch { return 'That doesn’t read as an address. Try something like yoursite.com.'; } if (!/^https?:$/.test(u.protocol)) return 'Otto films websites only, so the address starts with http or https.'; if (!u.hostname.includes('.') && u.hostname !== 'localhost') return `“${u.hostname}” is missing its ending. Did you mean ${u.hostname}.com?`;
  const show = (u.protocol === 'http:' && u.hostname !== 'localhost' && !/^[\d.]+$/.test(u.hostname) ? 'http://' : '') + u.host + (u.pathname === '/' ? '' : u.pathname) + u.search; return { url: u, show };
}

const bad = (m: string) => { note.textContent = m; note.classList.add('bad'); url.setAttribute('aria-invalid', 'true'); url.focus(); cc('moth tilts his head', 2200, 1); if (!calm.matches) form.animate([{ translate: '0' }, { translate: '-10px' }, { translate: '8px' }, { translate: '0' }], { duration: 260 }); };
const good = () => { note.classList.remove('bad'); url.removeAttribute('aria-invalid'); };

const pen = document.createElement('canvas').getContext('2d')!;
const above = () => { const r = url.getBoundingClientRect(), w = $('win').getBoundingClientRect(); pen.font = getComputedStyle(url).font; const c = Math.min(pen.measureText(url.value).width * 0.94, r.width - 20); return { x: Math.min(r.left + c + otto.w * 0.2, innerWidth - otto.w * 0.4), y: w.top - otto.w * 0.8 * 0.27 + 4, land: true, fast: 1.3 }; };
url.addEventListener('focus', () => { if (calm.matches) return; send(above, 8000); cc('moth leans in', 2000); }); url.addEventListener('blur', () => { otto.look = null; });
url.addEventListener('input', () => { good(); wake(); if (calm.matches) return; send(above, 5000); const r = url.getBoundingClientRect(); otto.look = { x: r.left, y: r.top }; if (otto.landed) { otto.vy = -260; otto.landed = false; otto.y -= 12; } });

form.addEventListener('submit', async (e) => {
  e.preventDefault(); if ($('ask').hidden) return; const p = parse(url.value); if (typeof p === 'string') { bad(p); return; } good(); const host = p.url.hostname.replace(/^www\./, ''), sp = SPECIAL.find(([re]) => re.test(p.url.hostname));
  choice.address = p.show; write(); $('star').textContent = host; $('ask').hidden = true; $('got').hidden = false; document.documentElement.classList.add('rolled'); otto.look = null; cc('moth finds his camera', 1400, 1);
  note.innerHTML = 'Paste that in a terminal. A web page can’t look inside another one, so Otto films it on your computer. You need <a href="https://nodejs.org">Node 20</a> and Chrome. Style: <b id="stylename">' + STYLES[choice.style] + '</b>, <a href="#styles">see all four</a>.'; $('cmd').focus({ preventScroll: true });
  if (matchMedia('(pointer: coarse)').matches && 'share' in navigator) { $('copy').textContent = 'Send to my computer'; }
  await titleCard(host, sp?.[2] ?? pick(['a film by you', 'the motion picture', 'in glorious pixels', 'one moth. one website.'])); cc(sp?.[1] ?? pick(['applause from row three', 'moth wipes away a tear', 'the crowd goes quiet', 'moth has chills']), 3400, 1); document.dispatchEvent(new Event('premiere'));
});
$('copy').onclick = async () => { const t = $('cmd').textContent!; const b = $('copy'); if (b.textContent!.startsWith('Send')) { try { await navigator.share({ title: 'Filmoth', text: t }); } catch { /* closed the sheet */ } return; } try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; tell('Command copied'); cc('moth takes a bow', 2600, 1); } catch { getSelection()?.selectAllChildren($('cmd')); b.textContent = 'Press ⌘C'; } setTimeout(() => (b.textContent = 'Copy'), 2200); };
$('again').onclick = () => { $('got').hidden = true; $('ask').hidden = false; document.documentElement.classList.remove('rolled'); note.textContent = HINT; back(); url.focus(); url.select(); };
