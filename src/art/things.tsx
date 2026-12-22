/** Everything that sits on the mat, drawn in a 100 x 100 box. */
import { memo } from 'react';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { colourOf, isLamp, isLantern, lampDir } from '../game/optics';
import type { Cell } from '../game/optics';
import { LIGHT, mix } from '../theme';

const CLAY = '#B5562F';
const CLAY_LIGHT = '#DB7C4B';
const CLAY_DARK = '#7E3519';
const RICE = '#F8E9CB';
const BRASS = '#C8932F';
const BRASS_LIGHT = '#F2CC72';
const BAMBOO = '#D9B878';
const HOLLOW = '#24100B';

/** Red is a triangle, green a circle, blue a square: everywhere in the game, so colour is never the only clue. */
export function Mark({ bit, x, y, r, fill }: { bit: number; x: number; y: number; r: number; fill: string }) {
  if (bit === 1) return <Path d={`M${x} ${y - r}L${x + r} ${y + r * 0.8}H${x - r}Z`} fill={fill} />;
  if (bit === 2) return <Circle cx={x} cy={y} r={r * 0.95} fill={fill} />;
  return <Rect x={x - r * 0.85} y={y - r * 0.85} width={r * 1.7} height={r * 1.7} fill={fill} />;
}
export const bitsOf = (mask: number) => [1, 2, 4].filter((b) => mask & b);

/* ---------------------------------------------------------------- lanterns */

