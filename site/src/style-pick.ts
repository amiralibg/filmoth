// Four posters showing one site. The films start together, so any moment can be compared across all four.
import { $, calm, cc, tell } from './dom';
import { choice, STYLES, write, type Style } from './choice';
const SAY: Record<Style, string> = { bold: 'شاپور قلنج انگشت‌هاش رو می‌شکنه', calm: 'شاپور یقه‌اسکی مشکی پوشید', comic: 'بوم', night: 'شاپور نور رو کم می‌کنه' };
const wall = document.querySelector('.moods')!, reels = [...wall.querySelectorAll('video')]; let seen = false;
const roll = () => { for (const v of reels) if (!v.ended) void v.play().catch(() => {}); };
const again = () => { for (const v of reels) v.currentTime = 0; if (seen && !calm.matches) for (const v of reels) void v.play().catch(() => {}); };
for (const v of reels) v.addEventListener('ended', () => { if (reels.every((o) => o.ended)) again(); }); // the short ones wait on their last card
new IntersectionObserver(([e]) => { seen = e!.isIntersecting; if (!seen) { for (const v of reels) v.pause(); return; } for (const v of reels) if (!v.src) v.src = v.dataset.src!; if (!calm.matches) roll(); }, { threshold: 0.12 }).observe(wall);
for (const i of wall.querySelectorAll('input')) { i.addEventListener('change', () => { choice.style = i.value as Style; write(); tell(`سبک ${STYLES[choice.style].name} انتخاب شد`); cc(SAY[choice.style], 2400, 1); if (calm.matches) { for (const o of reels) o.pause(); const v = i.parentElement!.querySelector('video')!; v.currentTime = 0; void v.play().catch(() => {}); } }); if (i.checked) choice.style = i.value as Style; }
write();
$('copy2').onclick = async () => { const b = $('copy2'); try { await navigator.clipboard.writeText($('cmd2').textContent!); b.textContent = 'کپی شد'; tell('دستور کپی شد'); } catch { getSelection()?.selectAllChildren($('cmd2')); } setTimeout(() => (b.textContent = 'کپی'), 2000); };
