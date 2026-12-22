/** Shared bits of paper: text, buttons, icons. */
import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import type { StyleProp, TextProps, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Path } from 'react-native-svg';
import { Sky } from './art/Street';
import { useWords } from './words';
import { FONT, useTheme } from './theme';

type TProps = TextProps & { kind?: keyof typeof FONT; size?: number; color?: string };
export function T({ kind = 'text', size = 16, color, style, ...rest }: TProps) {
  const { ink } = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.35}
      style={[{ fontFamily: FONT[kind], fontSize: size, lineHeight: size * (kind === 'sign' ? 1.12 : 1.38), color: color ?? ink }, style]}
      {...rest}
    />
  );
}

/** Corners cut by hand: no two quite the same. */
export const CUT: ViewStyle = { borderTopLeftRadius: 15, borderTopRightRadius: 9, borderBottomRightRadius: 17, borderBottomLeftRadius: 8 };

type SlabProps = { onPress?: () => void; tone?: 'lamp' | 'card' | 'warn'; label?: string; disabled?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode };
/** A paper button. It sits proud of the page and goes down when you press it. */
export function Slab({ onPress, tone = 'card', label, disabled, style, children }: SlabProps) {
  const theme = useTheme();
  const fill = tone === 'lamp' ? theme.lamp : theme.card;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        CUT,
        {
          minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: fill,
          boxShadow: `0 ${pressed ? 1 : 4}px 0 ${tone === 'lamp' ? '#9A5F12' : theme.edge}`,
          transform: [{ translateY: pressed ? 3 : 0 }], opacity: disabled ? 0.5 : 1,
        },
        tone === 'warn' && { borderWidth: 2, borderColor: theme.warn },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}

const STAR = 'M12 1.8L15 8.6L22.4 9.3L16.8 14.2L18.5 21.4L12 17.6L5.5 21.4L7.2 14.2L1.6 9.3L9 8.6Z';
const ICONS = {
  back: { d: 'M15 4L7 12L15 20', line: true },
  undo: { d: 'M8.5 4.5L3.5 9.5L8.5 14.5M4 9.5H14.5a5.2 5.2 0 0 1 0 10.4H9', line: true },
  share: { d: 'M12 15V3.5M7 8L12 3L17 8M5 13V20.5H19V13', line: true },
  sweep: { d: 'M20.5 2.5L22 4L15 11.5L12.8 9.3ZM11.8 9.8L14.6 12.6C14 17 11 21 7.5 22.5L6.6 19.4L4.8 20.6L4.9 17.6L2 17.4C3.8 13.6 7.4 10.4 11.8 9.8Z', line: false },
  star: { d: STAR, line: false },
  gear: {
    d: 'M10 1.5H14L14.7 4.6L17.4 6.1L20.4 5.1L22.4 8.6L20 10.7V13.3L22.4 15.4L20.4 18.9L17.4 17.9L14.7 19.4L14 22.5H10L9.3 19.4L6.6 17.9L3.6 18.9L1.6 15.4L4 13.3V10.7L1.6 8.6L3.6 5.1L6.6 6.1L9.3 4.6ZM12 8.2A3.8 3.8 0 1 0 12 15.8A3.8 3.8 0 1 0 12 8.2Z',
    line: false,
  },
};
export function Icon({ name, size = 22, color }: { name: keyof typeof ICONS; size?: number; color?: string }) {
  const { ink } = useTheme();
  const { d, line } = ICONS[name];
  const paint = color ?? ink;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill={line ? 'none' : paint} fillRule="evenodd" stroke={line ? paint : undefined} strokeWidth={line ? 3 : 0} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A cut sapphire. */
export function Gem({ size = 18 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <G>
        <Path d="M6.5 3.5H17.5L22.5 10L12 21.5L1.5 10Z" fill="#3E7BFA" />
        <Path d="M6.5 3.5H17.5L15.8 10H8.2Z" fill="#A9C8FF" />
        <Path d="M6.5 3.5L8.2 10H1.5Z" fill="#6FA0FF" />
        <Path d="M8.2 10H15.8L12 21.5Z" fill="#7FAAFF" />
        <Path d="M22.5 10H15.8L12 21.5Z" fill="#2B58C9" />
      </G>
    </Svg>
  );
}

export function Stars({ count, size = 14 }: { count: number; size?: number }) {
  const { lamp, edge } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 1 }}>
      {[1, 2, 3].map((k) => <Icon key={k} name="star" size={size} color={k <= count ? lamp : edge} />)}
    </View>
  );
}

/** A round, bare icon button with a full-size touch target. */
export function Tool({ name, label, onPress, disabled, color }: { name: keyof typeof ICONS; label: string; onPress: () => void; disabled?: boolean; color?: string }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} hitSlop={4}
      style={({ pressed }) => ({ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : pressed ? 0.55 : 1 })}
    >
      <Icon name={name} color={color} />
    </Pressable>
  );
}

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** A screen with a title and a way back, under the evening sky. */
export function Page({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const { sky2 } = useTheme();
  const words = useWords();
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  return (
    <View style={{ flex: 1, backgroundColor: sky2, paddingTop: inset.top }}>
      <Sky width={width} height={height} />
      <View style={{ width: '100%', maxWidth: 560, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, height: 60 }}>
        <Tool name="back" label={words.back} onPress={goBack} />
        <T kind="sign" size={31} style={{ flex: 1, marginLeft: 2 }} accessibilityRole="header">{title}</T>
        <View style={{ paddingRight: 12 }}>{aside}</View>
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </View>
  );
}
