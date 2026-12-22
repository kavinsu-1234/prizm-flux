/// <reference types="node" />
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const disk = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => disk.set(k, v) } });
const { change, dailyDone, finishDaily, finishLevel, getSave, giftReady, spend, startOver, streakNow, takeGift, today, use } = await import('./store.ts');

const on = (date: string) => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['Date'], now: new Date(`${date}T21:00:00`) });
};
beforeEach(() => {
  startOver();
  on('2027-01-10');
});

test('a level pays for each star once', () => {
  assert.equal(finishLevel(1, 1, 80), 3);
  assert.equal(finishLevel(1, 3, 80), 7);
  assert.equal(finishLevel(1, 2, 80), 0, 'a worse go neither pays nor loses stars');
  assert.equal(getSave().stars[1], 3);
  assert.equal(getSave().gems, 10);
  assert.equal(getSave().unlocked, 2);
  finishLevel(80, 3, 80);
  assert.equal(getSave().unlocked, 80, 'there is no level 81');
});

test('gems never go below zero, and nothing is paid for twice', () => {
  change({ gems: 200 });
  assert.equal(spend(201), false);
  assert.equal(getSave().gems, 200);
  assert(use('lantern', 'star', 200));
  assert.deepEqual([getSave().gems, getSave().lantern], [0, 'star']);
  assert(use('lantern', 'eight', 0) && use('lantern', 'star', 200), 'switching back is free');
  assert.equal(use('mat', 'tea', 500), false);
  assert.equal(getSave().mat, 'paddy');
});

test('streaks count nights in a row, and a week pays a bonus', () => {
  const paid = ['11', '12', '13', '14', '15', '16', '17'].map((d) => (on(`2027-01-${d}`), finishDaily()));
  assert.deepEqual(paid, [5, 5, 5, 5, 5, 5, 20]);
  assert.equal(finishDaily(), 0, 'once a night');
  assert(dailyDone(getSave()));
  on('2027-01-18');
  assert.equal(streakNow(getSave()), 7, 'still alive the day after');
  on('2027-01-19');
  assert.equal(streakNow(getSave()), 0, 'gone after a missed night');
  finishDaily();
  assert.equal(getSave().streak, 1);
});

test('a puzzle solved after midnight counts for the night it began', () => {
  finishDaily();
  const night = today() + 1;
  on('2027-01-12'); // begun on the 11th, solved in the small hours of the 12th
  assert.equal(finishDaily(night), 5);
  assert.equal(getSave().streak, 2);
  assert(!dailyDone(getSave()), 'and the new night is still there to play');
});

test('the calf brings one gift a day, whatever the clock says', () => {
  takeGift();
  takeGift();
  assert.equal(getSave().gems, 25);
  on('2027-01-09');
  assert(!giftReady(getSave()) && finishDaily() === 5, 'winding back earns no second gift');
  on('2027-01-11');
  assert(giftReady(getSave()));
});

test('days follow the calendar on the wall', () => {
  assert.equal(today(new Date(2027, 0, 11, 0, 1)) - today(new Date(2027, 0, 10, 23, 59)), 1);
  assert.equal(today(new Date(2027, 2, 29)) - today(new Date(2027, 2, 27)), 2, 'even when the clocks change');
});

test('progress survives a restart', () => {
  finishLevel(1, 2, 80);
  assert.equal(JSON.parse(disk.get('prism-flux')!).stars[1], 2);
});
