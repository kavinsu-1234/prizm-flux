/** Every lantern, street by street. */
import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { hue } from '../art/Street';
import { Drawn } from '../art/things';
import { STREETS } from '../game/levels';
import { useSave } from '../store';
import { mix, useTheme } from '../theme';
import { Page, Stars, T } from '../ui';
import { useWords } from '../words';
import { puzzle } from './play/[id]';

export default function Levels() {
  const save = useSave();
  const theme = useTheme();
  const words = useWords();
  const inset = useSafeAreaInsets();
  const wide = Math.min(useWindowDimensions().width, 560);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const space = (wide - 24) / 5;
  const drop = space * 1.42; // from one string to the next
  const here = Math.floor((save.unlocked - 1) / 10);
  const street = drop * 2 + 74;

  return (
    <Page title={words.lanterns}>
      <ScrollView ref={list} contentOffset={{ x: 0, y: here * street }} onLayout={() => list.current?.scrollTo({ y: here * street, animated: false })} contentContainerStyle={{ width: wide, alignSelf: 'center', paddingHorizontal: 12, paddingBottom: inset.bottom + 24 }}>
        {STREETS.map(({ sign }, row) => {
          const lit = STREETS[row].levels.filter((_, k) => save.stars[row * 10 + k + 1]).length;
          const reached = save.unlocked > row * 10;
          return (
            <View key={row} style={{ height: street }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, opacity: reached ? 1 : 0.55 }}>
                <Drawn cell={sign} size={38} light={0} />
                <T kind="sign" size={27} style={{ flex: 1 }} accessibilityRole="header">{words.streets[row]}</T>
                <T size={14.5} color={theme.soft}>{reached ? words.streetLit(lit) : words.locked}</T>
              </View>
              <Svg width={wide} height={drop * 2} style={{ position: 'absolute', left: -12, top: 50 }} pointerEvents="none">
                <Path d={`M0 6Q${wide / 2} ${space * 0.42} ${wide} 6M0 ${drop + 6}Q${wide / 2} ${drop + space * 0.42} ${wide} ${drop + 6}`} fill="none" stroke={mix(theme.ink, theme.sky, 0.6)} strokeWidth={2} />
              </Svg>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {STREETS[row].levels.map(([name], k) => {
                  const id = row * 10 + k + 1;
                  const stars = save.stars[id] ?? 0;
                  const open = id <= save.unlocked;
                  const colour = hue(id);
                  const t = ((k % 5) + 0.5) / 5;
                  return (
                    <Pressable
                      key={id}
                      disabled={!open}
                      accessibilityRole="button" accessibilityState={{ disabled: !open }}
                      accessibilityLabel={`${words.level(id, save.sinhala ? '' : name)}, ${stars ? words.starsOf(stars) : words.locked}`}
                      onPress={() => router.push(puzzle(id))}
                      style={({ pressed }) => ({ width: space, height: drop, alignItems: 'center', paddingTop: 2 * t * (1 - t) * space * 0.42, transform: [{ scale: pressed ? 0.94 : 1 }] })}
                    >
                      <View style={{ opacity: open ? 1 : 0.32 }}>
                        <Drawn cell={String(colour)} light={stars ? colour : 0} shape={save.lantern} dark={theme.sky2} size={space * 0.98} tails={false} />
                        <View style={{ position: 'absolute', left: 0, right: 0, top: space * 0.29 }}>
                          <T kind="sign" size={space * 0.25} color={stars ? '#2A1A08' : '#FFF3D6'} maxFontSizeMultiplier={1} style={{ textAlign: 'center' }}>{id}</T>
                        </View>
                      </View>
                      <View style={{ marginTop: -space * 0.14, height: 16 }}>{stars > 0 && <Stars count={stars} size={14} />}</View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </Page>
  );
}
