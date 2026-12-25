export interface Film { id: string; name: string; host: string; shape: 'wide' | 'tall' | 'square'; style: string; seconds: number; accent: string; on: string }
import data from './films.json';
export const films = data as Film[];
export const src = (f: Film) => `/films/${f.id}.mp4`;
export const poster = (f: Film) => `/films/${f.id}.webp`;
