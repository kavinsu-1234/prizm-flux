/// <reference types="node" />
/**
 * Makes a year of nightly puzzles: 52 weeks, gentle on Mondays and hard on Sundays.
 *
 *   npm run nights          rewrites src/game/nights.ts (about half an hour on eight cores)
 */
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { make } from './maker.ts';
import type { Recipe } from './maker.ts';

const NIGHTS = 364;
const ONE = [1, 2, 4];
const TWO = [3, 5, 6];
const WHITE = [7];
const r = (n: number, lamps: number[][], pieces: Recipe['pieces'], lanterns: number, rest: Partial<Recipe> = {}): Recipe => ({ n, lamps, pieces, lanterns, walls: 4, ...rest });

/** Sunday first. */
const WEEK: { seconds: number; recipes: Recipe[] }[] = [
  {
    seconds: 20,
    recipes: [
      r(8, [ONE, ONE], { mirror: 5, glass: 1, pinwheel: 1 }, 3, { leaves: 1, walls: 6 }),
      r(8, [WHITE], { mirror: 5, glass: 1, prism: 1 }, 3, { calves: 3, walls: 5 }),
      r(8, [ONE, ONE], { mirror: 5, glass: 2 }, 3, { pots: true, calves: 2, walls: 6 }),
      r(8, [ONE, ONE, ONE], { mirror: 6, glass: 1 }, 3, { calves: 3, walls: 5 }),
    ],
  },
  { seconds: 4, recipes: [r(6, [ONE, ONE], { mirror: 3 }, 2), r(6, [ONE], { mirror: 2, glass: 1 }, 2), r(6, [ONE], { mirror: 3 }, 1, { calves: 2 })] },
  { seconds: 4, recipes: [r(6, [WHITE], { mirror: 2, glass: 1 }, 2, { tissue: 2 }), r(6, [WHITE], { mirror: 3, prism: 1 }, 3), r(6, [ONE, ONE], { mirror: 3, glass: 1 }, 2, { calves: 2 })] },
  { seconds: 5, recipes: [r(6, [ONE, ONE], { mirror: 3, pinwheel: 1 }, 2), r(6, [ONE, ONE], { mirror: 4 }, 2, { pots: true }), r(6, [ONE], { mirror: 2, glass: 2 }, 3, { leaves: 1 })] },
  { seconds: 8, recipes: [r(7, [ONE, ONE], { mirror: 3, glass: 1, pinwheel: 1 }, 2, { calves: 2 }), r(7, [WHITE], { mirror: 4, prism: 1 }, 2, { calves: 3 }), r(7, [TWO, ONE], { mirror: 4, glass: 1 }, 3, { tissue: 1 })] },
  { seconds: 8, recipes: [r(7, [ONE, ONE], { mirror: 4, glass: 1 }, 2, { pots: true, calves: 2 }), r(7, [WHITE, ONE], { mirror: 3, glass: 2 }, 3, { tissue: 2, leaves: 1 }), r(7, [TWO], { mirror: 3, glass: 1, pinwheel: 1 }, 2, { leaves: 1 })] },
  { seconds: 12, recipes: [r(7, [ONE, ONE], { mirror: 4, glass: 2 }, 3, { calves: 3 }), r(7, [ONE, ONE], { mirror: 4, glass: 1, pinwheel: 1 }, 2, { leaves: 1, walls: 5 }), r(7, [WHITE], { mirror: 4, glass: 1, prism: 1 }, 3, { pots: true, walls: 5 })] },
];

/** Night `i`. A different `go` gives a different puzzle. */
function night(i: number, go = 0) {
  const { seconds, recipes } = WEEK[(i + 4) % 7];
  for (; ; go++) {
    const found = make(recipes[(Math.floor(i / 7) + go) % recipes.length], i * 7919 + go * 104729 + 5, seconds * 1000);
    if (found) return found.map;
  }
}

if (isMainThread) {
  const parts = Math.max(1, availableParallelism() - 1);
  const maps: string[] = [];
  let busy = parts;
  for (let part = 0; part < parts; part++) {
    new Worker(new URL(import.meta.url), { workerData: { part, parts } })
      .on('message', ([i, map]: [number, string]) => {
        maps[i] = map;
        process.stderr.write(`\r${maps.filter(Boolean).length} of ${NIGHTS}`);
      })
      .on('exit', () => {
        if (--busy) return;
        maps.forEach((_, i) => {
          for (let go = 100; maps.indexOf(maps[i]) < i; go++) maps[i] = night(i, go); // small mats can coincide
        });
        const rows = maps.map((m) => '  String.raw`' + m + (m.endsWith('\\') ? ' ' : '') + '`,').join('\n'); // a map can't end in \ right before the closing quote
        writeFileSync(
          new URL('../src/game/nights.ts', import.meta.url),
          `/** A year of nightly puzzles, made by scripts/make-nights.ts. Night 0 is a Thursday, like day 0 of the calendar. */\nexport const NIGHTS = [\n${rows}\n];\n`,
        );
      });
  }
} else {
  const { part, parts } = workerData as { part: number; parts: number };
  for (let i = part; i < NIGHTS; i += parts) parentPort!.postMessage([i, night(i)]);
}
