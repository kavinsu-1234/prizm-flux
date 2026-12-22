/**
 * How light moves across the mat.
 *
 * Colours add up like real light: red 1, green 2, blue 4 (so yellow 3, magenta 5, cyan 6, white 7).
 * Directions: 0 up, 1 right, 2 down, 3 left.
 *
 * A board is a flat list of cells, row by row. Each cell is written the way the level maps write it:
 *
 *   .  bare mat            1-7      lantern waiting for that colour
 *   #  wall                1^ 7> …  lamp shining that colour that way
 *   z  sleeping calf       R G B    tissue paper, lets only its own colour through
 *   o  twin pot            n e s w  leaf, lets light through only the way it points
 *
 *   /  \  mirror     %  &  glass (same two angles)     A  prism     *  pinwheel
 */
export type Cell = string;
export type Board = Cell[];

type Hop = { mask: number; dist: number; half: boolean };
export type Trace = {
  /** Colours reaching each cell. */
  light: Uint8Array;
  /** Light leaving a cell, keyed by cell * 4 + direction. `half` hops stop at the cell's edge. */
  hops: Map<number, Hop>;
  lit: number;
  lanterns: number;
  awake: number[];
  solved: boolean;
};

export const isLamp = (c: Cell) => c.length === 2;
export const isLantern = (c: Cell) => c.length === 1 && c >= '1' && c <= '7';
export const lampDir = (c: Cell) => '^>v<'.indexOf(c[1]);
export const colourOf = (c: Cell) => Number(c[0]);

export type Kind = 'mirror' | 'glass' | 'prism' | 'pinwheel';
export const KINDS: Kind[] = ['mirror', 'glass', 'prism', 'pinwheel'];
/** The two ways each piece can sit; prisms and pinwheels only have one. */
export const SHAPES: Record<Kind, Cell[]> = { mirror: ['/', '\\'], glass: ['%', '&'], prism: ['A'], pinwheel: ['*'] };
export const kindOf = (c: Cell): Kind | undefined => KINDS.find((k) => SHAPES[k].includes(c));

const FIXED: Record<Cell, string> = { R: 'tissue', G: 'tissue', B: 'tissue', n: 'leaf', e: 'leaf', s: 'leaf', w: 'leaf', o: 'pot', z: 'calf', '#': 'stone' };
/** What stands on a cell, in words.ts terms. */
export const thingOf = (c: Cell) => kindOf(c) ?? (isLamp(c) ? 'lamp' : isLantern(c) ? 'lantern' : FIXED[c]);

/** The neighbour of cell `i` in direction `d`, or -1 off the edge of an n-wide board. */
export function step(i: number, d: number, n: number) {
  if (d === 0) return i >= n ? i - n : -1;
  if (d === 2) return i < n * (n - 1) ? i + n : -1;
  if (d === 1) return i % n < n - 1 ? i + 1 : -1;
  return i % n > 0 ? i - 1 : -1;
}

/** What a cell does with light heading `d`: every ray that leaves it, as [direction, colour]. */
export function pass(cell: Cell, d: number, mask: number): [number, number][] {
  switch (cell) {
    case '.':
    case 'o':
      return [[d, mask]];
    case '/':
      return [[d ^ 1, mask]];
    case '\\':
      return [[3 - d, mask]];
    case '%':
      return [[d, mask], [d ^ 1, mask]];
    case '&':
      return [[d, mask], [3 - d, mask]];
    case 'A': // white fans out: red to the left, green ahead, blue to the right
      return mask === 7 ? [[(d + 3) % 4, 1], [d, 2], [(d + 1) % 4, 4]] : [[d, mask]];
    case '*': // red -> green -> blue -> red
      return [[d, ((mask << 1) | (mask >> 2)) & 7]];
    case 'R':
      return mask & 1 ? [[d, 1]] : [];
    case 'G':
      return mask & 2 ? [[d, 2]] : [];
    case 'B':
      return mask & 4 ? [[d, 4]] : [];
    case 'n':
    case 'e':
    case 's':
    case 'w':
      return 'nesw'[d] === cell ? [[d, mask]] : [];
    default: // walls, lamps, lanterns and calves stop light
      return [];
  }
}

