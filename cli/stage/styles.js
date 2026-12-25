// Four directors. Same site, same words, a different film. People read `name`; `word` is what they type after --style and what the file is called.
export const STYLES = {
  bold: { name: 'گیشه‌ای', word: 'blockbuster', about: 'رنگ سایتت کل پرده رو می‌گیره. کات‌های تند، کلمه‌های درشت.', bpm: 120, music: (dark) => (dark ? 'night' : 'day') },
  calm: { name: 'آروم', word: 'quiet', about: 'خلوت، با پیانو. دوربین هم عجله‌ای نداره.', bpm: 96, music: () => 'soft', off: ['montage', 'words', 'scroll', 'phone', 'details', 'code'], on: ['statement'] },
  comic: { name: 'کمیک', word: 'comic', about: 'خط دور کلمه‌ها، خال‌های چاپی و سایه‌های تیز.', bpm: 120, music: () => 'toy' },
  night: { name: 'نیمه‌شب', word: 'midnight', about: 'صحنه تاریکه و نور کم‌کم روی سایتت می‌افته.', bpm: 108, music: () => 'night', off: ['words'] },
};
export const STYLE_KEYS = Object.keys(STYLES);
const lum = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };

// Hand a film to another director. Words, colours and anything the person switched by hand stay as they are.
export function restyle(film, key, { music } = {}) {
  const s = STYLES[key] || STYLES.bold; film.style = STYLES[key] ? key : 'bold'; film.bpm = s.bpm; film.music = music || s.music(lum(film.colors.bg) < 0.25);
  const feats = film.scenes.filter((x) => x.type === 'feature').length;
  for (const x of film.scenes) { x.base ??= x.on; if (x.touched) continue; x.on = s.on?.includes(x.type) ? true : s.off?.includes(x.type) ? (x.type === 'phone' || x.type === 'details') && feats < 2 && x.base : x.base; }
  return film;
}
