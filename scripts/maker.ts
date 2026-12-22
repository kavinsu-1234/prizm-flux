/**
 * Makes puzzles that have exactly one answer.
 *
 * 1. Shine some lamps on an empty mat and drop pieces into the light at random. That is the answer.
 * 2. Hang lanterns where the light ends up.
 * 3. Look for any other answer. Block it with a wall, a sleeping calf, a leaf or some tissue.
 *    Repeat until the only answer left is ours.
 */
import { isLamp, isLantern, KINDS, kindOf, open, SHAPES, step, trace } from '../src/game/optics.ts';
import type { Board, Kind } from '../src/game/optics.ts';
import { solve } from './solver.ts';

export type Recipe = {
  n: number;
  lamps: number[][]; // each lamp picks one of these colours
  pieces: Partial<Record<Kind, number>>;
  lanterns: number;
  tissue?: number;
  leaves?: number;
  calves?: number;
  pots?: boolean;
  walls: number; // at most
  star?: number; // the first lantern has to be this colour
};

export type Rnd = (below: number) => number;
/** mulberry32 */
export function random(seed: number): Rnd {
  return (below) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * below);
  };
}
const pick = <T>(list: T[], rnd: Rnd) => list[rnd(list.length)];
const bits = (m: number) => (m & 1) + ((m >> 1) & 1) + (m >> 2);
const strip = (b: Board) => b.map((c) => (kindOf(c) ? '.' : c));
/** Pinwheels may slide along their beam without changing the answer. */
const answerOf = (b: Board) => b.join('').replaceAll('*', '.');
const count = (b: Board, set: string) => b.filter((c) => set.includes(c)).length;

/** The rays entering each cell, as [direction, colour]. */
function rays(b: Board) {
  const n = Math.sqrt(b.length);
  const into: [number, number][][] = b.map(() => []);
  for (const [k, hop] of trace(b).hops) if (!hop.half) into[step(k >> 2, k & 3, n)].push([k & 3, hop.mask]);
  return into;
}

function build(r: Recipe, rnd: Rnd): Board | null {
  const { n } = r;
  const b: Board = Array(n * n).fill('.');
  const runway = (i: number, d: number, want: number) => {
    for (; want; want--) if ((i = step(i, d, n)) < 0 || b[i] !== '.') return false;
    return true;
  };

  for (const colours of r.lamps) {
    let tries = 0;
    for (; tries < 40; tries++) {
      const i = rnd(n * n);
      const d = rnd(4);
      if (b[i] !== '.' || !runway(i, d, 3)) continue;
      b[i] = pick(colours, rnd) + '^>v<'[d];
      break;
    }
    if (tries === 40) return null;
  }

  const todo: string[] = KINDS.flatMap((k) => Array(r.pieces[k] ?? 0).fill(k));
  todo.push(...Array(r.tissue ?? 0).fill('tissue'), ...(r.pots ? ['pots'] : []));
  let into = rays(b);
  let lit: number[] = [];
  for (let tries = 0, fresh = true; todo.length; tries++) {
    if (tries > 200) return null;
    if (fresh) {
      into = rays(b);
      lit = b.flatMap((c, i) => (c === '.' && into[i].length ? [i] : []));
      fresh = false;
    }
    if (!lit.length) return null;
    const what = pick(todo, rnd);
    const i = pick(lit, rnd);
    const [d, mask] = pick(into[i], rnd);
    // give the light room before and after each bend, so the puzzle breathes
    if (!runway(i, (d + 2) % 4, 1) && rnd(3)) continue;
    if (what === 'mirror' || what === 'glass') {
      const shape = pick(SHAPES[what], rnd);
      const turned = shape === '/' || shape === '%' ? d ^ 1 : 3 - d;
      if (!runway(i, turned, 2) || (what === 'glass' && !runway(i, d, 2))) continue;
      b[i] = shape;
    } else if (what === 'prism') {
      if (mask !== 7 || [0, 1, 3].some((t) => !runway(i, (d + t) % 4, 2))) continue;
      b[i] = 'A';
    } else if (what === 'pinwheel') {
      if (mask === 7 || !runway(i, d, 2)) continue;
      b[i] = '*';
    } else if (what === 'tissue') {
      const keep = [0, 1, 2].filter((x) => mask & (1 << x));
      if (keep.length < 2 || !runway(i, d, 2)) continue;
      b[i] = 'RGB'[pick(keep, rnd)];
    } else {
      const far = b.flatMap((c, j) => (c === '.' && j !== i && !into[j].length && runway(j, d, 2) ? [j] : []));
      if (!far.length) continue;
      b[i] = b[pick(far, rnd)] = 'o';
    }
    todo.splice(todo.indexOf(what), 1);
    fresh = true;
  }

  return b;
}

