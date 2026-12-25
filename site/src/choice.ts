// What the visitor has chosen so far. The address bar and the style picker both write the same command.
import { $ } from './dom';
/** The Persian name is for people. The word is what the command understands. */
export const STYLES = { bold: { name: 'گیشه‌ای', word: 'blockbuster' }, calm: { name: 'آروم', word: 'quiet' }, comic: { name: 'کمیک', word: 'comic' }, night: { name: 'نیمه‌شب', word: 'midnight' } } as const; export type Style = keyof typeof STYLES;
export const OS = { mac: 'مک', win: 'ویندوز', linux: 'لینوکس' } as const; export type Os = keyof typeof OS;
const ua = navigator.userAgent; /** On a phone this is only a guess about the computer at home, so the visitor can always change it. */
const guess: Os = /Mac|iPhone|iPad/.test(ua) ? 'mac' : /Linux|X11|CrOS/.test(ua) && !/Android/.test(ua) ? 'linux' : 'win';
export const choice = { address: 'yoursite.com', style: 'bold' as Style, os: guess };
/** Windows sends people to cmd, which only knows double quotes. The URL parser has already escaped any quote inside the address. */
const quote = (a: string) => (/^[\w./:~%+-]+$/.test(a) ? a : choice.os === 'win' ? `"${a.replace(/"/g, '%22')}"` : `'${a.replace(/'/g, `'\\''`)}'`);
export const command = () => `npx filmoth ${quote(choice.address)}${choice.style === 'bold' ? '' : ` --style ${STYLES[choice.style].word}`}`;
export const write = () => { for (const id of ['cmd', 'cmd2', 'cmd3']) $(id).textContent = command(); $('cmd').classList.toggle('long', command().length > 36); };
