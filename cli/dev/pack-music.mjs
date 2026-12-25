// Cuts the music down to what a film needs and writes stage/tracks.js. Usage: node dev/pack-music.mjs <folder with the original recordings as 48 kHz wav> <folder with the key and mouse recordings>
// Every recording is CC0. music/SOURCES.md says who played it and where it was published.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process';
const [, , IN, HANDS] = process.argv, OUT = new URL('../music/', import.meta.url).pathname, KEEP = 46;
// t0 and beat are measured on the recording, in seconds. drop is the beat where the band comes in, and it lands on the first shot of the site. end is the beat the last card starts on. unit is how many of its beats make one beat of film.
const T = {
  funk: { file: 'dance-robot', name: 'Dance Robot ACTIVATE', by: 'Loyalty Freak Music', t0: 0.0246, beat: 0.49998, drop: 12, end: 292 },
  organ: { file: 'funkeriffic', name: 'Funkeriffic', by: 'Kevin MacLeod', t0: 0.048, beat: 0.53568, drop: 68, end: 376 },
  brass: { file: 'drunken-party', name: 'Drunken Party', by: 'Kevin MacLeod', t0: 0.0534, beat: 0.29998, drop: 32, end: 384, unit: 2 },
  chase: { file: 'wakka', name: 'Wakka Wakka', by: 'Bryan Teoh', t0: 0.658, beat: 0.4799, drop: 16, end: 236 },
  jazz: { file: 'good-bass', name: 'A Good Bass for Gambling', by: 'Komiku', t0: 0.055, beat: 0.49985, drop: 40, end: 296 },
  club: { file: 'gotta-keep', name: "Gotta Keep On Movin'", by: 'Bryan Teoh', t0: 2.2173, beat: 0.54551, drop: 28, end: 248 },
  guitar: { file: 'old-saga', name: 'Old Saga', by: 'Loyalty Freak Music', t0: 0.0195, loud: -16.5, beat: 0.66667, drop: 16, end: 212 },
  piano: { file: 'prelude-c', keep: 104, name: 'Prelude in C major, BWV 846', by: 'Kimiko Ishizaka', loud: -18, beats: JSON.parse(fs.readFileSync(new URL('prelude-c.beats.json', import.meta.url))), end: 272 },
};
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]), r3 = (x) => +x.toFixed(4), out = {};
for (const [id, t] of Object.entries(T)) {
  const src = path.join(IN, t.file + '.wav'), unit = t.unit || 1, at = (k) => (t.beats ? t.beats[k] : t.t0 + k * t.beat), total = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]);
  const first = t.beats ? 0 : Math.max(0, t.drop - 16 * unit), from = Math.max(0, at(first) - 0.05), to = Math.min(at(t.end) - 0.02, from + (t.keep || KEEP)), e0 = at(t.end) - 0.05, e1 = Math.min(total, e0 + 8), tmp = path.join(OUT, id + '.tmp.wav');
  // one level for all of them, so switching music in the cutting room does not make anyone reach for the volume
  const loud = +/I:\s+(-?[\d.]+) LUFS\s*\n\s+Threshold/.exec(spawnSync('ffmpeg', ['-hide_banner', '-ss', String(from), '-t', '34', '-i', src, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.split('Summary:')[1])[1], gain = (t.loud || -15) - loud;
  ff('-i', src, '-filter_complex', `[0]atrim=${from}:${to},asetpts=PTS-STARTPTS[a];[0]atrim=${e0}:${e1},asetpts=PTS-STARTPTS[b];[a][b]concat=n=2:v=0:a=1,volume=${gain}dB,alimiter=limit=0.89:level=false:latency=true[o]`, '-map', '[o]', '-ar', '48000', '-ac', '2', tmp);
  ff('-i', tmp, '-c:a', 'libmp3lame', '-b:a', t.beats ? '128k' : '160k', '-map_metadata', '-1', '-metadata', `title=${t.name}`, '-metadata', `artist=${t.by}`, '-metadata', 'copyright=CC0 1.0', path.join(OUT, id + '.mp3')); fs.rmSync(tmp);
  const main = to - from; out[id] = { id, name: t.name, by: t.by, bpm: t.beats ? 111 : +(60 / t.beat / unit).toFixed(3), start: r3(at(first) - from), main: r3(main), end: r3(main + 0.05), ...(t.beats ? { beats: t.beats.filter((x) => x < to).map((x) => r3(x - t.beats[0])) } : { drop: (t.drop - first) / unit }) }; console.log(id, 'level', loud, 'kept', main.toFixed(1), 's', (fs.statSync(path.join(OUT, id + '.mp3')).size / 1e6).toFixed(2), 'MB');
}
// the hands: twelve key presses and one mouse click, each a quarter of a second
if (HANDS) { const keys = [4, 6, 7, 13, 17, 19, 28, 30, 1, 10, 27, 16].map((n) => path.join(HANDS, 'kb/Single Keys', `keypress-${String(n).padStart(3, '0')}.wav`)), all = [...keys, path.join(HANDS, 'mc/click.wav')];
  ff(...all.flatMap((f) => ['-i', f]), '-filter_complex', all.map((_, i) => `[${i}]aresample=48000,aformat=channel_layouts=mono,silenceremove=start_periods=1:start_threshold=${i < 12 ? -34 : -30}dB,apad=whole_dur=0.25,atrim=0:0.25,afade=t=out:st=0.18:d=0.07[k${i}]`).join(';') + ';' + all.map((_, i) => `[k${i}]`).join('') + `concat=n=${all.length}:v=0:a=1[o]`, '-map', '[o]', '-c:a', 'libmp3lame', '-b:a', '128k', path.join(OUT, 'hands.mp3')); }
fs.writeFileSync(new URL('../stage/tracks.js', import.meta.url), `// Written by dev/pack-music.mjs. Times are seconds inside the file in music/. drop is the film beat the band comes in on. beats are the pianist's own, because people do not play like clocks.\nexport const TRACKS = ${JSON.stringify(out).replace(/},"/g, '},\n"')};\n`);
