/** The woven mat: the board, the light on it, and everything standing on it. */
import { memo, useEffect, useId } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming, ZoomIn,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { bitsOf, Drawn, Mark } from '../art/things';
import { LIGHT, mix } from '../theme';
import type { Mat as MatStyle } from '../theme';
import { beams, colourOf, isLantern, kindOf } from './optics';
import type { Beam, Board, Trace } from './optics';

/** Width of the patterned border, in cells. */
export const BORDER = 0.34;

const Weave = memo(function Weave({ n, s, mat }: { n: number; s: number; mat: MatStyle }) {
  const pad = BORDER * s;
  const side = n * s;
  let strands = '';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      for (let k = 0; k < 4; k++) {
        const o = (k + 0.5) / 4;
        strands += (r + c) % 2 ? `M${pad + (c + o) * s} ${pad + (r + 0.07) * s}v${0.86 * s}` : `M${pad + (c + 0.07) * s} ${pad + (r + o) * s}h${0.86 * s}`;
      }
  // a sawtooth edge, the way mats and temple steps are finished
  const teeth = n * 3;
  const t = (side + pad * 2) / teeth;
  let saw = '';
  for (let k = 0; k < teeth; k++) {
    const far = side + pad * 2;
    saw += `M${k * t} ${pad * 0.86}l${t / 2} ${-pad * 0.62}l${t / 2} ${pad * 0.62}Z`;
    saw += `M${k * t} ${far - pad * 0.86}l${t / 2} ${pad * 0.62}l${t / 2} ${-pad * 0.62}Z`;
    saw += `M${pad * 0.86} ${k * t}l${-pad * 0.62} ${t / 2}l${pad * 0.62} ${t / 2}Z`;
    saw += `M${far - pad * 0.86} ${k * t}l${pad * 0.62} ${t / 2}l${-pad * 0.62} ${t / 2}Z`;
  }
  const full = side + pad * 2;
  return (
    <Svg width={full} height={full} style={StyleSheet.absoluteFill}>
      <Rect width={full} height={full} rx={s * 0.12} fill={mat.border} />
      <Path d={saw} fill={mat.thread} />
      <Rect x={pad * 0.86} y={pad * 0.86} width={side + pad * 0.28} height={side + pad * 0.28} fill={mix(mat.ground, '#000000', 0.35)} />
      <Rect x={pad} y={pad} width={side} height={side} fill={mat.ground} />
      <Path d={strands} stroke={mat.weave} strokeWidth={s * 0.17} />
    </Svg>
  );
});

const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
/** How light falls away on either side of a beam. */
const FALLOFF = [[0, 0], [0.18, 0.03], [0.32, 0.12], [0.42, 0.25], [0.5, 0.36], [0.58, 0.25], [0.68, 0.12], [0.82, 0.03], [1, 0]];
const SPILL = 1.5;

const Light = memo(function Light({ list, board, trace, n, s }: { list: Beam[]; board: Board; trace: Trace; n: number; s: number }) {
  const own = useId(); // gradient names are shared by a whole web page, hidden screens included
  const pad = BORDER * s;
  const full = n * s + pad * 2;
  const line = (b: Beam) => `M${pad + b.x * s} ${pad + b.y * s}l${DX[b.d] * b.length * s} ${DY[b.d] * b.length * s}`;
  const glow = board.flatMap((c, i) => (isLantern(c) && trace.light[i] === colourOf(c) ? [i] : []));
  return (
    <Svg width={full} height={full} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        {[1, 2, 3, 4, 5, 6, 7].map((m) => (
          <RadialGradient key={m} id={`${own}glow${m}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={LIGHT[m]} stopOpacity={0.75} />
            <Stop offset="0.45" stopColor={LIGHT[m]} stopOpacity={0.28} />
            <Stop offset="1" stopColor={LIGHT[m]} stopOpacity={0} />
          </RadialGradient>
        ))}
        {list.map((b) => (
          <LinearGradient key={b.key} id={`${own}fall${b.d % 2}${b.mask}`} x1="0" y1="0" x2={b.d % 2 ? '0' : '1'} y2={b.d % 2 ? '1' : '0'}>
            {FALLOFF.map(([at, o]) => <Stop key={at} offset={at} stopColor={LIGHT[b.mask]} stopOpacity={o} />)}
          </LinearGradient>
        ))}
      </Defs>
      {list.map((b) => {
        const across = b.d % 2 === 1;
        const x = pad + (b.x + Math.min(0, DX[b.d] * b.length) - (across ? 0 : SPILL / 2)) * s;
        const y = pad + (b.y + Math.min(0, DY[b.d] * b.length) - (across ? SPILL / 2 : 0)) * s;
        return <Rect key={b.key} x={x} y={y} width={(across ? b.length : SPILL) * s} height={(across ? SPILL : b.length) * s} fill={`url(#${own}fall${b.d % 2}${b.mask})`} />;
      })}
      {glow.map((i) => (
        <Circle key={i} cx={pad + ((i % n) + 0.5) * s} cy={pad + (Math.floor(i / n) + 0.45) * s} r={s * 1.25} fill={`url(#${own}glow${trace.light[i]})`} />
      ))}
      <G strokeWidth={0.2 * s} strokeLinecap="round">
        {list.map((b) => <Path key={b.key} d={line(b)} stroke={LIGHT[b.mask]} />)}
      </G>
    </Svg>
  );
});

/** Cells between two cut-outs, and how far they all drift before the pattern repeats (one, two or three colours). */
const GAP = 1.1;
const LOOP = GAP * 6;

/** The paper cut-outs carried along by the light: the colours it is made of, heading where it's heading. */
function Drift({ beam, s, clock }: { beam: Beam; s: number; clock: SharedValue<number> }) {
  const bits = bitsOf(beam.mask);
  const loop = GAP * bits.length;
  const { dist } = beam;
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: ((((clock.value - dist) % loop) + loop) % loop) * s }] }));
  const w = 0.2 * s;
  const count = Math.ceil(beam.length / GAP) + bits.length + 1;
  return (
    <View
      style={{
        position: 'absolute', overflow: 'hidden', width: beam.length * s, height: w,
        left: (BORDER + beam.x) * s, top: (BORDER + beam.y) * s - w / 2,
        transformOrigin: [0, w / 2, 0], transform: [{ rotate: `${beam.d * 90 - 90}deg` }],
      }}
    >
      <Animated.View style={[{ position: 'absolute', left: -loop * s, width: count * GAP * s, height: w }, drift]}>
        <Svg width={count * GAP * s} height={w}>
          {Array.from({ length: count }, (_, k) => {
            const bit = bits[k % bits.length];
            const x = (k + 0.5) * GAP * s;
            return (
              <G key={k} transform={`rotate(90 ${x} ${w / 2})`}>
                <Mark bit={bit} x={x} y={w / 2} r={w * 0.36} fill={bits.length > 1 ? mix(LIGHT[bit], '#000000', 0.12) : mix(LIGHT[bit], '#FFFFFF', 0.72)} />
              </G>
            );
          })}
        </Svg>
      </Animated.View>
    </View>
  );
}

