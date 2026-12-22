/** Your street: eight strings of ten paper lanterns, one for every level, under a full moon. */
import { memo, useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { LIGHT, mix, useTheme } from '../theme';
import type { Theme } from '../theme';
import { panelsOf } from './things';

/** The dark earth in front of the houses. */
export const groundOf = ({ sky, sky2, ink }: Theme) => (isNight(sky) ? mix(sky, '#000000', 0.55) : mix(sky2, ink, 0.88));
const isNight = (sky: string) => sky < '#8';

/** A cheerful order of colours to hang them in. */
export const hue = (id: number) => [1, 6, 3, 5, 2, 7, 4][id % 7];

/** A quiet dusk, for behind other things. */
export function Sky({ width, height, moon = false }: { width: number; height: number; moon?: boolean }) {
  const { sky, sky2, glow } = useTheme();
  const own = useId(); // gradient names are shared by a whole web page, hidden screens included
  const night = isNight(sky);
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={`${own}sky`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={sky} />
          <Stop offset="1" stopColor={sky2} />
        </LinearGradient>
        <RadialGradient id={`${own}dusk`} cx="50%" cy="100%" r="75%">
          <Stop offset="0" stopColor={glow} stopOpacity={night ? 0.42 : 0.7} />
          <Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={width} height={height} fill={`url(#${own}sky)`} />
      <Rect width={width} height={height} fill={`url(#${own}dusk)`} />
      {night &&
        Array.from({ length: 34 }, (_, k) => (
          <Circle key={k} cx={((k * 61.8) % 100) * (width / 100)} cy={((k * k * 7.3 + k * 13.7) % 47) * (height / 100)} r={k % 5 ? 0.9 : 1.6} fill="#FFF3D6" opacity={0.25 + (k % 4) * 0.13} />
        ))}
      {moon && (
        <G transform={`translate(${width * 0.8} ${height * 0.215}) scale(${Math.min(width * 0.155, height * 0.1) / 100})`}>
          <Circle r={135} fill="#FFF3D6" opacity={0.07} />
          <Circle r={100} fill={night ? '#FBE8BF' : '#FFF8E4'} />
          <G fill={night ? '#EFD49B' : '#F6E6BD'}>
            <Circle cx={-45} cy={5} r={19} />
            <Circle cx={14} cy={34} r={14} />
            <Circle cx={39} cy={-12} r={10} />
          </G>
        </G>
      )}
    </Svg>
  );
}

type StreetProps = { width: number; height: number; stars: Record<number, number>; shape: string };

/** Strings hang between y = `top` and the rooftops, larger as they come nearer. */
export const Street = memo(function Street({ width, height, stars, shape }: StreetProps) {
  const theme = useTheme();
  const own = useId();
  const { sky, sky2, ink } = theme;
  const night = isNight(sky);
  const panels = panelsOf(shape);
  const whole = panels.map(([d]) => d).join('');
  const bright = panels.filter(([, shade]) => shade === 0).map(([d]) => d).join('');
  const roof = mix(night ? sky : sky2, night ? '#000000' : ink, night ? 0.35 : 0.5);
  const ground = groundOf(theme);
  const wire = mix(ink, sky, 0.55);
  const unit = Math.min(width, height * 0.85); // keeps lanterns from swelling on wide screens
  const lanterns: { x: number; y: number; r: number; id: number }[] = [];
  let wires = '';
  for (let row = 0; row < 8; row++) {
    const near = row / 7;
    const y0 = height * (0.02 + row * 0.082 + (row % 2) * 0.03);
    const y1 = height * (0.02 + row * 0.082 + ((row + 1) % 2) * 0.03);
    const sag = height * (0.05 + near * 0.045);
    wires += `M-10 ${y0}Q${width / 2} ${(y0 + y1) / 2 + sag * 2} ${width + 10} ${y1}`;
    for (let k = 0; k < 10; k++) {
      const t = (k + 0.85) / 10.7;
      const x = -10 + (width + 20) * t;
      const y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t ** 2 * y1;
      lanterns.push({ x, y, r: unit * (0.026 + near * 0.017), id: row * 10 + k + 1 });
    }
  }
  const w = width;
  const h = height;
  const palm = (x: number, y: number, s: number, lean: number) => {
    const top = `${x + lean * s} ${y - 118 * s}`;
    const fronds = [-150, -115, -70, -35, 5, 35].map((deg) => {
      const a = (deg * Math.PI) / 180;
      const [dx, dy] = [Math.cos(a) * 52 * s, Math.sin(a) * 40 * s];
      return `M${top}q${dx * 0.5} ${dy - 14 * s} ${dx} ${dy + 20 * s}q${-dx * 0.35} ${-16 * s} ${-dx} ${-dy - 20 * s}Z`;
    }).join('');
    return `M${x - 4 * s} ${y}Q${x - 2 * s + lean * 0.3 * s} ${y - 60 * s} ${top}l${4 * s} 0Q${x + 6 * s + lean * 0.3 * s} ${y - 60 * s} ${x + 5 * s} ${y}Z${fronds}`;
  };
  return (
    <Svg width={width} height={height} pointerEvents="none">
      <Defs>
        {[1, 2, 3, 4, 5, 6, 7].map((m) => (
          <RadialGradient key={m} id={`${own}halo${m}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={LIGHT[m]} stopOpacity={night ? 0.6 : 0.5} />
            <Stop offset="1" stopColor={LIGHT[m]} stopOpacity={0} />
          </RadialGradient>
        ))}
      </Defs>
      <Path d={palm(w * 0.09, h * 0.93, unit / 420, 26) + palm(w * 0.93, h * 0.95, unit / 360, -30)} fill={roof} />
      <Path d={wires} fill="none" stroke={wire} strokeWidth={1.4} />
      {lanterns.map(({ x, y, r, id }) => {
        const lit = stars[id] > 0;
        const paper = LIGHT[hue(id)];
        return (
          <G key={id}>
            {lit && <Circle cx={x} cy={y + r} r={r * 3.1} fill={`url(#${own}halo${hue(id)})`} />}
            <G transform={`translate(${x - r * 1.28} ${y - 1}) scale(${(r * 2.56) / 100})`}>
              <Path d={whole} fill={lit ? mix(paper, '#FFFFFF', 0.12) : mix(paper, sky2, 0.72)} />
              <Path d={bright} fill={lit ? mix(paper, '#FFFFFF', 0.72) : mix(paper, sky2, 0.58)} />
            </G>
          </G>
        );
      })}
      {/* rooftops, with someone home behind a few of the windows */}
      <Path d={`M0 ${h}V${h * 0.9}L${w * 0.1} ${h * 0.855}L${w * 0.2} ${h * 0.9}V${h * 0.93}H${w * 0.24}V${h * 0.885}L${w * 0.4} ${h * 0.83}L${w * 0.56} ${h * 0.885}V${h * 0.93}H${w * 0.66}V${h * 0.9}L${w * 0.8} ${h * 0.845}L${w * 0.94} ${h * 0.9}V${h * 0.94}H${w}V${h}Z`} fill={roof} />
      <Path d={`M${w * 0.3} ${h * 0.9}h${w * 0.045}v${h * 0.022}h${-w * 0.045}ZM${w * 0.4} ${h * 0.9}h${w * 0.045}v${h * 0.022}h${-w * 0.045}ZM${w * 0.74} ${h * 0.912}h${w * 0.04}v${h * 0.02}h${-w * 0.04}Z`} fill={night ? '#F5B73E' : '#FFF3D6'} opacity={0.9} />
      <Path d={`M0 ${h}V${h * 0.955}Q${w * 0.25} ${h * 0.925} ${w * 0.5} ${h * 0.95}T${w} ${h * 0.94}V${h}Z`} fill={ground} />
    </Svg>
  );
});
