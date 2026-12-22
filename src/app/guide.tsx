/** How everything works, shown rather than told: a tiny live mat for each thing. */
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BORDER, Mat } from '../game/Mat';
import { parse, trace } from '../game/optics';
import { useSave } from '../store';
import { matById, useTheme } from '../theme';
import { Page, T } from '../ui';
import { useWords } from '../words';

const DEMOS: [thing: string, map: string][] = [
  ['lantern', String.raw`..2v ... 1>.3`],
  ['mirror', String.raw`1>.\ ... ..1`],
  ['prism', String.raw`.1. 7>A2 .4.`],
  ['glass', String.raw`2>&2 ... .2.`],
  ['tissue', String.raw`7>R1 ... 7>B4`],
  ['leaf', String.raw`2>e2 ... 1>n.`],
  ['calf', String.raw`4>\z ... .4.`],
  ['pinwheel', String.raw`1>*2 ... 2>*4`],
  ['pot', String.raw`1>o. ... .o1`],
];

export function Demo({ map, size, mat, lantern }: { map: string; size: number; mat?: string; lantern?: string }) {
  const save = useSave();
  const board = parse(map);
  const s = size / (Math.sqrt(board.length) + BORDER * 2);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden>
      <Mat
        board={board} trace={trace(board)} s={s} mat={matById(mat ?? save.mat)} lantern={lantern ?? save.lantern} letters={false}
        cell={(i, content) => <View key={i} style={{ width: s, height: s, alignItems: 'center', justifyContent: 'center' }}>{content}</View>}
      />
    </View>
  );
}

export default function Guide() {
  const words = useWords();
  const theme = useTheme();
  const inset = useSafeAreaInsets();
  return (
    <Page title={words.guide}>
      <ScrollView contentContainerStyle={{ width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 16, paddingBottom: inset.bottom + 28, gap: 22 }}>
        <T size={18}>{words.goal}</T>
        {DEMOS.map(([thing, map]) => (
          <View key={thing} style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
            <Demo map={map} size={132} />
            <View style={{ flex: 1, gap: 3 }}>
              <T kind="sign" size={25} accessibilityRole="header">{words.things[thing][0]}</T>
              <T size={16} color={theme.soft}>{words.things[thing][1]}</T>
              {thing === 'lantern' && <T size={16}>{words.adding}</T>}
            </View>
          </View>
        ))}
        <T size={16} color={theme.soft}>{words.hands}</T>
      </ScrollView>
    </Page>
  );
}
