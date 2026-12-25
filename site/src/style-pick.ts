// Four small screens showing one site. Each plays only while it is on screen.
import { $, calm, cc, tell } from './dom';
import { choice, STYLES, write, type Style } from './choice';
const SAY: Record<Style, string> = { bold: 'moth cracks his knuckles', calm: 'moth puts on a black turtleneck', comic: 'POW', night: 'moth dims the lights' };
const io = new IntersectionObserver((es) => { for (const e of es) { const v = e.target as HTMLVideoElement; if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src!; if (!calm.matches) void v.play().catch(() => {}); } else v.pause(); } }, { threshold: 0.25 });
for (const m of document.querySelectorAll('.mood')) { const v = m.querySelector('video')!, i = m.querySelector('input')!; io.observe(v); i.addEventListener('change', () => { choice.style = i.value as Style; write(); tell(`${STYLES[choice.style]} chosen`); cc(SAY[choice.style], 2400, 1); v.currentTime = 0; if (calm.matches) { for (const o of document.querySelectorAll<HTMLVideoElement>('.mood video')) o.pause(); void v.play().catch(() => {}); } }); if (i.checked) choice.style = i.value as Style; }
write();
$('copy2').onclick = async () => { const b = $('copy2'); try { await navigator.clipboard.writeText($('cmd2').textContent!); b.textContent = 'Copied'; tell('Command copied'); } catch { getSelection()?.selectAllChildren($('cmd2')); } setTimeout(() => (b.textContent = 'Copy'), 2000); };
