// The address bar. It cannot film your site from here, so it writes the command that can, and shows what to do with it.
import { $, calm, cc, pick, tell } from './dom';
import { back, hold } from './screen';
import { otto, send, SPOT, wake } from './moth';
import { choice, write } from './choice';
import { open, close, isOpen } from './guide';
const form = $<HTMLFormElement>('bar'), url = $<HTMLInputElement>('url'), note = $('note');

const SPECIAL: [RegExp, string, string][] = [
  [/^(localhost|127\.0\.0\.1)/, 'شاپور به کار نیمه‌کاره احترام می‌ذاره', 'به‌زودی، همین دور و برا'], [/^(www\.)?filmoth\./, 'شاپور داره از فیلم گرفتن خودش فیلم می‌گیره', 'فیلمی درباره‌ی یه فیلم'], [/^(www\.)?example\.(com|org|net)$/, 'انتخاب شجاعانه‌ایه. تقریبا هیچ اتفاقی نمی‌افته', 'یه فیلم هنری'],
  [/(butterfl|parvane)/, 'شاپور علاقه‌ای نداره درباره‌ی پروانه‌ها حرف بزنه', 'ژانر وحشت'], [/(lamp|light|bulb|candle)/, 'شاپور نفسش بند اومد', 'یه عاشقانه'], [/^(www\.)?google\./, 'شاپور می‌گه داستان نداره', 'یه کادر جست‌وجو، یه رویا'], [/^(www\.)?(x|twitter)\.com/, 'شاپور می‌دونه تهش چی می‌شه', 'بر اساس دعواهای واقعی'],
  [/^(www\.)?divar\.ir/, 'شاپور فقط اومده یه نگاهی بندازه', 'قیمت توافقی'], [/^(www\.)?digikala\.com/, 'شاپور دنبال پلیور پشمی می‌گرده', 'پیشنهاد شگفت‌انگیز'],
  [/(sweater|wool|knit|cashmere)/, 'شاپور یهو بدجور گشنه‌ش شد', 'مستند آشپزی'], [/^(www\.)?github\.com/, 'شاپور داره کامنت‌ها رو می‌خونه', 'فورک کارگردان'], [/amiralibg\.xyz$/, 'این یکی رو شاپور می‌شناسه', 'از تهیه‌کننده‌ی همین فیلم'],
];
export function parse(raw: string): { url: URL; show: string } | string {
  let s = raw.trim().replace(/^npx\s+filmoth\s+/, ''); if (!s) return 'اول آدرس سایتت رو بنویس، مثلا yoursite.com'; if (/\s/.test(s)) return 'توی آدرس نباید فاصله باشه.'; if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = (/^(localhost|127\.|192\.168\.|10\.|\[::1)/.test(s) ? 'http://' : 'https://') + s;
  let u: URL; try { u = new URL(s); } catch { return 'این شبیه آدرس سایت نیست. یه چیزی مثل yoursite.com بنویس.'; } if (!/^https?:$/.test(u.protocol)) return 'شاپور فقط از سایت فیلم می‌گیره. آدرس باید با http یا https شروع بشه.'; if (!u.hostname.includes('.') && u.hostname !== 'localhost') return `آخر آدرس جا افتاده. منظورت ${u.hostname}.com بود؟`;
  const show = (u.protocol === 'http:' && u.hostname !== 'localhost' && !/^[\d.]+$/.test(u.hostname) ? 'http://' : '') + u.host + (u.pathname === '/' ? '' : u.pathname) + u.search; return { url: u, show };
}

const bad = (m: string) => { note.dataset.hint ??= note.textContent!; note.textContent = m; note.classList.add('bad'); url.setAttribute('aria-invalid', 'true'); url.focus(); cc('شاپور سرش رو کج کرد', 2200, 1); if (!calm.matches) form.animate([{ translate: '0' }, { translate: '-10px' }, { translate: '8px' }, { translate: '0' }], { duration: 260 }); };
const good = () => { if (note.dataset.hint) note.textContent = note.dataset.hint; note.classList.remove('bad'); url.removeAttribute('aria-invalid'); };

const pen = document.createElement('canvas').getContext('2d')!;
const above = () => { const r = url.getBoundingClientRect(), w = $('win').getBoundingClientRect(); pen.font = getComputedStyle(url).font; const c = Math.min(pen.measureText(url.value).width * 0.94, r.width - 20); return { x: Math.max(Math.min(r.right - c - otto.w * 0.2, innerWidth > 900 ? w.left + w.width * SPOT() : Infinity), otto.w * 0.4), y: w.top - otto.w * 0.8 * 0.27 + 4, land: true, fast: 1.3 }; };
url.addEventListener('focus', () => { if (calm.matches) return; send(above, 8000); cc('شاپور خودش رو کشید جلو', 2000); }); url.addEventListener('blur', () => { otto.look = null; });
url.addEventListener('input', () => { good(); wake(); if (calm.matches) return; send(above, 5000); const r = url.getBoundingClientRect(); otto.look = { x: r.right, y: r.top }; if (otto.landed) { otto.vy = -260; otto.landed = false; otto.y -= 12; } });

const shut = () => { if (!isOpen()) return; close(); back(); };
form.addEventListener('submit', (e) => {
  e.preventDefault(); const p = parse(url.value); if (typeof p === 'string') { shut(); bad(p); return; } good(); const host = p.url.hostname.replace(/^www\./, ''), sp = SPECIAL.find(([re]) => re.test(p.url.hostname));
  choice.address = p.show; write(); $('star').textContent = host; otto.look = null; otto.goal = null; hold(host);
  open(host, sp?.[2] ?? pick(['به کارگردانی خودت', 'نسخه‌ی سینمایی', 'با حضور همه‌ی پیکسل‌ها', 'یه شاپرک، یه سایت'])); cc(sp?.[1] ?? 'شاپور دوربینش رو پیدا کرد', 3000, 1);
});
// While the steps are open the command follows the address as it is typed.
url.addEventListener('input', () => { if (!isOpen()) return; const p = parse(url.value); if (typeof p !== 'string') { choice.address = p.show; write(); } });
// A link sent from a phone lands here with the address in it.
const sent = /^#site=(.+)/.exec(location.hash); if (sent) { try { url.value = decodeURIComponent(sent[1]!); } catch { url.value = ''; } history.replaceState(null, '', location.pathname); requestAnimationFrame(() => form.requestSubmit()); }
$('again').onclick = () => { shut(); url.focus(); url.select(); };