export function trace(board: Board): Trace {
  const n = Math.sqrt(board.length);
  const light = new Uint8Array(board.length);
  const hops = new Map<number, Hop>();
  const pots = board.flatMap((c, i) => (c === 'o' ? [i] : []));
  const seen = new Uint8Array(board.length * 32); // each ray only needs following once
  // Rays leaving the centre of a cell: [cell, direction, colour, hops travelled]
  const queue: [number, number, number, number][] = [];

  board.forEach((c, i) => {
    if (isLamp(c)) queue.push([i, lampDir(c), colourOf(c), 0]);
  });

  for (let q = 0; q < queue.length; q++) {
    const [i, d, mask, dist] = queue[q];
    const state = (i * 4 + d) * 8 + mask;
    if (seen[state]) continue;
    seen[state] = 1;

    const next = step(i, d, n);
    const blocked = next < 0 || board[next] === '#' || isLamp(board[next]);
    const hop = hops.get(i * 4 + d);
    if (hop) hop.mask |= mask;
    else hops.set(i * 4 + d, { mask, dist, half: blocked });
    if (blocked) continue;

    light[next] |= mask;
    const exit = board[next] === 'o' && pots.length === 2 ? pots[next === pots[0] ? 1 : 0] : next;
    light[exit] |= mask;
    for (const [d2, m2] of pass(board[next], d, mask)) queue.push([exit, d2, m2, dist + 1]);
  }

  const lanterns = board.flatMap((c, i) => (isLantern(c) ? [i] : []));
  const lit = lanterns.filter((i) => light[i] === colourOf(board[i])).length;
  const awake = board.flatMap((c, i) => (c === 'z' && light[i] ? [i] : []));
  return {
    light,
    hops,
    lit,
    lanterns: lanterns.length,
    awake,
    solved: lanterns.length > 0 && lit === lanterns.length && awake.length === 0,
  };
}

/** Splits a level map into cells. A lamp takes two characters; everything else takes one. */
export const parse = (map: string): Board => map.match(/[1-7][\^>v<]|\S/g) ?? [];

/** The board as the player first sees it, with the solution pieces lifted off into the tray. */
export function open(map: string) {
  const solution = parse(map);
  const board = solution.map((c) => (kindOf(c) ? '.' : c));
  const tray = Object.fromEntries(
    KINDS.map((k) => [k, solution.filter((c) => kindOf(c) === k).length]),
  ) as Record<Kind, number>;
  return { n: Math.sqrt(board.length), board, solution, tray };
}

/** A straight stretch of light, in cells: starts at a cell's centre, `length` long, `dist` cells from its lamp. */
export type Beam = { key: string; x: number; y: number; d: number; length: number; mask: number; dist: number };

export function beams({ hops }: Trace, n: number): Beam[] {
  // light can travel both ways along the same line; what you see there is both together
  const seen = (i: number, d: number) => {
    const j = step(i, d, n);
    const back = j < 0 ? undefined : hops.get(j * 4 + ((d + 2) % 4));
    return (hops.get(i * 4 + d)?.mask ?? 0) | (back && !back.half ? back.mask : 0);
  };
  const out: Beam[] = [];
  for (const [key, first] of hops) {
    const start = key >> 2;
    const d = key & 3;
    const mask = seen(start, d);
    const before = step(start, (d + 2) % 4, n);
    if (before >= 0 && hops.has(before * 4 + d) && seen(before, d) === mask) continue; // part of a longer beam
    let length = 0;
    for (let i = start, hop: Hop | undefined = first; hop && seen(i, d) === mask; hop = hops.get(i * 4 + d)) {
      length += hop.half ? 0.5 : 1;
      if (hop.half) break;
      i = step(i, d, n);
    }
    out.push({ key: `${key}:${mask}`, x: (start % n) + 0.5, y: Math.floor(start / n) + 0.5, d, length, mask, dist: first.dist });
  }
  return out;
}
