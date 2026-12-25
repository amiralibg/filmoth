import test from 'node:test'; import assert from 'node:assert/strict'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import fs from 'node:fs/promises';
import { cleanUrl, folderFor } from '../src/studio.js'; import { brandOf, direct, contrast } from '../src/direct.js'; import { edit, score, wav } from '../src/score.js'; import { lengthOf, timeline } from '../stage/stage.js'; import { TRACKS } from '../stage/tracks.js'; import { STYLE_KEYS, restyle } from '../stage/styles.js'; import { serve } from '../src/server.js'; import { visit } from '../src/scout.js'; import { visual, digits } from '../src/farsi.js';

test('addresses are read the way people type them', () => {
  assert.equal(cleanUrl('wake.amiralibg.xyz'), 'https://wake.amiralibg.xyz/'); assert.equal(cleanUrl('localhost:3000/a'), 'http://localhost:3000/a'); assert.equal(cleanUrl(' http://x.dev '), 'http://x.dev/');
  assert.throws(() => cleanUrl('yoursite'), /yoursite\.com/); assert.throws(() => cleanUrl(''), /آدرس/); assert.throws(() => cleanUrl('file:///etc/passwd'), /فقط از سایت/);
});
test('a film folder can never leave the films folder', () => { for (const u of ['https://a.com/../../etc', 'https://a.com/%2e%2e/%2e%2e/x', 'http://localhost:3000/']) assert.equal(path.dirname(folderFor(cleanUrl(u), '/films')), '/films'); });
test('the brand comes from the site, not the slogan', () => {
  const b = (title, site, host) => brandOf({ title, site }, host); assert.equal(b('Bun — A fast all-in-one JavaScript runtime', '', 'bun.sh'), 'Bun'); assert.equal(b('</> htmx - high power tools for html', '', 'htmx.org'), 'htmx'); assert.equal(b('Cal.com | Scheduling Software', '', 'cal.com'), 'Cal.com'); assert.equal(b('Hacker News', '', 'news.ycombinator.com'), 'Hacker News'); assert.equal(b('Excalidraw Whiteboard', '', 'excalidraw.com'), 'Excalidraw'); assert.equal(b('Welcome', '', 'nice-app.dev'), 'Welcome');
});
const page = (o = {}) => ({ url: 'https://tiny.example/', shots: { hero: { src: 'h', colors: [{ c: [255, 255, 255], n: 0.9 }] }, live: { src: ['a'], kind: null } }, sections: [], headings: [], fonts: [], info: { title: 'Tiny', headline: 'A small thing', hasH1: true, sub: '', desc: '', items: [], lines: [], main: { family: 'x', color: [0, 0, 0, 1] }, em: null, cta: null, dir: 'ltr', ...o } });
test('a site with almost nothing on it still becomes a film', () => { const f = direct(page()); assert.deepEqual(f.scenes.filter((s) => s.on).map((s) => s.type), ['title', 'hero', 'end']); assert.ok(contrast([...Buffer.from(f.colors.accent.slice(1), 'hex')], [...Buffer.from(f.colors.onAccent.slice(1), 'hex')]) > 4.5); });
test('changing the style keeps the words and what was switched by hand', async () => { const f = direct(page({ sub: 'A long enough sentence about the thing.' })); f.scenes[0].text = 'Mine'; f.scenes.find((s) => s.type === 'hero').on = false; f.scenes.find((s) => s.type === 'hero').touched = true; for (const k of STYLE_KEYS) restyle(f, k); assert.equal(f.scenes[0].text, 'Mine'); assert.equal(f.scenes.find((s) => s.type === 'hero').on, false); restyle(f, 'bold'); assert.equal(f.bpm, 120); for (const k of STYLE_KEYS) { restyle(f, k); assert.equal((await score(f)).left.length, Math.ceil(lengthOf(f) * 48000)); } });
test('words on the button colour stay readable', () => { for (const bg of [[255, 230, 0], [0, 0, 0], [42, 68, 240], [180, 255, 180]]) { const f = direct(page({ cta: { filled: true, bg: [...bg, 1], fg: [...bg, 1], t: 'Go', b: { x: 0, y: 0, w: 9, h: 9 } } })); const n = (h) => [...Buffer.from(h.slice(1), 'hex')]; assert.ok(contrast(n(f.colors.accent), n(f.colors.onAccent)) > 3, bg.join()); } });
test('music lasts exactly as long as the picture and is the same every time', async () => { const f = direct(page()); const a = await score(f), b = await score(f); assert.equal(a.left.length, Math.ceil(lengthOf(f) * 48000)); assert.deepEqual(a.left.subarray(9000, 9100), b.left.subarray(9000, 9100)); let peak = 0; for (const v of a.left) { assert.ok(Number.isFinite(v)); peak = Math.max(peak, Math.abs(v)); } assert.ok(peak > 0.3 && peak <= 0.9, String(peak)); assert.equal(wav(a).toString('latin1', 0, 4), 'RIFF'); });
test('every recording plays from start to end, however long the film is', async () => {
  for (const id of Object.keys(TRACKS)) for (const beats of [7, 60]) {
    const f = direct(page()); f.music = id; f.scenes.find((s) => s.type === 'hero').beats = beats; const { cues, total } = edit(f), t = TRACKS[id], w = await score(f); let at = 0;
    for (const [a, src, len] of cues) { assert.ok(Math.abs(a - at) < 1e-6, `${id} has a hole at ${at}`); assert.ok(src >= 0 && (src >= t.end || src + len <= t.main + 0.001), `${id} runs off the tape`); at = a + len; } assert.ok(Math.abs(at - total) < 1e-6);
    const s = timeline(f).at(-1); assert.deepEqual(cues.at(-1).slice(0, 2), [s.start, t.end], `${id} should end on its own ending`); if (t.drop !== undefined) assert.ok(Math.abs(cues[0][1] + timeline(f)[1].start - (t.start + (t.drop * 60) / t.bpm)) < 1e-6, `${id} should come in on the first shot`);
    for (let q = 0.3; q < total - 1.5; q += 1) { let e = 0; for (let i = 0; i < 48000; i += 8) e += w.left[Math.floor(q * 48000) + i] ** 2; assert.ok(Math.sqrt(e / 6000) > 0.004, `${id} is silent at ${q.toFixed(1)} of ${total.toFixed(1)}`); }
  }
});
test('a film saved by an older version still has music and still cuts on its beat', async () => { const f = direct(page()); f.music = 'night'; f.bpm = 108; assert.ok(edit(f).cues.length); assert.equal(lengthOf(f).toFixed(3), lengthOf({ ...f, music: 'jazz' }).toFixed(3)); f.music = 'none'; assert.equal((await score(f)).left.length, Math.ceil(lengthOf(f) * 48000)); });
// A stand-in for Chrome's page. Each visit plays the next step: an error to throw, or a list of files that got cut off.
const flaky = (steps) => { const on = new Set(), p = { went: 0, url: () => 'about:blank', on: (_, f) => on.add(f), off: (_, f) => on.delete(f), waitForLoadState: async () => {}, evaluate: async () => {}, goto: async () => { const s = steps[Math.min(p.went++, steps.length - 1)]; if (typeof s === 'string') throw new Error('page.goto: net::' + s); for (const [u, type] of s || []) for (const f of on) f({ resourceType: () => type, url: () => u, failure: () => ({ errorText: 'net::ERR_CONNECTION_RESET' }) }); return 'page'; } }; return p; };
const go = (p, said = []) => visit(p, 'https://a.dev/', (k) => said.push(k), async () => {});
test('a dropped connection is tried again, a dead site is not', async () => {
  const said = [], p = flaky(['ERR_CONNECTION_RESET', 'ERR_CONNECTION_CLOSED', 'ERR_CONNECTION_RESET', null]); assert.equal(await go(p, said), 'page'); assert.equal(p.went, 4); assert.deepEqual(said, ['again', 'again', 'again']);
  const gone = flaky(['ERR_CONNECTION_REFUSED']); await assert.rejects(go(gone), /بالاست/); assert.equal(gone.went, 1); const typo = flaky(['ERR_NAME_NOT_RESOLVED']); await assert.rejects(go(typo), /پیدا نشد/); assert.equal(typo.went, 1);
  const bad = flaky(['ERR_CONNECTION_RESET']); await assert.rejects(go(bad), /اینترنت/); assert.equal(bad.went, 7);
});
test('a page that lost its styles on the way is opened again', async () => {
  const css = [['https://cdn.dev/a.css', 'stylesheet']], p = flaky([css, null]); await go(p); assert.equal(p.went, 2); const blocked = flaky([css]); await go(blocked); assert.equal(blocked.went, 2); // still missing, so it is blocked and we film what there is
  const ads = flaky([[['https://ads.dev/x.js', 'script']]]); await go(ads); assert.equal(ads.went, 1);
});
test('the local server only answers this computer, and only its own folders', async () => {
  const d = await fs.mkdtemp(path.join(os.tmpdir(), 'fm-')); await fs.writeFile(path.join(d, 'film.json'), '{}'); const s = await serve(d); const get = (p, host) => new Promise((r) => http.get({ port: s.port, host: '127.0.0.1', path: p, headers: host ? { host } : {} }, (x) => { x.resume(); r(x.statusCode); }));
  assert.equal(await get('/film/film.json'), 200); assert.equal(await get('/film/film.json', 'evil.example'), 403); assert.notEqual(await get('/film/..%2f..%2f..%2fetc%2fpasswd'), 200); assert.equal(await get('/film/../../package.json'), 404); s.close();
});
test('Persian reads correctly in a terminal that only prints left to right', () => {
  assert.equal(visual('npx filmoth yoursite.com'), 'npx filmoth yoursite.com'); assert.equal(visual('سلام'), '\ufee1\ufefc\ufeb3'); // joined shapes, last letter first, lam and alef as one
  assert.equal(visual('  می‌ره'), '  \ufee9\ufead\ufbfd\ufee3'); assert.match(visual('بخش ۱۲ از ۶'), /۶.*۱۲/); assert.match(visual('این رو بزن Ctrl C حالا'), /Ctrl C/); assert.equal(digits(3.5), '۳٫۵');
});
test('a Persian page is called by its Persian name', () => { assert.equal(brandOf({ title: 'Pofaki (پُفَکی) — Open-Source Font', site: '', lang: 'fa' }, 'pofaki.example'), 'پفکی'); assert.equal(brandOf({ title: 'Pofaki (پُفَکی) — Open-Source Font', site: '', lang: 'en' }, 'pofaki.example'), 'Pofaki'); });
