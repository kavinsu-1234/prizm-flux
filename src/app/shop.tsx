/** Mats to play on and lanterns to light. Paid for with gems you earn by playing, nothing else. */
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Drawn, LANTERN_IDS, lanternPrice } from '../art/things';
import { buzz, play } from '../feel';
import { getSave, use, useSave } from '../store';
import { MATS, useTheme } from '../theme';
import { CUT, Gem, Page, Slab, T } from '../ui';
import { useWords } from '../words';
import { Demo } from './guide';

export default function Shop() {
  const save = useSave();
  const words = useWords();
  const theme = useTheme();
  const inset = useSafeAreaInsets();

  const item = (slot: 'mat' | 'lantern', id: string, name: string, price: number, picture: React.ReactNode) => {
    const owned = save.owned.includes(id);
    const using = save[slot] === id;
    const short = price - save.gems;
    return (
      <View key={id} style={[CUT, { width: '48%', backgroundColor: theme.card, padding: 12, gap: 8, alignItems: 'center', borderWidth: 3, borderColor: using ? theme.lamp : theme.card }]}>
        <View style={{ height: 116, justifyContent: 'center' }}>{picture}</View>
        <T kind="sign" size={22} style={{ textAlign: 'center' }}>{name}</T>
        <Slab
          tone={owned || short > 0 ? 'card' : 'lamp'} disabled={using || (!owned && short > 0)} label={`${name}, ${using ? words.inUse : owned ? words.use : words.gems(price)}`}
          onPress={() => {
            const paid = !getSave().owned.includes(id);
            if (!use(slot, id, price)) return;
            play(paid ? 'gem' : 'place');
            buzz(paid ? 'yes' : 'tick');
          }}
          style={{ alignSelf: 'stretch', borderWidth: 1, borderColor: theme.edge }}
        >
          {owned ? (
            <T kind="strong" size={15}>{using ? words.inUse : words.use}</T>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Gem size={16} />
              <T kind="strong" size={15} color={short > 0 ? theme.ink : theme.onLamp}>{price}</T>
            </View>
          )}
        </Slab>
        {!owned && short > 0 && <T size={13.5} color={theme.soft} style={{ marginTop: -2 }}>{words.short(short)}</T>}
      </View>
    );
  };

  return (
    <Page title={words.shop} aside={<View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><Gem /><T kind="strong" size={18} accessibilityLabel={words.gems(save.gems)}>{save.gems}</T></View>}>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 14, paddingBottom: inset.bottom + 24, gap: 12 }}>
        <T kind="sign" size={26} accessibilityRole="header">{words.shapesTitle}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {LANTERN_IDS.map((id, k) => item('lantern', id, words.shapes[id], lanternPrice(id), <Drawn cell={'5362'[k]} light={Number('5362'[k])} shape={id} size={108} />))}
        </View>
        <T kind="sign" size={26} style={{ marginTop: 10 }} accessibilityRole="header">{words.matsTitle}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {MATS.map((m) => item('mat', m.id, words.mats[m.id], m.price, <Demo map={String.raw`.z 3>3`} size={112} mat={m.id} />))}
        </View>
      </ScrollView>
    </Page>
  );
}
