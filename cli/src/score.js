// Writes the music. Every sound here is computed, so there is nothing to license, and every cut in the film lands on the beat.
import { timeline } from '../stage/stage.js';
const SR = 48000, TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12);
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const MUSIC = { day: 'Matinee', night: 'Night', toy: 'Cartoon', soft: 'Piano', none: 'Silent' };

// chords as notes above the key note
const SONGS = {
  day: { prog: [[0, 4, 7, 14], [-5, 2, 7, 11], [-3, 4, 7, 12], [-7, 5, 9, 12]], roots: [0, -5, -3, -7], arp: [0, 7, 12, 16, 14, 12, 7, 4], bright: 1, keys: [60, 62, 65, 57] },
  night: { prog: [[0, 3, 7, 14], [-4, 3, 8, 12], [-7, 0, 8, 15], [-2, 2, 5, 10]], roots: [0, -4, -7, -2], arp: [0, 12, 7, 15, 12, 19, 14, 7], bright: 0.75, keys: [57, 55, 59, 60] },
  soft: { prog: [[0, 4, 7, 14], [-3, 0, 7, 16], [-7, 0, 9, 12], [-5, 2, 7, 14]], roots: [0, -3, -7, -5], arp: [0, 7, 14, 16, 19, 16, 14, 7], bright: 0.55, keys: [60, 58, 62, 57] },
  toy: { prog: [[0, 4, 7, 9], [-3, 0, 4, 9], [2, 5, 9, 12], [-5, 2, 5, 11]], roots: [0, -3, 2, -5], arp: [12, 0, 16, 7, 19, 12, 14, 9], bright: 1.2, keys: [60, 65, 67, 63] },
};