const sway = { from: { transform: [{ rotate: '-2.5deg' }] }, to: { transform: [{ rotate: '2.5deg' }] } };
const breathe = { from: { transform: [{ scale: 1 }] }, to: { transform: [{ scale: 1.045 }] } };
const spin = { from: { transform: [{ rotate: '0deg' }] }, to: { transform: [{ rotate: '360deg' }] } };
const startle = { '0%': { transform: [{ translateX: 0 }] }, '25%': { transform: [{ translateX: -3 }] }, '75%': { transform: [{ translateX: 3 }] }, '100%': { transform: [{ translateX: 0 }] } };

/** Life: lit lanterns sway from their string, sleepers breathe, a woken calf jumps, pinwheels turn in the light. */
function Alive({ cell, light, children }: { cell: string; light: number; children: ReactNode }) {
  const still = useReducedMotion();
  if (still) return children;
  const ease = { animationTimingFunction: 'ease-in-out', animationIterationCount: 'infinite', animationDirection: 'alternate' } as const;
  if (isLantern(cell) && light === colourOf(cell)) {
    return <Animated.View style={{ transformOrigin: '50% 0%', animationName: sway, animationDuration: '1700ms', ...ease }}>{children}</Animated.View>;
  }
  if (cell === 'z') {
    return light ? (
      <Animated.View key="up" style={{ animationName: startle, animationDuration: '120ms', animationIterationCount: 5 }}>{children}</Animated.View>
    ) : (
      <Animated.View key="down" style={{ animationName: breathe, animationDuration: '2200ms', ...ease }}>{children}</Animated.View>
    );
  }
  if (cell === '*' && light) {
    return <Animated.View style={{ animationName: spin, animationDuration: '2600ms', animationTimingFunction: 'linear', animationIterationCount: 'infinite' }}>{children}</Animated.View>;
  }
  return children;
}

/** A piece the player put down. It lands with a little bounce and swings round when tapped. */
function Placed({ cell, light, s }: { cell: string; light: number; s: number }) {
  const turned = cell === '\\' || cell === '&';
  const angle = useSharedValue(turned ? 90 : 0);
  useEffect(() => {
    angle.value = withSpring(turned ? 90 : 0, { damping: 14, stiffness: 260 });
  }, [turned, angle]);
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}deg` }] }));
  const upright = cell === '\\' ? '/' : cell === '&' ? '%' : cell;
  return (
    <Animated.View entering={ZoomIn.springify().damping(13).stiffness(260)}>
      <Animated.View style={swing}>
        <Alive cell={cell} light={light}><Drawn cell={upright} light={light} size={s * 0.92} /></Alive>
      </Animated.View>
    </Animated.View>
  );
}

type MatProps = {
  board: Board;
  trace: Trace;
  /** Cell size in points. */
  s: number;
  mat: MatStyle;
  lantern: string;
  letters: boolean;
  /** Which cells the player may touch, and how. */
  cell: (i: number, content: ReactNode) => ReactNode;
};

export function Mat({ board, trace, s, mat, lantern, letters, cell }: MatProps) {
  const n = Math.sqrt(board.length);
  const list = beams(trace, n);
  const still = useReducedMotion();
  const clock = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    clock.value = withRepeat(withTiming(LOOP, { duration: LOOP * 850, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [clock, still]);

  const full = (n + BORDER * 2) * s;
  return (
    <View style={{ width: full, height: full }}>
      <Weave n={n} s={s} mat={mat} />
      <Light list={list} board={board} trace={trace} n={n} s={s} />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {list.map((b) => <Drift key={b.key} beam={b} s={s} clock={clock} />)}
      </View>
      <View style={{ position: 'absolute', left: BORDER * s, top: BORDER * s, width: n * s, height: n * s, flexDirection: 'row', flexWrap: 'wrap' }}>
        {board.map((c, i) => {
          const light = trace.light[i];
          return cell(
            i,
            c === '.' ? null : kindOf(c) ? (
              <Placed key={c === '/' || c === '\\' ? 'mirror' : c === '%' || c === '&' ? 'glass' : c} cell={c} light={light} s={s} />
            ) : (
              <Alive cell={c} light={light}>
                <Drawn cell={c} light={light} size={s * 0.94} dark={mat.ground} stone={mat.stone} seed={i} shape={lantern} letters={letters} />
              </Alive>
            ),
          );
        })}
      </View>
    </View>
  );
}
