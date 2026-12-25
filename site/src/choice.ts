// What the visitor has chosen so far. The address bar and the style picker both write the same command.
import { $ } from './dom';
/** The Persian name is for people. The word is what the command understands. */
export const STYLES = { bold: { name: 'گیشه‌ای', word: 'blockbuster' }, calm: { name: 'آروم', word: 'quiet' }, comic: { name: 'کمیک', word: 'comic' }, night: { name: 'نیمه‌شب', word: 'midnight' } } as const; export type Style = keyof typeof STYLES;
export const choice = { address: 'yoursite.com', style: 'bold' as Style };
export const command = () => { const a = choice.address; return `npx filmoth ${/^[\w./:~%+-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`}${choice.style === 'bold' ? '' : ` --style ${STYLES[choice.style].word}`}`; };
export const write = () => { $('cmd').textContent = $('cmd2').textContent = command(); const n = document.getElementById('stylename'); if (n) n.textContent = STYLES[choice.style].name; };
