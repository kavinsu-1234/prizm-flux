import { useSave } from './store';

/** Light seen through tissue paper. The index is the colour's bitmask: red 1, green 2, blue 4. */
export const LIGHT = ['#000000', '#FF5A47', '#4FD06C', '#FFCF45', '#4C8BFF', '#FF6FC2', '#4BDDDC', '#FFF3D6'];

/** Blends two #rrggbb colours; t = 0 is all `a`, t = 1 is all `b`. */
export function mix(a: string, b: string, t: number) {
  const part = (i: number) => {
    const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
    return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  };
  return '#' + part(1) + part(3) + part(5);
}

export const FONT = {
  sign: 'StickNoBills_700Bold', // cut-paper stencil letters, for headings
  text: 'Yaldevi_500Medium',
  strong: 'Yaldevi_700Bold',
};

const night = {
  sky: '#10272A',
  sky2: '#1C4244',
  glow: '#E88A3C',
  card: '#1A3739',
  edge: '#2C5153',
  ink: '#F6EAD2',
  soft: '#A3BDB5',
  lamp: '#F5B73E', // the one warm accent: anything you can light
  onLamp: '#2A1A08',
  warn: '#FF8A73',
};
const day: typeof night = {
  sky: '#C9E2DA',
  sky2: '#E6F0E2',
  glow: '#F7C98B',
  card: '#F7F8EE',
  edge: '#A9C9BF',
  ink: '#16302F',
  soft: '#48686A',
  lamp: '#F0A62B',
  onLamp: '#2A1A08',
  warn: '#B3331C',
};
export type Theme = typeof night;
export const useTheme = () => (useSave().night ? night : day);

/** Woven mats to play on. The first is free; the rest are in the shop. */
export type Mat = { id: string; price: number; ground: string; weave: string; border: string; thread: string; stone: string };
export const MATS: Mat[] = [
  { id: 'paddy', price: 0, ground: '#17363A', weave: '#24504F', border: '#B8432F', thread: '#F0C15A', stone: '#5E7C7B' },
  { id: 'cinnamon', price: 250, ground: '#33201A', weave: '#4E3226', border: '#D98B2B', thread: '#FBE3B0', stone: '#8A6A58' },
  { id: 'tea', price: 500, ground: '#16331F', weave: '#26502F', border: '#1D6B45', thread: '#D8E58A', stone: '#62805F' },
  { id: 'manel', price: 500, ground: '#26204A', weave: '#3B3269', border: '#7A4FBF', thread: '#F3C6EC', stone: '#756E9C' },
  { id: 'moonstone', price: 750, ground: '#253644', weave: '#3A5163', border: '#8FB7CC', thread: '#F4F8F6', stone: '#7C93A3' },
];
export const matById = (id: string) => MATS.find((m) => m.id === id) ?? MATS[0];
