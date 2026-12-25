export interface Film { id: string; name: string; host: string; style: string; seconds: number; accent: string; on: string }
import data from './films.json';
export const films = data as Film[];
/** Raise this when the films change. Cloudflare and browsers keep the old file for a day under the same address. */
export const CUT = '?v=2';
export const src = (f: Film) => `/films/${f.id}.mp4${CUT}`;
export const poster = (f: Film) => `/films/${f.id}.webp${CUT}`;
