/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS } from './levels.ts';
import { NIGHTS } from './nights.ts';
import { beams, kindOf, open, parse, trace } from './optics.ts';

const lit = (map: string) => trace(parse(map)).solved;

test('each thing does what the guide says', () => {
  assert(lit(String.raw`1>.\ ... ..1`), 'mirror turns light');
  assert(lit(String.raw`..1 ... 1>./`), 'and the other way');
  assert(lit(String.raw`2>&2 ... .2.`), 'glass sends half on and half round');
  assert(lit(String.raw`.1. 7>A2 .4.`), 'prism opens white light: red left, green ahead, blue right');
  assert(lit(String.raw`... 3>A3 ...`), 'prism lets colours by');
  for (const [from, to] of ['12', '24', '41', '36', '65', '53', '77']) assert(lit(`${from}>*${to} ... ...`), `pinwheel ${from} to ${to}`);
  assert(lit(String.raw`7>R1 ... ...`) && !lit(String.raw`2>R1 ... ...`), 'tissue passes only its own colour');
  assert(lit(String.raw`2>e2 ... ...`) && !lit(String.raw`2>w2 ... ...`) && !lit(String.raw`2>n2 ... ...`), 'leaf is one-way');
  assert(lit(String.raw`1>o. ... .o1`), 'pots are joined');
  assert(lit(String.raw`..2v ... 1>.3`), 'colours add up');
  assert(!lit(String.raw`1>.3 ... ...`) && !lit(String.raw`3>.1 ... ...`), 'too little or too much is not enough');
  assert(!lit(String.raw`1>.1 ... 2>.z`), 'a woken calf spoils it');
  assert(!lit(String.raw`1>#1 ... ...`), 'stone stops light');
});

test('light that goes round in circles still ends', () => {
  const t = trace(parse(String.raw`/.\. .... %../ 1^...`));
  assert(t.hops.size > 8);
});

test('beams cover every hop exactly once', () => {
  for (const [, map] of LEVELS) {
    const b = parse(map);
    const t = trace(b);
    const hops = [...t.hops.values()].reduce((sum, h) => sum + (h.half ? 0.5 : 1), 0);
    assert.equal(beams(t, Math.sqrt(b.length)).reduce((sum, x) => sum + x.length, 0), hops);
  }
});

/** Can be solved, isn't already, and has no piece to spare. */
function fair(name: string, map: string, calfMayStartAwake = false) {
  const { n, board, solution } = open(map);
  const start = trace(board);
  assert.equal(n % 1, 0, `${name} is square`);
  assert(solution.some(kindOf), `${name} has something to place`);
  assert(solution.filter((c) => c === 'o').length % 2 === 0, `${name} has its pots in a pair`);
  assert(trace(solution).solved, `${name} can be solved`);
  assert(!start.solved, `${name} isn't solved already`);
  assert(calfMayStartAwake || !start.awake.length, `${name} starts with the calves asleep`);
  solution.forEach((c, i) => {
    if (kindOf(c)) assert(!trace(solution.map((x, j) => (j === i ? '.' : x))).solved, `${name} needs its ${kindOf(c)} at ${i}`);
  });
}

test('all 80 levels are fair', () => {
  assert.equal(LEVELS.length, 80);
  LEVELS.forEach(([name, map], i) => fair(`${i + 1}. ${name}`, map, i + 1 === 31));
  assert.equal(new Set(LEVELS.map(([name]) => name)).size, 80, 'no two share a name');
  assert.equal(new Set(LEVELS.map(([, map]) => map)).size, 80, 'or a map');
});

test('every night of the year is fair', () => {
  assert.equal(NIGHTS.length, 364);
  NIGHTS.forEach((map, i) => fair(`night ${i}`, map));
  assert.equal(new Set(NIGHTS).size, 364);
});
