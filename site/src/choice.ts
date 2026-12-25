// What the visitor has chosen so far. The address bar and the style picker both write the same command.
import { $ } from './dom';
export const STYLES = { bold: 'Blockbuster', calm: 'Quiet', comic: 'Comic', night: 'Midnight' } as const; export type Style = keyof typeof STYLES;
export const choice = { address: 'yoursite.com', style: 'bold' as Style };
export const command = () => { const a = choice.address; return `npx filmoth ${/^[\w./:~%+-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`}${choice.style === 'bold' ? '' : ` --style ${STYLES[choice.style].toLowerCase()}`}`; };
export const write = () => { $('cmd').textContent = $('cmd2').textContent = command(); const n = document.getElementById('stylename'); if (n) n.textContent = STYLES[choice.style]; };
