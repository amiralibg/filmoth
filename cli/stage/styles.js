// Four directors. Same site, same words, a different film.
export const STYLES = {
  bold: { name: 'Blockbuster', about: 'Your colour floods the screen. Fast cuts, big words.', bpm: 120, music: (dark) => (dark ? 'night' : 'day') },
  calm: { name: 'Quiet', about: 'Your page, plenty of space, a slow camera and a piano.', bpm: 96, music: () => 'soft', off: ['montage', 'words', 'scroll', 'phone', 'details', 'code'], on: ['statement'] },
  comic: { name: 'Comic', about: 'Outlined words, dots and hard shadows. Everything pops.', bpm: 120, music: () => 'toy' },
  night: { name: 'Midnight', about: 'A dark stage. The lights come up on your site.', bpm: 108, music: () => 'night', off: ['words'] },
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
