/**
 * Finds every way to solve a board with the pieces in the tray.
 *
 * It follows the light outwards from the lamps and decides one lit cell at a time: leave it bare,
 * or put a piece on it. A piece in the dark does nothing, so this reaches every solution once.
 * (Except: a pinwheel works the same anywhere along a straight beam, so only the first spot is tried.)
 *
 * Rays are packed as cell << 5 | direction << 3 | colour. Cells are small codes: a lantern is its colour (1-7).
 */
import { colourOf, isLamp, KINDS, lampDir, pass, SHAPES, step } from '../src/game/optics.ts';
import type { Board, Kind } from '../src/game/optics.ts';

const CODES = [' ', ...'1234567', '.', '#', ...'zRGBneswo/\\%&A*'];
const codeOf = (c: string) => CODES.indexOf(isLamp(c) ? '#' : c);
const BARE = codeOf('.');
const CALF = codeOf('z');
/** For each cell code and incoming direction + colour, the outgoing directions + colours. */
const OUT = CODES.flatMap((c) => Array.from({ length: 32 }, (_, k) => pass(c, k >> 3, k & 7).map(([d, m]) => (d << 3) | m)));
const SHAPE_CODES = KINDS.map((k) => SHAPES[k].map(codeOf));
const PRISM = OUT.slice(codeOf('A') << 5);
const PINWHEEL = OUT.slice(codeOf('*') << 5);

type Limits = {
  /** Use at most this many pieces. */
  most: number;
  /** Give up after this many positions. */
  budget: number;
  /** Wander: the same solutions, met in a random order. */
  rnd?: (below: number) => number;
};