/** Hangs lanterns in the light without cutting any piece off from it. */
function hang(bare: Board, { lanterns, star }: Recipe, rnd: Rnd): Board | null {
  const b = [...bare];
  const works = b.flatMap((c, i) => (c !== '.' && !isLamp(c) ? [i] : []));
  for (let hung = 0, tries = 0; hung < lanterns; tries++) {
    if (tries > 30) return null;
    const { light } = trace(b);
    const into = rays(b);
    let spots = b.flatMap((c, i) => (c === '.' && light[i] ? [i] : []));
    // lanterns fed from two sides are the interesting ones
    const mixed = spots.filter((i) => into[i].length > 1 && bits(light[i]) > 1);
    if (star && !hung) spots = spots.filter((i) => light[i] === star);
    else if (mixed.length && rnd(4)) spots = mixed;
    if (!spots.length) return null;
    const i = pick(spots, rnd);
    b[i] = String(light[i]);
    const after = trace(b).light;
    if (works.every((w) => after[w])) hung++;
    else b[i] = '.';
  }
  return b;
}

/** The answer works, the start doesn't, no calf wakes early, and nothing on the mat is there for show. */
function sound(b: Board) {
  const start = trace(strip(b));
  if (!trace(b).solved || start.solved || start.awake.length) return false;
  return b.every((c, i) => !(kindOf(c) || 'RGBo'.includes(c)) || !trace(b.map((x, j) => (j === i ? '.' : x))).solved);
}

/**
 * Blocks every other answer, shortcuts first. Null if it can't be done within the recipe.
 * `answers` is 1 unless the last few rivals run along our own beams, where nothing can stand in their way.
 * `proven` is false when the board was too big to search every last corner.
 */
export function tighten(b: Board, r: Pick<Recipe, 'walls' | 'calves' | 'leaves' | 'tissue'>, rnd: Rnd, budget = 25000) {
  b = [...b];
  const { tray } = open(b.join(''));
  const pieces = KINDS.reduce((sum, k) => sum + tray[k], 0);
  let others: Board[] = [];
  for (let round = 0; round < 40; round++) {
    let nodes = 0;
    let all = true;
    for (let most = 1; !others.length; most++) {
      if (most > pieces) return { board: b, nodes, answers: 1, proven: all };
      const answer = answerOf(b);
      // walk in a few times, so the rivals we meet aren't all near-twins
      for (let walk = 0; walk < 4; walk++) {
        let found = 0;
        const s = solve(strip(b), tray, { most, budget, rnd }, (o) => {
          if (answerOf(o) === answer) return false;
          others.push(o);
          return ++found >= 4;
        });
        nodes = s.nodes;
        all = s.complete;
        if (s.complete || !found) break;
      }
      // Big boards can't be searched to the bottom. Vouch for those only once everything two pieces short is ruled out.
      if (!others.length && !all && most < pieces - 1) return null;
    }

    const mineInto = rays(b);
    const start = trace(strip(b)).light;
    const theirs = others.map((o) => ({ board: o, into: rays(o) }));
    let best = { i: -1, c: '', score: 0 };
    const offer = (i: number, c: string, kills: number, taste: number) => {
      const score = kills * taste * (1 + rnd(30) / 100);
      if (score > best.score) best = { i, c, score };
    };
    const room = r.walls - count(b, '#');
    const cots = (r.calves ?? 0) - count(b, 'z');
    const leaves = (r.leaves ?? 0) - count(b, 'nesw');
    const tissue = (r.tissue ?? 0) - count(b, 'RGB');
    b.forEach((c, i) => {
      if (c !== '.') return;
      if (!mineInto[i].length) {
        const kills = theirs.filter((o) => o.into[i].length || o.board[i] !== '.').length;
        if (room > 0) offer(i, '#', kills, 1);
        if (cots > 0 && !start[i]) offer(i, 'z', kills, 1.6);
      } else if (mineInto[i].length === 1) {
        const [d, m] = mineInto[i][0];
        if (leaves > 0) offer(i, 'nesw'[d], theirs.filter((o) => o.board[i] !== '.' || o.into[i].some(([x]) => x !== d)).length, 1.5);
        if (tissue > 0 && bits(m) === 1) {
          offer(i, 'RGB'[m >> 1], theirs.filter((o) => o.board[i] !== '.' || o.into[i].some(([, x]) => x !== m)).length, 1.4);
        }
      }
    });
    if (best.i < 0) {
      const fair = all && new Set(others.map(answerOf)).size <= 2 && others.every((o) => o.filter(kindOf).length === pieces);
      return fair ? { board: b, nodes: 1000, answers: 1 + new Set(others.map(answerOf)).size, proven: true } : null;
    }
    b[best.i] = best.c;
    const now = trace(strip(b));
    if (!trace(b).solved || now.solved || now.awake.length) return null;
    others = others.filter((o) => o[best.i] === '.' && ((o[best.i] = best.c), trace(o).solved));
  }
  return null;
}

