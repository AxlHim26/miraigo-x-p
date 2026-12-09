import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useLearnerPalette } from '@/components/ui/learner-glass';
import { parseRuby, stripRuby } from '@/features/practice/utils/ruby';
import { useFurigana } from '@/features/practice/utils/furigana-store';

/** Japanese text with furigana over the annotated kanji; plain selectable text when furigana is off or there is none. */
export function RubyText({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  const palette = useLearnerPalette();
  const visible = useFurigana((state) => state.visible);
  const plain = stripRuby(text);
  if (!visible || plain === text) return <ThemedText selectable style={style}>{plain}</ThemedText>;

  const base = StyleSheet.flatten(style)?.fontSize ?? 16;
  const rubySize = Math.max(8, Math.round(base * 0.5));
  const lineHeight = StyleSheet.flatten(style)?.lineHeight;
  return (
    <View accessible accessibilityLabel={plain} style={styles.line}>
      {parseRuby(text).map((piece, index) => piece.text === '\n'
        ? <View key={index} style={styles.newline} />
        : (
          <View key={index} style={styles.piece}>
            <Text accessible={false} style={[styles.ruby, { fontSize: rubySize, lineHeight: rubySize + 3, color: palette.accentText }]}>{piece.reading ?? ' '}</Text>
            <ThemedText style={[style, { lineHeight: lineHeight ? lineHeight - rubySize : undefined }]}>{piece.text}</ThemedText>
          </View>
        ))}
    </View>
  );
}

/** The switch for furigana, shown above exam and review text. */
export function FuriganaToggle() {
  const palette = useLearnerPalette();
  const { visible, toggle } = useFurigana();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: visible }} accessibilityLabel="Furigana" onPress={toggle}
      style={[styles.toggle, { backgroundColor: visible ? palette.selection : palette.surface, borderColor: visible ? palette.accentText : palette.border }]}>
      <ThemedText type="small" style={{ color: visible ? palette.accentText : palette.text }}>あ Furigana: {visible ? 'Bật' : 'Tắt'}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', rowGap: 2 },
  newline: { width: '100%', height: 0 },
  piece: { alignItems: 'center' },
  ruby: { fontWeight: '600', textAlign: 'center' },
  toggle: { alignSelf: 'flex-start', borderRadius: 999, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 12, paddingVertical: 8, minHeight: 36, justifyContent: 'center' },
});