type Panel = [path: string, shade: 0 | 1 | 2];
const at = (r: number, deg: number, cx = 50, cy = 43) => {
  const a = (deg * Math.PI) / 180;
  return `${(cx + r * Math.sin(a)).toFixed(1)} ${(cy - r * Math.cos(a)).toFixed(1)}`;
};
const petal = (deg: number) => {
  // a petal that grows from the base of the flower and leans by `deg`
  const p = (x: number, y: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(50 + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)} ${(72 + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`;
  };
  return `M${p(0, 0)}C${p(-17, -20)} ${p(-13, -46)} ${p(0, -62)}C${p(13, -46)} ${p(17, -20)} ${p(0, 0)}Z`;
};

/** Each shape is folded paper: panels in three shades of whatever colour the lantern is. */
const LANTERNS: Record<string, { price: number; panels: Panel[] }> = {
  eight: {
    price: 0,
    panels: [
      ['M36 9H64V29H36Z', 1], ['M64 29H84V57H64Z', 1], ['M36 57H64V77H36Z', 1], ['M16 29H36V57H16Z', 1],
      ['M36 9V29H16Z', 2], ['M64 9L84 29H64Z', 2], ['M84 57L64 77V57Z', 2], ['M16 57H36V77Z', 2],
      ['M36 29H64V57H36Z', 0],
    ],
  },
  star: {
    price: 200,
    panels: [0, 72, 144, 216, 288].flatMap((d): Panel[] => [
      [`M50 43L${at(38, d)}L${at(17, d - 36)}Z`, 0],
      [`M50 43L${at(38, d)}L${at(17, d + 36)}Z`, 2],
    ]),
  },
  lotus: {
    price: 350,
    panels: [[petal(-62), 2], [petal(62), 2], [petal(-32), 1], [petal(32), 1], [petal(0), 0]],
  },
  fish: {
    price: 500,
    panels: [
      ['M70 43L91 22L85 43L91 64Z', 2], ['M38 24Q50 6 64 14L60 28Z', 2], ['M40 62Q50 78 60 74L58 58Z', 2],
      ['M10 44C22 20 52 16 76 43C52 70 22 68 10 44Z', 1], ['M10 44C16 32 26 25 36 23Q44 43 36 64C26 62 16 56 10 44Z', 0],
    ],
  },
};
export const LANTERN_IDS = Object.keys(LANTERNS);
export const lanternPrice = (id: string) => LANTERNS[id].price;
export const panelsOf = (id: string) => (LANTERNS[id] ?? LANTERNS.eight).panels;

type LanternProps = { shape?: string; want: number; light?: number; dark?: string; letters?: boolean; tails?: boolean };

/** Its tails are its recipe: one for each colour it needs, and each lights up as that colour arrives. */
export function Lantern({ shape = 'eight', want, light = 0, dark = '#17363A', letters, tails = true }: LanternProps) {
  const lit = light === want;
  const paper = LIGHT[want];
  const shades = lit
    ? [mix(paper, '#FFFFFF', 0.62), mix(paper, '#FFFFFF', 0.12), mix(paper, '#7A2B12', 0.16)]
    : [mix(paper, dark, 0.14), mix(paper, dark, 0.32), mix(paper, dark, 0.5)];
  const frame = lit ? '#FFFFFF' : mix(BAMBOO, dark, 0.45);
  const parts = bitsOf(want);
  return (
    <G>
      <Path d="M50 9V1" stroke={frame} strokeWidth={2.5} />
      {tails &&
        parts.map((bit, k) => {
          const x = 50 + (k - (parts.length - 1) / 2) * 17;
          const on = lit || (light & bit) > 0;
          const fill = on ? LIGHT[bit] : mix(LIGHT[bit], dark, 0.3);
          return (
            <G key={bit}>
              <Path d={`M${x} 70V88`} stroke={fill} strokeWidth={4} />
              <Mark bit={bit} x={x} y={91} r={7} fill={fill} />
            </G>
          );
        })}
      {panelsOf(shape).map(([d, shade], i) => (
        <Path key={i} d={d} fill={shades[shade]} stroke={frame} strokeWidth={2.2} strokeLinejoin="round" />
      ))}
      {shape === 'fish' && <Circle cx={23} cy={40} r={3.4} fill={HOLLOW} />}
      {letters && <Letters mask={want} fill={lit ? HOLLOW : RICE} />}
    </G>
  );
}

/** The colour's shapes again, large, for players who can't rely on the colour. */
function Letters({ mask, fill, y = 43 }: { mask: number; fill: string; y?: number }) {
  const parts = bitsOf(mask);
  return parts.map((bit, k) => <Mark key={bit} bit={bit} x={50 + (k - (parts.length - 1) / 2) * 17} y={y} r={7.5} fill={fill} />);
}

/* ------------------------------------------------------------- the rest */

/** A clay oil lamp seen from above. The spout is where the light goes. Drawn facing right. */
function Lamp({ colour, dir, letters }: { colour: number; dir: number; letters?: boolean }) {
  const fire = LIGHT[colour];
  return (
    <G>
      <G transform={`rotate(${dir * 90 - 90} 50 50)`}>
        <Path d="M10 50C10 26 32 16 50 20C66 23 74 40 93 45V55C74 60 66 77 50 80C32 84 10 74 10 50Z" fill={CLAY} />
        <Path d="M10 50C10 26 32 16 50 20C66 23 74 40 93 45" fill="none" stroke={CLAY_LIGHT} strokeWidth={4} strokeLinecap="round" />
        <Path d="M22 50C22 34 36 28 48 31C58 34 64 44 74 50C64 56 58 66 48 69C36 72 22 66 22 50Z" fill={HOLLOW} />
        <Path d="M58 50C64 38 82 40 97 50C82 60 64 62 58 50Z" fill={fire} />
        <Path d="M66 50C70 44 80 45 88 50C80 55 70 56 66 50Z" fill="#FFFFFF" />
      </G>
      {letters && <Letters mask={colour} fill={fire} y={50} />}
    </G>
  );
}

/** Mirror and glass are drawn flat and turned; / and \ are the same thing a quarter turn apart. */
export function Mirror({ light = 0 }: { light?: number }) {
  return (
    <G transform="rotate(-45 50 50)">
      <Rect x={3} y={45} width={94} height={18} rx={9} fill="#000000" opacity={0.28} />
      <Rect x={3} y={40} width={94} height={20} rx={10} fill={BRASS} />
      <Rect x={3} y={40} width={94} height={7} rx={3.5} fill={BRASS_LIGHT} />
      <Rect x={13} y={45} width={74} height={10} rx={5} fill={light ? mix(LIGHT[light], '#FFFFFF', 0.6) : '#DCEDEA'} />
      <Path d="M24 53L31 47M34 53L41 47" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" />
    </G>
  );
}

export function Glass({ light = 0 }: { light?: number }) {
  const tint = light ? mix(LIGHT[light], '#FFFFFF', 0.45) : '#CFF1EC';
  return (
    <G transform="rotate(-45 50 50)">
      <Rect x={6} y={42} width={88} height={16} rx={3} fill={tint} opacity={0.42} />
      <Path d="M8 42H92M8 58H92" stroke={tint} strokeWidth={2.4} />
      <Path d="M18 50H82" stroke="#FFFFFF" strokeWidth={3} strokeDasharray="7 7" />
      <Rect x={1} y={38} width={11} height={24} rx={4} fill={BAMBOO} />
      <Rect x={88} y={38} width={11} height={24} rx={4} fill={BAMBOO} />
    </G>
  );
}

function Prism({ light = 0 }: { light?: number }) {
  const o = light ? 0.95 : 0.62;
  return (
    <G strokeLinejoin="round">
      <Path d="M50 16L90 84H10Z" fill="#000000" opacity={0.25} />
      <Path d="M50 10L10 78L50 56Z" fill="#FF9B8C" opacity={o} />
      <Path d="M10 78H90L50 56Z" fill="#9BE3AE" opacity={o} />
      <Path d="M50 10L90 78L50 56Z" fill="#9CBCFF" opacity={o} />
      <Path d="M50 10L90 78H10Z" fill="none" stroke="#FFFFFF" strokeWidth={4.5} />
      <Path d="M50 56V12M50 56L12 77M50 56L88 77" stroke="#FFFFFF" strokeWidth={2} opacity={0.85} />
    </G>
  );
}

/** Three paper sails, red to green to blue: the order it turns colours in. */
export function Pinwheel() {
  return (
    <G>
      {[1, 2, 4].map((bit, k) => (
        <G key={bit} transform={`rotate(${k * 120} 50 50)`}>
          <Path d="M50 50L37 12Q62 2 81 21Z" fill={LIGHT[bit]} />
          <Path d="M50 50L81 21Q72 41 58 42Z" fill={mix(LIGHT[bit], '#10272A', 0.42)} />
        </G>
      ))}
      <Circle cx={50} cy={50} r={8.5} fill={BRASS} />
      <Circle cx={48.5} cy={48.5} r={4} fill={BRASS_LIGHT} />
    </G>
  );
}

/** Kite paper on a bamboo frame. */
function Tissue({ bit, light }: { bit: number; light: number }) {
  const paper = light ? mix(LIGHT[bit], '#FFFFFF', 0.18) : mix(LIGHT[bit], '#10272A', 0.22);
  return (
    <G>
      <Rect x={17} y={17} width={66} height={66} fill={paper} opacity={0.88} />
      <Path d="M17 17L83 83M83 17L17 83" stroke={mix(LIGHT[bit], '#10272A', 0.45)} strokeWidth={2.5} />
      <Path d="M8 17H92M8 83H92M17 8V92M83 8V92" stroke={BAMBOO} strokeWidth={6} strokeLinecap="round" />
      <Mark bit={bit} x={50} y={50} r={13} fill={mix(LIGHT[bit], '#10272A', 0.6)} />
    </G>
  );
}

/** Light passes only the way the tip points. Drawn pointing up. */
function Leaf({ dir }: { dir: number }) {
  return (
    <G transform={`rotate(${dir * 90} 50 50)`}>
      <Path d="M50 70V96" stroke="#6E8542" strokeWidth={6} strokeLinecap="round" />
      <Path d="M50 5C61 23 88 38 86 62C84 80 62 84 50 74C38 84 16 80 14 62C12 38 39 23 50 5Z" fill="#8DA653" />
      <Path d="M50 5C39 23 12 38 14 62C16 80 38 84 50 74Z" fill="#A9C06C" />
      <Path d="M50 14V72M50 34L30 52M50 34L70 52M50 52L34 67M50 52L66 67" fill="none" stroke="#EDF3C8" strokeWidth={3} strokeLinecap="round" />
    </G>
  );
}

/** What goes into one comes out of its twin, still heading the same way. */
function Pot({ light }: { light: number }) {
  return (
    <G>
      <Circle cx={50} cy={54} r={41} fill="#000000" opacity={0.25} />
      <Circle cx={50} cy={50} r={41} fill={CLAY} />
      <Path d="M10 50A40 40 0 0 1 90 50" fill="none" stroke={CLAY_LIGHT} strokeWidth={4} />
      {Array.from({ length: 12 }, (_, k) => {
        const [x, y] = at(32.5, k * 30, 50, 50).split(' ');
        return <Circle key={k} cx={x} cy={y} r={3.2} fill={RICE} />;
      })}
      <Circle cx={50} cy={50} r={25} fill={CLAY_DARK} />
      <Circle cx={50} cy={51} r={21} fill={light ? mix(LIGHT[light], '#FFFFFF', 0.35) : HOLLOW} />
    </G>
  );
}

const SKIN = '#8FA9B4';
const SKIN_DARK = '#6C8793';
const SKIN_LIGHT = '#B3C8CF';
const BLUSH = '#E8A79C';

/** A calf, fast asleep. Shine on her and she isn't. */
function Calf({ awake = false }: { awake?: boolean }) {
  const ear = awake ? 'M33 44C22 12 0 14 3 40C5 58 22 64 35 56Z' : 'M33 40C18 30 2 44 6 64C10 80 28 74 36 58Z';
  const inner = awake ? 'M29 44C22 24 9 24 10 40C12 52 22 55 30 51Z' : 'M29 45C20 38 11 48 13 61C16 71 27 66 31 56Z';
  return (
    <G>
      {[0, 1].map((side) => (
        <G key={side} transform={side ? 'translate(100 0) scale(-1 1)' : undefined}>
          <Path d={ear} fill={SKIN_DARK} />
          <Path d={inner} fill={BLUSH} />
        </G>
      ))}
      <Path d="M50 18C72 18 80 36 76 54C73 68 63 74 50 74C37 74 27 68 24 54C20 36 28 18 50 18Z" fill={SKIN} />
      <Path d="M32 30C38 20 60 18 68 29" fill="none" stroke={SKIN_LIGHT} strokeWidth={5} strokeLinecap="round" />
      <Path d="M44 19Q43 11 38 9M50 18V8M56 19Q57 11 62 9" fill="none" stroke={SKIN_DARK} strokeWidth={3} strokeLinecap="round" />
      <Path
        d={awake ? 'M50 58C50 74 53 88 66 86C77 84 76 70 68 70' : 'M50 58C50 76 48 90 60 91C70 92 72 82 65 79'}
        fill="none" stroke={SKIN_DARK} strokeWidth={18} strokeLinecap="round"
      />
      <Path
        d={awake ? 'M50 56C50 74 53 88 66 86C77 84 76 70 68 70' : 'M50 56C50 76 48 90 60 91C70 92 72 82 65 79'}
        fill="none" stroke={SKIN} strokeWidth={13} strokeLinecap="round"
      />
      {awake ? (
        <>
          <Circle cx={37} cy={46} r={8} fill="#FFFFFF" />
          <Circle cx={63} cy={46} r={8} fill="#FFFFFF" />
          <Circle cx={38} cy={46} r={4} fill={HOLLOW} />
          <Circle cx={62} cy={46} r={4} fill={HOLLOW} />
        </>
      ) : (
        <Path d="M30 47Q37 54 44 47M56 47Q63 54 70 47" fill="none" stroke={HOLLOW} strokeWidth={3.6} strokeLinecap="round" />
      )}
      <Circle cx={31} cy={58} r={4.5} fill={BLUSH} opacity={0.8} />
      <Circle cx={69} cy={58} r={4.5} fill={BLUSH} opacity={0.8} />
    </G>
  );
}

/** A dressed stone. `seed` keeps neighbours from looking stamped out. */
function Stone({ tone, seed }: { tone: string; seed: number }) {
  const a = (seed * 7) % 5;
  const b = (seed * 3) % 5;
  return (
    <G>
      <Path d={`M${5 + a} 9L${93 - b} ${6 + a}L${96 - a} ${90 - b}L${7 + b} 95Z`} fill={mix(tone, '#000000', 0.42)} />
      <Path d={`M${5 + a} 6L${93 - b} ${4 + a}L${95 - a} ${80 - b}L${7 + b} 84Z`} fill={tone} strokeLinejoin="round" />
      <Path d={`M${9 + a} 11L${88 - b} ${9 + a}`} stroke={mix(tone, '#FFFFFF', 0.35)} strokeWidth={4} strokeLinecap="round" />
      <Path
        d={seed % 2 ? `M${30 + a * 3} 40l14 8M${58 - b} 62l12 -4` : `M${60 - a} 34l12 7M${26 + b * 2} 60l16 3`}
        stroke={mix(tone, '#000000', 0.25)} strokeWidth={3.5} strokeLinecap="round"
      />
    </G>
  );
}

type ThingProps = { cell: Cell; light?: number; dark?: string; stone?: string; seed?: number; shape?: string; letters?: boolean; tails?: boolean };

/** Draws any cell of a level map. */
function Thing({ cell, light = 0, dark, stone = '#5E7C7B', seed = 0, shape, letters, tails }: ThingProps) {
  if (isLamp(cell)) return <Lamp colour={colourOf(cell)} dir={lampDir(cell)} letters={letters} />;
  if (isLantern(cell)) return <Lantern shape={shape} want={colourOf(cell)} light={light} dark={dark} letters={letters} tails={tails} />;
  switch (cell) {
    case '/':
    case '\\':
      return <G transform={cell === '/' ? undefined : 'rotate(90 50 50)'}><Mirror light={light} /></G>;
    case '%':
    case '&':
      return <G transform={cell === '%' ? undefined : 'rotate(90 50 50)'}><Glass light={light} /></G>;
    case 'A':
      return <Prism light={light} />;
    case '*':
      return <Pinwheel />;
    case 'R':
    case 'G':
    case 'B':
      return <Tissue bit={{ R: 1, G: 2, B: 4 }[cell]} light={light} />;
    case 'n':
    case 'e':
    case 's':
    case 'w':
      return <Leaf dir={'nesw'.indexOf(cell)} />;
    case 'o':
      return <Pot light={light} />;
    case 'z':
      return <Calf awake={light > 0} />;
    case '#':
      return <Stone tone={stone} seed={seed} />;
    default:
      return null;
  }
}

/** One thing on its own, any size. */
export const Drawn = memo(function Drawn({ size, ...thing }: ThingProps & { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Thing {...thing} />
    </Svg>
  );
});