/** How much there is to enjoy: colours that meet, beams that cross, a little hunting; not a mat full of bricks. */
function charm(b: Board, nodes: number) {
  const n = Math.sqrt(b.length);
  const into = rays(b);
  let score = Math.log2(nodes + 1);
  b.forEach((c, i) => {
    const ways = into[i].length;
    if (isLantern(c) && ways > 1) score += 2;
    if (c === '.' && ways > 1) score += 1;
    if ('/\\%&'.includes(c) && ways > 1) score += 2;
    if (c === '#') score -= 0.8;
    if (isLantern(c) && [0, 1, 2, 3].some((d) => step(i, d, n) >= 0 && isLamp(b[step(i, d, n)]))) score -= 2;
  });
  // use the whole mat
  const used = b.flatMap((c, i) => (c === '.' ? [] : [i]));
  const span = (f: (i: number) => number) => Math.max(...used.map(f)) - Math.min(...used.map(f)) + 1;
  score -= 1.5 * (2 * n - span((i) => i % n) - span((i) => Math.floor(i / n)));
  return score;
}

/** Tries for `ms` milliseconds and returns the most charming puzzle it found. */
export function make(r: Recipe, seed: number, ms: number) {
  const rnd = random(seed);
  const until = performance.now() + ms;
  let best: { map: string; nodes: number; answers: number; proven: boolean; score: number } | null = null;
  let tried = 0;
  while (performance.now() < until) {
    const laid = build(r, rnd);
    let b: Board | null = null;
    for (let k = 0; laid && k < 8 && !(b && sound(b)); k++) b = hang(laid, r, rnd);
    if (!b || !sound(b)) continue;
    tried++;
    const t = tighten(b, r, rnd);
    if (!t || !sound(t.board)) continue;
    if (count(t.board, 'nesw') < Math.min(1, r.leaves ?? 0) || count(t.board, 'z') < Math.min(1, r.calves ?? 0)) continue;
    if (count(t.board, 'RGB') < (r.tissue ?? 0)) continue;
    const score = charm(t.board, t.nodes) - 2 * (t.answers - 1);
    if (!best || score > best.score) best = { ...t, map: t.board.join(''), score };
  }
  return best && { ...best, tried };
}

export const show = (map: string) => {
  const { solution, n } = open(map);
  return Array.from({ length: n }, (_, r) => '  ' + solution.slice(r * n, r * n + n).map((c) => c.padEnd(2)).join(' ')).join('\n');
};
