/** One puzzle: a level by number, or "tonight". */
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Platform, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { GestureResponderEvent, ViewInstance } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Confetti } from '../../art/Confetti';
import { groundOf, Sky } from '../../art/Street';
import { bitsOf, Drawn } from '../../art/things';
import { buzz, play, warmUp } from '../../feel';
import type { Sound } from '../../feel';
import { LEVELS } from '../../game/levels';
import { BORDER, Mat } from '../../game/Mat';
import { colourOf, isLamp, isLantern, KINDS, kindOf, open, SHAPES, thingOf, trace } from '../../game/optics';
import type { Board, Cell, Kind } from '../../game/optics';
import { NIGHTS } from '../../game/nights';
import { finishDaily, finishLevel, PRICE, spend, streakNow, today, unlock, useSave } from '../../store';
import { matById, useTheme } from '../../theme';
import { CUT, Gem, goBack, Icon, Slab, Stars, T, Tool } from '../../ui';
import { useWords } from '../../words';

export const puzzle = (id: number | 'tonight') => ({ pathname: '/play/[id]', params: { id } }) as const;

export default function Play() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { unlocked } = useSave();
  const [day] = useState(() => today()); // a puzzle begun before midnight still counts for that night
  if (id === 'tonight') return <Table key={id} level={0} name="" map={NIGHTS[day % NIGHTS.length]} day={day} />; // the year starts over after 52 weeks
  const level = LEVELS[Number(id) - 1];
  if (!level) return <Redirect href="/" />;
  if (Number(id) > unlocked) return <Redirect href="/levels" />;
  return <Table key={id} level={Number(id)} name={level[0]} map={level[1]} />;
}

/** A piece between the fingers. `from` is the cell it was picked up from; pieces off the tray have none. */
type Held = { cell: Cell; from?: number; x: number; y: number };
/** Fingers hide what's under them, so carried pieces ride a little above. */
const ABOVE = Platform.OS === 'web' ? 0 : 46;

