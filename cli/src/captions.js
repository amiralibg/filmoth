// What Otto is doing, the way a subtitle writer would put it.
export const caption = (k, v = '') => ({
  open: '[projector warms up]', read: '[moth reads your headline, twice]', hero: '[moth films the front page]', walk: '[moth walks the whole page, turning on the lights]',
  section: `[moth inspects section ${v.replace('/', ' of ')}]`, live: '[something moved. moth is delighted]', scroll: '[moth scrolls, holding the camera very still]',
  phone: '[moth looks at the phone version from up close]', fonts: '[moth packs your fonts]', render: `[film rolls ${v}]`,
}[k] || `[${k}]`);
export const MOTH = ['  \\\\   //  ', ' __\\\\_//__ ', '/ o (oo) o\\', '\\__/|><|\\_/', '  \\_|__|_/ '];
