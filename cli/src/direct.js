import { restyle } from '../stage/styles.js';
// Turns what the scout brought back into a shot list. Everything here can be changed later in film.json or in the cutting room.
const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const sat = (c) => Math.max(...c.slice(0, 3)) - Math.min(...c.slice(0, 3));
const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const plain = (s) => s.replace(/\*/g, '');
const tidy = (s) => s.replace(/\s*[⌘⇧⌥⌃]\s*\S*$/, '').replace(/^\W*\d+[.)]\s+/, '').replace(/[#¶]$/, '').trim();

export function brandOf(info, host) {
  const label = host.replace(/^www\./, '').split('.')[0].toLowerCase(), norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const bits = info.title.split(/\s+[|–—·•:-]\s+|[|:،]\s+|\s[|]/).map((s) => s.trim()).filter(Boolean); const all = [info.site, ...bits].filter(Boolean);
  const own = info.lang?.startsWith('fa') && info.title.match(/^\s*[\w .-]{2,24}\s*[(（]\s*([\u0600-\u06ff\u200c ]{2,24})[)）]/); if (own) return own[1].replace(/[\u064b-\u0652]/g, '').trim(); // "Pofaki (پفکی)" on a Persian page
  const hit = all.find((s) => norm(s) === label || norm(s) === norm(host)); if (hit) return hit.replace(/^[^\p{L}\p{N}]+/u, '');
  const word = info.title.split(/[\s,،:]+/).find((w) => norm(w) === label); if (word) { const seg = bits.find((x) => x.includes(word)); if (seg && seg.length <= 22 && norm(seg.split(' ')[0]) !== label) return seg; return word.replace(/[^\p{L}\p{N}.]/gu, ''); }
  const start = all.find((s) => norm(s).startsWith(label) && s.length < 26); if (start) return start;
  if (info.site && info.site.length < 26) return info.site;
  const short = bits.filter((s) => s.length <= 22).sort((a, b) => a.length - b.length)[0]; return short || label[0].toUpperCase() + label.slice(1);
}

const firstSentence = (s, max = 120) => {
  s = s.replace(/\s+/g, ' ').trim(); if (!s) return ''; const m = s.match(/^.{12,}?[.!?؟](?=\s|$)/u); let t = m ? m[0] : s; const next = m && s.slice(t.length).match(/^\s.{4,}?[.!?؟](?=\s|$)/u); if (next && (t + next[0]).length <= 86) t += next[0];
  if (t.length > max) { const cut = t.slice(0, max).split(/[,،;—–](?=[^,،;—–]*$)/)[0]; t = (cut.length > 30 ? cut : t.slice(0, max).replace(/\s+\S*$/, '')).replace(/[,،;—–\s]+$/, '') + (cut.length > 30 ? '.' : '…'); } return t;
};

export function direct(scouted, opt = {}) {
  const { info, shots, sections } = scouted, host = new URL(scouted.url).host.replace(/^www\./, ''), brand = brandOf(info, new URL(scouted.url).host);
  // Words
  let headline = info.headline || '', sub = info.sub || info.desc || '';
  const wordy = (t) => (t.match(/\p{L}/gu) || []).length > t.length * 0.6; if (!wordy(plain(headline))) headline = brand; if (!info.hasH1 && !info.desc) sub = wordy(sub) && !/\d+ (points|comments|views)/.test(sub) ? sub : '';
  if (!info.hasH1 || plain(headline).length > 95) {
    const rest = info.title.split(/\s+[|–—·•-]\s+|:\s+/).map((s) => s.trim()).filter((s) => s && !s.toLowerCase().includes(brand.toLowerCase()) && s.length > 8)[0];
    const long = plain(headline).length > 60 ? plain(headline) : ''; const d = firstSentence(info.desc, 400); headline = rest || (d && d.length <= 60 ? d : '') || (long ? brand : headline) || brand; sub = info.desc && info.desc.length > 30 ? info.desc : sub || long;
    if (plain(headline).length > 80) headline = brand;
  }
  // Colours
  const common = shots.hero.colors[0], bg = (common?.n > 0.35 && common.c) || info.pageBg || info.bg?.slice(0, 3) || [255, 255, 255], pool = [];
  if (info.cta?.border && info.cta.border[3] > 0.8) pool.push([info.cta.border.slice(0, 3), 2.5]); if (info.cta?.filled) pool.push([info.cta.bg.slice(0, 3), 3]); if (info.em && info.em.color[3] > 0.6) pool.push([info.em.color.slice(0, 3), 2]); if (info.main) pool.push([info.main.color.slice(0, 3), 1.2]);
  for (const k of shots.hero.colors) if (sat(k.c) > 70 && k.n > 0.004) pool.push([k.c, 1 + k.n * 3]);
  const vivid = pool.filter(([c]) => sat(c) > 60 && far(c, bg) > 90).sort((a, b) => sat(b[0]) * b[1] - sat(a[0]) * a[1])[0]?.[0];
  const dark = lum(bg) < 0.2, accent = vivid || (dark ? [244, 244, 242] : [20, 20, 22]); // no colour on the site: use its opposite
  const fg = contrast(bg, info.main?.color || [0, 0, 0]) > 3 ? info.main.color.slice(0, 3) : dark ? [255, 255, 255] : [17, 17, 17];
  const onOwn = info.cta?.filled && vivid && far(info.cta.bg, vivid) < 24 && contrast(info.cta.fg, accent) > 2.6 ? info.cta.fg.slice(0, 3) : null;
  const onAccent = onOwn || (contrast(accent, [255, 255, 255]) > 3 ? [255, 255, 255] : [16, 16, 18]);

  // Pictures
  const DULL = /sponsor|pricing|^(starter|growth|enterprise|business|free|pro|team)$|faq|frequently|people ask|questions|resources|company|explore|newsletter|subscribe|testimonial|trusted by|loved by|people love|❤|backer|licen[cs]e|changelog|disk image|install|terminal|download|cookie|legal|contact|sign up|get started|ready to|documentation|quick start|^docs$|community|blog|سوال|پرسش|دانلود|نصب/i;
  const good = sections.filter((s) => s.shot && s.shot.rich > 0.42 && !DULL.test(s.title) && !(s.title === s.title.toUpperCase() && /[A-Z]{4}/.test(s.title))).map((s) => ({ ...s, title: s.self ? '' : tidy(s.title) }));
  const rank = (s) => s.shot.rich * (s.code ? 0.4 : 1) * (s.live ? 1.5 : 1) * (s.title && s.title.length < 52 ? 1.25 : s.title ? 0.95 : 0.8) * (s.shot.w > 1300 && s.shot.h > 700 ? 0.8 : 1);
  const best = [...good].sort((a, b) => rank(b) - rank(a)), inOrder = (l) => [...l].sort((a, b) => a.head.y - b.head.y);
  const stars = inOrder(best.slice(0, 4)), extras = inOrder(best.slice(4, 9));

  const id = ((n) => () => `s${++n}`)(0), scenes = [], add = (type, beats, o = {}) => scenes.push({ id: id(), type, beats, on: true, ...o });
  const pic = (s) => ({ title: s.title, shot: { ...s.shot, src: s.shot.src }, ...(s.live && { live: s.live }), radius: s.radius });
  const n = plain(headline).split(' ').length, live = shots.live, press = live?.kind;
  const line = firstSentence(sub, 130), statement = line && plain(headline).toLowerCase() !== line.toLowerCase() ? line : '';
  const short = [...new Set(scouted.headings.map((h) => tidy(h.title).replace(/[.。]$/, '')).filter((t) => t.length > 2 && t.length <= 19 && !DULL.test(t) && !(t === t.toUpperCase() && /[A-Z]{4}/.test(t)) && !stars.some((s) => s.title === t)))];
  const words = short.length >= 3 ? short.slice(0, 6) : info.items.map(tidy).filter((t) => t.length <= 19).slice(0, 6);
  const details = [info.art && { ...info.art, k: 'art' }, info.headBox && { ...info.headBox, k: 'head' }, info.field && { ...info.field.b, k: 'field' }, info.cta && { ...info.cta.b, k: 'cta' }].filter((d) => d && d.y < 860 && d.h > 16);

  add('title', n > 6 ? 6 : n > 2 ? 5 : 4, { text: headline });
  add('hero', 7);
  const feats = stars.map(pic);
  if (feats.length >= 3) {
    add('feature', 5, feats[0]); add('feature', 5, feats[1]);
    if (shots.scroll) add('scroll', 4);
    add('feature', 5, feats[2]); if (feats[3]) add('feature', 5, feats[3]);
    if (extras.length >= 3) add('montage', extras.length, { pics: extras.map(pic) }); else if (words.length >= 3) add('words', words.length, { lines: words });
    if (shots.phone) add('phone', 4, { on: extras.length < 3 });
  } else {
    if (statement) add('statement', Math.max(5, Math.min(8, Math.round(statement.split(' ').length * 0.42) + 1)), { text: statement });
    for (const f of feats) add('feature', 5, f);
    if (details.length && feats.length < 2) add('details', details.length * 2, { boxes: details.slice(0, 3) });
    if (shots.scroll) add('scroll', 4);
    if (words.length >= 3) add('words', words.length, { lines: words });
    if (shots.phone) add('phone', 5);
  }
  if (info.cmd) add('code', 5, { text: info.cmd, on: feats.length < 4 });
  if (press) add('press', 5, { kind: press });
  add('end', 6, { text: brand, line: host, button: info.cta && info.cta.t.length < 26 ? info.cta.t : '' });
  if (!scenes.some((s) => s.type === 'statement') && statement) scenes.splice(2, 0, { id: id(), type: 'statement', beats: 6, on: false, text: statement });

  const film = {
    made: 'filmoth', version: 1, url: scouted.url, host, brand, format: opt.format || 'wide', fps: 60, bpm: 120, music: opt.music || (dark ? 'night' : 'day'), credit: true,
    colors: { accent: hex(accent), onAccent: hex(onAccent), bg: hex(bg), fg: hex(fg) },
    type: { head: info.main, em: info.em, body: info.body, mono: info.mono, cta: info.cta }, dir: info.dir, lang: info.lang, faces: scouted.fonts, logo: scouted.logo || null, shots, scenes,
  };
  return restyle(film, opt.style || 'bold', { music: opt.music });
}
