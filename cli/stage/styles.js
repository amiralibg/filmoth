// Four directors. Same site, same words, a different film. People read `name`; `word` is what they type after --style and what the file is called.
export const STYLES = {
  bold: { name: 'گیشه‌ای', word: 'blockbuster', about: 'رنگ سایتت کل پرده رو می‌گیره. کات‌های تند، کلمه‌های درشت.', bpm: 120, music: 'funk' },
  calm: { name: 'آروم', word: 'quiet', about: 'خلوت، با پیانو. دوربین هم عجله‌ای نداره.', bpm: 96, music: 'piano', off: ['montage', 'words', 'scroll', 'phone', 'details', 'code'], on: ['statement'] },
  comic: { name: 'کمیک', word: 'comic', about: 'خط دور کلمه‌ها، خال‌های چاپی و سایه‌های تیز.', bpm: 120, music: 'brass' },
  night: { name: 'نیمه‌شب', word: 'midnight', about: 'صحنه تاریکه و نور کم‌کم روی سایتت می‌افته.', bpm: 108, music: 'jazz', off: ['words'] },
};
export const STYLE_KEYS = Object.keys(STYLES);

// Hand a film to another director. Words, colours and anything the person switched by hand stay as they are.
export function restyle(film, key, { music } = {}) {
  const s = STYLES[key] || STYLES.bold; film.style = STYLES[key] ? key : 'bold'; film.bpm = s.bpm; film.music = music || s.music;
  const feats = film.scenes.filter((x) => x.type === 'feature').length;
  for (const x of film.scenes) { x.base ??= x.on; if (x.touched) continue; x.on = s.on?.includes(x.type) ? true : s.off?.includes(x.type) ? (x.type === 'phone' || x.type === 'details') && feats < 2 && x.base : x.base; }
  return film;
}
