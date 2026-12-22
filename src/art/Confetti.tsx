/** Paper cut-outs, let go from a roof. */
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import Svg from 'react-native-svg';
import { LIGHT } from '../theme';
import { Mark } from './things';

const between = (a: number, b: number) => a + Math.random() * (b - a);

export function Confetti() {
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const [papers] = useState(() =>
    Array.from({ length: 42 }, (_, k) => ({
      bit: [1, 2, 4][k % 3], colour: LIGHT[1 + (k % 7)], size: between(9, 20), left: between(0, width),
      wait: between(0, 900), fall: between(2400, 4600), drift: between(-70, 70), turn: between(-540, 540),
    })),
  );
  if (still) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {papers.map((p, k) => (
        <Animated.View
          key={k}
          style={{
            position: 'absolute', left: p.left, top: -24,
            animationName: { to: { transform: [{ translateY: height + 48 }, { translateX: p.drift }, { rotate: `${p.turn}deg` }] } },
            animationDuration: p.fall, animationDelay: p.wait, animationTimingFunction: 'linear', animationFillMode: 'both',
          }}
        >
          <Svg width={p.size} height={p.size} viewBox="0 0 20 20"><Mark bit={p.bit} x={10} y={10} r={9} fill={p.colour} /></Svg>
        </Animated.View>
      ))}
    </View>
  );
}
