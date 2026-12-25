// Four frames that take someone from the command to the finished film.
import { $, calm, cc, tell } from './dom';
import { choice, write, type Os } from './choice';
const root = document.documentElement, guide = $('guide'), frames = [...guide.querySelectorAll<HTMLElement>('.board li')], phone = matchMedia('(pointer: coarse)').matches && 'share' in navigator;
const kbd = (...k: string[]) => k.map((x) => `<kbd>${x}</kbd>`).join('');
const WIN = '<svg viewBox="0 0 24 24" role="presentation"><path d="M3 5.500l7.500-1v7H3zM12 4.300L21 3v8.500h-9zM3 13h7.500v7L3 19zM12 13h9v8.500l-9-1.300z"/></svg>';
const HOW: Record<Os, { keys: string; app: string; ps: string; err: string; open: string; paste: string }> = {
  mac: { keys: kbd('⌘ Command', 'Space'), app: 'Terminal', ps: '$', err: 'command not found', open: 'Command و Space رو با هم بزن، بنویس Terminal و Enter بزن. کیبوردت روی انگلیسی باشه.', paste: 'با Command و V پیست می‌شه.' },
  win: { keys: kbd(WIN), app: 'cmd', ps: '&gt;', err: 'is not recognized', open: 'کلید ویندوز رو بزن، بنویس cmd و Enter بزن. کیبوردت روی انگلیسی باشه.', paste: 'با Ctrl و V پیست می‌شه.' },
  linux: { keys: kbd('Ctrl', 'Alt', 'T'), app: '', ps: '$', err: 'command not found', open: 'توی بیشتر لینوکس‌ها Ctrl و Alt و T رو با هم بزنی، باز می‌شه.', paste: 'با Ctrl و Shift و V پیست می‌شه.' },
};
function system(os: Os) { choice.os = os; const h = HOW[os]; $('keys').innerHTML = h.keys; $('app').textContent = h.app; $('app').parentElement!.hidden = !h.app; $('ps1').innerHTML = h.ps; $('s2').textContent = h.open; $('s3').innerHTML = `${h.paste} بار اول می‌پرسه <bdi dir="ltr">Ok to proceed</bdi>، همون Enter رو دوباره بزن.`; $('stuck').innerHTML = `اگه نوشت <bdi dir="ltr">${h.err}</bdi>، یعنی Node نداری. نصبش کن، پنجره‌ی ترمینال رو ببند و دوباره از قدم اول شروع کن.`; write(); }
for (const i of guide.querySelectorAll<HTMLInputElement>('.os input')) { i.checked = i.value === choice.os; i.onchange = () => system(i.value as Os); } system(choice.os);
const step = (n: number) => frames.forEach((f, i) => { f.classList.toggle('done', i < n); f.classList.toggle('now', i === n); });

export const isOpen = () => !guide.hidden;
/** The whole board should be on screen without scrolling. If it runs off the bottom, bring it up, but never past the address bar. */
function reveal() { const r = $('win').getBoundingClientRect(); const by = Math.min(r.top - 12, r.bottom - innerHeight + 20); if (by <= 0) return; scrollTo({ top: scrollY + by, behavior: calm.matches ? 'instant' : 'smooth' }); }
export function open(host: string, line: string) {
  const first = !isOpen(); $('cardname').textContent = host; $('cardname').style.fontSize = `${Math.min(13, 104 / Math.max(6, host.length))}cqw`; $('cardline').textContent = line; step(0); if (!first) return;
  $('screen').hidden = true; guide.hidden = false; $('shoot').hidden = true; $('again').hidden = false; root.classList.add('rolled'); $('guidetitle').focus({ preventScroll: true }); reveal();
  if (!calm.matches) frames.forEach((f, i) => f.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 70 * i, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' }));
}
export function close() { guide.hidden = true; $('screen').hidden = false; $('shoot').hidden = false; $('again').hidden = true; root.classList.remove('rolled'); }

/** Opens the page with this address already filled in and the steps showing. */
const link = () => `${location.origin}/#site=${encodeURIComponent(choice.address)}`;
const copy = $('copy'), LABEL = phone ? 'بفرست به کامپیوترم' : 'کپی'; copy.textContent = LABEL; if (phone) { frames[0]!.querySelector('h3')!.textContent = 'دستور رو بفرست به کامپیوترت'; $('s1').textContent = 'با گوشی نمی‌شه. برای خودت بفرستش. لینکش رو که پای کامپیوتر باز کنی، همین قدم‌ها میاد.'; }
copy.onclick = async () => {
  const t = $('cmd').textContent!;
  if (phone) { try { await navigator.share({ title: 'Filmoth', text: t, url: link() }); step(1); } catch { /* closed the sheet */ } return; }
  try { await navigator.clipboard.writeText(t); copy.textContent = 'کپی شد'; step(1); tell('دستور کپی شد. حالا ترمینال رو باز کن.'); cc('شاپور تعظیم می‌کنه', 2600, 1); } catch { getSelection()?.selectAllChildren($('cmd')); copy.textContent = 'خودت کپیش کن'; } setTimeout(() => (copy.textContent = LABEL), 2200);
};
$('steps').onclick = () => { scrollTo({ top: 0 }); if (!isOpen()) $('url').focus({ preventScroll: true }); else $('guidetitle').focus({ preventScroll: true }); };
