// Lays a real recording under the film. The band comes in on the first shot of the site, every cut is on a beat, and the last card gets the recording's own ending.
import fs from 'node:fs/promises'; import { MPEGDecoder } from 'mpg123-decoder';
import { timeline, trackOf } from '../stage/stage.js';
const SR = 48000, SPLICE = 0.012, KEYS = 12, SLOT = 0.25, tapes = new Map();
const tape = (id) => { if (!tapes.has(id)) tapes.set(id, (async () => { const d = new MPEGDecoder(); await d.ready; try { const { channelData: [l, r], sampleRate } = d.decode(await fs.readFile(new URL(`../music/${id}.mp3`, import.meta.url))); if (sampleRate !== SR) throw new Error(`music/${id}.mp3 is not 48 kHz`); return { l, r: r || l }; } finally { d.free(); } })().catch((e) => { tapes.delete(id); throw e; })); return tapes.get(id); };

/** Which part of the recording plays when: [second in the film, second in the file, length]. */
export function edit(film) {
  const t = trackOf(film), scenes = timeline(film), last = scenes.at(-1), total = last ? last.start + last.len : 0; if (!t) return { cues: [], total };
  const beat = 60 / t.bpm, title = scenes[0]?.type === 'title' ? scenes[0].beats : 0, stop = last.type === 'end' && scenes.length > 1 ? last.start : total, cues = [];
  let from = t.start; if (t.drop !== undefined) { let skip = t.drop - title; while (skip < 0) skip += 4; from += skip * beat; } // a very long title keeps the band waiting for the next bar
  // Past the end of what we kept, go back by whole bars to where the band is already playing.
  const back = t.beats ? 0 : Math.floor((t.main - t.start - (t.drop + 4) * beat) / (4 * beat)) * 4 * beat; let at = 0, src = from;
  while (at < stop - 0.001) { const room = t.beats || back <= 0 ? stop - at : t.start + Math.floor((t.main - t.start) / (4 * beat)) * 4 * beat - src, len = Math.min(room, stop - at); cues.push([at, src, len]); at += len; src += len - back; }
  if (stop < total) cues.push([stop, t.end, total - stop]); return { cues, total };
}

export async function score(film) {
  const { cues, total } = edit(film), N = Math.ceil(total * SR), L = new Float32Array(N), R = new Float32Array(N); if (!cues.length) return { left: L, right: R, rate: SR };
  const song = await tape(trackOf(film).id), hands = (await tape('hands')).l, s = Math.floor(SPLICE * SR);
  // Splices sit just before a beat, where the next note covers them.
  cues.forEach(([at, src, len], n) => { const a = Math.round(at * SR) - (n ? s : 0), b = Math.min(N, Math.round((at + len) * SR)), o = Math.round(src * SR) - Math.round(at * SR), first = n === 0, end = n === cues.length - 1; for (let i = Math.max(0, a); i < b; i++) { const up = first ? 1 : Math.min(1, (i - a) / s), down = end ? 1 : Math.min(1, (b - i) / s), g = Math.sin((up * Math.PI) / 2) * Math.sin((down * Math.PI) / 2), k = i + o; if (k >= 0 && k < song.l.length) { L[i] += song.l[k] * g; R[i] += song.r[k] * g; } } });
  const play = (slot, t, vel) => { const a = Math.round(t * SR), o = Math.round(slot * SLOT * SR); for (let i = 0; i < SLOT * SR - 200; i++) if (a + i >= 0 && a + i < N) { const v = (hands[o + i] || 0) * vel; L[a + i] += v; R[a + i] += v; } };
  let k = 0; const type = (from, to, every) => { for (let t = from; t < to; t += every * (0.8 + 0.4 * ((k * 7) % 5) / 4)) play((k++ * 5) % KEYS, t, 0.5); }; // nobody types twenty keys a second, so a fast line gets fewer sounds than letters
  for (const c of timeline(film)) {
    if (c.type === 'code') { const rate = Math.min(0.05, (c.len - 1.3) / c.text.length); type(c.start + 0.1, c.start + 0.1 + rate * c.text.length, Math.max(0.095, rate)); }
    if (c.type === 'press') { const lv = film.shots.live; if (lv?.kind === 'type') { const at = (f) => c.start + 0.05 + (f - (lv.close?.from || 40) + 4) / (lv.fps * 1.6); type(at(lv.arrive + 6), Math.min(at(lv.src.length), c.start + c.len - 0.7), 0.11); } play(KEYS, c.start + c.len - 0.56, 0.4); }
  }
  const fade = Math.floor(0.5 * SR); let peak = 0; for (let i = 0; i < N; i++) { if (i > N - fade) { const g = ((N - i) / fade) ** 1.4; L[i] *= g; R[i] *= g; } peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  if (peak > 0.89) for (let i = 0; i < N; i++) { L[i] *= 0.89 / peak; R[i] *= 0.89 / peak; } return { left: L, right: R, rate: SR };
}

export function wav({ left, right, rate }) {
  const n = left.length, b = Buffer.alloc(44 + n * 4); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 4, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) { b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + i * 4); b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + i * 4); } return b;
}
