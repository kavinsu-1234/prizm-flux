/** Everything the game remembers, kept on the device. (index.ts gives phones their localStorage.) */
import { useSyncExternalStore } from 'react';

export const PRICE = { hint: 15, place: 30, skip: 50 };
export const GIFT = 25;
const DAILY = 5;
const WEEK_BONUS = 15;
const GEMS_FOR_STARS = [0, 3, 6, 10];

const fresh = {
  stars: {} as Record<number, number>,
  unlocked: 1,
  gems: 0,
  owned: ['paddy', 'eight'],
  mat: 'paddy',
  lantern: 'eight',
  giftDay: 0,
  dailyDay: 0,
  streak: 0,
  night: true,
  sound: true,
  music: true,
  haptics: true,
  letters: false,
  sinhala: false,
};
type Save = typeof fresh;

const KEY = 'prism-flux';
const listeners = new Set<() => void>();

function load(): Save {
  try {
    return { ...fresh, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return fresh; // unreadable save: start over rather than refuse to open
  }
}
let save = load();

export const getSave = () => save;
export const useSave = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSave,
    getSave,
  );

export function change(patch: Partial<Save>) {
  save = { ...save, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // storage full or blocked: keep playing, just don't remember
  }
  listeners.forEach((l) => l());
}

/** Whole days since 1970 on the player's own calendar. */
export function today(now = new Date()) {
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5;
}

/** Days only count forwards, so winding the clock back earns nothing. */
export const giftReady = (s: Save) => today() > s.giftDay;
export const dailyDone = (s: Save) => today() <= s.dailyDay;
export const streakNow = (s: Save) => (s.dailyDay >= today() - 1 ? s.streak : 0);

export function takeGift() {
  if (giftReady(save)) change({ giftDay: today(), gems: save.gems + GIFT });
}

export function spend(gems: number) {
  if (save.gems < gems) return false;
  change({ gems: save.gems - gems });
  return true;
}

/** Buys it if needed, then puts it to use. False if there aren't enough gems. */
export function use(slot: 'mat' | 'lantern', id: string, price: number) {
  if (!save.owned.includes(id)) {
    if (!spend(price)) return false;
    change({ owned: [...save.owned, id] });
  }
  change({ [slot]: id });
  return true;
}

/** Remembers a finished level. Pays only for stars you didn't have before. */
export function finishLevel(id: number, stars: number, last: number) {
  const before = save.stars[id] ?? 0;
  const best = Math.max(before, stars);
  const earned = GEMS_FOR_STARS[best] - GEMS_FOR_STARS[before];
  change({
    stars: { ...save.stars, [id]: best },
    gems: save.gems + earned,
    unlocked: Math.max(save.unlocked, Math.min(id + 1, last)),
  });
  return earned;
}

/** Opens a level without lighting the one before it. */
export const unlock = (id: number) => change({ unlocked: Math.max(save.unlocked, id) });

/** `day` is the night the puzzle belongs to, which may be yesterday by the time it's solved. */
export function finishDaily(day = today()) {
  if (day <= save.dailyDay) return 0;
  const streak = save.dailyDay === day - 1 ? save.streak + 1 : 1;
  const earned = DAILY + (streak % 7 === 0 ? WEEK_BONUS : 0);
  change({ dailyDay: day, streak, gems: save.gems + earned });
  return earned;
}

export function startOver() {
  const { night, sound, music, haptics, letters, sinhala } = save;
  change({ ...fresh, night, sound, music, haptics, letters, sinhala });
}
