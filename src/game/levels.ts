/**
 * The 80 levels, eight streets of ten. Each street introduces one new thing.
 *
 * A level is its name and its map, answer included, one word per row. See optics.ts for the symbols.
 * To add or change one: edit the map, then `npm test` checks that it can be solved and needs every piece.
 */
export const STREETS: { sign: string; levels: [name: string, map: string][] }[] = [
  {
    sign: '/',
    levels: [
      ["First light", String.raw`..... 1>..\. ..... ..... ...1.`],
      ["Round the corner", String.raw`...... .1>.\#. ...... ...... ..#\1. ......`],
      ["Two of a kind", String.raw`..4v4v. ..... ..... 4../. ..\.4`],
      ["Passing traffic", String.raw`.....1 .#.... ./..\. 1>..../ ...#1. .1^....`],
      ["Three from one", String.raw`....... ...1.2. ....... .7>.A./. ....... ...4... .......`],
      ["Lemon", String.raw`....... ../.3.. ....... .7>A./.. ....... ..4.... .......`],
      ["Everybody gets some", String.raw`.../\. ...... 4..A.1 ...... ....7^. ...2..`],
      ["Sea and sunset", String.raw`....... ./1.#.. ..#.... 7>A...6. ...#... .\.../. ...#...`],
      ["The long way in", String.raw`7>....\. ....... ..#/..4 .#..#.# ...A./. ....... ..1/...`],
      ["Pink again", String.raw`/..\... .#..... .#..... ./.A.2. 1^.#.... .\...7<. ...5...`],
    ],
  },
  {
    sign: '%',
    levels: [
      ["Sharing", String.raw`..... 2>.&.2 ..... ..... ..2..`],
      ["Leftovers", String.raw`.....2v ...... ....2. ...... ...... 2...&/`],
      ["One for the road", String.raw`1..%.\ ....#. ...... ...... ..1>../ ...1..`],
      ["Next door", String.raw`..4>..\ ...... ...... 4.%..% ...... ..4..4`],
      ["Borrowed light", String.raw`#..... .1.\.. /..&.. ..#1^.. .....4^ 1.....`],
      ["Family of three", String.raw`.....# ../..\ ...#.. 2..%.% ..2^... ...2.2`],
      ["The gap in the wall", String.raw`....... 1>..&..\ ....... ###.##. ./...\. ..#\.51 .4^.....`],
      ["Neighbours", String.raw`.2v..... ....... .../.4. #...... /..&... .\....2 4..4^...`],
      ["Four at the table", String.raw`7v../1.. &.....7 ....... ....... \..A2.. ....... ...4...`],
      ["Knock-on", String.raw`....... ./6.... ....#.. .%..\.4v .2^..... 4.&.../ ....2..`],
    ],
  },
  {
    sign: 'R',
    levels: [
      ["Red kite", String.raw`..... 7>..\. ...R. .G... ...1.`],
      ["Two kites", String.raw`/.&R.1 ...... ...... 7^.R... ..1... ......`],
      ["This way, please", String.raw`.#/..\ .....n .....n ...#.1^ ...... ..\..1`],
      ["Tailwind", String.raw`1..... ....#. R.7v... %..R.1 ..s... \./...`],
      ["Picky eaters", String.raw`/&..R.1 ..#.... ....... \..5<... .B..... ....... .4.....`],
      ["All the way around", String.raw`/.....\ .#.#... .#.#... \.e6#.. ##6v###n ....#.. ..\.../`],
      ["Kite weather", String.raw`7v...... ...#4.. ....... &..B/.. \Be.&4. ....... ...#4..`],
      ["Crosswind", String.raw`../B4.. ....... ....... /w&.7<.. G...... 2....1\ ......1^`],
      ["Paper trail", String.raw`.../G2. .7v..... ....... .&e/..1 .R..... ....... .\.%1..`],
      ["String and sticks", String.raw`......1 2>...\.. ..1R%w& ....... ..5>R../ 3.../.. .......`],
    ],
  },
  {
    sign: 'z',
    levels: [
      ["Sorry, little one", String.raw`..... 4>.\.z ..... ..... ..4..`],
      ["Tiptoe", String.raw`2v..... .z.... .z.#2\ ....z. ...... \..../`],
      ["Between naps", String.raw`...1v.. 1z..z. ....z. \..\.\ ...1^.. .....1`],
      ["Lullaby", String.raw`.....z .../.\ 2....% ...2^.. ...... ....z2`],
      ["Mind the stray", String.raw`../..\. ....#3. .#....z 7>.A../# .#.z... z.\.#.. ..z....`],
      ["Night shift", String.raw`2.\z... ......7v z#..... ....... 1.A.... ..\.../ ....z..`],
      ["Light sleepers", String.raw`......2v ....4v.. /...%z. .z..... 6...../ ..z.... ..4./..`],
      ["Creaky floor", String.raw`....4.. ....... ......z ./....\ ....Bz. .7^..... 4.B.&./`],
      ["Past bedtime", String.raw`6..\... ....... ....... \..A7<.. ..z\..\ ....z.. ....z.1`],
      ["Not a sound", String.raw`.z4.1#. /.&.... ....&\. ...z#.. \.\.4<.. .z4z... .....1^.`],
    ],
  },
  {
    sign: '*',
    levels: [
      ["Red goes in", String.raw`..... ..... 1>.*.2 ..... .....`],
      ["Change of heart", String.raw`4>....\ ...... .....* ...... ....#. ...#1/`],
      ["Second opinion", String.raw`4..... ...... %....4 ...... ...... \.*..2<`],
      ["Fresh paint", String.raw`2....2 ...... ....1v. ..#... ..2>../ \.*./.`],
      ["Twice around", String.raw`2.\#... ....... 2#*.... *...... ....... \.&...1< .......`],
      ["Costume party", String.raw`1v...... \..&..1 ..1>...\ ....... ......* ....... ..z3../`],
      ["White from nothing", String.raw`/...%*\ .....#. .....#. \..*7.& .....#. ......1^ .......`],
      ["Merry-go-round", String.raw`....... /.3#... ....... .....5v. %.e.*.6 .#..... \..*./.`],
      ["Turncoats", String.raw`../*.3. ...z... ..*.... ......1v .z..... 4>e/#1&/ .....#.`],
      ["Monsoon season", String.raw`4...... ......2 ......* ...7v... \..A../ ....#.. .4*/...`],
    ],
  },
  {
    sign: 'o',
    levels: [
      ["In here, out there", String.raw`..... 1>..\. ..... .o.o. .1...`],
      ["Shortcut", String.raw`..#/.2 .2>..o. ...... ...... ...... o../#.`],
      ["Post office", String.raw`./...4< 4>.\#o. ...... .o.#.. ...... ..44/.`],
      ["Echo", String.raw`..2v.... ..o.... ......2 ...2..& .o..... ...#... .\..../`],
      ["Whispering pots", String.raw`..1v.... o./..2<. .z..... ..\..3. ./...&o .1#.... .......`],
      ["Over the wall", String.raw`...#.... 7>\.#o&R\ ...#..#. ...#.B.. ..##..1/ ...#...z .\o#4/z. ...#.z..`],
      ["Hide and seek", String.raw`...2.4. ......# ..7>...\ ...\o.. o....A/ ......# .....1.`],
      ["Wrong number", String.raw`../.&e2 z.....z .2>/#... 3.../.. ....... ..o..1<. \.....o`],
      ["Lost and found", String.raw`/....\. ....... &....*4 ....... ....... 2..o./. ...1>.o.`],
      ["Pass it on", String.raw`...1>..o ./.\4z. ..z.B1. ...7^.R. o\..%/. .1..... .......`],
    ],
  },
  {
    sign: 'A',
    levels: [
      ["Market night", String.raw`..#..... .z/.&.\# .2n..... ..2^..... ..1>..&3. ...z.... .\../1.. ....#...`],
      ["Night bus", String.raw`.....7v.. ....2\\. .....#.. ...z.... 7...A..4 ...z.... ...z.... \...&./.`],
      ["Barefoot", String.raw`.1>.\.... ..z..... ........ 1..%.z.# #/...*.\ .......1^ .\.3.... ........`],
      ["Kite and candle", String.raw`7>..&..\. ........ ...R..G. ...1.... .../..%. ...2..s. ..#/.4<.. ...\..6.`],
      ["Three lamps", String.raw`1....... .../1<... ....2v... ..z..... 1^.1%.... ....\..\ .....z.3 ...\.../`],
      ["The gauntlet", String.raw`.z..z... ./..&e3. ...#..n. 7>A..../# ...#..z. .\e.5.4. .z....n. ..2>.*./#`],
      ["Slow river", String.raw`/....\.. .#.2..z. ...\.A.\ ...z.... .....*.. .......7^ .....2.. 4.......`],
      ["Two houses", String.raw`.5....\. .....z.. o/..%.&. ...4>../. ........ .4z..... ..4./... 1>...o...`],
      ["Street food", String.raw`...z4... 5>&...B.\ 1v...B... \....1.. .\../4.% ........ ........ ........`],
      ["Upstairs, downstairs", String.raw`../.R.1. 7>.A.Go.. .z\.#... ..zz.... ######## .o..&.\# 4>.\#.z.. .#\B6.2.`],
    ],
  },
  {
    sign: 'z',
    levels: [
      ["Almost asleep", String.raw`........ .......z 4.z..1v.. ......4v. .z./...3 .z#.#\./ ...\.w.2< \...../.`],
      ["Long division", String.raw`.#...... ..#z.7.. ....z... ./%.7<... ...z.... 4.A.e.\. #\.../.. .#\...3.`],
      ["Tea for three", String.raw`........ ..4>..\.. .4%..%.. ...1v..4. z..o.... .o5..\/. ..z..... .\.../..`],
      ["Moth season", String.raw`/....4<.. .z/....\ ./....A/ *...z... 127^..... ...z.... ....#... ......1.`],
      ["Everyone talking", String.raw`...1>.\.4v .......s ./.%..*/ .1.\1... .....s.. ......## .....\1. ........`],
      ["Paper moon", String.raw`.2...G.\ ......z. .z/..B.& ........ 4./#.... .#.7>.&./ .#..#.#. 4.B../..`],
      ["The big family", String.raw`.......4 ..7>.\... .z..o4v.. ...3A../ .....\.\ ...o.... ......z4 ...\%...`],
      ["Crossed wires", String.raw`.../..\. ........ ..2>/#... ...zz... 1v.3.%./. .z%...5. ....2... \./...4^.`],
      ["One more song", String.raw`..z.n..2 ........ ./...../ .\.%.2<.. .4*.A\z. .....7^.. .....z.. ...2....`],
      ["All of us", String.raw`/....\.. ...z.... .z.....z .z....z. 7..\1>/.. ........ \.....4<. ..2>/....`],
    ],
  },
];

export const LEVELS = STREETS.flatMap((s) => s.levels);