function Table({ level, name, map, day }: { level: number; name: string; map: string; day?: number }) {
  const save = useSave();
  const theme = useTheme();
  const words = useWords();
  const inset = useSafeAreaInsets();
  const screen = useWindowDimensions();
  const isTonight = level === 0;

  const [{ board: start, solution, tray, n }] = useState(() => open(map));
  const [board, setBoard] = useState<Board>(start);
  const [past, setPast] = useState<Board[]>([]);
  const kinds = KINDS.filter((k) => tray[k]);
  const [kind, setKind] = useState<Kind>(kinds[0]);
  const [lean, setLean] = useState<Partial<Record<Kind, Cell>>>({}); // the way each piece was last set down
  const [hint, setHint] = useState<number | null>(null);
  const [helped, setHelped] = useState(0);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string | null>(words.lessons[level] ?? null);
  const [won, setWon] = useState<{ stars: number; earned: number; line: string } | null>(null);

  const held = useRef<Held | null>(null);
  const [carried, setCarried] = useState<Held | null>(null);
  const [over, setOver] = useState<number | null>(null); // the cell the carried piece is over; -1 is off the mat
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const matView = useRef<ViewInstance>(null);
  const corner = useRef({ x: 0, y: 0 });

  useEffect(warmUp, []);

  const panel = screen.height < 700 ? 214 : 244; // everything below the mat
  // The mat takes the width of the phone, or as much height as the controls leave it.
  const s = Math.min(screen.width - 12, 620, screen.height - inset.top - inset.bottom - 60 - panel - 12) / (n + BORDER * 2);

  // While a piece is being carried, the light already behaves as if it had been put down.
  const shown = board.map((c, i) => (carried && i === over ? carried.cell : carried && i === carried.from ? '.' : c));
  const light = trace(shown);
  const stock = (k: Kind) => tray[k] - shown.filter((c) => kindOf(c) === k).length;
  const awake = light.awake.length > 0;
  const pale = '#F6EAD2'; // the ground is dark day and night

  function commit(next: Board, sound: Sound) {
    const before = trace(board);
    const after = trace(next);
    setPast([...past.slice(-79), board]);
    setBoard(next);
    setNote(null);
    if (hint !== null && next[hint] === solution[hint]) setHint(null);
    if (after.awake.length > before.awake.length) {
      play('wake');
      buzz('no');
    } else {
      play(after.lit > before.lit && !after.solved ? (`lit${Math.min(after.lit, 4)}` as Sound) : sound);
      buzz(after.lit > before.lit ? 'thud' : 'tick');
    }
    const left = (k: Kind) => tray[k] - next.filter((c) => kindOf(c) === k).length;
    if (!left(kind)) setKind(kinds.find(left) ?? kind);
    if (after.solved) {
      const stars = Math.max(1, 3 - helped);
      const lines = words.won[stars];
      play('win');
      buzz('yes');
      setHint(null);
      setAsking(false);
      setWon({ stars, earned: isTonight ? finishDaily(day) : finishLevel(level, stars, LEVELS.length), line: lines[level % lines.length] });
    }
  }
  const change = (i: number, cell: Cell) => board.map((c, j) => (j === i ? cell : c));

  function tap(i: number) {
    if (won) return;
    const cell = board[i];
    const placed = kindOf(cell);
    if (placed) {
      const [one, two] = SHAPES[placed];
      if (!two) return commit(change(i, '.'), 'lift');
      const next = cell === one ? two : one;
      setLean({ ...lean, [placed]: next });
      return commit(change(i, next), 'turn');
    }
    if (cell !== '.') return setNote(words.things[thingOf(cell)].join(': '));
    if (stock(kind) <= 0) {
      buzz('no');
      return setNote(words.noneLeft(words.things[kind][0]));
    }
    commit(change(i, lean[kind] ?? SHAPES[kind][0]), 'place');
  }

  function undo() {
    setBoard(past[past.length - 1]);
    setPast(past.slice(0, -1));
    setNote(null);
    play('turn');
    buzz('tick');
  }

  /* ---- carrying pieces about ---- */

  const cellAt = (px: number, py: number) => {
    const c = Math.floor((px - corner.current.x) / s - BORDER);
    const r = Math.floor((py - ABOVE - corner.current.y) / s - BORDER);
    return r < 0 || c < 0 || r >= n || c >= n ? -1 : r * n + c;
  };
  /** The free cell under the carried piece, or -1. */
  const under = ({ nativeEvent: e }: GestureResponderEvent) => {
    const i = cellAt(e.pageX, e.pageY);
    return i >= 0 && (board[i] === '.' || i === held.current?.from) ? i : -1;
  };
  const carry = (e: GestureResponderEvent) => {
    x.value = e.nativeEvent.pageX;
    y.value = e.nativeEvent.pageY - ABOVE;
    setOver(under(e));
  };
  const letGo = (e: GestureResponderEvent) => {
    const piece = held.current;
    const i = under(e);
    drop();
    if (!piece || i === piece.from) return;
    const lifted = piece.from === undefined ? board : change(piece.from, '.');
    if (i >= 0) commit(lifted.map((c, j) => (j === i ? piece.cell : c)), 'place');
    else if (piece.from !== undefined) commit(lifted, 'lift');
  };
  const drop = () => {
    held.current = null;
    setCarried(null);
    setOver(null);
  };
  const carriedStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value - 32 }, { translateY: y.value - 32 }, { scale: 1.1 }] }));
  /** Notes what a finger lands on, in case it turns into a drag. Never takes the touch for itself. */
  const grab = (cell: Cell, from?: number) => ({
    onStartShouldSetResponderCapture: ({ nativeEvent: e }: GestureResponderEvent) => {
      if (!won) held.current = { cell, from, x: e.pageX, y: e.pageY };
      return false;
    },
  });

  /* ---- a little help ---- */

  /** A spot of the answer that isn't right yet, one the light already reaches if there is one. */
  const nextSpot = () => {
    const wrong = solution.flatMap((c, i) => (kindOf(c) && board[i] !== c ? [i] : []));
    return wrong.find((i) => light.light[i]) ?? wrong[0];
  };
  function pay(price: number) {
    if (spend(price)) {
      play('gem');
      setAsking(false);
      return true;
    }
    setNote(words.tooDear(price, save.gems));
    buzz('no');
    return false;
  }
  function showSpot() {
    const i = nextSpot();
    if (i !== hint) {
      if (!pay(PRICE.hint)) return;
      setHelped(helped + 1);
    }
    setAsking(false);
    setHint(i);
    const want = kindOf(solution[i])!;
    if (kindOf(board[i]) === want) return setNote(words.hintTurn);
    setKind(want);
    setLean({ ...lean, [want]: solution[i] });
    setNote(words.hintPut(words.things[want][0]));
  }
  function placeOne() {
    if (!pay(PRICE.place)) return;
    setHelped(helped + 1);
    const i = nextSpot();
    const want = kindOf(solution[i])!;
    // if they're all on the mat already, take back one that's in the wrong place
    const spare = stock(want) > 0 || kindOf(board[i]) === want ? -1 : board.findIndex((c, j) => kindOf(c) === want && solution[j] !== c);
    commit(board.map((c, j) => (j === i ? solution[i] : j === spare ? '.' : c)), 'place');
  }
  function skip() {
    if (!pay(PRICE.skip)) return;
    unlock(level + 1);
    router.replace(puzzle(level + 1));
  }

  const last = level === LEVELS.length;

  const cell = (i: number, content: ReactNode) => {
    const c = board[i];
    const label =
      c === '.' ? words.bare
      : isLantern(c) ? words.wants(words.colours[colourOf(c)], light.light[i] === colourOf(c))
      : words.things[thingOf(c)][0] + (isLamp(c) ? `, ${words.colours[colourOf(c)]}` : '');
    const mine = kindOf(c);
    return (
      <View key={i} style={{ width: s, height: s }} {...(mine && grab(c, i))}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={words.cell(Math.floor(i / n) + 1, (i % n) + 1, label)}
          onPress={() => tap(i)}
          onLongPress={mine && !won ? () => commit(change(i, '.'), 'lift') : undefined}
          style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed && c === '.' && !won ? '#FFFFFF1F' : undefined })}
        >
          {i === hint && !content && (
            <Animated.View entering={FadeIn} style={{ position: 'absolute', opacity: 0.55 }}><Drawn cell={solution[i]} size={s * 0.92} /></Animated.View>
          )}
          {i === hint && <View style={[StyleSheet.absoluteFill, { borderWidth: 3, borderStyle: 'dashed', borderColor: theme.lamp, borderRadius: s * 0.16 }]} />}
          {content}
        </Pressable>
      </View>
    );
  };

  return (
    <View
      style={{ flex: 1, backgroundColor: theme.sky, paddingTop: inset.top, paddingBottom: inset.bottom + 8, alignItems: 'center', userSelect: 'none' }}
      onStartShouldSetResponderCapture={() => ((held.current = null), false)}
      onMoveShouldSetResponderCapture={({ nativeEvent: e }) => !!held.current && Math.hypot(e.pageX - held.current.x, e.pageY - held.current.y) > 8}
      onResponderGrant={(e) => {
        x.value = e.nativeEvent.pageX;
        y.value = e.nativeEvent.pageY - ABOVE;
        setCarried(held.current);
        setOver(-1);
        buzz('tick');
      }}
      onResponderMove={carry}
      onResponderRelease={letGo}
      onResponderTerminate={drop}
    >
      <Sky width={screen.width} height={screen.height} />
      <Svg width={screen.width} height={panel + inset.bottom + 8} style={{ position: 'absolute', bottom: 0 }} pointerEvents="none">
        <Path d={`M0 26Q${screen.width * 0.3} -8 ${screen.width * 0.62} 14T${screen.width} 10V999H0Z`} fill={groundOf(theme)} />
      </Svg>

      <View style={{ width: '100%', maxWidth: 620, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, height: 60 }}>
        <Tool name="back" label={words.back} onPress={goBack} />
        <View style={{ flex: 1, marginLeft: 2 }}>
          <T kind="sign" size={27} numberOfLines={1} accessibilityRole="header">
            {isTonight ? words.tonight : words.level(level, save.sinhala ? '' : name)}
          </T>
        </View>
        <Gem size={17} />
        <T kind="strong" size={17} style={{ marginLeft: 5, marginRight: 6 }} accessibilityLabel={words.gems(save.gems)}>{save.gems}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={words.guide} onPress={() => router.push('/guide')} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <T kind="sign" size={27}>?</T>
        </Pressable>
      </View>

      <View style={{ flex: 1, justifyContent: 'center' }}>
        <View ref={matView} onLayout={() => matView.current?.measure((_x, _y, _w, _h, px, py) => (corner.current = { x: px, y: py }))}>
          <Mat board={shown} trace={light} s={s} mat={matById(save.mat)} lantern={save.lantern} letters={save.letters} cell={cell} />
        </View>
      </View>

      <View style={{ width: '100%', maxWidth: 560, paddingHorizontal: 14, height: panel, paddingTop: 26, justifyContent: 'flex-end' }}>
        {won ? (
          <Animated.View entering={FadeInDown.delay(350)} style={{ gap: 12, alignItems: 'center' }}>
            {!isTonight && <Stars count={won.stars} size={30} />}
            <T kind="sign" size={29} color={pale} style={{ textAlign: 'center' }}>{isTonight ? words.wonTonight : last ? words.finale : won.line}</T>
            <T kind="strong" color="#A3BDB5" style={{ marginTop: -8 }}>
              {[won.earned > 0 && words.earned(won.earned), isTonight && words.streak(streakNow(save))].filter(Boolean).join('  ·  ')}
            </T>
            <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
              {isTonight ? (
                <Slab style={{ flex: 1 }} onPress={() => Share.share({ message: words.shareText(new Date().toLocaleDateString(), streakNow(save), marksOf(solution)) }).catch(() => {})}>
                  <View style={{ flexDirection: 'row', gap: 8 }}><Icon name="share" size={19} /><T kind="strong">{words.share}</T></View>
                </Slab>
              ) : (
                <Slab style={{ flex: 1 }} onPress={() => { setBoard(start); setPast([]); setWon(null); setHelped(0); }}><T kind="strong">{words.replay}</T></Slab>
              )}
              <Slab tone="lamp" style={{ flex: 2 }} onPress={() => (isTonight || last ? router.dismissTo('/') : router.replace(puzzle(level + 1)))}>
                <T kind="sign" size={23} color={theme.onLamp}>{isTonight || last ? words.done : words.onward}</T>
              </Slab>
            </View>
          </Animated.View>
        ) : asking ? (
          <Animated.View entering={FadeInDown.duration(180)} exiting={FadeOut.duration(80)} style={{ gap: 9 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T size={15} color={note ? '#FF9C86' : '#A3BDB5'} style={{ flex: 1 }} accessibilityLiveRegion="polite">{note ?? words.helpNote}</T>
              <Tool name="back" color={pale} label={words.back} onPress={() => { setAsking(false); setNote(null); }} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {([[words.helpHint, PRICE.hint, showSpot], [words.helpPlace, PRICE.place, placeOne], ...(isTonight || last ? [] : [[words.helpSkip, PRICE.skip, skip]])] as [string, number, () => void][]).map(([label, price, go]) => (
                <Slab key={label} onPress={go} style={{ flex: 1, paddingHorizontal: 8, gap: 5, minHeight: 92 }}>
                  <T kind="strong" size={15} style={{ textAlign: 'center', lineHeight: 19 }}>{label}</T>
                  <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Gem size={15} /><T size={15} color={theme.soft}>{price}</T></View>
                </Slab>
              ))}
            </View>
          </Animated.View>
        ) : (
          <>
            <View style={{ flex: 1, justifyContent: 'center' }}>
              <T size={16.5} color={awake ? '#FF9C86' : pale} style={{ textAlign: 'center' }} numberOfLines={4} accessibilityLiveRegion="polite">
                {awake && note !== words.lessons[level] ? words.awake : note}
              </T>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
              <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                {kinds.map((k) => {
                  const left = stock(k);
                  const piece = lean[k] ?? SHAPES[k][0];
                  return (
                    <View key={k} style={{ flex: 1, maxWidth: 72 }} {...(left > 0 && grab(piece))}>
                      <Pressable
                        accessibilityRole="radio" accessibilityState={{ checked: k === kind }} accessibilityLabel={`${words.things[k][0]}, ${words.left(left)}`}
                        onPress={() => { setKind(k); setNote(words.things[k].join(': ')); buzz('tick'); }}
                        style={[CUT, { height: 80, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.card, borderWidth: 3, borderColor: k === kind && left > 0 ? theme.lamp : theme.card, transform: [{ translateY: k === kind ? -4 : 0 }] }]}
                      >
                        <View style={{ opacity: left > 0 ? 1 : 0.25 }}><Drawn cell={piece} size={46} /></View>
                        <T kind="strong" size={14} color={theme.soft} style={{ lineHeight: 17 }}>{left}</T>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
              <Tool name="undo" color={pale} label={words.undo} onPress={undo} disabled={!past.length} />
              <Tool name="sweep" color={pale} label={words.sweep} onPress={() => commit(start, 'lift')} disabled={board.every((c) => !kindOf(c))} />
            </View>
            <Pressable accessibilityRole="button" onPress={() => { setAsking(true); setNote(null); }} style={{ height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <T kind="strong" size={16} color="#A3BDB5" style={{ textDecorationLine: 'underline' }}>{words.stuck}</T>
            </Pressable>
          </>
        )}
      </View>

      {carried && over === -1 && (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, opacity: 0.9 }, carriedStyle]}><Drawn cell={carried.cell} size={64} /></Animated.View>
      )}
      {won && <Confetti />}
    </View>
  );
}

/** Tonight's lanterns as the shapes they needed: enough to show off, nothing given away. */
const marksOf = (solution: Board) =>
  solution.filter(isLantern).map((c) => bitsOf(colourOf(c)).map((b) => ({ 1: '🔺', 2: '🟢', 4: '🟦' })[b]).join('')).join('  ');
