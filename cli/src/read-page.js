// Everything in this file runs inside the filmed page.

export function readPage() {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const solid = (c) => rgba(c)[3] > 0.92;
  const css = (e) => getComputedStyle(e);
  const meta = (n) => document.querySelector(`meta[name="${n}"],meta[property="${n}"]`)?.content?.trim() || '';
  const vis = (e) => { const r = e.getBoundingClientRect(), s = css(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && +s.opacity > 0.05 && s.clipPath !== 'inset(50%)' && r.right > 0 && r.left < innerWidth; };
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const clean = (t) => (t || '').replace(/[​­]/g, '').replace(/\s+/g, ' ').trim();
  const VW = innerWidth, VH = innerHeight;

  // The headline: the largest real text in the first screen, an h1 if there is one.
  const heads = [...document.querySelectorAll('h1,h2,[role=heading]')].filter((e) => vis(e) && clean(e.innerText).length > 1 && box(e).y < VH * 1.1);
  const size = (e) => { let m = parseFloat(css(e).fontSize); for (const c of e.querySelectorAll('*')) if (clean(c.textContent)) m = Math.max(m, parseFloat(css(c).fontSize)); return m; };
  let h1 = heads.filter((e) => e.tagName === 'H1').sort((a, b) => size(b) - size(a))[0];
  if (!h1) h1 = heads.sort((a, b) => size(b) - size(a))[0];
  if (!h1) h1 = [...document.querySelectorAll('p,div,span,strong')].filter((e) => vis(e) && box(e).y < VH && [...e.childNodes].some((n) => n.nodeType === 3 && clean(n.data).length > 2) && clean(e.innerText).length < 160).sort((a, b) => size(b) - size(a))[0];

  // Its words, keeping the parts set in another colour or in italics, and dropping copies kept for screen readers.
  const styleOf = (e) => { const s = css(e); return { family: s.fontFamily, weight: s.fontWeight, italic: /italic|oblique/.test(s.fontStyle), track: (parseFloat(s.letterSpacing) || 0) / (parseFloat(s.fontSize) || 16), upper: s.textTransform === 'uppercase', color: rgba(s.color), features: s.fontFeatureSettings, variation: s.fontVariationSettings, stretch: s.fontStretch }; };
  const parts = [];
  if (h1) {
    const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      const e = n.parentElement; if (/^(STYLE|SCRIPT|TITLE)$/.test(e.tagName) || !clean(n.data) && !/\s/.test(n.data)) { continue; }
      const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect();
      if (clean(n.data) && (b.width < 3 || b.height < 6)) continue;
      let hid = false; for (let q = e; q && q !== h1.parentElement; q = q.parentElement) { const s = css(q); if (/inset\(50%|rect\(/.test(s.clipPath + s.clip) || (s.position === 'absolute' && q.offsetWidth <= 1)) hid = true; }
      if (hid) continue;
      if (clean(n.data) && parseFloat(css(e).fontSize) < size(h1) * 0.45) continue;
      const under = clean(n.data) && parts.find((p) => p.b && clean(p.t) === clean(n.data) && Math.abs(p.b.left - b.left) < b.width * 0.3 && Math.abs(p.b.top - b.top) < b.height * 0.5); if (under) { under.s = styleOf(e); continue; } // stacked copies: the top one wins
      const s = styleOf(e); parts.push({ t: n.data.replace(/\s+/g, ' '), s, y: b.top, b: clean(n.data) ? b : null });
    }
  }
  const same = (a, b) => a.italic === b.italic && a.family === b.family && a.color.every((v, i) => Math.abs(v - b.color[i]) < (i === 3 ? 0.3 : 40));
  const tally = new Map(); for (const p of parts) { const k = JSON.stringify([p.s.family, p.s.italic, p.s.color]); tally.set(k, (tally.get(k) || 0) + clean(p.t).length); }
  const mainKey = [...tally].sort((a, b) => b[1] - a[1])[0]?.[0];
  const main = parts.find((p) => JSON.stringify([p.s.family, p.s.italic, p.s.color]) === mainKey)?.s;
  let line = '', em = null, lastY = null;
  for (const p of parts) { const w = clean(p.t); if (!w) { line += ' '; continue; } const alt = main && !same(p.s, main) && w.length > 1; if (alt && (!em || em.color[3] < 0.6)) em = p.s; const gap = (lastY !== null && Math.abs(p.y - lastY) > 12) || /^\s/.test(p.t) ? ' ' : ''; line += gap + (alt ? `*${w}*` : w) + (/\s$/.test(p.t) ? ' ' : ''); lastY = p.y; }
  line = clean(line).replace(/\*\s*\*/g, ' ').replace(/([\[({<]) +(?=\S)/g, '$1').replace(/(\S) +(?=[\])}>])/g, '$1').replace(/\s+([,.!?،؟:])/g, '$1');
  const words = line.split(' '), half = words.length / 2;
  if (words.length > 3 && Number.isInteger(half) && words.slice(0, half).join(' ').replace(/\*/g, '') === words.slice(half).join(' ').replace(/\*/g, '')) line = words.slice(0, half).join(' ');

  // The sentence under it.
  let sub = null; const sc = (o) => Math.min(30, o.f) + (o.e.tagName === 'P' ? 12 : 0) - Math.max(0, o.b.y - box(h1).y - box(h1).h) / 40;
  if (h1) { const hb = box(h1); sub = [...document.querySelectorAll('p,h2,h3,span,div')].filter((e) => vis(e) && !h1.contains(e) && !e.contains(h1) && ![...e.children].some((c) => /^(DIV|P|UL|SECTION|BUTTON|H\d)$/.test(c.tagName)) && clean(e.innerText).length > 24 && clean(e.innerText).length < 420 && !e.closest('a,button,nav,label') && ![...e.querySelectorAll('a,button')].some((a) => a.innerText.length > e.innerText.length * 0.34)).map((e) => ({ e, b: box(e), f: parseFloat(css(e).fontSize) })).filter(({ b }) => b.y >= hb.y - 60 && b.y < Math.max(VH, hb.y + hb.h + 300)).sort((a, b) => sc(b) - sc(a))[0]?.e; }

  // Buttons. The main one is the most colourful solid button in the first screen.
  const sat = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b);
  const btns = [...document.querySelectorAll('a,button,[role=button],input[type=submit]')].filter((e) => vis(e) && e.offsetHeight >= 26 && e.offsetHeight < 110 && e.offsetWidth > 44 && e.offsetWidth < 520 && box(e).y < VH && clean(e.innerText || e.value)).map((e) => {
    let q = e; if (!solid(css(q).backgroundColor)) q = [...e.children].find((c) => solid(css(c).backgroundColor) && c.offsetWidth > e.offsetWidth * 0.8) || e;
    return { e, t: clean((e.innerText || e.value).split('\n').find((x) => clean(x))).slice(0, 34), filled: solid(css(q).backgroundColor), border: parseFloat(css(q).borderWidth) > 0 ? rgba(css(q).borderColor) : null, bg: rgba(css(q).backgroundColor), fg: rgba(css(e).color), radius: Math.min(css(q).borderRadius.includes('%') ? 999 : parseFloat(css(q).borderRadius) || 0, 999) / q.offsetHeight, b: box(e), family: css(e).fontFamily, weight: css(e).fontWeight };
  });
  const top = h1 ? box(h1).y : 0;
  const rank = (b) => sat(b.bg) * (b.filled ? 1 : 0) + (b.filled ? 60 : 0) + (b.b.y > top ? 90 : 0) + Math.min(60, b.b.h) - (/cookie|accept|log ?in|sign ?in/i.test(b.t) ? 200 : 0);
  btns.sort((a, b) => rank(b) - rank(a));
  const cta = btns[0] && rank(btns[0]) > 40 ? (({ e, ...r }) => r)(btns[0]) : null; if (cta) btns[0].e.dataset.fmCta = 1;

  const field = [...document.querySelectorAll('input:not([type]),input[type=text],input[type=url],input[type=search],input[type=email],textarea')].filter((e) => vis(e) && e.offsetWidth > 260 && box(e).y < VH - 40 && box(e).y > 90 && !e.disabled && !e.readOnly && !e.closest('[aria-hidden=true],[inert]') && (() => { const b = e.getBoundingClientRect(), q = document.elementFromPoint(b.left + b.width * 0.4, b.top + b.height / 2); return q === e || q?.contains(e) && e.offsetWidth > 300; })()).sort((a, b) => b.offsetWidth - a.offsetWidth)[0];
  if (field) field.dataset.fmField = 1;

  // An install command, if the site shows one.
  const cmd = [...document.querySelectorAll('code,pre,kbd,button,[class*=code],[class*=install],[class*=command]')].filter((e) => vis(e) && !/[\n]/.test((e.innerText || '\n').trim() || '\n')).map((e) => clean(e.innerText).replace(/^[$>❯#]\s*/, '')).find((t) => t.length < 90 && /^(npm|npx|pnpm|yarn|bun|bunx|brew|curl|pip|pipx|uv|uvx|cargo|go install|docker|git clone|gem|composer|apt|winget|scoop|deno|powershell)\s+\S/.test(t)) || '';

  // Page colours.
  const bgOf = (e) => { for (let q = e; q; q = q.parentElement) if (solid(css(q).backgroundColor)) return rgba(css(q).backgroundColor); return [255, 255, 255, 1]; };
  let faces = [];
  const collect = (rules, base) => { for (const r of rules) { if (r instanceof CSSFontFaceRule) faces.push(r.cssText.replace(/url\((['"]?)([^'")]+)\1\)/g, (_, q, u) => { try { return `url("${new URL(u, base)}")`; } catch { return `url("${u}")`; } })); else if (r instanceof CSSImportRule) { try { collect(r.styleSheet.cssRules, r.styleSheet.href || base); } catch {} } else if (r.cssRules) collect(r.cssRules, base); } };
  for (const s of [...document.styleSheets, ...document.adoptedStyleSheets]) { try { collect(s.cssRules, s.href || location.href); } catch {} }

  for (const f of window.__fm_faces || []) { const m = f.src.match(/url\(\s*(['"]?)([^'")]+)\1\s*\)/); if (!m) continue; let u; try { u = new URL(m[2], f.base).href; } catch { continue; } faces.push(`@font-face { font-family: "${f.family.replace(/"/g, '')}"; src: url("${u}"); font-weight: ${f.d.weight || 'normal'}; font-style: ${f.d.style || 'normal'};${f.d.unicodeRange ? ` unicode-range: ${f.d.unicodeRange};` : ''} }`); }

  // Short lines worth reading out loud: section headings and list items.
  const lines = []; const seen = new Set();
  const say = (t) => { t = clean(t); const k = t.toLowerCase(); if (t.length < 3 || t.length > 90 || seen.has(k)) return; seen.add(k); lines.push(t); };
  for (const h of document.querySelectorAll('main h2,main h3,h2,h3')) if (h.offsetHeight && !h.closest('footer,nav,[class*=footer]')) say(h.innerText);
  const items = []; for (const l of document.querySelectorAll('main li, section li, ul li')) if (l.offsetHeight && !l.closest('footer,nav,header,[role=navigation]')) { const t = clean(l.innerText); if (t.length > 6 && t.length < 70 && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); items.push(t); } }

  const art = [...document.querySelectorAll('main img,main video,main canvas,main svg,img,video,canvas,svg')].filter((e) => vis(e)).map(box).filter((b) => b.w > 200 && b.h > 150 && b.y < VH * 0.8 && b.w * b.h < VW * VH * 0.8 && b.x >= 0).sort((a, b) => b.w * b.h - a.w * a.h)[0] || null;
  const homeLink = [...document.querySelectorAll('header a,nav a,a')].find((a) => { try { const u = new URL(a.href); return u.origin === location.origin && u.pathname.length < 5 && !u.hash && a.getBoundingClientRect().top < 160 && a.querySelector('svg,img'); } catch { return false; } });
  const mark = homeLink?.querySelector('svg,img'); if (mark && mark.getBoundingClientRect().height >= 12) mark.dataset.fmLogo = 1;
  const icon = [...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map((l) => ({ href: l.href, s: /svg/.test(l.type + l.href) ? 1000 : l.rel.includes('apple') ? 180 : parseInt(l.sizes?.value) || 16 })).sort((a, b) => b.s - a.s)[0]?.href || '';
  const bodyEl = sub || document.querySelector('p') || document.body;
  const mono = [...document.querySelectorAll('code,pre,kbd')][0];
  const root = document.documentElement, hs = h1 && styleOf(h1);
  return {
    title: document.title, site: meta('og:site_name') || meta('application-name') || meta('apple-mobile-web-app-title'), desc: meta('description') || meta('og:description'),
    headline: line, hasH1: h1?.tagName === 'H1', main: main || hs, em, headBox: h1 && box(h1), headBg: h1 && bgOf(h1), headSize: h1 && size(h1),
    sub: sub ? clean(sub.innerText) : '', subBox: sub && box(sub), body: styleOf(bodyEl), mono: mono ? css(mono).fontFamily : '',
    cta, field: field && { b: box(field), hint: field.placeholder || '', type: field.type }, cmd, lines: lines.slice(0, 24), items: items.slice(0, 24), hasLogo: !!mark && !!mark.dataset.fmLogo, icon, art,
    bg: solid(css(document.body).backgroundColor) ? rgba(css(document.body).backgroundColor) : solid(css(root).backgroundColor) ? rgba(css(root).backgroundColor) : null, fg: rgba(css(document.body).color),
    dir: h1 ? css(h1).direction : css(document.body).direction, lang: root.lang || '', height: root.scrollHeight, faces, responsive: !!document.querySelector('meta[name=viewport]'),
  };
}

// Close consent dialogs, then hide whatever still floats over the page.
export async function clearOverlays() {
  const css = getComputedStyle, txt = (e) => (e.innerText || '').trim();
  const floats = [...document.querySelectorAll('body *')].filter((e) => { const s = css(e); return (s.position === 'fixed' || s.position === 'sticky' || e.getAttribute('role') === 'dialog') && e.offsetHeight > 20; });
  for (const f of floats) if (/cookie|consent|gdpr|privacy|tracking|کوکی/i.test(txt(f).slice(0, 900) + f.id + f.className)) {
    const bs = [...f.querySelectorAll('button,a,[role=button]')], pick = (re) => bs.find((b) => re.test(txt(b)));
    const b = pick(/^(reject|decline|deny|refuse|only necessary|necessary only|essential)/i) || pick(/^(accept|agree|allow|got it|ok|okay|i understand|dismiss|close|continue)/i);
    if (b && !/^A$/.test(b.tagName)) b.click();
  }
  await new Promise((r) => setTimeout(r, 500));
  for (const f of document.querySelectorAll('body *')) {
    const s = css(f); if (s.position !== 'fixed') continue; const r = f.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    const corner = r.width < innerWidth * 0.42 && r.height < innerHeight * 0.75 && r.top > innerHeight * 0.3 && (r.left > innerWidth * 0.55 || r.right < innerWidth * 0.45);
    const consent = /cookie|consent|gdpr/i.test(txt(f).slice(0, 600) + f.id + f.className);
    if ((corner && (f.tagName === 'IFRAME' || f.querySelector('iframe') || /chat|widget|intercom|crisp|drift|help/i.test(f.id + f.className) || r.width < 110)) || consent) f.style.setProperty('display', 'none', 'important');
  }
}

export function hideBars() {
  for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if ((s.position === 'fixed' || s.position === 'sticky') && e.offsetHeight < innerHeight * 0.3 && e.offsetHeight > 4) { e.dataset.fmBar = e.style.visibility || ' '; e.style.setProperty('visibility', 'hidden', 'important'); } }
}
export function showBars() { for (const e of document.querySelectorAll('[data-fm-bar]')) { e.style.visibility = e.dataset.fmBar.trim(); delete e.dataset.fmBar; } }

// Find sections worth filming: a heading and the picture that belongs to it.
export function findSections(VH) {
  const out = [], used = []; let id = 0;
  const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  const hs = [...document.querySelectorAll('h2,h3,h4,[role=heading]')].filter((h) => h.offsetHeight && clean(h.innerText).length > 1 && clean(h.innerText).length < 110 && !h.closest('footer,nav,[class*=footer]'));
  const okPic = (x) => { const r = x.getBoundingClientRect(); return r.width >= 240 && r.height >= 120 && r.height <= VH * 1.15 && r.width / r.height < 5 && r.left > -40 && r.right < innerWidth + 40; };
  for (const h of hs) {
    const hb = box(h); if (hb.y < VH * 0.75) continue;
    let e = h, pic = null, card = null, self = false; const heads = (x) => x.querySelectorAll('h2,h3,h4').length;
    for (let k = 0; k < 6 && e.parentElement && e.parentElement !== document.body && !pic; k++) {
      const q = e.parentElement; if (box(q).h > VH * 2.4) break;
      // other cards next to this one: film this card whole
      if ([...q.children].some((x) => x !== e && x.tagName === e.tagName && x.className === e.className && heads(x) === 1) && heads(e) === 1 && okPic(e) && e.offsetHeight > 220 && [...e.querySelectorAll('*')].some((v) => v.offsetWidth > 200 && v.offsetHeight > 110 && !v.contains(h) && (v.innerText || '').length < 200)) { pic = e; card = e; self = true; break; }
      const opts = [...q.children].filter((x) => x !== e && !x.contains(h) && !/^(P|UL|OL|DL|A|BUTTON|H\d|SCRIPT|STYLE)$/.test(x.tagName) && okPic(x) && (x.innerText || '').length < 900 && (!heads(x) || (x.className !== e.className && k < 3)) && (x.querySelectorAll('a').length < 9 || x.querySelector('img,video,canvas')) && (x.matches('img,video,canvas,svg,pre,figure,picture') || x.querySelector('img,video,canvas,svg,pre,code,table,input,button,[style*=background]') || x.children.length > 1));
      pic = opts.sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0]; card = q; e = q;
    }
    if (!pic) { const c = h.closest('section,article') || h.parentElement; const m = c && [...c.querySelectorAll('img,video,canvas,svg,pre')].filter(okPic).sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width)[0]; if (m) { pic = m; card = c; } }
    const dup = pic && used.some((u) => u === pic || u.contains(pic) || pic.contains(u));
    if (pic && !dup) { used.push(pic); pic.dataset.fmPic = id; }
    // the line under the heading
    const near = [...(h.parentElement?.querySelectorAll('p') || [])].map((p) => clean(p.innerText)).find((t) => t.length > 12);
    const cb = card ? box(card) : hb;
    out.push({ id: id++, self, title: clean(h.innerText), text: (near || '').slice(0, 220), level: +h.tagName[1] || 2, head: hb, pic: pic && !dup ? box(pic) : null, card: cb, code: !!pic && /brew install|curl -|npm i|npx |claude mcp|pip install|\bsudo\b/.test(pic.innerText || '') });
  }
  // Big pictures that have no heading of their own.
  for (const v of document.querySelectorAll('img,video,canvas')) { const b = box(v); if (b.w < 620 || b.h < 300 || b.h > VH * 1.3 || b.y < 300 || used.some((u) => u === v || u.contains(v) || v.contains(u)) || v.closest('footer')) continue; used.push(v); v.dataset.fmPic = id; out.push({ id: id++, title: '', text: '', level: 9, head: b, pic: b, card: b }); if (out.length > 40) break; }
  return out.sort((a, b) => a.head.y - b.head.y);
}
