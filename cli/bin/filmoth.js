#!/usr/bin/env node
import path from 'node:path'; import fs from 'node:fs/promises'; import { parseArgs } from 'node:util';
import { FriendlyError } from '../src/browser.js'; import { caption } from '../src/captions.js'; import { digits, forTerminal } from '../src/farsi.js'; import { studio, shoot, cleanUrl, outName, openThing } from '../src/studio.js'; import { render } from '../src/render.js'; import { STYLES, STYLE_KEYS, restyle } from '../stage/styles.js'; import { TRACKS } from '../stage/tracks.js'; import { tempoOf } from '../stage/stage.js';

const HELP = `
  filmoth yoursite.com
      از سایت فیلم می‌گیره و اتاق تدوین رو باز می‌کنه
  filmoth
      اتاق تدوین رو باز می‌کنه، آدرس رو همون‌جا بنویس
  filmoth yoursite.com --quick
      بدون اتاق تدوین، یه‌راست فایل رو می‌سازه
  filmoth render filmoth/yoursite.com
      فیلمی رو که تغییر دادی دوباره می‌سازه

  --style blockbuster | quiet | comic | midnight | all
      سبک فیلم: گیشه‌ای، آروم، کمیک، نیمه‌شب، هر چهارتا
  --format wide | tall | square | all
      قاب فیلم: افقی، عمودی، مربع، هر سه‌تا
  --music funk | organ | brass | chase | jazz | club | piano | guitar | none
      موسیقی: فانک، ارگ، بامزه، کارتونی، جاز، کلاب، پیانو، گیتار، بی‌صدا
  --out film.mp4
      فایل کجا ذخیره بشه
  --fps 30 | 60
      تعداد فریم در ثانیه
  --dark
      از نسخه‌ی تیره‌ی سایت فیلم می‌گیره
  --no-credit
      امضای کوچیک آخر فیلم رو برمی‌داره
  --shapur
      به شاپور هم نقش می‌ده
`;
const tty = !!process.stderr.isTTY, red = (s) => (tty ? `\x1b[38;5;203m${s}\x1b[0m` : s), dim = (s) => (tty ? `\x1b[2m${s}\x1b[0m` : s), fa = (s) => forTerminal(s, tty); let last = '';
const say = (k, v) => { const t = caption(k, v); if (t === last) return; last = t; if (tty) process.stderr.write(`\r\x1b[2K  ${dim(fa(t))}`); else if (k !== 'render' || v % 10 === 0) process.stderr.write(`  ${t}\n`); };
const line = (t = '') => process.stderr.write((tty ? '\r\x1b[2K' : '') + t + '\n');

try {
  const { values: v, positionals: [a, b] } = parseArgs({ allowPositionals: true, options: { format: { type: 'string', default: 'wide' }, music: { type: 'string' }, style: { type: 'string', short: 's' }, out: { type: 'string', short: 'o' }, fps: { type: 'string' }, dark: { type: 'boolean' }, 'no-credit': { type: 'boolean' }, shapur: { type: 'boolean' }, quick: { type: 'boolean', short: 'q' }, 'no-open': { type: 'boolean' }, port: { type: 'string' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } });
  if (v.help) { console.log(forTerminal(HELP, !!process.stdout.isTTY)); process.exit(0); } if (v.version) { console.log(JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url))).version); process.exit(0); }
  const one = (n, x, ok) => { if (x && !ok.includes(x)) throw new FriendlyError(`برای این گزینه فقط یکی از اینا رو می‌شه نوشت:\n--${n} ${ok.join(' | ')}`); return x; }; one('format', v.format, ['wide', 'tall', 'square', 'all']); one('music', v.music, [...Object.keys(TRACKS), 'none']); const names = Object.fromEntries(STYLE_KEYS.flatMap((k) => [[k, k], [STYLES[k].word, k]])), want = v.style?.toLowerCase(); if (want && want !== 'all' && !names[want]) throw new FriendlyError(`برای این گزینه فقط یکی از اینا رو می‌شه نوشت:\n--style ${STYLE_KEYS.map((k) => STYLES[k].word).join(' | ')} | all`); const styles = want === 'all' ? STYLE_KEYS : want ? [names[want]] : [null]; one('fps', v.fps, ['24', '30', '60']);
  const base = path.resolve('filmoth'), formats = v.format === 'all' ? ['wide', 'tall', 'square'] : [v.format], opt = { format: formats[0], music: v.music, style: styles[0] || undefined, dark: v.dark, credit: !v['no-credit'], otto: v.shapur, port: v.port && +v.port };
  line(); line(`  ${red('filmoth')}`); line(`  ${dim(fa('سایتت به‌زودی روی پرده‌ی سینما'))}`); line();
  const roll = async (dir, film) => { for (const st of styles) for (const f of formats) { const many = [styles.length > 1 && STYLES[st].word, formats.length > 1 && f].filter(Boolean).join('-'), cut = st && st !== film.style ? restyle(structuredClone(film), st, { music: v.music }) : v.music ? { ...film, bpm: tempoOf(film), music: v.music } : film; const out = v.out ? path.resolve(many ? v.out.replace(/(\.mp4)?$/, `-${many}.mp4`) : v.out) : outName({ ...cut, format: f }, base); const r = await render(dir, out, { film: cut, format: f, fps: v.fps && +v.fps, onProgress: (k) => say('render', Math.round(k * 100)) }); line(`  ${red(fa('آماده شد'))}`); line(`  ${r.out}`); line(`  ${dim(fa(`مدت فیلم ${digits(r.seconds.toFixed(0))} ثانیه، ${digits(r.W)} در ${digits(r.H)}`))}`); line(); } };
  if (a === 'render') { const dir = path.resolve(b || ''); const film = JSON.parse(await fs.readFile(path.join(dir, 'film.json'), 'utf8').catch(() => { throw new FriendlyError(`توی این پوشه فیلمی پیدا نشد:\n${dir}`); })); if (!process.argv.some((x) => x.startsWith('--format'))) formats[0] = film.format; if (v.shapur) film.otto = true; if (v['no-credit']) film.credit = false; await roll(dir, film); }
  else if (v.quick) { const url = cleanUrl(a), r = await shoot(url, base, opt, say); await roll(r.dir, r.film); line(`  ${dim(fa('برای تغییر دادنش این فایل رو ویرایش کن'))}`); line(`  ${path.relative('.', r.dir)}/film.json`); line(`  ${dim(fa('بعدش این رو بزن'))}`); line(`  filmoth render ${path.relative('.', r.dir)}`); line(); }
  else { const first = a ? cleanUrl(a) : null; await fs.mkdir(base, { recursive: true }); const s = await studio(base, { ...opt, first }); line(`  ${fa('اتاق تدوین اینجا بازه')}`); line(`  ${red(s.url)}`); line(); line(`  ${dim(fa('فقط روی همین کامپیوتره. برای بستنش Ctrl C رو بزن'))}`); line(); if (!v['no-open']) openThing(s.url); }
} catch (e) { line(); line(`  ${red(fa('شاپور به مشکل خورد'))}`); line(`  ${fa(`${e.code?.startsWith?.('ERR_PARSE_ARGS') ? 'همچین گزینه‌ای نداریم. همه‌ی گزینه‌ها اینجاست:\nfilmoth --help' : e instanceof FriendlyError ? e.message : process.env.FILMOTH_DEBUG ? e.stack : e.message}`).replace(/\n/g, '\n  ')}`); line(); process.exit(1); }