export function score(film) {
  const scenes = timeline(film), total = scenes.reduce((a, s) => a + s.len, 0), tail = 0, N = Math.ceil((total + tail) * SR), seed = hash(film.host), R = rng(seed);
  const L = new Float32Array(N), Rr = new Float32Array(N), sL = new Float32Array(N), sR = new Float32Array(N), duck = new Float32Array(N).fill(1);
  if (film.music === 'none') return { left: L, right: Rr, rate: SR };
  const song = SONGS[film.music] || SONGS.day, soft = film.music === 'soft', fx = film.style === 'calm' || soft ? 0.3 : film.style === 'night' ? 0.8 : 1, key = song.keys[seed % 4], beat = 60 / film.bpm, noise = rng(7);
  const put = (i, l, r, send = 0) => { if (i < 0 || i >= N) return; L[i] += l; Rr[i] += r; sL[i] += l * send; sR[i] += r * send; };

  // ---- instruments
  const bell = (t, note, vel, { pan = 0, dur = 0.5, bright = song.bright, send = 0.3, side = 0.5 } = {}) => { const f = hz(note), n = Math.floor(dur * 3.2 * SR), i0 = Math.floor(t * SR), H = f > 900 ? 4 : 7, gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < n; i++) { const x = i / SR; let v = 0; for (let h = 1; h <= H; h++) v += (Math.sin(TAU * f * h * x * (1 + 0.0004 * h * h)) * Math.exp((-x / dur) * (1 + h * 0.75 / bright))) / (h * 1.15); v *= vel * Math.min(1, i / 90) * Math.min(1, (n - i) / 400); const d = 1 - side + side * (duck[i0 + i] ?? 1); put(i0 + i, v * gl * d, v * gr * d, send); } };
  const pad = (t, notes, len, vel, cut0, cut1) => { const n = Math.floor(len * SR), i0 = Math.floor(t * SR); for (const [k, m] of notes.entries()) for (const det of [-0.07, 0.06]) { const f = hz(m + det); let ph = R(), y1 = 0, y2 = 0; const pl = det < 0 ? 0.8 : 0.35, pr = det < 0 ? 0.35 : 0.8; for (let i = 0; i < n; i++) { ph += f / SR; ph -= Math.floor(ph); const q = i / n, c = cut0 + (cut1 - cut0) * q, a = 1 - Math.exp((-TAU * c) / SR); y1 += a * (ph * 2 - 1 - y1); y2 += a * (y1 - y2); const e = Math.min(1, i / (0.09 * SR)) * Math.min(1, (n - i) / (0.12 * SR)), d = 0.3 + 0.7 * (duck[i0 + i] ?? 1), v = y2 * vel * e * d; put(i0 + i, v * pl, v * pr, 0.35); } void k; } };
  const bass = (t, note, len, vel) => { const f = hz(note), n = Math.floor(len * SR), i0 = Math.floor(t * SR); for (let i = 0; i < n; i++) { const x = i / SR, e = Math.min(1, i / 200) * Math.min(1, (n - i) / 900) * Math.exp(-x * 1.1); const v = Math.tanh((Math.sin(TAU * f * x) + 0.35 * Math.sin(TAU * 2 * f * x) * Math.exp(-x * 6)) * 1.5) * vel * e * (duck[i0 + i] ?? 1); put(i0 + i, v, v); } };
  const kick = (t, vel = 1) => { const i0 = Math.floor(t * SR), n = Math.floor(0.34 * SR); let ph = 0; for (let i = 0; i < n; i++) { const x = i / SR; ph += (46 + 130 * Math.exp(-x * 34)) / SR; const v = (Math.sin(TAU * ph) * Math.exp(-x * 9.5) + (noise() - 0.5) * 0.35 * Math.exp(-x * 420)) * vel * 0.6 * Math.min(1, (n - i) / 600); put(i0 + i, v, v); } };
  const clap = (t, vel = 1) => { const i0 = Math.floor(t * SR), n = Math.floor(0.24 * SR); let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = i / SR, w = noise() * 2 - 1; a += 0.32 * (w - a); b += 0.09 * (a - b); const e = (x < 0.028 ? 0.7 * Math.exp(-((x * 1000) % 9.5) * 0.45) : Math.exp(-(x - 0.028) * 24)), v = (a - b) * e * vel * 0.62; put(i0 + i, v * 0.95, v * 1.05, 0.4); } };
  const hat = (t, vel = 1, dec = 62, pan = 0.2) => { const i0 = Math.floor(t * SR), n = Math.floor((3.6 / dec) * SR); let p = 0, q = 0; for (let i = 0; i < n; i++) { const w = noise() * 2 - 1, h = w - p; p = w; q += 0.55 * (h - q); const v = q * Math.exp((-i / SR) * dec) * vel * 0.13; put(i0 + i, v * (1 - pan), v * (1 + pan), 0.06); } };
  const knock = (t, f, vel) => { const i0 = Math.floor(t * SR); for (let i = 0; i < 0.09 * SR; i++) { const x = i / SR, v = Math.sin(TAU * f * x * (1 + 0.6 * Math.exp(-x * 160))) * Math.exp(-x * 62) * vel; put(i0 + i, v * 0.8, v, 0.25); } };
  // ---- effects
  const sweep = (t, len, vel, f0, f1, dir = 1, shape = 'hump') => { vel *= fx; const i0 = Math.floor(t * SR), n = Math.floor(len * SR); let lo = 0, bd = 0; for (let i = 0; i < n; i++) { const q = i / n, f = f0 * (f1 / f0) ** q, k = 2 * Math.sin((Math.PI * Math.min(f, 9000)) / SR), w = noise() * 2 - 1; const hi = w - lo - 0.9 * bd; bd += k * hi; lo += k * bd; const e = shape === 'hump' ? Math.sin(Math.PI * q) ** 1.7 : q ** 2.4 * Math.min(1, (n - i) / 300), v = bd * e * vel, pan = 0.5 + 0.42 * dir * (q * 2 - 1); put(i0 + i, v * Math.cos((pan * Math.PI) / 2) * 1.3, v * Math.sin((pan * Math.PI) / 2) * 1.3, 0.22); } };
  const boom = (t, vel) => { vel *= fx; const i0 = Math.floor(t * SR), n = Math.floor(1.3 * SR); let ph = 0, a = 0; for (let i = 0; i < n; i++) { const x = i / SR; ph += (36 + 58 * Math.exp(-x * 11)) / SR; a += 0.05 * (noise() * 2 - 1 - a); const v = (Math.sin(TAU * ph) * Math.exp(-x * 3.4) + a * 1.6 * Math.exp(-x * 7)) * vel * Math.min(1, (n - i) / 2000); put(i0 + i, v, v, 0.3); } };
  const click = (t, vel = 0.5) => { const i0 = Math.floor(t * SR); for (const [o, g, f] of [[0, 1, 2600], [0.075, 0.6, 3400]]) for (let i = 0; i < 0.012 * SR; i++) { const x = i / SR, v = (Math.sin(TAU * f * x) * 0.6 + (noise() - 0.5)) * Math.exp(-x * 520) * vel * g; put(i0 + Math.floor(o * SR) + i, v, v, 0.08); } };
  const tick = (t, vel) => { const i0 = Math.floor(t * SR), f = 1500 + 900 * noise(); for (let i = 0; i < 0.014 * SR; i++) { const x = i / SR, v = (Math.sin(TAU * f * x) * 0.4 + (noise() - 0.5) * 0.8) * Math.exp(-x * 380) * vel; put(i0 + i, v * 0.9, v, 0.05); } };

  // ---- arrangement, following the shot list
  const hero = scenes.findIndex((s) => s.type !== 'title'), drop = hero > 0 ? scenes[hero].start + beat : 0, endS = scenes.at(-1)?.type === 'end' ? scenes.at(-1) : null, stop = endS ? endS.start : total, breath = scenes.find((s) => s.type === 'press')?.start ?? stop - 2 * beat;
  const grooveOn = (t) => !soft && t >= drop - 0.01 && t < breath - 0.01, beats = Math.round(total / beat);
  const kicks = []; for (let b = 0; b < beats; b++) { const t = b * beat; if (grooveOn(t)) { if (film.music === 'day') { if (b % 4 === 0 || b % 4 === 2) kicks.push(t); if (b % 8 === 5) kicks.push(t + beat * 0.5); } else if (film.music === 'toy') { if (b % 2 === 0) kicks.push(t); if (b % 4 === 3) kicks.push(t + beat * 0.5); } else kicks.push(t); } } if (endS && !soft) kicks.push(endS.start);
  for (const t of kicks) for (let i = 0; i < 0.3 * SR; i++) { const k = Math.floor(t * SR) + i; if (k < N) duck[k] = Math.min(duck[k], 0.22 + 0.78 * Math.min(1, i / (0.26 * SR)) ** 1.6); }
  for (const t of kicks) kick(t, 0.95);
  const swing = film.music === 'toy' ? 0.12 : 0;
  for (let b = 0; b < beats; b++) {
    const t = b * beat, bar = Math.floor(b / 4), ch = Math.floor(b / 4) % 4, chord = song.prog[ch].map((n) => key + n), g = grooveOn(t), pre = t < drop - 0.01, rest = t >= breath - 0.01; if (t >= stop - 0.01) break;
    if (b % 4 === 0) { const len = Math.min(4 * beat, stop - t); pad(t, chord, len, pre || rest ? 0.13 : film.music === 'night' ? 0.085 : 0.062, pre ? 300 : 900, pre ? 1900 : film.music === 'night' ? 1500 : 1150); }
    if (g) {
      if (b % 2 === 1) clap(t, film.music === 'toy' ? 0.5 : 0.78); for (let k = 0; k < 4; k++) { const ht = t + k * beat * 0.25 + (k % 2 ? swing * beat * 0.25 : 0); hat(ht, (k === 2 ? 1 : 0.45) * (0.8 + 0.4 * noise()), k === 2 && film.music === 'night' ? 22 : 70, k % 2 ? 0.35 : -0.2); }
      const root = key + song.roots[ch] - 24; if (film.music === 'night') for (const k of [0.5, 0.75]) bass(t + k * beat, root + (k === 0.75 && b % 4 === 3 ? 12 : 0), beat * 0.24, 0.3); else { if (b % 4 === 0) bass(t, root, beat * 1.4, 0.27); if (b % 4 === 2) bass(t, root, beat * 0.9, 0.25); if (b % 4 === 3) bass(t + beat * 0.5, root + 7, beat * 0.45, 0.22); }
    }
    if (soft) { // felt piano: broken chords, one long low note a bar, a held chord behind
      if (b % 4 === 0) { bass(t, key + song.roots[ch] - 12, Math.min(3.6 * beat, stop - t), 0.13); bell(t, key + song.roots[ch] - 12, 0.3, { dur: 1.3, bright: 0.5, side: 0, send: 0.35 }); }
      for (let k = 0; k < 2; k++) { const step = b * 2 + k, st = t + k * beat * 0.5 + 0.012 * noise(), on = pre || rest ? k === 0 : ((seed >> (step % 11)) & 1) || k === 0; if (!on || st > stop - 0.05) continue; const tones = song.prog[ch].map((n) => ((n % 12) + 12) % 12); let note = key + song.arp[(step + (seed % 3)) % 8]; while (!tones.includes((((note - key) % 12) + 12) % 12)) note++; bell(st, note, (0.24 + 0.07 * noise()) * (k ? 0.72 : 1), { pan: ((note - key - 8) / 16) * 0.5, dur: 0.85, bright: 0.6, side: 0, send: 0.55 }); if (b % 4 === 0 && k === 0 && !pre) bell(st + 0.02, note + 12, 0.13, { pan: 0.2, dur: 0.9, bright: 0.5, side: 0, send: 0.6 }); }
      continue;
    }
    // the tune: a seeded pattern over the chord, thinner while the title is up and while the cursor is moving
    for (let k = 0; k < 4; k++) { const step = b * 4 + k, on = pre ? k % 2 === 0 : rest ? k === 0 : (seed >> (step % 13)) & 1 || step % 4 === 0; if (!on) continue; const a = song.arp[(step + (seed % 5)) % 8], base = key + song.roots[ch] + (song.roots[ch] < -4 ? 12 : 0), tones = song.prog[ch].map((n) => ((n % 12) + 12) % 12); let note = base + a; while (!tones.includes((((note - key) % 12) + 12) % 12)) note++; const st = t + k * beat * 0.25 + (k % 2 ? swing * beat * 0.25 : 0); if (st < stop - 0.02) { bell(st, note + (film.music === 'toy' ? 12 : 12), (pre ? 0.34 : rest ? 0.36 : 0.25) * (k === 0 ? 1.15 : 0.8), { pan: Math.sin(step * 1.3) * 0.5, dur: film.music === 'toy' ? 0.16 : film.music === 'night' ? 0.22 : 0.3 }); if (st + beat * 0.75 < stop) bell(st + beat * 0.75, note + 12, pre || rest ? 0.11 : 0.075, { pan: -Math.sin(step * 1.3) * 0.7, dur: 0.2, send: 0.5 }); } }
    if (film.music === 'toy' && g) for (const [k, f] of [[0.25, 900], [0.75, 1300], [0.5, 700]]) if ((seed >> ((b * 3 + k * 4) % 17)) & 1) knock(t + k * beat, f, 0.2);
  }
  // effects on the pictures
  scenes.forEach((s, i) => {
    if (i && s.type !== 'end') sweep(s.start - 0.2, 0.42, 0.17, 500, 3800, i % 2 ? 1 : -1);
    if (s.type === 'hero') { sweep(Math.max(0, s.start - 0.05), 0.6, 0.22, 3200, 260, -1); boom(drop, 0.42); }
    if (s.type === 'title' && s.len > 1.2) sweep(s.start + s.len - 0.9, 0.9, 0.1, 400, 5200, 1, 'rise');
    if (s.type === 'montage' || s.type === 'words') { const n = (s.pics || s.lines).length; for (let k = 1; k < n; k++) sweep(s.start + (k * s.len) / n - 0.1, 0.22, 0.12, 900, 4200, k % 2 ? 1 : -1); }
    if (s.type === 'code') { const rate = Math.min(0.05, (s.len - 1.3) / s.text.length); for (let k = 0; k < s.text.length; k++) if (s.text[k] !== ' ') tick(s.start + 0.1 + k * rate, 0.13); }
    if (s.type === 'press') { const lv = film.shots.live; if (lv?.kind === 'type') for (let f = lv.arrive + 6; f < lv.src.length; f += 2) { const t = s.start + 0.05 + (f - (lv.close?.from || 40) + 4) / (lv.fps * 1.6); if (t < s.start + s.len - 0.7) tick(t, 0.15); } click(s.start + s.len - 0.56, 0.42); sweep(s.start + s.len - 0.62, 0.62, 0.24, 300, 6000, 1, 'rise'); }
    if (s.type === 'end') { boom(s.start, 0.6); const c = song.prog[0].map((n) => key + n); pad(s.start, [...c, key + 12], s.len, 0.12, 2600, 260); c.forEach((n, k) => bell(s.start + k * 0.028, n + 12, 0.26, { pan: (k - 1.5) * 0.4, dur: 1.1, send: 0.6, side: 0 })); bass(s.start, key - 24, Math.min(2, s.len), 0.3); [12, 16, 19, 24].forEach((n, k) => bell(s.start + beat * (1 + k * 0.5), key + (film.music === 'night' && n === 16 ? 15 : n) + 12, 0.16, { pan: k % 2 ? 0.5 : -0.5, dur: 0.5, send: 0.7, side: 0 })); }
  });

  // ---- room, then level
  const combs = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((n) => Math.round((n * SR) / 44100)), aps = [225, 556, 441, 341].map((n) => Math.round((n * SR) / 44100));
  const room = (x, o) => { const w = new Float32Array(N); for (const c of combs) { const len = c + o, b = new Float32Array(len); let i = 0, lp = 0; for (let k = 0; k < N; k++) { const y = b[i]; lp = y * 0.68 + lp * 0.32; b[i] = x[k] * 0.11 + lp * 0.8; w[k] += y; if (++i >= len) i = 0; } } for (const c of aps) { const len = c + o, b = new Float32Array(len); let i = 0; for (let k = 0; k < N; k++) { const y = b[i], v = w[k]; w[k] = y - v; b[i] = v + y * 0.5; if (++i >= len) i = 0; } } return w; };
  const wl = room(sL, 0), wr = room(sR, 23); let hl = 0, hr = 0, sum = 0, cnt = 0;
  for (let i = 0; i < N; i++) { let l = L[i] + wl[i] * 0.5, r = Rr[i] + wr[i] * 0.5; hl += 0.0026 * (l - hl); hr += 0.0026 * (r - hr); L[i] = l - hl; Rr[i] = r - hr; const e = (L[i] ** 2 + Rr[i] ** 2) / 2; if (e > 1e-5) { sum += e; cnt++; } }
  const g = 0.17 / Math.sqrt(sum / Math.max(1, cnt)), fade = Math.floor(0.7 * SR); let peak = 0; for (let i = 0; i < N; i++) { L[i] = Math.tanh(L[i] * g * 1.05) * 0.97; Rr[i] = Math.tanh(Rr[i] * g * 1.05) * 0.97; if (i > N - fade) { const k = ((N - i) / fade) ** 1.4; L[i] *= k; Rr[i] *= k; } peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i])); } const k = Math.min(1, 0.89 / peak); for (let i = 0; i < N; i++) { L[i] *= k; Rr[i] *= k; }
  return { left: L, right: Rr, rate: SR };
}

export function wav({ left, right, rate }) {
  const n = left.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + i * 4); } return b;
}
