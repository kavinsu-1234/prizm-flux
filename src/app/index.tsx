/** Home: your street, and what to do next. */
import { router } from 'expo-router';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Drawn } from '../art/things';
import { groundOf, Sky, Street } from '../art/Street';
import { buzz, play } from '../feel';
import { LEVELS } from '../game/levels';
import { dailyDone, GIFT, giftReady, streakNow, takeGift, useSave } from '../store';
import { useTheme } from '../theme';
import { CUT, Gem, Slab, T, Tool } from '../ui';
import { useWords } from '../words';
import { puzzle } from './play/[id]';

export default function Home() {
  const save = useSave();
  const theme = useTheme();
  const words = useWords();
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const lit = Object.keys(save.stars).length;
  // the first dark lantern they're allowed at; skipped ones come round again once the rest are lit
  const next = save.stars[save.unlocked] ? LEVELS.findIndex((_, i) => !save.stars[i + 1]) + 1 : save.unlocked;
  const gift = giftReady(save);
  const wide = Math.min(width, 560);
  const now = new Date();
  const streetTop = inset.top + 112;
  const groundHeight = inset.bottom + 214;

  return (
    <View style={{ flex: 1, backgroundColor: groundOf(theme), alignItems: 'center' }}>
      <Sky width={width} height={height - groundHeight} moon />
      <View style={{ position: 'absolute', top: streetTop }}>
        <Street width={width} height={height - streetTop - groundHeight + 2} stars={save.stars} shape={save.lantern} />
      </View>

      <View style={{ width: wide, paddingTop: inset.top + 8, paddingHorizontal: 18, flexDirection: 'row' }}>
        <View style={{ flex: 1 }}>
          <T kind="sign" size={62} style={{ lineHeight: 58, letterSpacing: -0.5 }} accessibilityRole="header" maxFontSizeMultiplier={1}>{'Prism\nFlux'}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 44, gap: 5 }}>
          <Gem />
          <T kind="strong" size={18} accessibilityLabel={words.gems(save.gems)}>{save.gems}</T>
          <Tool name="gear" label={words.settings} onPress={() => router.push('/settings')} />
        </View>
      </View>

      <View style={{ flex: 1 }} />

      <View style={{ width: wide, paddingHorizontal: 16, paddingBottom: inset.bottom + 10, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginBottom: -4 }}>
          <Pressable
            accessibilityRole="button" accessibilityLabel={gift ? words.gift(GIFT) : words.things.calf[0]}
            onPress={() => { play('trumpet'); buzz(gift ? 'yes' : 'tick'); takeGift(); }}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Drawn cell="z" light={gift ? 1 : 0} size={92} />
            {gift && (
              <Animated.View entering={FadeInDown.delay(400)} style={[CUT, { backgroundColor: theme.card, paddingHorizontal: 12, paddingVertical: 8, marginLeft: 4, maxWidth: 170, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
                <Gem size={22} />
                <T size={15} style={{ lineHeight: 19, flexShrink: 1 }}>{words.gift(GIFT)}</T>
              </Animated.View>
            )}
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          {/* tonight's puzzle, on a tear-off calendar */}
          <Slab onPress={() => router.push(puzzle('tonight'))} label={`${words.tonight}. ${dailyDone(save) ? words.tonightDone : ''}`} style={{ width: 104, paddingHorizontal: 0, paddingVertical: 0, justifyContent: 'flex-start', overflow: 'hidden' }}>
            <View style={{ alignSelf: 'stretch', backgroundColor: '#C2452E', paddingVertical: 4, alignItems: 'center' }}>
              <T kind="strong" size={13} color="#FFF3D6">{words.days[now.getDay()]}</T>
            </View>
            <T kind="sign" size={46} style={{ lineHeight: 50 }}>{now.getDate()}</T>
            <T size={13} color={theme.soft} style={{ textAlign: 'center', paddingHorizontal: 12, paddingBottom: 9, lineHeight: 16 }}>
              {dailyDone(save) ? words.tonightDone : streakNow(save) ? words.streak(streakNow(save)) : words.tonight}
            </T>
          </Slab>
          <Slab tone="lamp" onPress={() => (next ? router.push(puzzle(next)) : router.push('/levels'))} style={{ flex: 1, alignItems: 'flex-start', gap: 2 }}>
            <T kind="sign" size={30} color={theme.onLamp} style={{ lineHeight: 32 }}>{next === 0 ? words.again : lit ? words.next : words.first}</T>
            <T size={15.5} color={theme.onLamp}>{next === 0 ? words.allLit : lit ? words.level(next, save.sinhala ? '' : LEVELS[next - 1][0]) : words.dark}</T>
          </Slab>
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 6 }}>
          {([[words.lanterns, '/levels'], [words.shop, '/shop'], [words.guide, '/guide']] as const).map(([label, to]) => (
            <Pressable key={to} accessibilityRole="link" onPress={() => router.push(to)} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
              <T kind="strong" size={16} color="#F6EAD2">{label}</T>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
