import { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { syncMusic } from '../feel';
import { change, startOver, useSave } from '../store';
import { useTheme } from '../theme';
import { CUT, goBack, Page, Slab, T } from '../ui';
import { useWords } from '../words';

/** Browsers need telling separately about the thumb of a switch that's on. */
const WEB_THUMB = { activeThumbColor: '#FFF8E8' } as object;

export default function Settings() {
  const save = useSave();
  const words = useWords();
  const theme = useTheme();
  const inset = useSafeAreaInsets();
  const [sure, setSure] = useState(false);

  const row = (key: 'night' | 'music' | 'sound' | 'haptics' | 'letters', label: string, note?: string) => (
    <View key={key} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: 12 }}>
      <View style={{ flex: 1 }}>
        <T size={18}>{label}</T>
        {note && <T size={14.5} color={theme.soft}>{note}</T>}
      </View>
      <Switch
        {...WEB_THUMB} accessibilityLabel={label} value={save[key]} thumbColor="#FFF8E8" trackColor={{ true: theme.lamp, false: theme.edge }} ios_backgroundColor={theme.edge}
        onValueChange={(on) => {
          change({ [key]: on });
          if (key === 'music') syncMusic();
        }}
      />
    </View>
  );

  return (
    <Page title={words.settings}>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: inset.bottom + 28, gap: 6 }}>
        {row('night', words.night)}
        {row('music', words.music)}
        {row('sound', words.sound)}
        {row('haptics', words.haptics)}
        {row('letters', words.letters, words.lettersNote)}
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 64, gap: 12 }}>
          <T size={18} style={{ flex: 1 }}>{words.language}</T>
          {([[false, 'English'], [true, 'සිංහල']] as const).map(([sinhala, name]) => (
            <Pressable
              key={name} accessibilityRole="radio" accessibilityState={{ checked: save.sinhala === sinhala }} onPress={() => change({ sinhala })}
              style={[CUT, { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: save.sinhala === sinhala ? theme.lamp : theme.card }]}
            >
              <T kind="strong" color={save.sinhala === sinhala ? theme.onLamp : theme.ink}>{name}</T>
            </Pressable>
          ))}
        </View>

        <T kind="sign" size={24} style={{ marginTop: 18 }} accessibilityRole="header">{words.privacy}</T>
        <T size={16} color={theme.soft} selectable>{words.privacyText}</T>

        <View style={{ marginTop: 22, gap: 10 }}>
          {sure ? (
            <>
              <T size={16}>{words.startOverSure}</T>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Slab tone="lamp" style={{ flex: 1 }} onPress={() => setSure(false)}><T kind="strong" color={theme.onLamp}>{words.keep}</T></Slab>
                <Slab tone="warn" style={{ flex: 1 }} onPress={() => { startOver(); goBack(); }}><T kind="strong" color={theme.warn}>{words.startOver}</T></Slab>
              </View>
            </>
          ) : (
            <Slab onPress={() => setSure(true)}><T kind="strong">{words.startOver}</T></Slab>
          )}
        </View>
      </ScrollView>
    </Page>
  );
}
