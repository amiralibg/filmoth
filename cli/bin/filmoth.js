#!/usr/bin/env node
import path from 'node:path'; import fs from 'node:fs/promises'; import { parseArgs } from 'node:util';
import { FriendlyError } from '../src/browser.js'; import { caption, MOTH } from '../src/captions.js'; import { studio, shoot, cleanUrl, outName, openThing } from '../src/studio.js'; import { render } from '../src/render.js'; import { STYLES, STYLE_KEYS, restyle } from '../stage/styles.js';

const HELP = `
  filmoth <address>            film a website, then open the cutting room
  filmoth                      open the cutting room and paste an address there
  filmoth <address> --quick    no cutting room, straight to an MP4
  filmoth render <folder>      render again after editing film.json, or in another --style

  --style  blockbuster | quiet | comic | midnight | all
  --format wide | tall | square | all      shape of the film (wide)
  --music  day | night | toy | soft | none the score (picked to fit the style)
  --out    file.mp4               where to put the film
  --fps    30|60                  frames a second (60)
  --dark                          film the site's dark version
  --no-credit                     leave out the small "made with filmoth"
  --otto                          give the moth a part
`;
const tty = process.stderr.isTTY, red = (s) => (tty ? `\x1b[38;5;203m${s}\x1b[0m` : s), dim = (s) => (tty ? `\x1b[2m${s}\x1b[0m` : s); let last = '';
const say = (t) => { if (t === last) return; last = t; if (tty) process.stderr.write(`\r\x1b[2K  ${dim(t)}`); else if (!/rolls \d*[1-9]%/.test(t)) process.stderr.write(`  ${t}\n`); };
const line = (t = '') => process.stderr.write((tty ? '\r\x1b[2K' : '') + t + '\n');

try {
  const { values: v, positionals: [a, b] } = parseArgs({ allowPositionals: true, options: { format: { type: 'string', default: 'wide' }, music: { type: 'string' }, style: { type: 'string', short: 's' }, out: { type: 'string', short: 'o' }, fps: { type: 'string' }, dark: { type: 'boolean' }, 'no-credit': { type: 'boolean' }, otto: { type: 'boolean' }, quick: { type: 'boolean', short: 'q' }, 'no-open': { type: 'boolean' }, port: { type: 'string' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } });
  if (v.help) { console.log(HELP); process.exit(0); } if (v.version) { console.log(JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url))).version); process.exit(0); }
  const one = (n, x, ok) => { if (x && !ok.includes(x)) throw new FriendlyError(`--${n} can be ${ok.join(', ')}.`); return x; }; one('format', v.format, ['wide', 'tall', 'square', 'all']); one('music', v.music, ['day', 'night', 'toy', 'soft', 'none']); const names = Object.fromEntries(STYLE_KEYS.flatMap((k) => [[k, k], [STYLES[k].name.toLowerCase(), k]])), want = v.style?.toLowerCase(); if (want && want !== 'all' && !names[want]) throw new FriendlyError(`--style can be ${STYLE_KEYS.map((k) => STYLES[k].name.toLowerCase()).join(', ')} or all.`); const styles = want === 'all' ? STYLE_KEYS : want ? [names[want]] : [null]; one('fps', v.fps, ['24', '30', '60']);
  const base = path.resolve('filmoth'), formats = v.format === 'all' ? ['wide', 'tall', 'square'] : [v.format], opt = { format: formats[0], music: v.music, style: styles[0] || undefined, dark: v.dark, credit: !v['no-credit'], otto: v.otto, port: v.port && +v.port };
  line(); MOTH.forEach((l, i) => line('  ' + red(l) + (i === 1 ? '   filmoth' : i === 2 ? dim('   your website, now a major motion picture') : ''))); line();
  const roll = async (dir, film) => { for (const st of styles) for (const f of formats) { const many = [styles.length > 1 && STYLES[st].name.toLowerCase(), formats.length > 1 && f].filter(Boolean).join('-'), cut = st && st !== film.style ? restyle(structuredClone(film), st, { music: v.music }) : film; const out = v.out ? path.resolve(many ? v.out.replace(/(\.mp4)?$/, `-${many}.mp4`) : v.out) : outName({ ...cut, format: f }, base); const r = await render(dir, out, { film: cut, format: f, fps: v.fps && +v.fps, onProgress: (k) => say(caption('render', Math.round(k * 100) + '%')) }); line(`  ${red('done')}  ${r.out}  ${dim(`${r.seconds.toFixed(0)} s, ${r.W}x${r.H}, ${r.fps} fps`)}`); } };
  if (a === 'render') { const dir = path.resolve(b || ''); const film = JSON.parse(await fs.readFile(path.join(dir, 'film.json'), 'utf8').catch(() => { throw new FriendlyError(`There is no film.json in ${dir}.`); })); if (!process.argv.some((x) => x.startsWith('--format'))) formats[0] = film.format; await roll(dir, film); }
  else if (v.quick) { const url = cleanUrl(a), t = Date.now(), r = await shoot(url, base, opt, (k, x) => say(caption(k, x))); await roll(r.dir, r.film); line(`  ${dim(`${((Date.now() - t) / 1000).toFixed(0)} seconds. To change it, edit ${path.relative('.', r.dir)}/film.json and run: filmoth render ${path.relative('.', r.dir)}`)}`); line(); }
  else { const first = a ? cleanUrl(a) : null; await fs.mkdir(base, { recursive: true }); const s = await studio(base, { ...opt, first }); line(`  The cutting room is open at ${red(s.url)}`); line(dim('  It runs on this computer only. Press Ctrl C to close it.')); line(); if (!v['no-open']) openThing(s.url); }
} catch (e) { line(); line(`  ${red('[moth looks worried]')} ${e instanceof FriendlyError || e.code?.startsWith?.('ERR_PARSE_ARGS') ? e.message.replace(/\n/g, '\n  ') : process.env.FILMOTH_DEBUG ? e.stack : e.message}`); line(); process.exit(1); }