/** Calls `onSolution` for each one found; return true from it to stop. `complete` is false if stopped or out of budget. */
export function solve(start: Board, trayIn: Record<Kind, number>, { most, budget, rnd = () => 0 }: Limits, onSolution: (b: Board) => boolean | void) {
  const size = start.length;
  const n = Math.sqrt(size);
  const board = Uint8Array.from(start, codeOf);
  const tray = KINDS.map((k) => trayIn[k]);
  const settled = new Uint8Array(size); // bare cells we have decided to leave bare
  const next = Int16Array.from({ length: size * 4 }, (_, k) => step(k >> 2, k & 3, n));
  const exit = Uint8Array.from(board, (_, i) => i);
  const pots = start.flatMap((c, i) => (c === 'o' ? [i] : []));
  if (pots.length === 2) [exit[pots[0]], exit[pots[1]]] = [pots[1], pots[0]];
  const lanterns = start.flatMap((_, i) => (board[i] <= 7 ? [i] : []));
  const lamps = start.flatMap((c, i) => (isLamp(c) ? [(i << 5) | (lampDir(c) << 3) | colourOf(c)] : []));

  const seen = new Uint32Array(size * 32);
  const cost = new Uint8Array(size * 32);
  const best = new Uint8Array(size * 3);
  const light = new Uint8Array(size);
  const queue = new Int32Array(size * 256);
  const bufA = new Int32Array(size * 128);
  const bufB = new Int32Array(size * 128);
  let edge: number[] = [];
  let stamp = 0;
  let nodes = 0;
  let left = Math.min(most, tray.reduce((a, b) => a + b, 0));
  let stopped = false;

  /**
   * Shines the lamps. With `certain`, light waits in `edge` at the first undecided cell; otherwise it carries on.
   * False if a calf wakes or a lantern gets a colour it can't take: light only adds up, so neither can be undone.
   */
  function shine(certain: boolean) {
    stamp++;
    light.fill(0);
    let tail = 0;
    if (certain) edge = [];
    for (const l of lamps) queue[tail++] = l;
    for (let q = 0; q < tail; q++) {
      const ray = queue[q];
      if (seen[ray] === stamp) continue;
      seen[ray] = stamp;
      const j = next[ray >> 3];
      if (j < 0) continue;
      const code = board[j];
      if (certain && code === BARE && !settled[j]) {
        edge.push((j << 5) | (ray & 31));
        continue;
      }
      if (code === CALF) return false;
      light[j] |= ray & 7;
      if (code <= 7 && ray & 7 & ~code) return false;
      for (const o of OUT[(code << 5) | (ray & 31)]) queue[tail++] = (exit[j] << 5) | o;
    }
    return true;
  }

  /** Could the pieces left finish the job? Judges each lantern and colour on its own, so it is never wrongly gloomy. */
  function hopeful() {
    cost.fill(99);
    best.fill(99);
    const turn = tray[0] + tray[1] > 0;
    let now = bufA;
    let later = bufB;
    let count = 0;
    let more = 0;
    const go = (from: number, o: number, c: number, extra: number) => {
      const j = next[(from << 2) | (o >> 3)];
      if (j < 0) return;
      const t = (j << 5) | o;
      if (cost[t] <= c + extra) return;
      cost[t] = c + extra;
      if (extra) later[more++] = t;
      else now[count++] = t;
    };
    for (const s of edge) {
      cost[s] = 0;
      now[count++] = s;
    }
    for (let c = 0; count && c <= left; c++) {
      more = 0;
      for (let q = 0; q < count; q++) {
        const s = now[q]; // a ray entering cell s >> 5
        if (cost[s] < c) continue;
        const i = s >> 5;
        const k = s & 31;
        const code = board[i];
        if (code <= 7) {
          if (!(k & 7 & ~code)) for (let b = 0; b < 3; b++) if (k & (1 << b) && best[i * 3 + b] > c) best[i * 3 + b] = c;
          continue;
        }
        const out = OUT[(code << 5) | k];
        for (let x = 0; x < out.length; x++) go(exit[i], out[x], c, 0);
        if (code !== BARE || settled[i]) continue;
        if (turn) {
          go(i, (k + 8) & 31, c, 1);
          go(i, (k + 24) & 31, c, 1);
        }
        if (tray[2] && (k & 7) === 7) for (const o of PRISM[k]) go(i, o, c, 1);
        if (tray[3]) go(i, PINWHEEL[k][0], c, 1);
      }
      [now, later] = [later, now];
      count = more;
    }
    return lanterns.every((l) => [0, 1, 2].every((b) => !(board[l] & ~light[l] & (1 << b)) || best[l * 3 + b] <= left));
  }

  function search() {
    if (stopped) return;
    if (++nodes > budget) {
      stopped = true;
      return;
    }
    if (shine(false) && lanterns.every((l) => light[l] === board[l])) {
      if (onSolution(start.map((c, i) => (c === '.' ? CODES[board[i]] : c)))) stopped = true;
      return;
    }
    if (!left || !shine(true) || !edge.length || !hopeful()) return;

    const i = edge[rnd(edge.length)] >> 5;
    const here = edge.filter((s) => s >> 5 === i);
    const leaveBare = () => {
      settled[i] = 1;
      search();
      settled[i] = 0;
    };
    const bareFirst = rnd(2) === 1;
    if (bareFirst) leaveBare();
    left--;
    for (let x = 0, first = rnd(4); x < 4; x++) {
      const k = (first + x) % 4;
      if (!tray[k]) continue;
      if (k === 2 && !here.some((s) => (s & 7) === 7)) continue; // a prism does nothing to coloured light
      if (k === 3 && here.every((s) => (s & 7) === 7)) continue; // nor a pinwheel to white
      if (k === 3 && here.every((s) => settled[next[(i << 2) | (((s >> 3) + 2) & 3)]])) continue; // could have gone one cell back
      tray[k]--;
      for (const code of SHAPE_CODES[k]) {
        board[i] = code;
        search();
      }
      tray[k]++;
    }
    left++;
    board[i] = BARE;
    if (!bareFirst) leaveBare();
  }

  search();
  return { nodes, complete: !stopped };
}
